// Main scan orchestrator.
// Requirements: 1.7, 2.1, 2.2, 3.6, 4.3, 6.3, 6.4, 6.5, 7.1, 7.3, 7.4, 7.5

import pLimit from "p-limit";
import { z } from "zod";
import type { RepoSource, PackageRegistry, ScanOptions, Origin } from "../ports.js";
import type { HauntingReport, Yokai, Warning } from "../report/schema.js";
import { HauntingReportSchema } from "../report/schema.js";
import { isScannablePath } from "../domain/paths.js";
import { findMarkers } from "../domain/markers.js";
import { ageInDays, stageForAge } from "../domain/stage.js";
import { hauntScore } from "../domain/score.js";
import { assignIds } from "../domain/identity.js";
import { diffReports } from "../domain/diff.js";
import { buildRoomTree, roomOf } from "../domain/rooms.js";
import { summarize } from "../domain/summary.js";
import { rankYokai } from "../domain/rank.js";
import { speciesForKind, DEFAULT_THRESHOLDS } from "../domain/taxonomy.js";
import { parseThresholds } from "../domain/stage.js";
import type { Thresholds } from "../domain/taxonomy.js";
import { evaluateDependency } from "../domain/dependencies.js";
import * as semver from "semver";

const MAX_YOKAI = 500;
const READ_CONCURRENCY = 16;
const BLAME_CONCURRENCY = 8;
const REGISTRY_CONCURRENCY = 8;
const MAX_PACKAGES = 150;

// Config schema for .tsukumogami.json
const ConfigSchema = z.object({
  thresholds: z.array(z.number()).optional(),
});

interface YokaiDraft {
  kind: Yokai["kind"];
  file: string | null;
  line: number | null;
  text: string;
  tag?: string;
  issueRef?: number;
  origin: Origin | null;
  context?: { startLine: number; lines: string[] };
  dependency?: Yokai["dependency"];
  /** Overrides blame-derived age (dependency age comes from publish times). */
  ageOverride?: number;
  majorsBehind?: number;
}

function extractContext(
  lines: string[],
  markerLine: number, // 1-based
): { startLine: number; lines: string[] } {
  const idx = markerLine - 1;
  const start = Math.max(0, idx - 3);
  const end = Math.min(lines.length - 1, idx + 3);
  return {
    startLine: start + 1,
    lines: lines.slice(start, end + 1),
  };
}

