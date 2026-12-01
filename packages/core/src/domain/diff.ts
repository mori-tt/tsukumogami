// Pure diff between two yokai lists.
// Requirement 6.3, 6.5

export interface YokaiRef {
  id: string;
}

export interface DiffInput<T extends YokaiRef> {
  yokai: T[];
  scannedAt: string;
  hauntIndex: number;
}

export interface DiffResult<T extends YokaiRef> {
  previousScannedAt: string;
  previousHauntIndex: number;
  purified: T[];
  summonedIds: string[];
  persistedCount: number;
}

/**
 * Computes the diff between a previous report and the current yokai list.
 *
 * - purified: in prev, not in curr (full objects from prev)
 * - summoned: in curr, not in prev (IDs only)
 * - persisted: in both prev and curr
 *
 * Property 10: purified ∪ persisted = prev, summoned ∪ persisted = curr.
 */
export function diffReports<T extends YokaiRef>(
  prev: DiffInput<T>,
  currYokai: YokaiRef[],
): DiffResult<T> {
  const prevIds = new Set(prev.yokai.map((y) => y.id));
  const currIds = new Set(currYokai.map((y) => y.id));

  const purified = prev.yokai.filter((y) => !currIds.has(y.id));
  const summonedIds = currYokai.filter((y) => !prevIds.has(y.id)).map((y) => y.id);
  const persistedCount = prev.yokai.filter((y) => currIds.has(y.id)).length;

  return {
    previousScannedAt: prev.scannedAt,
    previousHauntIndex: prev.hauntIndex,
    purified,
    summonedIds,
    persistedCount,
  };
}
