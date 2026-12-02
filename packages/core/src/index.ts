// @tsukumogami/core — public API
//
// Type naming policy:
//   - Kind, Stage, CurseLevel, SpeciesId: exported from taxonomy.ts (source of truth)
//   - Origin, RepoInfo: exported from ports.ts (the port types)
//   - Everything else: re-exported without conflict
//
// The zod schema types in report/schema.ts are intentionally not re-exported
// under their generic names to avoid ambiguity; consumers import from
// @tsukumogami/core/schema directly or use the named exports below.

// --- Domain (taxonomy is the source of truth for type enums) ---
export {
  KINDS,
  STAGES,
  SPECIES_IDS,
  CURSE_LEVEL_IDS,
  SPECIES,
  STAGE_INFO,
  CURSE_LEVELS,
  DEFAULT_THRESHOLDS,
  KIND_WEIGHTS,
  KIND_LABELS,
  speciesForKind,
  stagePlainWording,
} from "./domain/taxonomy.js";
export type { Kind, Stage, CurseLevel, SpeciesId, Species, StageInfo, CurseLevelInfo, Thresholds } from "./domain/taxonomy.js";

export { ageInDays, stageForAge, stageIndex, parseThresholds, omen, countEvolvingWithin } from "./domain/stage.js";
export { kindWeight, hauntScore, hauntIndex, curseLevel } from "./domain/score.js";
export { compareYokai, rankYokai } from "./domain/rank.js";
export type { RankableYokai } from "./domain/rank.js";
export { hash64Hex } from "./domain/hash.js";
export { normalizeText, assignIds } from "./domain/identity.js";
export type { DebtDraft } from "./domain/identity.js";
export { diffReports } from "./domain/diff.js";
export type { YokaiRef, DiffInput, DiffResult } from "./domain/diff.js";
export { isScannablePath } from "./domain/paths.js";
export { findMarkers } from "./domain/markers.js";
export type { MarkerHit } from "./domain/markers.js";
export { evaluateDependency } from "./domain/dependencies.js";
export type { DependencyFinding } from "./domain/dependencies.js";
export { roomOf, buildRoomTree } from "./domain/rooms.js";
export { summarize } from "./domain/summary.js";
export type { SummaryInput, Summary } from "./domain/summary.js";
export { buildOfuda } from "./domain/ofuda.js";
export type { Ofuda } from "./domain/ofuda.js";

// --- Report schema (zod) ---
export {
  HauntingReportSchema,
  YokaiSchema,
  RoomNodeSchema,
  DiffSchema,
  KindSchema,
  StageSchema,
  CurseLevelSchema,
  SpeciesIdSchema,
} from "./report/schema.js";
export type {
  Yokai,
  HauntingReport,
  RoomNode,
  Diff,
  Warning,
  ScanOptions as ReportScanOptions,
} from "./report/schema.js";

// --- Scan orchestrator ---
export { scanRepository } from "./scan/scan-repository.js";

// --- Ports ---
export type {
  RepoInfo,
  Origin,
  RepoSource,
  BranchInfo,
  PackageTimeline,
  PackageRegistry,
  ScanOptions,
} from "./ports.js";

// --- Errors ---
export { TsukumogamiError } from "./errors.js";
export type { TsukumogamiErrorCode } from "./errors.js";
