// Pure evaluation of npm dependency staleness.
// Requirements: 3.2, 3.3, 3.4 — algorithm in design.md § Dependency evaluation.

import * as semver from "semver";
import type { PackageTimeline } from "../ports.js";

export interface DependencyFinding {
  name: string;
  /** Minimum version satisfying the declared range. */
  current: string;
  /** Registry dist-tags.latest. */
  latest: string;
  /** major(latest) - major(current); ≥ 1 for every finding. */
  majorsBehind: number;
  /** ISO publish time of the first stable version above the current major. */
  outdatedSince: string;
}

/**
 * Evaluates one declared dependency against registry data.
 * Returns a finding when the minimum satisfiable version is ≥ 1 major behind
 * the latest dist-tag; otherwise null.
 *
 * Skips (returns null): invalid ranges (workspace:*, git:, file:, URLs),
 * ranges without a minimum version, invalid/missing latest tags, and entries
 * where no stable published version sits above the current major.
 *
 * Known limitation (P0): `0.x` minor bumps are not treated as breaking —
 * only a major-version gap produces a finding.
 */
export function evaluateDependency(
  name: string,
  range: string,
  timeline: PackageTimeline,
  now: Date,
): DependencyFinding | null {
  if (!semver.validRange(range)) return null;

  const current = semver.minVersion(range);
  if (current === null) return null;

  const latest = timeline.latest;
  if (!semver.valid(latest)) return null;

  const majorsBehind = semver.major(latest) - semver.major(current);
  if (majorsBehind <= 0) return null;

  const stable = Object.keys(timeline.published)
    .filter((v) => semver.valid(v) !== null && semver.prerelease(v) === null)
    .sort(semver.compare);

  const nextMajor = stable.find((v) => semver.major(v) > semver.major(current));
  if (nextMajor === undefined) return null;

  const publishedAt = timeline.published[nextMajor];
  if (publishedAt === undefined) return null;
  // Reject unparseable publish times so age computation stays honest.
  if (Number.isNaN(Date.parse(publishedAt))) return null;
  if (Date.parse(publishedAt) > now.getTime()) return null;

  return {
    name,
    current: current.version,
    latest,
    majorsBehind,
    outdatedSince: publishedAt,
  };
}
