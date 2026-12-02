/**
 * lib/report.ts — shared report-derived helpers for the web UI.
 * Pure functions only; safe in both server and client components.
 */

import {
  SPECIES,
  STAGE_INFO,
  speciesForKind,
  omen,
  stageIndex,
} from "@tsukumogami/core";
import type {
  Species,
  SpeciesId,
  Stage,
  StageInfo,
  Thresholds,
  Yokai,
} from "@tsukumogami/core";

export function speciesOf(yokai: Yokai): Species {
  return (
    SPECIES.find((s) => s.id === (yokai.species as SpeciesId)) ??
    speciesForKind(yokai.kind)
  );
}

export function stageOf(yokai: Yokai): StageInfo {
  return (
    STAGE_INFO.find((s) => s.id === yokai.stage) ?? {
      id: yokai.stage as Stage,
      kanji: "",
      label: yokai.stage,
      plainDefault: "",
      lore: "",
    }
  );
}

export function locationOf(yokai: Yokai): string {
  if (yokai.file === null) return yokai.text;
  return yokai.line !== null ? `${yokai.file}:${yokai.line}` : yokai.file;
}

export function omenOf(yokai: Yokai, thresholds: Thresholds): number | null {
  return omen(yokai.ageDays, thresholds);
}

/** Plain-words omen: "Becomes a Tatarigami 12 days after this scan" */
export function omenText(yokai: Yokai, thresholds: Thresholds): string {
  const days = omenOf(yokai, thresholds);
  if (days === null) return "Already at the final stage — a Tatarigami.";
  const next = STAGE_INFO[stageIndex(yokai.stage) + 1];
  const unit = days === 1 ? "day" : "days";
  return `Becomes a ${next?.label ?? "stronger spirit"} ${days} ${unit} after this scan.`;
}

/** "src/components/Button.tsx" → "src/components" is already yokai.room; display helper */
export function roomLabel(path: string): string {
  return path === "" ? "(root)" : path;
}

/** True when `room` is `prefix` itself or nested under it. */
export function roomContains(prefix: string, room: string): boolean {
  return room === prefix || room.startsWith(`${prefix}/`);
}

/** https://github.com/{o}/{r} from repo.url, or null when not GitHub. */
export function githubRepoUrl(url: string | null): string | null {
  if (!url) return null;
  const m = /^https?:\/\/github\.com\/([^/]+\/[^/]+?)(?:\.git|\/)*$/i.exec(url);
  return m ? `https://github.com/${m[1]}` : null;
}
