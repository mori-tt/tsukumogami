// `tsukumogami scan` command.
// Requirements: 8.1–8.6

import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { z } from "zod";
import {
  scanRepository,
  TsukumogamiError,
} from "@tsukumogami/core";
import { LocalGitSource } from "../adapters/local-git.js";
import { NpmRegistry } from "../adapters/npm-registry.js";
import { formatSummary } from "../format/text.js";

const StageSchema = z.enum(["wisp", "yokai", "oyokai", "tatarigami"]);

// Stage order for --fail-on comparison
const STAGE_ORDER = ["wisp", "yokai", "oyokai", "tatarigami"] as const;

export interface ScanCommandOptions {
  out: string;
  previous?: string;
  noDeps: boolean;
  anonymize: boolean;
  format: "text" | "json";
  failOn?: string;
  path?: string;
  now?: string;
}

/** Reads the CLI package version from its package.json. */
async function getVersion(): Promise<string> {
  try {
    const pkgPath = new URL("../../package.json", import.meta.url);
    const pkg = JSON.parse(await readFile(pkgPath, "utf8")) as { version: string };
    return pkg.version ?? "0.1.0";
  } catch {
    return "0.1.0";
  }
}

export async function runScan(opts: ScanCommandOptions): Promise<void> {
  const targetPath = resolve(opts.path ?? process.cwd());

  // Validate --fail-on
  let failOnStage: z.infer<typeof StageSchema> | undefined;
  if (opts.failOn !== undefined) {
    const parsed = StageSchema.safeParse(opts.failOn);
    if (!parsed.success) {
      console.error(
        `Invalid --fail-on value: "${opts.failOn}". Must be one of: wisp, yokai, oyokai, tatarigami`,
      );
      process.exit(2);
    }
    failOnStage = parsed.data;
  }

  // Create the git source
  let source: LocalGitSource;
  try {
    source = await LocalGitSource.create(targetPath);
  } catch (err) {
    if (err instanceof TsukumogamiError && err.code === "NOT_A_GIT_REPO") {
      console.error(`Error: ${err.message}`);
      process.exit(2);
    }
    throw err;
  }

  // Load previous report if specified
  let previous: unknown;
  if (opts.previous) {
    try {
      const raw = await readFile(resolve(opts.previous), "utf8");
      previous = JSON.parse(raw) as unknown;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`Warning: could not read previous report: ${msg}`);
      // Continue without previous
    }
  }

  // Load .tsukumogami.json if present
  let config: unknown;
  try {
    const configPath = resolve(targetPath, ".tsukumogami.json");
    const raw = await readFile(configPath, "utf8");
    config = JSON.parse(raw) as unknown;
  } catch {
    // Config file is optional
  }

  // --now overrides the reference clock (used by demo data generation so a
  // scan at an old ref reports ages as of that ref's date).
  let now = new Date();
  if (opts.now !== undefined) {
    const parsed = new Date(opts.now);
    if (Number.isNaN(parsed.getTime())) {
      console.error(`Invalid --now value: "${opts.now}". Use an ISO 8601 date.`);
      process.exit(2);
    }
    now = parsed;
  }
  const version = await getVersion();

  const registry = opts.noDeps ? null : new NpmRegistry();
  const report = await scanRepository(source, registry, {
    now,
    includeDependencies: !opts.noDeps,
    anonymize: opts.anonymize,
    previous,
    config,
  });

  // Patch the tool version into the report (scanRepository uses hardcoded "0.1.0")
  const finalReport = { ...report, tool: { name: "tsukumogami" as const, version } };

  // Output
  if (opts.format === "json") {
    process.stdout.write(JSON.stringify(finalReport, null, 2) + "\n");
  } else {
    // Write report to file
    const outPath = resolve(opts.out);
    await writeFile(outPath, JSON.stringify(finalReport, null, 2), "utf8");

    // Print summary to stderr so it doesn't interfere with piped output
    process.stdout.write(formatSummary(finalReport));
    process.stdout.write(`Report written to ${outPath}\n`);

    // Print any warnings
    for (const w of finalReport.warnings) {
      process.stderr.write(`Warning [${w.code}]: ${w.message}\n`);
    }
  }

  // --fail-on
  if (failOnStage !== undefined) {
    const failIndex = STAGE_ORDER.indexOf(failOnStage);
    const hasViolation = finalReport.yokai.some(
      (y) => STAGE_ORDER.indexOf(y.stage) >= failIndex,
    );
    if (hasViolation) {
      process.exit(3);
    }
  }
}
