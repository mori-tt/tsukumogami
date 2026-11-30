import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import { ageInDays, stageForAge, stageIndex, omen } from "./stage.js";
import { hauntScore, hauntIndex, curseLevel, kindWeight } from "./score.js";
import { compareYokai, rankYokai } from "./rank.js";
import type { Kind, Stage, Thresholds } from "./taxonomy.js";
import { KINDS, STAGES } from "./taxonomy.js";

// Arbitrary for valid thresholds [t1, t2, t3] where 0 < t1 < t2 < t3
const arbThresholds: fc.Arbitrary<Thresholds> = fc
  .tuple(
    fc.integer({ min: 1, max: 100 }),
    fc.integer({ min: 1, max: 200 }),
    fc.integer({ min: 1, max: 400 }),
  )
  .map(([a, b, c]) => {
    // Make strictly increasing
    const t1 = a;
    const t2 = t1 + b;
    const t3 = t2 + c;
    return [t1, t2, t3] as Thresholds;
  });

const arbAge = fc.integer({ min: 0, max: 3000 });
const arbKind = fc.constantFrom<Kind>(...KINDS);
const arbMajorsBehind = fc.integer({ min: 0, max: 10 });

// --- Property 3: Stage is monotonic in age and respects thresholds ---
describe("property 3: stage is monotonic in age and respects thresholds", () => {
  it("stageIndex(stageForAge(a)) ≤ stageIndex(stageForAge(b)) when a ≤ b", () => {
    fc.assert(
      fc.property(arbThresholds, arbAge, arbAge, (thresholds, a, b) => {
        const lo = Math.min(a, b);
        const hi = Math.max(a, b);
        expect(stageIndex(stageForAge(lo, thresholds))).toBeLessThanOrEqual(
          stageIndex(stageForAge(hi, thresholds)),
        );
      }),
      { numRuns: 200 },
    );
  });

  it("threshold boundary: age t-1 and age t fall into adjacent stages", () => {
    fc.assert(
      fc.property(arbThresholds, (thresholds) => {
        for (const t of thresholds) {
          const below = stageForAge(t - 1, thresholds);
          const atT = stageForAge(t, thresholds);
          expect(stageIndex(atT)).toBe(stageIndex(below) + 1);
        }
      }),
      { numRuns: 200 },
    );
  });
});

// --- Property 4: Age is never negative ---
describe("property 4: age is never negative", () => {
  it("ageInDays returns integer ≥ 0 for any ISO date", () => {
    fc.assert(
      fc.property(
        fc.date({ min: new Date("2000-01-01"), max: new Date("2030-01-01") }),
        fc.date({ min: new Date("2000-01-01"), max: new Date("2030-01-01") }),
        (originDate, nowDate) => {
          const result = ageInDays(originDate.toISOString(), nowDate);
          expect(result).toBeGreaterThanOrEqual(0);
          expect(Number.isInteger(result)).toBe(true);
        },
      ),
      { numRuns: 200 },
    );
  });

  it("ageInDays returns 0 for null origin", () => {
    fc.assert(
      fc.property(
        fc.date({ min: new Date("2000-01-01"), max: new Date("2030-01-01") }),
        (nowDate) => {
          expect(ageInDays(null, nowDate)).toBe(0);
        },
      ),
      { numRuns: 200 },
    );
  });
});

// --- Property 5: Score is bounded and monotonic ---
describe("property 5: score is bounded and monotonic", () => {
  it("score is in [0, 100] for any kind and age", () => {
    fc.assert(
      fc.property(arbKind, arbAge, arbMajorsBehind, (kind, age, mb) => {
        const s = hauntScore(age, kind, mb);
        expect(s).toBeGreaterThanOrEqual(0);
        expect(s).toBeLessThanOrEqual(100);
      }),
      { numRuns: 200 },
    );
  });

  it("hauntScore(age=0) = 0 for all kinds", () => {
    fc.assert(
      fc.property(arbKind, arbMajorsBehind, (kind, mb) => {
        expect(hauntScore(0, kind, mb)).toBe(0);
      }),
      { numRuns: 200 },
    );
  });

  it("score is non-decreasing in age", () => {
    fc.assert(
      fc.property(arbKind, arbAge, arbAge, arbMajorsBehind, (kind, a, b, mb) => {
        const lo = Math.min(a, b);
        const hi = Math.max(a, b);
        expect(hauntScore(lo, kind, mb)).toBeLessThanOrEqual(hauntScore(hi, kind, mb));
      }),
      { numRuns: 200 },
    );
  });

  it("dependency score is non-decreasing in majorsBehind (at equal age)", () => {
    fc.assert(
      fc.property(arbAge, arbMajorsBehind, arbMajorsBehind, (age, m, n) => {
        const lo = Math.min(m, n);
        const hi = Math.max(m, n);
        expect(hauntScore(age, "outdated-dependency", lo)).toBeLessThanOrEqual(
          hauntScore(age, "outdated-dependency", hi),
        );
      }),
      { numRuns: 200 },
    );
  });
});

