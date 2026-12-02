// MCP tool handlers: tsukumogami_scan / list / inspect / exorcise.
// Each tool returns a short Markdown block plus structuredContent.
// Requirements: 9.2–9.7, 9.9, 9.10

import { z } from "zod";
import {
  CURSE_LEVELS,
  KINDS,
  SPECIES,
  STAGES,
  STAGE_INFO,
  buildOfuda,
  omen,
  speciesForKind,
  stageIndex,
  stagePlainWording,
} from "@tsukumogami/core";
import type {
  DiffResult,
  HauntingReport,
  Yokai,
} from "@tsukumogami/core";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { ReportCache, ScanOutcome } from "./cache.js";

// ---------- shared helpers ----------

interface ToolResult {
  [key: string]: unknown;
  content: { type: "text"; text: string }[];
  structuredContent?: Record<string, unknown>;
  isError?: boolean;
}

function textResult(text: string, structured?: Record<string, unknown>): ToolResult {
  return {
    content: [{ type: "text", text }],
    ...(structured ? { structuredContent: structured } : {}),
  };
}

function errorResult(text: string): ToolResult {
  return { content: [{ type: "text", text }], isError: true };
}

function speciesOf(y: Yokai) {
  return SPECIES.find((s) => s.id === y.species) ?? speciesForKind(y.kind);
}

function stageOf(y: Yokai) {
  return STAGE_INFO.find((s) => s.id === y.stage);
}

function locationOf(y: Yokai): string {
  if (y.file === null) return y.text;
  return y.line !== null ? `${y.file}:${y.line}` : y.file;
}

function omenOf(y: Yokai, thresholds: readonly [number, number, number]) {
  return omen(y.ageDays, thresholds);
}

/** One-line summary for a yokai row shared by scan/list output. */
function yokaiRow(y: Yokai, thresholds: readonly [number, number, number]): string {
  const sp = speciesOf(y);
  const st = stageOf(y);
  const o = omenOf(y, thresholds);
  const omenText = o === null ? "—" : `${o}d`;
  return `| \`${y.id}\` | ${st?.kanji} ${st?.label} | ${sp.romaji} ${sp.kanji} | ${locationOf(y)} | ${y.ageDays} | ${omenText} | ${y.score} | ${y.text.replace(/\|/g, "\\|")} |`;
}

const TABLE_HEADER =
  "| id | stage | species | location | age (days) | omen | score | text |\n|---|---|---|---|---|---|---|---|";

function purificationBlock(
  diff: DiffResult<Yokai>,
  report: HauntingReport,
): string {
  const lines: string[] = [];
  if (diff.purified.length > 0) {
    lines.push(
      `✨ ${diff.purified.length} yokai purified since the last scan (haunt index ${diff.previousHauntIndex} → ${report.summary.hauntIndex}):`,
    );
    for (const y of diff.purified.slice(0, 10)) {
      const sp = speciesOf(y);
      lines.push(
        `  - ${sp.romaji} ${sp.kanji} · ${locationOf(y)} · "${y.text}" (${y.ageDays} days)`,
      );
    }
    if (diff.purified.length > 10) {
      lines.push(`  - …and ${diff.purified.length - 10} more`);
    }
  }
  if (diff.summonedIds.length > 0) {
    lines.push(`${diff.summonedIds.length} new yokai summoned.`);
  }
  return lines.join("\n");
}

function findYokaiOrError(
  outcome: ScanOutcome,
  id: string,
): { yokai: Yokai } | { error: ToolResult } {
  const found = outcome.report.yokai.find((y) => y.id === id);
  if (found) return { yokai: found };
  return {
    error: errorResult(
      `No yokai with id ${id}. Run tsukumogami_scan with refresh: true — it may already be purified.`,
    ),
  };
}

// ---------- registration ----------

const STAGE_ENUM = z.enum(STAGES);
const KIND_ENUM = z.enum(KINDS);

