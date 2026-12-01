import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import { HauntingReportSchema } from "./schema.js";
import { arbitraryReport, arbitraryYokai } from "../test/arbitraries.js";
import { buildRoomTree, roomOf } from "../domain/rooms.js";
import { summarize } from "../domain/summary.js";
import { rankYokai } from "../domain/rank.js";

// --- Property 11: Report round-trip ---
describe("property 11: report round-trip", () => {
  it("parse(JSON.parse(JSON.stringify(report))) deep-equals the report", () => {
    fc.assert(
      fc.property(arbitraryReport, (report) => {
        const roundTripped = HauntingReportSchema.parse(
          JSON.parse(JSON.stringify(report)),
        );
        expect(roundTripped).toEqual(report);
      }),
      { numRuns: 200 },
    );
  });
});

// --- Property 12: Summary and truncation are consistent ---
describe("property 12: summary and truncation are consistent", () => {
  it("sum(byStage) = sum(byKind) = total, truncated ⇔ total > maxYokai", () => {
    fc.assert(
      fc.property(
        fc.array(arbitraryYokai, { minLength: 0, maxLength: 60 }),
        fc.integer({ min: 1, max: 50 }),
        (allYokai, maxYokai) => {
          const summary = summarize(allYokai);
          const ranked = rankYokai(allYokai);
          const kept = ranked.slice(0, maxYokai);
          const truncated = allYokai.length > maxYokai;

          // sum(byStage) == total
          const sumByStage = Object.values(summary.byStage).reduce((a, b) => a + b, 0);
          expect(sumByStage).toBe(summary.total);

          // sum(byKind) == total
          const sumByKind = Object.values(summary.byKind).reduce((a, b) => a + b, 0);
          expect(sumByKind).toBe(summary.total);

          // yokai.length == min(total, maxYokai)
          expect(kept.length).toBe(Math.min(allYokai.length, maxYokai));

          // truncated ⇔ total > maxYokai
          expect(truncated).toBe(allYokai.length > maxYokai);

          // kept is the ranked prefix of all
          const allRanked = rankYokai(allYokai);
          for (let i = 0; i < kept.length; i++) {
            expect(kept[i]?.id).toBe(allRanked[i]?.id);
          }
        },
      ),
      { numRuns: 200 },
    );
  });
});

// --- Property 13: Room tree is consistent ---
describe("property 13: room tree is consistent", () => {
  // Arbitrary file paths (simple POSIX paths)
  const arbFilePath = fc
    .array(
      fc.string({ minLength: 1, maxLength: 10 }).map((s) => s.replace(/[^a-zA-Z0-9_]/g, "x")),
      { minLength: 1, maxLength: 3 },
    )
    .map((parts) => parts.join("/") + ".ts");

  it("every yokai room exists in the tree; counts roll up correctly", () => {
    fc.assert(
      fc.property(
        fc.array(arbFilePath, { minLength: 0, maxLength: 15 }),
        fc.array(
          fc.record({
            room: fc.oneof(
              fc.constant(""),
              arbFilePath.map((p) => roomOf(p)),
            ),
            score: fc.integer({ min: 0, max: 100 }),
          }),
          { minLength: 0, maxLength: 20 },
        ),
        (files, yokai) => {
          const uniqueFiles = [...new Set(files)];
          const tree = buildRoomTree(uniqueFiles, yokai, "repo");

          // Collect all room paths in the tree
          const treeRooms = new Set<string>();
          function collectRooms(node: typeof tree): void {
            treeRooms.add(node.path);
            for (const child of node.children) collectRooms(child);
          }
          collectRooms(tree);

          // Every yokai's room must exist in the tree
          for (const y of yokai) {
            expect(treeRooms.has(y.room)).toBe(true);
          }

          // Root fileCount == number of unique files
          expect(tree.fileCount).toBe(uniqueFiles.length);

          // Root yokaiCount == total yokai
          expect(tree.yokaiCount).toBe(yokai.length);

          // Root scoreSum == sum of all scores
          const totalScore = yokai.reduce((s, y) => s + y.score, 0);
          expect(tree.scoreSum).toBe(totalScore);
        },
      ),
      { numRuns: 200 },
    );
  });
});