// --- Property 6: Haunt index and curse level are consistent ---
describe("property 6: haunt index and curse level are consistent", () => {
  const arbScores = fc.array(fc.integer({ min: 0, max: 100 }), { minLength: 0, maxLength: 100 });

  it("hauntIndex is in [0, 100]", () => {
    fc.assert(
      fc.property(arbScores, (scores) => {
        const idx = hauntIndex(scores);
        expect(idx).toBeGreaterThanOrEqual(0);
        expect(idx).toBeLessThanOrEqual(100);
      }),
      { numRuns: 200 },
    );
  });

  it("hauntIndex equals rounded mean of top 20", () => {
    fc.assert(
      fc.property(arbScores, (scores) => {
        const idx = hauntIndex(scores);
        if (scores.length === 0) {
          expect(idx).toBe(0);
          return;
        }
        const sorted = [...scores].sort((a, b) => b - a);
        const top = sorted.slice(0, 20);
        const expected = Math.round(top.reduce((a, b) => a + b, 0) / top.length);
        expect(idx).toBe(expected);
      }),
      { numRuns: 200 },
    );
  });

  it("hauntIndex never exceeds max score", () => {
    fc.assert(
      fc.property(arbScores.filter((s) => s.length > 0), (scores) => {
        const idx = hauntIndex(scores);
        const maxScore = Math.max(...scores);
        expect(idx).toBeLessThanOrEqual(maxScore);
      }),
      { numRuns: 200 },
    );
  });

  it("curseLevel is monotonic in index", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 100 }),
        fc.integer({ min: 0, max: 100 }),
        (a, b) => {
          const curseLevelIndex = (level: ReturnType<typeof curseLevel>) => {
            const order = ["peaceful", "uneasy", "haunted", "cursed"];
            return order.indexOf(level);
          };
          const lo = Math.min(a, b);
          const hi = Math.max(a, b);
          expect(curseLevelIndex(curseLevel(lo))).toBeLessThanOrEqual(
            curseLevelIndex(curseLevel(hi)),
          );
        },
      ),
      { numRuns: 200 },
    );
  });
});

// --- Property 7: Ranking is a deterministic total order ---
describe("property 7: ranking is a deterministic total order", () => {
  const arbYokai = fc.record({
    id: fc.hexaString({ minLength: 12, maxLength: 12 }),
    score: fc.integer({ min: 0, max: 100 }),
    ageDays: fc.integer({ min: 0, max: 3000 }),
  });

  it("rankYokai returns a permutation sorted by compareYokai", () => {
    fc.assert(
      fc.property(fc.array(arbYokai, { minLength: 0, maxLength: 30 }), (list) => {
        // Make IDs unique to match the yokai uniqueness invariant
        const unique = list.map((y, i) => ({ ...y, id: `${y.id.slice(0, 10)}${i.toString(16).padStart(2, "0")}` }));
        const ranked = rankYokai(unique);
        // Same length
        expect(ranked.length).toBe(unique.length);
        // Same elements (permutation)
        expect(new Set(ranked.map((y) => y.id))).toEqual(new Set(unique.map((y) => y.id)));
        // Sorted
        for (let i = 0; i < ranked.length - 1; i++) {
          const a = ranked[i]!;
          const b = ranked[i + 1]!;
          expect(compareYokai(a, b)).toBeLessThanOrEqual(0);
        }
      }),
      { numRuns: 200 },
    );
  });

  it("ranking is stable across shuffles", () => {
    fc.assert(
      fc.property(
        fc.array(arbYokai, { minLength: 1, maxLength: 20 }),
        fc.array(fc.integer({ min: 0, max: 1000 }), { minLength: 20, maxLength: 20 }),
        (list, shuffleSeed) => {
          const unique = list.map((y, i) => ({ ...y, id: `${y.id.slice(0, 10)}${i.toString(16).padStart(2, "0")}` }));
          // Shuffle by sort with seed
          const shuffled = [...unique].sort((_, __) => shuffleSeed[0]! % 3 - 1);
          const r1 = rankYokai(unique).map((y) => y.id);
          const r2 = rankYokai(shuffled).map((y) => y.id);
          expect(r1).toEqual(r2);
        },
      ),
      { numRuns: 200 },
    );
  });
});

// --- Property 16: Omen points exactly at the next evolution ---
describe("property 16: omen points exactly at the next evolution", () => {
  it("omen(a) is null iff stageForAge(a) is tatarigami", () => {
    fc.assert(
      fc.property(arbThresholds, arbAge, (thresholds, age) => {
        const o = omen(age, thresholds);
        const stage = stageForAge(age, thresholds);
        if (o === null) {
          expect(stage).toBe("tatarigami");
        } else {
          expect(stage).not.toBe("tatarigami");
        }
      }),
      { numRuns: 200 },
    );
  });

  it("when omen is d, stageForAge(a+d-1) = stageForAge(a) and stageIndex(a+d) = stageIndex(a)+1", () => {
    fc.assert(
      fc.property(arbThresholds, arbAge, (thresholds, age) => {
        const o = omen(age, thresholds);
        if (o === null) return; // skip tatarigami
        expect(o).toBeGreaterThanOrEqual(1);
        const stageNow = stageForAge(age, thresholds);
        const stageBeforeEvolution = stageForAge(age + o - 1, thresholds);
        const stageAfterEvolution = stageForAge(age + o, thresholds);
        expect(stageBeforeEvolution).toBe(stageNow);
        expect(stageIndex(stageAfterEvolution)).toBe(stageIndex(stageNow) + 1);
      }),
      { numRuns: 200 },
    );
  });
});
