// Generates pre-scanned demo reports for apps/web/public/demo/.
// For each entry in demo-repos.json: full clone → scan at previousRef
// (--now = that ref's commit date) → scan at the default branch HEAD with
// --previous so the diff shows purification. Validates every report against
// HauntingReportSchema and warns when purified or tatarigami counts are 0 —
// both are required for the demo story.
// Task 13.1 / 13.2 — Requirements: 6.3, 6.5, 7.5, 11.1, 11.2

import { execFile as execFileCb } from "node:child_process";
import { promisify } from "node:util";
import { mkdtemp, mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { HauntingReportSchema } from "../packages/core/src/index.js";

const execFile = promisify(execFileCb);
const rootDir = dirname(dirname(fileURLToPath(import.meta.url)));
const cliPath = join(rootDir, "packages/cli/dist/index.js");
const outDir = join(rootDir, "apps/web/public/demo");

interface RepoEntry {
  owner: string;
  repo: string;
  previousRef: string;
}

function parseRepoList(raw: unknown): RepoEntry[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new Error("demo-repos.json must be a non-empty array");
  }
  return raw.map((e, i) => {
    const entry = e as Partial<RepoEntry>;
    if (
      typeof entry.owner !== "string" ||
      typeof entry.repo !== "string" ||
      typeof entry.previousRef !== "string" ||
      entry.owner === "" ||
      entry.repo === "" ||
      entry.previousRef === ""
    ) {
      throw new Error(
        `demo-repos.json[${i}] must have non-empty owner, repo, previousRef`,
      );
    }
    return { owner: entry.owner, repo: entry.repo, previousRef: entry.previousRef };
  });
}

async function run(
  cmd: string,
  args: string[],
  cwd?: string,
): Promise<string> {
  const { stdout } = await execFile(cmd, args, {
    cwd,
    maxBuffer: 64 * 1024 * 1024,
  });
  return stdout;
}

async function git(dir: string, args: string[]): Promise<string> {
  return run("git", args, dir);
}

interface IndexEntry {
  owner: string;
  repo: string;
  curseLevel: string;
  hauntIndex: number;
  total: number;
  scannedAt: string;
}

async function main(): Promise<void> {
  const listRaw = JSON.parse(
    await readFile(join(rootDir, "scripts/demo-repos.json"), "utf8"),
  ) as unknown;
  const repos = parseRepoList(listRaw);
  const index: IndexEntry[] = [];
  let hadWarning = false;

  await mkdir(outDir, { recursive: true });
  const workRoot = await mkdtemp(join(tmpdir(), "tsukumogami-demo-"));
  console.error(`working in ${workRoot}`);

  for (const entry of repos) {
    const { owner, repo, previousRef } = entry;
    const slug = `${owner}__${repo}`;
    const dir = join(workRoot, slug);
    console.error(`\n=== ${owner}/${repo} (previousRef ${previousRef}) ===`);

    // Full clone — per-marker ages need complete commit history.
    console.error("cloning…");
    await run("git", [
      "clone",
      "--quiet",
      `https://github.com/${owner}/${repo}.git`,
      dir,
    ]);

    const headRef = (
      await git(dir, ["symbolic-ref", "--short", "refs/remotes/origin/HEAD"])
    ).trim(); // e.g. "origin/main"
    const defaultBranch = headRef.replace(/^origin\//, "");
    const refDate = (
      await git(dir, ["log", "-1", "--format=%cI", previousRef])
    ).trim();
    console.error(`default branch ${defaultBranch}, ref date ${refDate}`);

    // Scan 1: at previousRef, aged as of the ref's commit date.
    await git(dir, ["checkout", "-q", previousRef]);
    const beforeJson = await run(
      "node",
      [
        cliPath,
        "scan",
        dir,
        "--format",
        "json",
        "--anonymize",
        "--now",
        refDate,
      ],
      dir,
    );
    const beforePath = join(workRoot, `${slug}-before.json`);
    await writeFile(beforePath, beforeJson, "utf8");
    const before = HauntingReportSchema.safeParse(JSON.parse(beforeJson));
    if (!before.success) {
      console.error(`before-scan schema validation failed for ${slug}`);
      console.error(before.error.message);
      process.exit(1);
    }

    // Scan 2: at HEAD, diffed against the previous scan.
    await git(dir, ["checkout", "-q", defaultBranch]);
    const headJson = await run(
      "node",
      [
        cliPath,
        "scan",
        dir,
        "--format",
        "json",
        "--anonymize",
        "--previous",
        beforePath,
      ],
      dir,
    );
    const report = HauntingReportSchema.safeParse(JSON.parse(headJson));
    if (!report.success) {
      console.error(`head-scan schema validation failed for ${slug}`);
      console.error(report.error.message);
      process.exit(1);
    }

    const purified = report.data.diff?.purified.length ?? 0;
    const tatarigami = report.data.summary.byStage.tatarigami;
    console.error(
      `  total ${report.data.summary.total}, hauntIndex ${report.data.summary.hauntIndex} (${report.data.summary.curseLevel}), purified ${purified}, tatarigami ${tatarigami}`,
    );
    if (purified === 0 || tatarigami === 0) {
      console.error(
        `  WARNING: ${slug} has purified=${purified}, tatarigami=${tatarigami} — the demo needs both > 0. Pick a different previousRef.`,
      );
      hadWarning = true;
    }

    await writeFile(
      join(outDir, `${slug}.json`),
      JSON.stringify(report.data, null, 2),
      "utf8",
    );
    index.push({
      owner,
      repo,
      curseLevel: report.data.summary.curseLevel,
      hauntIndex: report.data.summary.hauntIndex,
      total: report.data.summary.total,
      scannedAt: report.data.scannedAt,
    });
  }

  await writeFile(
    join(outDir, "index.json"),
    JSON.stringify(index, null, 2),
    "utf8",
  );
  console.error(`\nwrote ${index.length} reports to ${outDir}`);
  if (hadWarning) {
    console.error("completed with warnings (see above)");
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
