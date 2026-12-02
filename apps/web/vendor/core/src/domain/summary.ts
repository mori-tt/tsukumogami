// Pure summary computation.
// Requirements: 5.2, 5.3, 7.1, 7.3

import type { Kind, Stage, CurseLevel } from "../report/schema.js";
import { hauntIndex, curseLevel } from "./score.js";

export interface SummaryInput {
  kind: Kind;
  stage: Stage;
  score: number;
}

export interface Summary {
  total: number;
  byStage: Record<Stage, number>;
  byKind: Record<Kind, number>;
  hauntIndex: number;
  curseLevel: CurseLevel;
}

/** Computes summary from all detected yokai (before truncation). */
export function summarize(allYokai: SummaryInput[]): Summary {
  const byStage: Record<Stage, number> = {
    wisp: 0,
    yokai: 0,
    oyokai: 0,
    tatarigami: 0,
  };

  const byKind: Record<Kind, number> = {
    todo: 0,
    fixme: 0,
    hack: 0,
    "outdated-dependency": 0,
    "stale-branch": 0,
  };

  for (const y of allYokai) {
    byStage[y.stage]++;
    byKind[y.kind]++;
  }

  const scores = allYokai.map((y) => y.score);
  const index = hauntIndex(scores);
  const level = curseLevel(index);

  return {
    total: allYokai.length,
    byStage,
    byKind,
    hauntIndex: index,
    curseLevel: level,
  };
}
