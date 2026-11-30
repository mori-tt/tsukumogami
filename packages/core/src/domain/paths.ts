// Pure path filtering for the scanner.
// Size and binary checks are done by the adapter; only path-based rules live here.

const SKIP_DIRS = new Set([
  "node_modules",
  "vendor",
  "dist",
  "build",
  "out",
  ".next",
  "coverage",
  ".git",
]);

const SKIP_LOCKFILES = new Set([
  "package-lock.json",
  "pnpm-lock.yaml",
  "yarn.lock",
  "bun.lockb",
]);

/**
 * Returns true if the file at `path` (repo-relative POSIX) should be scanned.
 * Requirements 1.6 (path-based part).
 */
export function isScannablePath(path: string): boolean {
  const parts = path.split("/");

  // Skip any path under a known skip directory
  for (const part of parts.slice(0, -1)) {
    if (SKIP_DIRS.has(part)) return false;
  }

  const filename = parts[parts.length - 1];
  if (!filename) return false;

  // Skip lockfiles
  if (SKIP_LOCKFILES.has(filename)) return false;

  // Skip *.min.* files (e.g. app.min.js, bundle.min.css)
  if (/\.min\./.test(filename)) return false;

  return true;
}
