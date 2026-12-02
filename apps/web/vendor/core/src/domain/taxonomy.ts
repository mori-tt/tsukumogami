// Single source of truth for kinds, species, stages, thresholds, weights, curse levels, and lore text.
// All UI and docs must read from this module; never hard-code species names or thresholds elsewhere.

export const KINDS = ["todo", "fixme", "hack", "outdated-dependency", "stale-branch"] as const;
export type Kind = (typeof KINDS)[number];

export const STAGES = ["wisp", "yokai", "oyokai", "tatarigami"] as const;
export type Stage = (typeof STAGES)[number];

export const SPECIES_IDS = [
  "chochin-obake",
  "kasa-obake",
  "nue",
  "bake-zori",
  "funayurei",
] as const;
export type SpeciesId = (typeof SPECIES_IDS)[number];

export const CURSE_LEVEL_IDS = ["peaceful", "uneasy", "haunted", "cursed"] as const;
export type CurseLevel = (typeof CURSE_LEVEL_IDS)[number];

export interface Species {
  readonly id: SpeciesId;
  readonly kind: Kind;
  readonly romaji: string;
  readonly kanji: string;
  readonly lore: string;
}

export const SPECIES: readonly Species[] = [
  {
    id: "chochin-obake",
    kind: "todo",
    romaji: "Chōchin-obake",
    kanji: "提灯お化け",
    lore: "A paper lantern someone promised to light \"later\". Its mouth split open from waiting.",
  },
  {
    id: "kasa-obake",
    kind: "fixme",
    romaji: "Kasa-obake",
    kanji: "唐傘お化け",
    lore: "A broken umbrella left by the door. It hops on one leg, pretending it still works.",
  },
  {
    id: "nue",
    kind: "hack",
    romaji: "Nue",
    kanji: "鵺",
    lore: "A chimera stitched together from whatever was at hand. Nobody remembers what it was meant to be.",
  },
  {
    id: "bake-zori",
    kind: "outdated-dependency",
    romaji: "Bake-zōri",
    kanji: "化け草履",
    lore: "Old straw sandals nobody replaced. They have started walking on their own.",
  },
  {
    id: "funayurei",
    kind: "stale-branch",
    romaji: "Funayūrei",
    kanji: "船幽霊",
    lore: "The ghost crew of a voyage that never returned to port.",
  },
] as const;

export interface StageInfo {
  readonly id: Stage;
  readonly kanji: string;
  readonly label: string;
  /** plain wording is generated dynamically from thresholds; this is the default */
  readonly plainDefault: string;
  readonly lore: string;
}

export const STAGE_INFO: readonly StageInfo[] = [
  {
    id: "wisp",
    kanji: "人魂",
    label: "Wisp",
    plainDefault: "younger than 30 days",
    lore: "A fresh soul-flame. Harmless — for now.",
  },
  {
    id: "yokai",
    kanji: "妖怪",
    label: "Yōkai",
    plainDefault: "30–179 days old",
    lore: "It has taken shape.",
  },
  {
    id: "oyokai",
    kanji: "大妖怪",
    label: "Ō-yōkai",
    plainDefault: "180–364 days old",
    lore: "It has grown strong, and it is watching.",
  },
  {
    id: "tatarigami",
    kanji: "祟り神",
    label: "Tatarigami",
    plainDefault: "1 year or older",
    lore: "Neglected long enough, any spirit becomes a curse god.",
  },
] as const;

export interface CurseLevelInfo {
  readonly id: CurseLevel;
  readonly kanji: string;
  readonly label: string;
  readonly lowerBound: number;
  readonly line: string;
}

export const CURSE_LEVELS: readonly CurseLevelInfo[] = [
  {
    id: "peaceful",
    kanji: "平穏",
    label: "Peaceful",
    lowerBound: 0,
    line: "The house sleeps quietly.",
  },
  {
    id: "uneasy",
    kanji: "不穏",
    label: "Uneasy",
    lowerBound: 15,
    line: "Something creaks at night.",
  },
  {
    id: "haunted",
    kanji: "怪異",
    label: "Haunted",
    lowerBound: 35,
    line: "The halls are no longer empty.",
  },
  {
    id: "cursed",
    kanji: "祟り",
    label: "Cursed",
    lowerBound: 60,
    line: "This house is cursed. Call the exorcist.",
  },
] as const;

/** Default age thresholds in days: [wisp→yokai, yokai→oyokai, oyokai→tatarigami] */
export const DEFAULT_THRESHOLDS = [30, 180, 365] as const;
export type Thresholds = readonly [number, number, number];

export const KIND_WEIGHTS: Record<Kind, number> = {
  todo: 1.0,
  fixme: 1.3,
  hack: 1.5,
  "outdated-dependency": 0, // variable; computed from majorsBehind
  "stale-branch": 0.8,
};

export const KIND_LABELS: Record<Kind, string> = {
  todo: "TODO",
  fixme: "FIXME",
  hack: "HACK",
  "outdated-dependency": "Outdated dependency",
  "stale-branch": "Stale branch",
};

/** Returns the Species for a given Kind. */
export function speciesForKind(kind: Kind): Species {
  const found = SPECIES.find((s) => s.kind === kind);
  if (!found) {
    throw new Error(`No species for kind: ${kind}`);
  }
  return found;
}

/** Returns plain wording for a stage given the active thresholds. */
export function stagePlainWording(stage: Stage, thresholds: Thresholds): string {
  const [t1, t2, t3] = thresholds;
  switch (stage) {
    case "wisp":
      return `younger than ${t1} days`;
    case "yokai":
      return `${t1}–${t2 - 1} days old`;
    case "oyokai":
      return `${t2}–${t3 - 1} days old`;
    case "tatarigami":
      return `${t3} days or older`;
  }
}
