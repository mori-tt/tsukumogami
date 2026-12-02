// Pure scoring functions.
// No I/O, no randomness.

import type { Kind, CurseLevel } from "./taxonomy.js";
import { CURSE_LEVELS } from "./taxonomy.js";

/**
 * Returns the weight for a kind.
 * For outdated-dependency: weight = min(3, 1 + 0.5 * majorsBehind).
 * For other kinds: uses the fixed table from the design.
 */
export function kindWeight(kind: Kind, majorsBehind?: number): number {
  switch (kind) {
    case "todo":
      return 1.0;
    case "fixme":
      return 1.3;
    case "hack":
      return 1.5;
    case "stale-branch":
      return 0.8;
    case "outdated-dependency": {
      const mb = majorsBehind ?? 1;
      return Math.min(3, 1 + 0.5 * mb);
    }
  }
}

/**
 * Computes the Haunt Score for a single yokai.
 * Formula: clamp(round(20 × weight × log2(1 + age / 30)), 0, 100)
 */
export function hauntScore(age: number, kind: Kind, majorsBehind?: number): number {
  const weight = kindWeight(kind, majorsBehind);
  const raw = 20 * weight * Math.log2(1 + age / 30);
  return Math.max(0, Math.min(100, Math.round(raw)));
}

/**
 * Computes the Haunt Index: rounded mean of the top 20 haunt scores.
 * Returns 0 for an empty list.
 */
export function hauntIndex(scores: number[]): number {
  if (scores.length === 0) return 0;
  const sorted = [...scores].sort((a, b) => b - a);
  const top = sorted.slice(0, 20);
  return Math.round(top.reduce((sum, s) => sum + s, 0) / top.length);
}

/**
 * Maps a Haunt Index (0–100) to a Curse Level.
 * peaceful < 15, uneasy 15–34, haunted 35–59, cursed 60–100.
 */
export function curseLevel(index: number): CurseLevel {
  // Iterate in reverse (highest lower bound first)
  for (let i = CURSE_LEVELS.length - 1; i >= 0; i--) {
    const level = CURSE_LEVELS[i];
    if (level !== undefined && index >= level.lowerBound) {
      return level.id;
    }
  }
  return "peaceful";
}