export async function scanRepository(
  source: RepoSource,
  registry: PackageRegistry | null,
  options: ScanOptions,
): Promise<HauntingReport> {
  const warnings: Warning[] = [];
  const now = options.now;
  const maxYokai = options.maxYokai ?? MAX_YOKAI;

  // Parse thresholds from config
  let thresholds: Thresholds = DEFAULT_THRESHOLDS;
  if (options.config !== undefined && options.config !== null) {
    const configResult = ConfigSchema.safeParse(options.config);
    if (!configResult.success) {
      warnings.push({ code: "CONFIG_INVALID", message: "Invalid .tsukumogami.json — using defaults." });
    } else if (configResult.data.thresholds) {
      const parsed = parseThresholds(configResult.data.thresholds);
      if (!parsed) {
        warnings.push({
          code: "CONFIG_INVALID",
          message: "Invalid thresholds in .tsukumogami.json — values must be positive and strictly increasing integers. Using defaults.",
        });
      } else {
        thresholds = parsed;
      }
    }
  }

  // Parse previous report if supplied
  let previousReport: { yokai: Yokai[]; scannedAt: string; hauntIndex: number } | null = null;
  if (options.previous !== undefined && options.previous !== null) {
    const prevResult = HauntingReportSchema.safeParse(options.previous);
    if (!prevResult.success) {
      warnings.push({ code: "PREVIOUS_IGNORED", message: "Previous report failed schema validation — diff skipped." });
    } else if (prevResult.data.schemaVersion !== 1) {
      warnings.push({ code: "PREVIOUS_IGNORED", message: "Previous report has a different schemaVersion — diff skipped." });
    } else {
      const prev = prevResult.data;
      previousReport = {
        yokai: prev.yokai,
        scannedAt: prev.scannedAt,
        hauntIndex: prev.summary.hauntIndex,
      };
    }
  }

  // Describe the repository
  const repoInfo = await source.describe();

  // List and filter files
  const allFiles = await source.listFiles();
  const scannableFiles = allFiles.filter(isScannablePath);

  // Read all files and find markers (concurrency: 16)
  const readLimit = pLimit(READ_CONCURRENCY);
  const fileResults = await Promise.all(
    scannableFiles.map((file) =>
      readLimit(async () => {
        try {
          const content = await source.readFile(file);
          if (content === null) return null;
          const hits = findMarkers(content);
          if (hits.length === 0) return null;
          return { file, content, hits };
        } catch {
          warnings.push({ code: "FILE_SKIPPED", message: `Could not read file: ${file}`, path: file });
          return null;
        }
      }),
    ),
  );

  const filesWithHits = fileResults.filter((r): r is NonNullable<typeof r> => r !== null);

  // Blame all marker lines (concurrency: 8)
  const blameLimit = pLimit(BLAME_CONCURRENCY);
  const blamedResults = await Promise.all(
    filesWithHits.map(({ file, content, hits }) =>
      blameLimit(async () => {
        const lineNumbers = hits.map((h) => h.line);
        let blameMap: Map<number, Origin | null>;
        try {
          blameMap = await source.blameLines(file, lineNumbers);
        } catch {
          warnings.push({ code: "BLAME_FAILED", message: `git blame failed for: ${file}`, path: file });
          blameMap = new Map(lineNumbers.map((n) => [n, null]));
        }
        const fileLines = content.split("\n");
        return { file, hits, blameMap, fileLines };
      }),
    ),
  );

  // Build drafts from marker hits
  const drafts: YokaiDraft[] = [];
  for (const { file, hits, blameMap, fileLines } of blamedResults) {
    for (const hit of hits) {
      const origin = blameMap.get(hit.line) ?? null;
      const context = extractContext(fileLines, hit.line);
      drafts.push({
        kind: hit.kind,
        file,
        line: hit.line,
        text: hit.text,
        tag: hit.tag,
        issueRef: hit.issueRef,
        origin: options.anonymize && origin ? { ...origin, author: undefined } : origin,
        context,
      });
    }
  }

  // Outdated dependencies (Req 3): every package.json in scannable paths,
  // deduplicated by package name, capped at MAX_PACKAGES, ≤8 concurrent
  // registry lookups. Skipped entirely without a registry.
  if (registry !== null && options.includeDependencies) {
    const depDrafts = await collectDependencyDrafts(
      source,
      scannableFiles,
      registry,
      now,
      warnings,
    );
    drafts.push(...depDrafts);
  }

  // Assign IDs
  const ids = assignIds(
    drafts.map((d) => ({ kind: d.kind, file: d.file, text: d.text })),
  );

  // Build Yokai from drafts
  const allYokai: Yokai[] = drafts.map((draft, i) => {
    const age = draft.ageOverride ?? ageInDays(draft.origin?.authoredAt ?? null, now);
    const stage = stageForAge(age, thresholds);
    const score = hauntScore(age, draft.kind, draft.majorsBehind);
    const species = speciesForKind(draft.kind);

    const yokai: Yokai = {
      id: ids[i] ?? `fallback-${i}`,
      kind: draft.kind,
      species: species.id,
      stage,
      ageDays: age,
      score,
      room: draft.file ? roomOf(draft.file) : "",
      file: draft.file,
      line: draft.line,
      text: draft.text,
      origin: draft.origin,
      context: draft.context,
    };

    if (draft.tag !== undefined) yokai.tag = draft.tag;
    if (draft.issueRef !== undefined) yokai.issueRef = draft.issueRef;
    if (draft.dependency !== undefined) yokai.dependency = draft.dependency;

    return yokai;
  });

  // Rank and truncate
  const ranked = rankYokai(allYokai);
  const kept = ranked.slice(0, maxYokai);
  const truncated = allYokai.length > maxYokai;

  // Compute summary from ALL yokai (before truncation)
  const summary = summarize(allYokai);

  // Build room tree
  const rooms = buildRoomTree(scannableFiles, allYokai, repoInfo.name);

  // Compute diff if previous report exists
  const diff = previousReport
    ? diffReports(previousReport, kept)
    : null;

  const report: HauntingReport = {
    schemaVersion: 1,
    tool: { name: "tsukumogami", version: "0.1.0" },
    repo: repoInfo,
    scannedAt: now.toISOString(),
    options: {
      includeDependencies: options.includeDependencies,
      anonymized: options.anonymize,
      thresholds: [thresholds[0], thresholds[1], thresholds[2]],
    },
    summary,
    rooms,
    yokai: kept,
    truncated,
    diff,
    warnings,
  };

  return report;
}

