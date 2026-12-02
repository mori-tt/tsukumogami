// LocalGitSource — node-only git adapter for the CLI.
// All git calls use execFile with argument arrays; never a shell string.

import { execFile as execFileCb } from "node:child_process";
import { promisify } from "node:util";
import { stat, readFile } from "node:fs/promises";
import { TsukumogamiError } from "@tsukumogami/core";
import type { RepoSource, RepoInfo, Origin } from "@tsukumogami/core";

const execFile = promisify(execFileCb);
const MAX_BUFFER = 64 * 1024 * 1024; // 64 MB
const MAX_FILE_SIZE = 1024 * 1024; // 1 MB
const BINARY_CHECK_SIZE = 8000;

/** Run a git command in the given directory. Throws on non-zero exit. */
async function git(args: string[], cwd: string): Promise<string> {
  const { stdout } = await execFile("git", args, {
    cwd,
    maxBuffer: MAX_BUFFER,
    env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
  });
  return stdout;
}

/** Normalize a remote URL to https:// format. Returns null if not parseable. */
function normalizeRemoteUrl(raw: string): string | null {
  const trimmed = raw.trim();

  // git@github.com:owner/repo.git → https://github.com/owner/repo
  const sshGithub = /^git@github\.com:([^/]+\/[^.]+)(?:\.git)?$/.exec(trimmed);
  if (sshGithub) return `https://github.com/${sshGithub[1]}`;

  // https://github.com/owner/repo.git → https://github.com/owner/repo
  const httpsGithub = /^https?:\/\/github\.com\/(.+?)(?:\.git)?$/.exec(trimmed);
  if (httpsGithub) return `https://github.com/${httpsGithub[1]}`;

  // ssh://git@github.com/owner/repo → https://github.com/owner/repo
  const sshUrl = /^ssh:\/\/git@github\.com\/(.+?)(?:\.git)?$/.exec(trimmed);
  if (sshUrl) return `https://github.com/${sshUrl[1]}`;

  // Generic: strip .git suffix, replace git+ prefix
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    return trimmed.replace(/\.git$/, "");
  }

  return null;
}

export class LocalGitSource implements RepoSource {
  private readonly repoRoot: string;

  private constructor(repoRoot: string) {
    this.repoRoot = repoRoot;
  }

  /** Absolute path of the repository root. */
  get root(): string {
    return this.repoRoot;
  }

  /** `git status --porcelain` output — used by the MCP cache key. */
  async statusPorcelain(): Promise<string> {
    return git(["status", "--porcelain"], this.repoRoot);
  }

  /** Creates a LocalGitSource, resolving the git toplevel of the given path. */
  static async create(pathInRepo: string): Promise<LocalGitSource> {
    try {
      const { stdout } = await execFile(
        "git",
        ["rev-parse", "--show-toplevel"],
        { cwd: pathInRepo, maxBuffer: MAX_BUFFER },
      );
      return new LocalGitSource(stdout.trim());
    } catch {
      throw new TsukumogamiError(
        "NOT_A_GIT_REPO",
        `Not a git repository: ${pathInRepo}`,
      );
    }
  }