export function registerTools(server: McpServer, cache: ReportCache): void {
  server.registerTool(
    "tsukumogami_scan",
    {
      title: "Scan a repository for haunting tech debt",
      description:
        "Scan a git repository and return the curse level summary plus the top 10 yokai (tech-debt items). Reuses a cached scan while the repository is unchanged; set refresh to rescan. When the repository changed since the last scan, reports purified (fixed) and newly summoned yokai.",
      inputSchema: {
        path: z
          .string()
          .optional()
          .describe(
            "Path inside the git repository to scan (default: server working directory). Resolved to the repository root.",
          ),
        includeDependencies: z
          .boolean()
          .optional()
          .describe("Also check npm dependencies for outdated majors (default true)."),
        refresh: z
          .boolean()
          .optional()
          .describe("Force a rescan even when the repository is unchanged."),
      },
    },
    async ({ path, includeDependencies, refresh }) => {
      const outcome = await cache.scan({ path, includeDependencies, refresh });
      const { report, sinceLastScan } = outcome;
      const { summary } = report;

      const level = CURSE_LEVELS.find((l) => l.id === summary.curseLevel);
      const lines: string[] = [];
      if (sinceLastScan && (sinceLastScan.purified.length > 0 || sinceLastScan.summonedIds.length > 0)) {
        lines.push(purificationBlock(sinceLastScan, report), "");
      }
      lines.push(
        `Curse level: ${level?.kanji} ${level?.label} (${summary.hauntIndex}). ` +
          `${summary.byStage.tatarigami} tatarigami, ${summary.byStage.oyokai} ō-yōkai, ` +
          `${summary.byStage.yokai} yōkai, ${summary.byStage.wisp} wisps.`,
        "",
      );
      const top = report.yokai.slice(0, 10);
      if (top.length > 0) {
        lines.push(TABLE_HEADER);
        for (const y of top) {
          lines.push(yokaiRow(y, report.options.thresholds));
        }
      } else {
        lines.push("No yokai haunt this repository. Peaceful.");
      }
      if (report.truncated) {
        lines.push("", `_(showing top ${report.yokai.length} of ${summary.total} yokai)_`);
      }

      return textResult(lines.join("\n"), {
        repo: report.repo,
        scannedAt: report.scannedAt,
        summary,
        top,
        truncated: report.truncated,
        warnings: report.warnings,
        sinceLastScan,
      });
    },
  );

  server.registerTool(
    "tsukumogami_list",
    {
      title: "List yokai with optional filters",
      description:
        "List yokai in ranked order, optionally filtered by minimum stage, kind, and room (directory prefix). Each item includes its omen (days until the next evolution).",
      inputSchema: {
        path: z.string().optional().describe("Path inside the git repository (default: server working directory)."),
        minStage: STAGE_ENUM.optional().describe("Only yokai at or above this stage."),
        kind: KIND_ENUM.optional().describe("Only yokai of this kind."),
        room: z
          .string()
          .optional()
          .describe("Only yokai in this room (directory) or its subdirectories. Empty string = repository root."),
        limit: z
          .number()
          .int()
          .min(1)
          .max(100)
          .optional()
          .describe("Max items to return (default 20, max 100)."),
      },
    },
    async ({ path, minStage, kind, room, limit }) => {
      const outcome = await cache.current({ path });
      const { report } = outcome;
      const thresholds = report.options.thresholds;
      const max = limit ?? 20;

      let items = report.yokai;
      if (minStage) {
        const minIdx = stageIndex(minStage);
        items = items.filter((y) => stageIndex(y.stage) >= minIdx);
      }
      if (kind) items = items.filter((y) => y.kind === kind);
      if (room !== undefined) {
        items = items.filter(
          (y) => y.room === room || y.room.startsWith(`${room}/`),
        );
      }
      const shown = items.slice(0, max);

      const lines: string[] = [
        `${items.length} yokai match${items.length > shown.length ? ` (showing ${shown.length})` : ""}.`,
        "",
      ];
      if (shown.length > 0) {
        lines.push(TABLE_HEADER);
        for (const y of shown) lines.push(yokaiRow(y, thresholds));
      }

      return textResult(lines.join("\n"), {
        total: items.length,
        shown: shown.length,
        yokai: shown.map((y) => ({ ...y, omen: omenOf(y, thresholds) })),
      });
    },
  );

  server.registerTool(
    "tsukumogami_inspect",
    {
      title: "Inspect one yokai in detail",
      description:
        "Return the full yokai record, its omen, and the current file content ±10 lines around the marker (read fresh from disk, so it reflects uncommitted edits).",
      inputSchema: {
        path: z.string().optional().describe("Path inside the git repository (default: server working directory)."),
        id: z.string().describe("The yokai id (from scan/list output)."),
      },
    },
    async ({ path, id }) => {
      const outcome = await cache.current({ path });
      const found = findYokaiOrError(outcome, id);
      if ("error" in found) return found.error;
      const y = found.yokai;
      const { report, source } = outcome;
      const thresholds = report.options.thresholds;

      const sp = speciesOf(y);
      const st = stageOf(y);
      const o = omenOf(y, thresholds);
      const omenText =
        o === null
          ? `already at the final stage (${st?.label})`
          : `becomes ${STAGE_INFO[stageIndex(y.stage) + 1]?.label ?? "the next stage"} in ${o} day${o === 1 ? "" : "s"}`;

      const lines: string[] = [
        `## ${sp.romaji} ${sp.kanji} — ${st?.kanji} ${st?.label}`,
        "",
        `- **id**: \`${y.id}\` (${y.kind})`,
        `- **location**: ${locationOf(y)}`,
        `- **age**: ${y.ageDays} days (${stagePlainWording(y.stage, thresholds)})`,
        `- **omen**: ${omenText}`,
        `- **score**: ${y.score} / 100`,
        `- **text**: ${y.text}`,
        y.dependency
          ? `- **dependency**: ${y.dependency.name} ${y.dependency.current} → ${y.dependency.latest} (${y.dependency.majorsBehind} major${y.dependency.majorsBehind === 1 ? "" : "s"} behind)`
          : null,
        y.tag ? `- **tag**: ${y.tag}` : null,
        y.issueRef !== undefined ? `- **issue**: #${y.issueRef}` : null,
        y.origin
          ? `- **origin**: commit ${y.origin.commitSha.slice(0, 10)} on ${y.origin.authoredAt.slice(0, 10)}${y.origin.author ? ` by ${y.origin.author}` : ""}`
          : "- **origin**: uncommitted",
        `- **lore**: ${sp.lore}`,
        "",
      ].filter((l): l is string => l !== null);

      // Current file content ±10 lines (fresh from disk).
      if (y.file !== null && y.line !== null) {
        const content = await source.readFile(y.file);
        if (content !== null) {
          const fileLines = content.split("\n");
          const start = Math.max(1, y.line - 10);
          const end = Math.min(fileLines.length, y.line + 10);
          lines.push(`### ${y.file} lines ${start}–${end} (current)`, "", "```");
          for (let i = start; i <= end; i++) {
            const marker = i === y.line ? "→" : " ";
            lines.push(`${marker} ${String(i).padStart(4)} | ${fileLines[i - 1]}`);
          }
          lines.push("```");
        } else {
          lines.push(`_(file ${y.file} is binary, too large, or unreadable)_`);
        }
      }

      return textResult(lines.join("\n"), {
        yokai: { ...y, omen: o },
        repo: report.repo.name,
      });
    },
  );

  server.registerTool(
    "tsukumogami_exorcise",
    {
      title: "Get the ofuda (fix prompt) for a yokai",
      description:
        "Return the ofuda for a yokai: a ready-made ritual prompt describing how to exorcise (fix or remove) that tech-debt item.",
      inputSchema: {
        path: z.string().optional().describe("Path inside the git repository (default: server working directory)."),
        id: z.string().describe("The yokai id (from scan/list output)."),
      },
    },
    async ({ path, id }) => {
      const outcome = await cache.current({ path });
      const found = findYokaiOrError(outcome, id);
      if ("error" in found) return found.error;
      const y = found.yokai;

      const ofuda = buildOfuda(y, outcome.report.repo);
      return textResult(`# ${ofuda.title}\n\n${ofuda.body}`, {
        title: ofuda.title,
        body: ofuda.body,
        yokaiId: y.id,
      });
    },
  );
}