/**
 * Outdated-dependency drafts (Requirement 3): parse every package.json in
 * scannable paths, evaluate each distinct dependency against the registry,
 * and emit a draft per package that is at least one major behind.
 */
async function collectDependencyDrafts(
  source: RepoSource,
  scannableFiles: string[],
  registry: PackageRegistry,
  now: Date,
  warnings: Warning[],
): Promise<YokaiDraft[]> {
  interface Decl {
    name: string;
    range: string;
    file: string;
    line: number;
    fileLines: string[];
  }

  const packageJsonFiles = scannableFiles.filter(
    (f) => f === "package.json" || f.endsWith("/package.json"),
  );

  // Collect declarations, deduplicated by package name (first file wins).
  const decls = new Map<string, Decl>();
  for (const file of packageJsonFiles) {
    const content = await source.readFile(file);
    if (content === null) continue;
    let parsed: unknown;
    try {
      parsed = JSON.parse(content);
    } catch {
      continue; // not valid JSON — ignore silently
    }
    if (typeof parsed !== "object" || parsed === null) continue;
    const fileLines = content.split("\n");
    const pkg = parsed as Record<string, unknown>;
    for (const section of ["dependencies", "devDependencies"] as const) {
      const deps = pkg[section];
      if (typeof deps !== "object" || deps === null) continue;
      for (const [name, range] of Object.entries(
        deps as Record<string, unknown>,
      )) {
        // Skip invalid ranges silently before any registry traffic (Req 3.4).
        if (
          typeof range !== "string" ||
          decls.has(name) ||
          semver.validRange(range) === null
        )
          continue;
        decls.set(name, {
          name,
          range,
          file,
          line: declarationLine(fileLines, name),
          fileLines,
        });
      }
    }
  }

  // Cap distinct packages (Req 3.7).
  const names = [...decls.keys()];
  if (names.length > MAX_PACKAGES) {
    warnings.push({
      code: "DEPS_CAPPED",
      message: `Dependency scan capped at ${MAX_PACKAGES} packages (${names.length} declared).`,
    });
  }

  // Registry lookups, ≤8 concurrent; per-package failure → warning + skip.
  const registryLimit = pLimit(REGISTRY_CONCURRENCY);
  const drafts = await Promise.all(
    names.slice(0, MAX_PACKAGES).map((name) =>
      registryLimit(async (): Promise<YokaiDraft | null> => {
        const decl = decls.get(name);
        if (!decl) return null;
        let timeline;
        try {
          timeline = await registry.getTimeline(name);
        } catch (err) {
          warnings.push({
            code: "REGISTRY_FAILED",
            message: `Registry lookup failed for ${name}: ${err instanceof Error ? err.message : String(err)}`,
          });
          return null;
        }
        const finding = evaluateDependency(name, decl.range, timeline, now);
        if (finding === null) return null;
        return {
          kind: "outdated-dependency",
          file: decl.file,
          line: decl.line,
          text: `${finding.name} ${finding.current} → ${finding.latest}`,
          origin: null,
          context: extractContext(decl.fileLines, decl.line),
          dependency: {
            name: finding.name,
            current: finding.current,
            latest: finding.latest,
            majorsBehind: finding.majorsBehind,
          },
          ageOverride: ageInDays(finding.outdatedSince, now),
          majorsBehind: finding.majorsBehind,
        };
      }),
    ),
  );
  return drafts.filter((d): d is YokaiDraft => d !== null);
}

/** 1-based line of `"name":` inside a package.json, or 1 when not found. */
function declarationLine(fileLines: string[], name: string): number {
  const re = new RegExp(
    `"${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"\\s*:`,
  );
  const idx = fileLines.findIndex((l) => re.test(l));
  return idx >= 0 ? idx + 1 : 1;
}