  async describe(): Promise<RepoInfo> {
    // HEAD SHA
    const headSha = (await git(["rev-parse", "HEAD"], this.repoRoot)).trim();

    // Remote URL (best-effort)
    let url: string | null = null;
    try {
      const rawUrl = await git(["remote", "get-url", "origin"], this.repoRoot);
      url = normalizeRemoteUrl(rawUrl.trim());
    } catch {
      // No remote or no origin — that's fine
    }

    // Default branch (from remote HEAD symref)
    let defaultBranch: string | null = null;
    try {
      const symref = await git(
        ["symbolic-ref", "--short", "refs/remotes/origin/HEAD"],
        this.repoRoot,
      );
      // "origin/main" → "main"
      defaultBranch = symref.trim().replace(/^origin\//, "");
    } catch {
      // Fall back: check for main or master
      try {
        await git(["rev-parse", "--verify", "refs/heads/main"], this.repoRoot);
        defaultBranch = "main";
      } catch {
        try {
          await git(["rev-parse", "--verify", "refs/heads/master"], this.repoRoot);
          defaultBranch = "master";
        } catch {
          // Neither exists
        }
      }
    }

    // Repo name from URL or directory name
    const name =
      url
        ? url.replace(/^https?:\/\//, "").replace(/^github\.com\//, "")
        : this.repoRoot.split("/").pop() ?? this.repoRoot;

    return { name, url, headSha, defaultBranch };
  }

  async listFiles(): Promise<string[]> {
    const output = await git(["ls-files", "-z"], this.repoRoot);
    return output.split("\0").filter((f) => f.length > 0);
  }

  async readFile(path: string): Promise<string | null> {
    const absPath = `${this.repoRoot}/${path}`;

    try {
      const info = await stat(absPath);
      if (info.size > MAX_FILE_SIZE) return null;
    } catch {
      return null;
    }

    try {
      const buf = await readFile(absPath);

      // Binary check: NUL byte in first 8,000 bytes
      const checkLen = Math.min(buf.length, BINARY_CHECK_SIZE);
      for (let i = 0; i < checkLen; i++) {
        if (buf[i] === 0) return null;
      }

      return buf.toString("utf8");
    } catch {
      return null;
    }
  }

  async blameLines(path: string, lines: number[]): Promise<Map<number, Origin | null>> {
    const result = new Map<number, Origin | null>();
    if (lines.length === 0) return result;

    // Build -L args: -L n,n -L m,m ...
    const lineArgs = lines.flatMap((n) => ["-L", `${n},${n}`]);

    const output = await git(
      ["blame", "--porcelain", ...lineArgs, "--", path],
      this.repoRoot,
    );

    // Parse porcelain blame output
    // Each hunk starts with a line: <sha> <orig-line> <result-line> <count>
    // Then optional header lines (author, author-time, etc.)
    const hunkRe = /^([0-9a-f]{40}) \d+ (\d+)(?: \d+)?$/;
    let currentSha: string | null = null;
    let currentLine: number | null = null;
    let currentAuthor: string | undefined;
    let currentAuthorTime: number | undefined;
    const shaCache = new Map<string, { author?: string; authorTime?: number }>();

    for (const line of output.split("\n")) {
      const hunkMatch = hunkRe.exec(line);
      if (hunkMatch) {
        currentSha = hunkMatch[1] ?? null;
        currentLine = parseInt(hunkMatch[2] ?? "0", 10);
        // Reuse cached header info if we've seen this SHA before
        const cached = currentSha ? shaCache.get(currentSha) : undefined;
        if (cached) {
          currentAuthor = cached.author;
          currentAuthorTime = cached.authorTime;
        } else {
          currentAuthor = undefined;
          currentAuthorTime = undefined;
        }
        continue;
      }

      if (line.startsWith("author ")) {
        currentAuthor = line.slice(7).trim();
        continue;
      }

      if (line.startsWith("author-time ")) {
        currentAuthorTime = parseInt(line.slice(12).trim(), 10);
        continue;
      }

      if (line.startsWith("\t") && currentLine !== null && currentSha !== null) {
        // This is the actual code line — commit info is now complete
        if (currentAuthor !== undefined || currentAuthorTime !== undefined) {
          shaCache.set(currentSha, { author: currentAuthor, authorTime: currentAuthorTime });
        }

        if (lines.includes(currentLine)) {
          // All-zero SHA = uncommitted
          if (/^0{40}$/.test(currentSha)) {
            result.set(currentLine, null);
          } else {
            const authoredAt = currentAuthorTime
              ? new Date(currentAuthorTime * 1000).toISOString()
              : new Date(0).toISOString();
            const origin: Origin = {
              commitSha: currentSha,
              authoredAt,
            };
            if (currentAuthor && currentAuthor !== "Not Committed Yet") {
              origin.author = currentAuthor;
            }
            result.set(currentLine, origin);
          }
        }

        currentSha = null;
        currentLine = null;
        currentAuthor = undefined;
        currentAuthorTime = undefined;
      }
    }

    // Fill in any lines not found with null
    for (const n of lines) {
      if (!result.has(n)) result.set(n, null);
    }

    return result;
  }
}
