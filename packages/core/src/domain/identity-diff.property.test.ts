import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import { findMarkers } from "./markers.js";
import { assignIds, normalizeText } from "./identity.js";
import { diffReports } from "./diff.js";
import type { DebtDraft } from "./identity.js";

// Arbitrary for a file content line (no newlines)
const arbLine = fc.stringOf(
  fc.char().filter((c) => c !== "\n" && c !== "\r"),
  { minLength: 0, maxLength: 80 },
);

// Arbitrary for a list of non-marker lines (safe to insert/delete)
const arbNonMarkerLine = arbLine.filter((line) => {
  const hits = findMarkers(line);
  return hits.length === 0;
});

// --- Property 8: IDs survive unrelated edits ---
describe("property 8: IDs survive unrelated edits", () => {
  it("inserting non-marker lines does not change the IDs of existing markers", () => {
    // Build a file with known markers, then insert random non-marker lines
    const markerLines = [
      "// TODO: first marker",
      "// FIXME: second marker",
      "// HACK: third",
    ];

    fc.assert(
      fc.property(
        fc.array(arbNonMarkerLine, { minLength: 0, maxLength: 10 }),
        fc.integer({ min: 0, max: 3 }), // insertion position
        (extraLines, insertAt) => {
          const baseLines = [...markerLines];
          const withInsertions = [
            ...baseLines.slice(0, insertAt),
            ...extraLines,
            ...baseLines.slice(insertAt),
          ];

          const baseContent = baseLines.join("\n");
          const modifiedContent = withInsertions.join("\n");

          const baseHits = findMarkers(baseContent);
          const modifiedHits = findMarkers(modifiedContent);

          const baseDrafts: DebtDraft[] = baseHits.map((h) => ({
            kind: h.kind,
            file: "test.ts",
            text: h.text,
          }));
          const modifiedDrafts: DebtDraft[] = modifiedHits.map((h) => ({
            kind: h.kind,
            file: "test.ts",
            text: h.text,
          }));

          const baseIds = new Set(assignIds(baseDrafts));
          const modifiedIds = new Set(assignIds(modifiedDrafts));

          // All base IDs should still be present after insertion
          for (const id of baseIds) {
            expect(modifiedIds.has(id)).toBe(true);
          }
        },
      ),
      { numRuns: 200 },
    );
  });
});

// --- Property 9: IDs are unique ---
describe("property 9: IDs are unique", () => {
  const arbDraft: fc.Arbitrary<DebtDraft> = fc.record({
    kind: fc.constantFrom("todo" as const, "fixme" as const, "hack" as const),
    file: fc.oneof(fc.constant(null), fc.string({ minLength: 1, maxLength: 20 })),
    text: fc.string({ minLength: 0, maxLength: 50 }),
  });

  it("assignIds returns pairwise distinct IDs matching /^[0-9a-f]{12}(-\\d+)?$/", () => {
    fc.assert(
      fc.property(fc.array(arbDraft, { minLength: 0, maxLength: 50 }), (drafts) => {
        const ids = assignIds(drafts);
        expect(ids.length).toBe(drafts.length);

        // All unique
        expect(new Set(ids).size).toBe(ids.length);

        // All match the pattern
        for (const id of ids) {
          expect(id).toMatch(/^[0-9a-f]{12}(-\d+)?$/);
        }
      }),
      { numRuns: 200 },
    );
  });
});

// --- Property 10: Diff partitions previous and current ---
describe("property 10: diff partitions previous and current", () => {
  const arbId = fc.hexaString({ minLength: 12, maxLength: 12 });
  const arbUniqueIds = fc
    .array(arbId, { minLength: 0, maxLength: 30 })
    .map((ids) => [...new Set(ids)]);

  it("purified ∪ persisted = prev, summoned ∪ persisted = curr, parts are disjoint", () => {
    fc.assert(
      fc.property(arbUniqueIds, arbUniqueIds, (prevIds, currIds) => {
        const prev = prevIds.map((id) => ({ id }));
        const curr = currIds.map((id) => ({ id }));

        const result = diffReports(
          { yokai: prev, scannedAt: "t", hauntIndex: 50 },
          curr,
        );

        const purifiedIds = new Set(result.purified.map((y) => y.id));
        const summonedIds = new Set(result.summonedIds);
        const prevSet = new Set(prevIds);
        const currSet = new Set(currIds);

        // Persisted = intersection
        const persisted = prevIds.filter((id) => currSet.has(id));
        expect(result.persistedCount).toBe(persisted.length);

        // purified ∪ persisted = prev (by ID set)
        const purifiedUnionPersisted = new Set([...purifiedIds, ...persisted]);
        expect(purifiedUnionPersisted).toEqual(prevSet);

        // summoned ∪ persisted = curr (by ID set)
        const summonedUnionPersisted = new Set([...summonedIds, ...persisted]);
        expect(summonedUnionPersisted).toEqual(currSet);

        // All three sets are pairwise disjoint
        for (const id of purifiedIds) {
          expect(persisted.includes(id)).toBe(false);
          expect(summonedIds.has(id)).toBe(false);
        }
        for (const id of persisted) {
          expect(summonedIds.has(id)).toBe(false);
        }
      }),
      { numRuns: 200 },
    );
  });
});
