// fast-check arbitraries for HauntingReport and its parts.
// Used by property tests in task 5.

import * as fc from "fast-check";
import type {
  Yokai,
  HauntingReport,
  RoomNode,
  Origin,
} from "../report/schema.js";

// Arbitrary for a valid yokai ID
const arbId = fc
  .tuple(fc.hexaString({ minLength: 12, maxLength: 12 }), fc.option(fc.integer({ min: 2, max: 9 })))
  .map(([base, suffix]) => (suffix === null ? base : `${base}-${suffix}`));

const arbOrigin: fc.Arbitrary<Origin | null> = fc.option(
  fc.record<Origin>({
    commitSha: fc.hexaString({ minLength: 7, maxLength: 40 }),
    authoredAt: fc.date({ min: new Date("2000-01-01"), max: new Date("2026-12-31") }).map((d) =>
      d.toISOString(),
    ),
    author: fc.option(fc.string({ minLength: 1, maxLength: 30 }), { nil: undefined }),
  }),
  { nil: null },
);

export const arbitraryYokai: fc.Arbitrary<Yokai> = fc.record<Yokai>({
  id: arbId,
  kind: fc.constantFrom(
    "todo" as const,
    "fixme" as const,
    "hack" as const,
    "outdated-dependency" as const,
    "stale-branch" as const,
  ),
  species: fc.constantFrom(
    "chochin-obake" as const,
    "kasa-obake" as const,
    "nue" as const,
    "bake-zori" as const,
    "funayurei" as const,
  ),
  stage: fc.constantFrom("wisp" as const, "yokai" as const, "oyokai" as const, "tatarigami" as const),
  ageDays: fc.integer({ min: 0, max: 3000 }),
  score: fc.integer({ min: 0, max: 100 }),
  room: fc.oneof(
    fc.constant(""),
    fc.string({ minLength: 1, maxLength: 20 }).map((s) => s.replace(/[^a-zA-Z0-9/_-]/g, "x")),
  ),
  file: fc.option(
    fc.string({ minLength: 1, maxLength: 40 }).map((s) => s.replace(/[^a-zA-Z0-9/._-]/g, "x")),
    { nil: null },
  ),
  line: fc.option(fc.integer({ min: 1, max: 10000 }), { nil: null }),
  text: fc.string({ minLength: 0, maxLength: 100 }),
  tag: fc.option(fc.string({ minLength: 1, maxLength: 20 }), { nil: undefined }),
  issueRef: fc.option(fc.integer({ min: 1, max: 99999 }), { nil: undefined }),
  origin: arbOrigin,
  context: fc.option(
    fc.record({
      startLine: fc.integer({ min: 1, max: 1000 }),
      lines: fc.array(fc.string({ minLength: 0, maxLength: 120 }), { minLength: 1, maxLength: 7 }),
    }),
    { nil: undefined },
  ),
  dependency: fc.option(
    fc.record({
      name: fc.string({ minLength: 1, maxLength: 30 }),
      current: fc.string({ minLength: 1, maxLength: 20 }),
      latest: fc.string({ minLength: 1, maxLength: 20 }),
      majorsBehind: fc.integer({ min: 0, max: 10 }),
    }),
    { nil: undefined },
  ),
  branch: fc.option(
    fc.record({
      name: fc.string({ minLength: 1, maxLength: 40 }),
      lastCommitAt: fc.date({ min: new Date("2000-01-01"), max: new Date("2026-12-31") }).map((d) =>
        d.toISOString(),
      ),
    }),
    { nil: undefined },
  ),
});

const arbRoomNode = (): fc.Arbitrary<RoomNode> =>
  fc.record<RoomNode>({
    path: fc.oneof(
      fc.constant(""),
      fc.string({ minLength: 1, maxLength: 20 }).map((s) => s.replace(/[^a-zA-Z0-9/_-]/g, "x")),
    ),
    name: fc.string({ minLength: 1, maxLength: 20 }),
    fileCount: fc.integer({ min: 0, max: 100 }),
    yokaiCount: fc.integer({ min: 0, max: 100 }),
    scoreSum: fc.integer({ min: 0, max: 10000 }),
    children: fc.constant([]), // Keep flat for the arbitrary to terminate
  });

export const arbitraryReport: fc.Arbitrary<HauntingReport> = fc.record<HauntingReport>({
  schemaVersion: fc.constant(1 as const),
  tool: fc.record({ name: fc.constant("tsukumogami" as const), version: fc.string({ minLength: 1, maxLength: 10 }) }),
  repo: fc.record({
    name: fc.string({ minLength: 1, maxLength: 40 }),
    url: fc.option(
      fc.string({ minLength: 1, maxLength: 80 }).map((s) => `https://github.com/${s.replace(/[^a-zA-Z0-9/]/g, "x")}`),
      { nil: null },
    ),
    headSha: fc.hexaString({ minLength: 7, maxLength: 40 }),
    defaultBranch: fc.option(fc.constantFrom("main", "master"), { nil: null }),
  }),
  scannedAt: fc.date({ min: new Date("2024-01-01"), max: new Date("2027-01-01") }).map((d) =>
    d.toISOString(),
  ),
  options: fc.record({
    includeDependencies: fc.boolean(),
    anonymized: fc.boolean(),
    thresholds: fc.tuple(
      fc.integer({ min: 1, max: 60 }),
      fc.integer({ min: 1, max: 200 }),
      fc.integer({ min: 1, max: 400 }),
    ).map(([a, b, c]) => [a, a + b, a + b + c] as [number, number, number]),
  }),
  summary: fc.record({
    total: fc.integer({ min: 0, max: 1000 }),
    byStage: fc.record({
      wisp: fc.integer({ min: 0, max: 100 }),
      yokai: fc.integer({ min: 0, max: 100 }),
      oyokai: fc.integer({ min: 0, max: 100 }),
      tatarigami: fc.integer({ min: 0, max: 100 }),
    }),
    byKind: fc.record({
      todo: fc.integer({ min: 0, max: 100 }),
      fixme: fc.integer({ min: 0, max: 100 }),
      hack: fc.integer({ min: 0, max: 100 }),
      "outdated-dependency": fc.integer({ min: 0, max: 100 }),
      "stale-branch": fc.integer({ min: 0, max: 100 }),
    }),
    hauntIndex: fc.integer({ min: 0, max: 100 }),
    curseLevel: fc.constantFrom(
      "peaceful" as const,
      "uneasy" as const,
      "haunted" as const,
      "cursed" as const,
    ),
  }),
  rooms: arbRoomNode(),
  yokai: fc.array(arbitraryYokai, { minLength: 0, maxLength: 20 }),
  truncated: fc.boolean(),
  diff: fc.option(
    fc.record({
      previousScannedAt: fc.date({ min: new Date("2024-01-01"), max: new Date("2027-01-01") }).map((d) =>
        d.toISOString(),
      ),
      previousHauntIndex: fc.integer({ min: 0, max: 100 }),
      purified: fc.array(arbitraryYokai, { minLength: 0, maxLength: 5 }),
      summonedIds: fc.array(fc.hexaString({ minLength: 12, maxLength: 12 }), { minLength: 0, maxLength: 5 }),
      persistedCount: fc.integer({ min: 0, max: 100 }),
    }),
    { nil: null },
  ),
  warnings: fc.array(
    fc.record({
      code: fc.string({ minLength: 1, maxLength: 20 }),
      message: fc.string({ minLength: 1, maxLength: 80 }),
      path: fc.option(fc.string({ minLength: 1, maxLength: 40 }), { nil: undefined }),
    }),
    { minLength: 0, maxLength: 5 },
  ),
});
