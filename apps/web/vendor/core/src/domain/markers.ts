// Pure marker detection for a single file's content.
// Implements the algorithm from design.md § Marker detection.

import type { Kind } from "./taxonomy.js";

export interface MarkerHit {
  line: number; // 1-based
  kind: Kind;
  text: string;
  tag?: string;
  issueRef?: number;
}

/** Map marker words to Kinds. XXX maps to hack. */
function kindOf(marker: string): Kind {
  switch (marker) {
    case "TODO":
      return "todo";
    case "FIXME":
      return "fixme";
    case "HACK":
    case "XXX":
      return "hack";
    default:
      throw new Error(`Unknown marker: ${marker}`);
  }
}

/**
 * Comment token regex. Finds every comment-token position in a line.
 * We iterate over all matches so that code like `const u = "http://x"; // TODO: y`
 * is handled correctly.
 */
const COMMENT_TOKEN_RE =
  /(?:\/\/+|#+|\/\*+|(?:^|\s)\*+|<!--|--)\s*/g;

/**
 * Marker regex applied to the text *after* the comment token.
 * - Must be uppercase and word-bounded on the right side.
 * - Optional parenthesized tag.
 * - Optional colon.
 * - Trailing `* /` or `-->` is stripped.
 */
const MARKER_RE =
  /^(TODO|FIXME|HACK|XXX)(?![A-Za-z0-9_])\s*(?:\(([^)]*)\))?\s*:?\s*(.*?)\s*(?:\*\/|-->)?\s*$/;

/**
 * Scans a file's text content and returns all marker hits.
 * At most one hit per line (the first comment-token occurrence that matches).
 */
export function findMarkers(content: string): MarkerHit[] {
  const hits: MarkerHit[] = [];
  const lines = content.split("\n");

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? "";
    let found = false;

    // Reset lastIndex before iterating
    COMMENT_TOKEN_RE.lastIndex = 0;

    let match: RegExpExecArray | null;
    while (!found && (match = COMMENT_TOKEN_RE.exec(line)) !== null) {
      const afterToken = line.slice(match.index + match[0].length);
      const markerMatch = MARKER_RE.exec(afterToken);
      if (!markerMatch) continue;

      const [, markerWord, tag, rawText] = markerMatch;
      if (!markerWord) continue;

      const text = (rawText ?? "").trim();
      const kind = kindOf(markerWord);

      const hit: MarkerHit = {
        line: i + 1,
        kind,
        text,
      };

      if (tag !== undefined && tag !== "") {
        hit.tag = tag;
        // issueRef: tag matches ^#(\d+)$
        const issueMatch = /^#(\d+)$/.exec(tag);
        if (issueMatch) {
          hit.issueRef = parseInt(issueMatch[1] ?? "0", 10);
        }
      }

      hits.push(hit);
      found = true;
    }
  }

  return hits;
}
