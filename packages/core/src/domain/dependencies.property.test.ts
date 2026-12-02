import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import * as semver from "semver";
import { evaluateDependency } from "./dependencies.js";
import type { PackageTimeline } from "../ports.js";

const NOW = new Date("2026-06-01T00:00:00Z");

const arbVersion = fc
  .tuple(
    fc.integer({ min: 0, max: 12 }),
    fc.integer({ min: 0, max: 30 }),
    fc.integer({ min: 0, max: 15 }),
  )
  .map(([a, b, c]) => `${a}.${b}.${c}`);

// Timelines where `latest` is the highest stable version and every version
// has a publish time ≤ NOW — the precondition under which Property 14's
// "exactly when" holds.
const arbTimeline: fc.Arbitrary<PackageTimeline> = fc
  .uniqueArray(arbVersion, { minLength: 2, maxLength: 12 })
  .chain((versions) => {
    const sorted = [...versions].sort(semver.compare);
    const latest = sorted[sorted.length - 1]!;
    return fc
      .array(
        fc.date({ min: new Date("2015-01-01T00:00:00Z"), max: NOW }),
        { minLength: sorted.length, maxLength: sorted.length },
      )
      .map((dates) => {
        const published: Record<string, string> = {};
        sorted.forEach((v, i) => {
          published[v] = dates[i]!.toISOString();
        });
        return { latest, published };
      });
  });

const arbValidRange: fc.Arbitrary<string> = fc.oneof(
  arbVersion.map((v) => `^${v}`),
  arbVersion.map((v) => `~${v}`),
  arbVersion.map((v) => `>=${v}`),
  arbVersion,
  fc.integer({ min: 0, max: 12 }).map((m) => `${m}.x`),
  fc.integer({ min: 0, max: 12 }).map((m) => `${m}`),
  fc.constant("*"),
  fc.constant(""),
);

const arbInvalidRange = fc.oneof(
  fc.constant("workspace:*"),
  fc.constant("workspace:^"),
  fc.constant("file:../local"),
  fc.constant("latest"),
  arbVersion.map((v) => `npm:other@${v}`),
  arbVersion.map((v) => `git+https://github.com/a/b#${v}`),
  fc.constant("https://example.com/pkg.tgz"),
  fc.constant("garbage!!"),
);

describe("property 14: dependency evaluation matches semver", () => {
  it("invalid ranges always produce null", () => {
    fc.assert(
      fc.property(arbTimeline, arbInvalidRange, (tl, range) => {
        expect(evaluateDependency("pkg", range, tl, NOW)).toBeNull();
      }),
      { numRuns: 200 },
    );
  });

  it("non-null exactly when major(latest) > major(minVersion(range))", () => {
    fc.assert(
      fc.property(
        arbTimeline,
        arbValidRange.filter((r) => semver.validRange(r) !== null),
        (tl, range) => {
          const result = evaluateDependency("pkg", range, tl, NOW);
          const current = semver.minVersion(range)!;
          const expected = semver.major(tl.latest) - semver.major(current);
          if (expected > 0) {
            expect(result).not.toBeNull();
            expect(result!.majorsBehind).toBe(expected);
            expect(result!.current).toBe(current.version);
            expect(result!.latest).toBe(tl.latest);
            // age is non-negative: outdatedSince never after the scan clock
            expect(Date.parse(result!.outdatedSince)).toBeLessThanOrEqual(
              NOW.getTime(),
            );
            // outdatedSince is the first stable version above current's major
            const stable = Object.keys(tl.published)
              .filter((v) => semver.valid(v) && !semver.prerelease(v))
              .sort(semver.compare);
            const nextMajor = stable.find(
              (v) => semver.major(v) > semver.major(current),
            )!;
            expect(result!.outdatedSince).toBe(tl.published[nextMajor]);
          } else {
            expect(result).toBeNull();
          }
        },
      ),
      { numRuns: 200 },
    );
  });
});
