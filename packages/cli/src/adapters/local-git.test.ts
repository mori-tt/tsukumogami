import { describe, it, expect, afterAll } from "vitest";
import { execFile as execFileCb } from "node:child_process";
import { promisify } from "node:util";
import { mkdtemp, writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { rmSync } from "node:fs";
import { LocalGitSource } from "./local-git.js";

const execFile = promisify(execFileCb);
const tempDirs: string[] = [];

/** Creates a temporary git repository with fixed dates. */
async function makeTempRepo(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "tsukumogami-test-"));
  tempDirs.push(dir);

  async function run(args: string[], env?: Record<string, string>): Promise<void> {
    await execFile("git", args, {
      cwd: dir,
      env: { ...process.env, ...env },
    });
  }

  await run(["init", "-b", "main"]);
  await run(["config", "user.name", "Test User"]);
  await run(["config", "user.email", "test@example.com"]);

  // First commit: 2024-01-01 (old)
  await writeFile(join(dir, "old.ts"), "// FIXME: old bug\nconst x = 1;\n");
  await run(["add", "old.ts"]);
  await run(["commit", "-m", "first commit"], {
    GIT_AUTHOR_DATE: "2024-01-01T00:00:00Z",
    GIT_COMMITTER_DATE: "2024-01-01T00:00:00Z",
  });

  // Second commit: 2025-06-01 (recent)
  await writeFile(join(dir, "new.ts"), "// TODO: improve\nconst y = 2;\n");
  await run(["add", "new.ts"]);
  await run(["commit", "-m", "second commit"], {
    GIT_AUTHOR_DATE: "2025-06-01T00:00:00Z",
    GIT_COMMITTER_DATE: "2025-06-01T00:00:00Z",
  });

  return dir;
}

afterAll(() => {
  for (const dir of tempDirs) {
    rmSync(dir, { recursive: true, force: true });
  }
});

describe("LocalGitSource", () => {
  it("create() throws NOT_A_GIT_REPO for a non-git directory", async () => {
    const nonGit = await mkdtemp(join(tmpdir(), "not-git-"));
    tempDirs.push(nonGit);
    await expect(LocalGitSource.create(nonGit)).rejects.toMatchObject({
      code: "NOT_A_GIT_REPO",
    });
  });

  it("listFiles() returns tracked files only", async () => {
    const dir = await makeTempRepo();
    // Add an untracked file
    await writeFile(join(dir, "untracked.ts"), "// ignored\n");

    const source = await LocalGitSource.create(dir);
    const files = await source.listFiles();

    expect(files).toContain("old.ts");
    expect(files).toContain("new.ts");
    expect(files).not.toContain("untracked.ts");
  });

  it("describe() returns repo info", async () => {
    const dir = await makeTempRepo();
    const source = await LocalGitSource.create(dir);
    const info = await source.describe();

    expect(info.headSha).toHaveLength(40);
    expect(typeof info.name).toBe("string");
  });

  it("readFile() returns content for a text file", async () => {
    const dir = await makeTempRepo();
    const source = await LocalGitSource.create(dir);
    const content = await source.readFile("old.ts");
    expect(content).toContain("FIXME");
  });

  it("readFile() returns null for a file over 1 MB", async () => {
    const dir = await makeTempRepo();
    const bigContent = "x".repeat(1024 * 1024 + 1);
    await writeFile(join(dir, "big.ts"), bigContent);
    const source = await LocalGitSource.create(dir);
    const result = await source.readFile("big.ts");
    expect(result).toBeNull();
  });

  it("blameLines() returns correct author date for committed lines", async () => {
    const dir = await makeTempRepo();
    const source = await LocalGitSource.create(dir);
    const blameMap = await source.blameLines("old.ts", [1]);

    const origin = blameMap.get(1);
    expect(origin).not.toBeNull();
    expect(origin?.authoredAt).toContain("2024-01-01");
    expect(origin?.author).toBe("Test User");
  });

  it("blameLines() returns null for uncommitted lines", async () => {
    const dir = await makeTempRepo();
    // Append an uncommitted TODO
    const { appendFile } = await import("node:fs/promises");
    await appendFile(join(dir, "new.ts"), "// TODO: uncommitted\n");

    const source = await LocalGitSource.create(dir);
    // Line 3 is the new uncommitted TODO
    const blameMap = await source.blameLines("new.ts", [1, 3]);

    // Line 1 is committed
    expect(blameMap.get(1)).not.toBeNull();
    // Line 3 is uncommitted
    expect(blameMap.get(3)).toBeNull();
  });

  it("blameLines() returns different dates for different commits", async () => {
    const dir = await makeTempRepo();
    const source = await LocalGitSource.create(dir);

    const oldBlame = await source.blameLines("old.ts", [1]);
    const newBlame = await source.blameLines("new.ts", [1]);

    const oldDate = oldBlame.get(1)?.authoredAt ?? "";
    const newDate = newBlame.get(1)?.authoredAt ?? "";

    expect(oldDate).toContain("2024-01-01");
    expect(newDate).toContain("2025-06-01");
    expect(oldDate).not.toBe(newDate);
  });
});
