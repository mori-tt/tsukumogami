// HauntingReport zod schema — the single contract between CLI, MCP, and web.
// Bump schemaVersion on any breaking change.

import { z } from "zod";

// --- Primitive enums ---

export const KindSchema = z.enum([
  "todo",
  "fixme",
  "hack",
  "outdated-dependency",
  "stale-branch",
]);

export const StageSchema = z.enum(["wisp", "yokai", "oyokai", "tatarigami"]);

export const CurseLevelSchema = z.enum(["peaceful", "uneasy", "haunted", "cursed"]);

export const SpeciesIdSchema = z.enum([
  "chochin-obake",
  "kasa-obake",
  "nue",
  "bake-zori",
  "funayurei",
]);

// --- Sub-schemas ---

export const OriginSchema = z.object({
  commitSha: z.string(),
  authoredAt: z.string(), // ISO 8601
  author: z.string().optional(), // omitted when anonymized
});

export const ContextSchema = z.object({
  startLine: z.number().int().positive(),
  lines: z.array(z.string()),
});

export const DependencyInfoSchema = z.object({
  name: z.string(),
  current: z.string(),
  latest: z.string(),
  majorsBehind: z.number().int().nonnegative(),
});

export const BranchInfoSchema = z.object({
  name: z.string(),
  lastCommitAt: z.string(), // ISO 8601
});

export const YokaiSchema = z.object({
  id: z.string().regex(/^[0-9a-f]{12}(-\d+)?$/),
  kind: KindSchema,
  species: SpeciesIdSchema,
  stage: StageSchema,
  ageDays: z.number().int().nonnegative(),
  score: z.number().int().min(0).max(100),
  room: z.string(),
  file: z.string().nullable(),
  line: z.number().int().positive().nullable(),
  text: z.string(),
  tag: z.string().optional(),
  issueRef: z.number().int().positive().optional(),
  origin: OriginSchema.nullable(),
  context: ContextSchema.optional(),
  dependency: DependencyInfoSchema.optional(),
  branch: BranchInfoSchema.optional(),
});

export const RepoInfoSchema = z.object({
  name: z.string(),
  url: z.string().nullable(),
  headSha: z.string(),
  defaultBranch: z.string().nullable(),
});

export const RoomNodeSchema: z.ZodType<RoomNode> = z.lazy(() =>
  z.object({
    path: z.string(),
    name: z.string(),
    fileCount: z.number().int().nonnegative(),
    yokaiCount: z.number().int().nonnegative(),
    scoreSum: z.number().int().nonnegative(),
    children: z.array(RoomNodeSchema),
  }),
);

export const DiffSchema = z.object({
  previousScannedAt: z.string(),
  previousHauntIndex: z.number().int().min(0).max(100),
  purified: z.array(YokaiSchema),
  summonedIds: z.array(z.string()),
  persistedCount: z.number().int().nonnegative(),
});

export const WarningSchema = z.object({
  code: z.string(),
  message: z.string(),
  path: z.string().optional(),
});

export const ScanOptionsSchema = z.object({
  includeDependencies: z.boolean(),
  anonymized: z.boolean(),
  thresholds: z.tuple([
    z.number().int().positive(),
    z.number().int().positive(),
    z.number().int().positive(),
  ]),
});

export const HauntingReportSchema = z.object({
  schemaVersion: z.literal(1),
  tool: z.object({
    name: z.literal("tsukumogami"),
    version: z.string(),
  }),
  repo: RepoInfoSchema,
  scannedAt: z.string(),
  options: ScanOptionsSchema,
  summary: z.object({
    total: z.number().int().nonnegative(),
    byStage: z.object({
      wisp: z.number().int().nonnegative(),
      yokai: z.number().int().nonnegative(),
      oyokai: z.number().int().nonnegative(),
      tatarigami: z.number().int().nonnegative(),
    }),
    byKind: z.object({
      todo: z.number().int().nonnegative(),
      fixme: z.number().int().nonnegative(),
      hack: z.number().int().nonnegative(),
      "outdated-dependency": z.number().int().nonnegative(),
      "stale-branch": z.number().int().nonnegative(),
    }),
    hauntIndex: z.number().int().min(0).max(100),
    curseLevel: CurseLevelSchema,
  }),
  rooms: RoomNodeSchema,
  yokai: z.array(YokaiSchema),
  truncated: z.boolean(),
  diff: DiffSchema.nullable(),
  warnings: z.array(WarningSchema),
});

// --- Inferred TypeScript types ---

export type Kind = z.infer<typeof KindSchema>;
export type Stage = z.infer<typeof StageSchema>;
export type CurseLevel = z.infer<typeof CurseLevelSchema>;
export type SpeciesId = z.infer<typeof SpeciesIdSchema>;
export type Origin = z.infer<typeof OriginSchema>;
export type Yokai = z.infer<typeof YokaiSchema>;
export type RepoInfo = z.infer<typeof RepoInfoSchema>;
export interface RoomNode {
  path: string;
  name: string;
  fileCount: number;
  yokaiCount: number;
  scoreSum: number;
  children: RoomNode[];
}
export type Diff = z.infer<typeof DiffSchema>;
export type Warning = z.infer<typeof WarningSchema>;
export type ScanOptions = z.infer<typeof ScanOptionsSchema>;
export type HauntingReport = z.infer<typeof HauntingReportSchema>;
