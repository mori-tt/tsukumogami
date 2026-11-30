// Pure functions for age, stage, omen, and threshold parsing.
// No I/O, no Date.now() — `now` is always passed as an argument.

import type { Stage, Thresholds } from "./taxonomy.js";
import { DEFAULT_THRESHOLDS, STAGES } from "./taxonomy.js";

/**
 * Computes age in whole days between an ISO 8601 origin date and `now`.
 * Returns 0 for a null origin (uncommitted line) and never returns a negative value.
 */
export function ageInDays(originIso: string | null, now: Date): number {
  if (originIso === null) return 0;
  const originMs = Date.parse(originIso);
  if (isNaN(originMs)) return 0;
  const diffMs = now.getTime() - originMs;
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

/**
 * Returns the stage for a given age and thresholds.
 * Greater age never yields an earlier stage.
 */
export function stageForAge(age: number, thresholds: Thresholds = DEFAULT_THRESHOLDS): Stage {
  const [t1, t2, t3] = thresholds;
  if (age >= t3) return "tatarigami";
  if (age >= t2) return "oyokai";
  if (age >= t1) return "yokai";
  return "wisp";
}

/** Returns the numeric index of a stage (wisp=0, yokai=1, oyokai=2, tatarigami=3). */
export function stageIndex(stage: Stage): number {
  return STAGES.indexOf(stage);
}

/**
 * Validates and parses a raw thresholds value.
 * Returns the parsed thresholds if valid (3 positive, strictly increasing integers),
 * or null if invalid.
 */
export function parseThresholds(raw: unknown): Thresholds | null {
  if (!Array.isArray(raw) || raw.length !== 3) return null;
  const nums = raw.map((v) => (typeof v === "number" ? v : NaN));
  if (nums.some((n) => isNaN(n) || !Number.isInteger(n) || n <= 0)) return null;
  const [a, b, c] = nums as [number, number, number];
  if (a >= b || b >= c) return null;
  return [a, b, c];
}

/**
 * Returns the number of whole days until the next stage evolution,
 * or null if already at tatarigami (the final stage).
 *
 * Property 16: omen(a) = smallest threshold > a minus a; null at the final stage.
 */
export function omen(age: number, thresholds: Thresholds = DEFAULT_THRESHOLDS): number | null {
  const [t1, t2, t3] = thresholds;
  if (age >= t3) return null;
  if (age >= t2) return t3 - age;
  if (age >= t1) return t2 - age;
  return t1 - age;
}

/**
 * Counts how many ages have an omen ≤ `days`
 * (i.e., will evolve within `days` days).
 */
export function countEvolvingWithin(
  ages: number[],
  thresholds: Thresholds = DEFAULT_THRESHOLDS,
  days: number,
): number {
  return ages.filter((age) => {
    const o = omen(age, thresholds);
    return o !== null && o <= days;
  }).length;
}
