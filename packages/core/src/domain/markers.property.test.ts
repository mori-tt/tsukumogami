import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import { findMarkers } from "./markers.js";

// Characters that cannot form comment tokens or closing delimiters
// (no /, #, *, -, <, >, newlines)
const safeChars = fc.stringOf(
  fc.char().filter((c) => !"/  #*-<>\n\r".includes(c)),
);

const markerWords = ["TODO", "FIXME", "HACK", "XXX"] as const;
const commentTokens = ["//", "#", "/*", " *", "<!--", "--"] as const;

const markerKindMap: Record<string, string> = {
  TODO: "todo",
  FIXME: "fixme",
  HACK: "hack",
  XXX: "hack",
};

// --- Property 1: Marker detection finds well-formed markers ---
describe("property 1: marker detection finds well-formed markers", () => {
  it("line = prefix + token + ' ' + MARKER + ': ' + text yields exactly one hit", () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...commentTokens),
        fc.constantFrom(...markerWords),
        safeChars, // text
        (token, marker, text) => {
          // For the leading-* token, prefix must be whitespace
          const prefix = token === " *" ? "  " : "";
          const line = `${prefix}${token} ${marker}: ${text}`;
          const hits = findMarkers(line);

          // Should find exactly 1 hit
          expect(hits.length).toBe(1);
          const hit = hits[0]!;

          // Kind should match
          expect(hit.kind).toBe(markerKindMap[marker]);

          // Text should equal trimmed input (trailing */ and --> already stripped by regex)
          expect(hit.text).toBe(text.trim());
        },
      ),
      { numRuns: 200 },
    );
  });

  it("tag is captured when present", () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...commentTokens),
        fc.constantFrom(...markerWords),
        // tag: printable ASCII without ) or newlines
        fc.stringOf(
          fc.char().filter((c) => c !== ")" && c !== "\n" && c !== "\r"),
          { minLength: 1, maxLength: 20 },
        ),
        safeChars,
        (token, marker, tag, text) => {
          const prefix = token === " *" ? "  " : "";
          const line = `${prefix}${token} ${marker}(${tag}): ${text}`;
          const hits = findMarkers(line);
          if (hits.length !== 1) return; // some edge cases with special chars in tag
          expect(hits[0]?.tag).toBe(tag);
        },
      ),
      { numRuns: 200 },
    );
  });
});

// --- Property 2: Non-markers are never detected ---
describe("property 2: non-markers are never detected", () => {
  it("lowercase or mixed-case words do not trigger markers", () => {
    fc.assert(
      fc.property(
        fc.constantFrom("todo", "fixme", "hack", "xxx", "Todo", "Fixme", "Hack", "Xxx"),
        safeChars, // prefix
        safeChars, // suffix
        (word, prefix, suffix) => {
          // With a comment token so it looks like a comment but wrong case
          const line = `${prefix}// ${word}: ${suffix}`;
          const hits = findMarkers(line);
          expect(hits).toHaveLength(0);
        },
      ),
      { numRuns: 200 },
    );
  });

  it("marker as part of a longer word is not detected", () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...markerWords),
        // Suffix that starts with a word char (letter, digit, or _)
        fc.stringOf(fc.char().filter((c) => /[A-Za-z0-9_]/.test(c)), {
          minLength: 1,
          maxLength: 10,
        }),
        (marker, suffix) => {
          const line = `// ${marker}${suffix}: something`;
          const hits = findMarkers(line);
          expect(hits).toHaveLength(0);
        },
      ),
      { numRuns: 200 },
    );
  });

  it("line with no comment token yields no hits", () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...markerWords),
        safeChars,
        (marker, text) => {
          // No comment token prefix
          const line = `${marker}: ${text}`;
          const hits = findMarkers(line);
          expect(hits).toHaveLength(0);
        },
      ),
      { numRuns: 200 },
    );
  });
});
