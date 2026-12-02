"use client";

/**
 * StageCounts — per-stage counts with kanji + label + a representative sprite,
 * plus the omen line "N yokai will evolve within 30 days".
 * Task 16.1 — Requirements: 4.5, 12.5
 */

import {
  STAGE_INFO,
  STAGES,
  countEvolvingWithin,
} from "@tsukumogami/core";
import type { HauntingReport, Stage, Yokai } from "@tsukumogami/core";
import { YokaiSprite } from "@/components/yokai/YokaiSprite";

/** Minimal Yokai used only to draw a representative sprite for each stage. */
function representativeYokai(stage: Stage): Yokai {
  return {
    id: `stage-${stage}`,
    kind: "todo",
    species: "chochin-obake",
    stage,
    ageDays: 0,
    score: 0,
    room: "",
    file: null,
    line: null,
    text: "",
    origin: null,
  };
}

export function StageCounts({ report }: { report: HauntingReport }) {
  const thresholds = report.options.thresholds;
  const evolving = countEvolvingWithin(
    report.yokai.map((y) => y.ageDays),
    thresholds,
    30,
  );

  return (
    <div>
      <ul className="flex flex-wrap items-stretch gap-3" role="list">
        {STAGES.map((stage) => {
          const info = STAGE_INFO.find((s) => s.id === stage)!;
          const count = report.summary.byStage[stage];
          return (
            <li
              key={stage}
              className="flex items-center gap-2 rounded-md border border-night-2 bg-night-2/40 px-3 py-2"
            >
              <YokaiSprite
                yokai={representativeYokai(stage)}
                size={22}
                onSelect={undefined}
              />
              <div className="leading-tight">
                <span className="font-heading text-base text-washi">
                  {info.kanji} {info.label}
                </span>
                <span className="block font-body text-xs text-washi/60">
                  {count} {count === 1 ? "spirit" : "spirits"}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="font-body text-sm text-lantern mt-2" role="status">
        {evolving > 0
          ? `${evolving} yokai will evolve within 30 days`
          : "No yokai will evolve within 30 days"}
      </p>
    </div>
  );
}
