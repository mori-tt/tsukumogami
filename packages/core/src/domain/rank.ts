// Deterministic ranking of yokai: score desc → age desc → id asc.

export interface RankableYokai {
  readonly id: string;
  readonly score: number;
  readonly ageDays: number;
}

/** Comparator for two yokai. Returns negative if a should come first. */
export function compareYokai(a: RankableYokai, b: RankableYokai): number {
  if (b.score !== a.score) return b.score - a.score;
  if (b.ageDays !== a.ageDays) return b.ageDays - a.ageDays;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/** Returns a new array sorted by compareYokai. */
export function rankYokai<T extends RankableYokai>(list: T[]): T[] {
  return [...list].sort(compareYokai);
}
