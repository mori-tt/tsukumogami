# Design Document

## Overview

Tsukumogami is a pnpm monorepo with three parts that share one contract, the `HauntingReport`:

- **`@tsukumogami/core`** — pure domain logic (marker detection, taxonomy, stage, score, identity, diff, rooms, dependency evaluation, ofuda), the zod report schema, the `scanRepository` orchestrator, and fetch-based adapters.
- **`@tsukumogami/cli`** — the `tsukumogami` binary: `scan` (local git repo → `haunting.json`) and `mcp` (stdio MCP server for Kiro and other agents).
- **`@tsukumogami/web`** — Next.js app: landing, haunted mansion, yokai scroll, list view, bestiary, report upload; P1 live scan of public GitHub repos.

Key design decisions:

| Decision | Rationale |
|---|---|
| Local git is the primary scan path | Accurate blame, private repos, no rate limits; it is also what the MCP server needs. |
| Web ships pre-scanned demo reports | Judges get an instant, reliable experience; live scan is a P1 bonus, not a dependency. |
| Ports & adapters around a pure core | The same `scanRepository` runs on local git (CLI/MCP) and on GitHub APIs (P1 web) and is easy to property-test. |
| IDs from content, not line numbers | Yokai survive unrelated edits, so purification diffs are meaningful. |
| Stage from age only; score from age + kind | Stages stay predictable and explainable; the score adds nuance for ranking. |
| Omen (days until the next stage) is derived, not stored | Computed from `ageDays` and `options.thresholds` by one pure core function, so CLI, MCP, and web always agree and the schema stays small. |
| Every spooky effect maps to data | Candles = haunt index, room darkness = summed score, sprite size/shape = stage, ascension = diff. Nothing is decoration only (Costume Contest: "spooky design that enhances function"). |
| Purification is visible inside Kiro, not only on the web | The MCP cache diffs consecutive scans, so the exorcism loop closes in the agent conversation itself. |
| Ship as npm package + Kiro power | One-step adoption for terminal, CI, and Kiro users; also the clearest proof of "would someone actually use this?". |

## Architecture

```mermaid
flowchart LR
  subgraph Adapters
    LG["LocalGitSource (cli)"]
    GH["GitHubSource (core/adapters, P1)"]
    NPM["NpmRegistry (core/adapters)"]
  end
  subgraph Core["@tsukumogami/core"]
    SCAN["scanRepository"]
    DOMAIN["domain/*  (pure)"]
    SCHEMA["report/schema (zod)"]
  end
  LG --> SCAN
  GH --> SCAN
  NPM --> SCAN
  SCAN --> DOMAIN
  SCAN --> REPORT[("HauntingReport / haunting.json")]
  SCHEMA -. validates .- REPORT
  REPORT --> CLI["CLI summary / --format json"]
  REPORT --> MCP["MCP tools"]
  REPORT --> WEB["Web App"]
  MCP --> KIRO["Kiro agent"]
```

### Scan pipeline (`scanRepository`)

```
describe() ─▶ listFiles() ─▶ filter isScannablePath ─▶ readFile (≤16 concurrent)
     │                                                       │
     │                                     findMarkers per file (pure)
     │                                                       │
     │                          blameLines for files with hits (≤8 concurrent)
     │
     ├─▶ package.json files ─▶ parse ─▶ registry timelines (dedupe, ≤8 concurrent, cap 150)
     │                                   └─▶ evaluateDependency (pure)
     │
     └─▶ (P1) listBranches ─▶ stale branch drafts
                                   │
        drafts ─▶ assignIds ─▶ ageInDays / stageForAge / hauntScore ─▶ rankYokai
              ─▶ summary + hauntIndex + curseLevel (all items) ─▶ truncate to 500
              ─▶ buildRoomTree ─▶ diffReports(previous) ─▶ HauntingReport
```

Failures of a single file, blame call, or registry lookup add a warning and the scan continues.

## Components and Interfaces

### Ports (`packages/core/src/ports.ts`)

```ts
export interface RepoInfo {
  name: string;                 // "owner/repo" or directory name
  url: string | null;           // normalized https URL, e.g. https://github.com/owner/repo
  headSha: string;
  defaultBranch: string | null;
}

export interface Origin {
  commitSha: string;
  authoredAt: string;           // ISO 8601
  author?: string;              // omitted when anonymized
}

export interface RepoSource {
  describe(): Promise<RepoInfo>;
  listFiles(): Promise<string[]>;                       // repo-relative POSIX paths
  readFile(path: string): Promise<string | null>;       // null = binary or > 1 MB
  blameLines(path: string, lines: number[]): Promise<Map<number, Origin | null>>; // null = uncommitted
  listBranches?(): Promise<BranchInfo[]>;               // P1
}

export interface BranchInfo { name: string; lastCommitAt: string; mergedIntoDefault: boolean }

export interface PackageTimeline {
  latest: string;                                       // dist-tags.latest
  published: Record<string, string>;                    // version -> ISO publish time
}

export interface PackageRegistry {
  getTimeline(name: string): Promise<PackageTimeline>;  // throws on failure
}

export interface ScanOptions {
  now: Date;
  includeDependencies: boolean;
  anonymize: boolean;
  previous?: unknown;                                   // raw JSON, validated inside
  config?: unknown;                                     // raw .tsukumogami.json, validated inside
  maxYokai?: number;                                    // default 500
}

export function scanRepository(
  source: RepoSource,
  registry: PackageRegistry | null,
  options: ScanOptions,
): Promise<HauntingReport>;
```

### Domain modules (`packages/core/src/domain/`, all pure)

| Module | Exports | Notes |
|---|---|---|
| `taxonomy.ts` | `KINDS`, `STAGES`, `SPECIES`, `DEFAULT_THRESHOLDS`, `KIND_WEIGHTS`, `CURSE_LEVELS`, `speciesForKind(kind)` | Single source of truth incl. romaji, kanji, lore, labels. |
| `paths.ts` | `isScannablePath(path)` | Skip rules from Req 1.6 (path-based part). |
| `markers.ts` | `findMarkers(content): MarkerHit[]` | Line-based regex; see below. |
| `stage.ts` | `ageInDays(originIso \| null, now)`, `stageForAge(age, thresholds)`, `parseThresholds(raw)`, `omen(age, thresholds): number \| null`, `countEvolvingWithin(ages, thresholds, days)` | Age clamped at ≥ 0. `omen` = smallest threshold `> age` minus `age`; `null` at the final stage. |
| `score.ts` | `kindWeight(kind, majorsBehind?)`, `hauntScore(...)`, `hauntIndex(scores)`, `curseLevel(index)` | Formula from Req 5. |
| `rank.ts` | `compareYokai(a, b)`, `rankYokai(list)` | Score desc → age desc → id asc. |
| `hash.ts` | `hash64Hex(input): string` | FNV-1a 64-bit via `BigInt`, 16 hex chars; works in Node and browsers. |
| `identity.ts` | `normalizeText(s)`, `assignIds(drafts)` | ID = first 12 hex of hash of `kind \0 path \0 normalized \0 occurrence`; on collision append `-2`, `-3`… |
| `dependencies.ts` | `evaluateDependency(name, range, timeline, now)` | Returns finding or `null`. |
| `rooms.ts` | `roomOf(path)`, `buildRoomTree(files, yokai)` | Room = dirname; root = `""`. |
| `diff.ts` | `diffReports(prev: { yokai, scannedAt, hauntIndex }, currYokai)` | Set operations on IDs; copies `scannedAt` / `hauntIndex` into `previousScannedAt` / `previousHauntIndex`. |
| `summary.ts` | `summarize(allYokai)` | Counts by stage/kind, index, level. |
| `ofuda.ts` | `buildOfuda(yokai, repo): { title, body }` | Template below. |

#### Taxonomy content (use verbatim in `taxonomy.ts`)

Species:

| id | kind | romaji | kanji | lore |
|---|---|---|---|---|
| `chochin-obake` | `todo` | Chōchin-obake | 提灯お化け | A paper lantern someone promised to light "later". Its mouth split open from waiting. |
| `kasa-obake` | `fixme` | Kasa-obake | 唐傘お化け | A broken umbrella left by the door. It hops on one leg, pretending it still works. |
| `nue` | `hack` | Nue | 鵺 | A chimera stitched together from whatever was at hand. Nobody remembers what it was meant to be. |
| `bake-zori` | `outdated-dependency` | Bake-zōri | 化け草履 | Old straw sandals nobody replaced. They have started walking on their own. |
| `funayurei` | `stale-branch` | Funayūrei | 船幽霊 | The ghost crew of a voyage that never returned to port. |

Stages (plain wording is generated from the active thresholds):

| id | kanji | label | plain (defaults) | lore |
|---|---|---|---|---|
| `wisp` | 人魂 | Wisp | younger than 30 days | A fresh soul-flame. Harmless — for now. |
| `yokai` | 妖怪 | Yōkai | 30–179 days old | It has taken shape. |
| `oyokai` | 大妖怪 | Ō-yōkai | 180–364 days old | It has grown strong, and it is watching. |
| `tatarigami` | 祟り神 | Tatarigami | 1 year or older | Neglected long enough, any spirit becomes a curse god. |

Curse levels:

| id | kanji | label | haunt index | line |
|---|---|---|---|---|
| `peaceful` | 平穏 | Peaceful | 0–14 | The house sleeps quietly. |
| `uneasy` | 不穏 | Uneasy | 15–34 | Something creaks at night. |
| `haunted` | 怪異 | Haunted | 35–59 | The halls are no longer empty. |
| `cursed` | 祟り | Cursed | 60–100 | This house is cursed. Call the exorcist. |

Kind labels: `todo` "TODO", `fixme` "FIXME", `hack` "HACK", `outdated-dependency` "Outdated dependency", `stale-branch` "Stale branch".

#### Marker detection

- Per line, iterate over every comment token occurrence matched by
  `/(?:\/\/+|#+|\/\*+|^\s*\*+|<!--|--)\s*/g` and test the remainder after each one against
  `/^(TODO|FIXME|HACK|XXX)(?![A-Za-z0-9_])\s*(?:\(([^)]*)\))?\s*:?\s*(.*?)\s*(?:\*\/|-->)?\s*$/`.
  The first occurrence that matches wins (at most one hit per line). Iterating all occurrences is required so that `const u = "http://x"; // TODO: y` and `i--; // FIXME` are still detected.
- The marker must be the first word after a comment token. This avoids most matches in prose and string literals while still catching `foo(); // TODO: x`.
- `tag` = content of the parentheses; `issueRef` = number when tag matches `^#(\d+)$`.
- Known limitation (documented in README): markers inside string literals that look like comments (e.g. `"// TODO"`) may be detected.

#### Dependency evaluation

```
if !semver.validRange(range) → null
current = semver.minVersion(range)
stable  = published versions without prerelease, sorted
latest  = timeline.latest
majorsBehind = major(latest) - major(current); if ≤ 0 → null
nextMajor = first v in stable with major(v) > major(current)
age = ageInDays(published[nextMajor], now)
```

Limitation: `0.x` minor bumps are not treated as breaking in P0.

#### Ofuda template

~~~md
# Exorcise {speciesRomaji}: {kindLabel} in {location}

This {kindLabel} has haunted the codebase for {ageDays} days (stage: {stageLabel}).

Original marker:
> {text}

Context ({file}, lines {start}-{end}):
```{lang}
{contextLines}
```

Ritual:
1. Read the surrounding code and decide whether this work is still needed.
2. If it is needed, implement it with tests. If it is obsolete, delete the marker and explain why in the commit message.
3. Keep the change focused on this yokai only.
~~~

For `outdated-dependency` the ritual is: read the release notes / migration guide from `{current}` to `{latest}`, upgrade, fix breaking changes, run the test suite. `{location}` is `file:line`, or `package.json: name` for dependencies. `{lang}` is derived from the file extension.

### CLI (`packages/cli`)

```
tsukumogami scan [path]
  --out <file>          default haunting.json
  --previous <file>     embed diff vs. an earlier report
  --no-deps             skip npm registry lookups
  --anonymize           omit author names
  --format <text|json>  default text
  --fail-on <stage>     exit 3 if any yokai at/above stage (for CI)
  --now <iso>           hidden: override reference time (demo data generation only)

tsukumogami mcp         start the MCP server on stdio
```

Exit codes: `0` ok, `1` unexpected error, `2` invalid input / not a git repo, `3` `--fail-on` triggered.

**`LocalGitSource`** (`src/adapters/local-git.ts`), all through `execFile('git', args, { cwd })`:

| Method | Git command |
|---|---|
| repo root | `git rev-parse --show-toplevel` |
| `describe` | `git rev-parse HEAD`, `git remote get-url origin` (normalize `git@github.com:o/r.git` → `https://github.com/o/r`), `git symbolic-ref --short refs/remotes/origin/HEAD` (fallback `main` / `master` if they exist, else null) |
| `listFiles` | `git ls-files -z` |
| `readFile` | `fs.stat` (> 1 MB → null), read, NUL in first 8,000 bytes → null |
| `blameLines` | `git blame --porcelain -L n,n [-L m,m …] -- <path>`; parse `author`, `author-time`, commit SHA; SHA of all zeros → `null` |
| `listBranches` (P1) | `git for-each-ref --format=%(refname:short)%09%(committerdate:iso-strict) refs/heads refs/remotes`, `git branch -a --merged <default>` |

Text summary example:

```
⛩  Tsukumogami — owner/repo @ a1b2c3d
Curse level: 祟り CURSED (haunt index 64)

  人魂 wisp 12   妖怪 yokai 30   大妖怪 ō-yōkai 9   祟り神 tatarigami 4

Worst yokai:
  1. 祟り神 Nue            src/server/queue.ts:88    HACK: bypass retry for now   (811 days, 97)
  2. 祟り神 Chōchin-obake  src/api/users.ts:41       TODO: paginate               (530 days, 75)
  ...
Report written to haunting.json
```

### MCP server (`packages/cli/src/mcp`)

Built with `@modelcontextprotocol/sdk` (`McpServer` + `StdioServerTransport`). Inputs validated with zod. Each tool returns a short Markdown text block and the JSON payload (as `structuredContent` where supported, otherwise a fenced JSON block).

| Tool | Input | Output |
|---|---|---|
| `tsukumogami_scan` | `{ path?: string, includeDependencies?: boolean = true, refresh?: boolean = false }` | summary + top 10 yokai (id, stage, species, location, age, score, text) |
| `tsukumogami_list` | `{ path?, minStage?: Stage, kind?: Kind, room?: string, limit?: 1..100 = 20 }` | filtered, ranked yokai, each with `omen` |
| `tsukumogami_inspect` | `{ path?, id: string }` | full yokai + `omen` + current file content ±10 lines |
| `tsukumogami_exorcise` | `{ path?, id: string }` | ofuda `{ title, body }` |

`cache.ts`: `Map<repoRoot, { key: string; report: HauntingReport }>` where `key = headSha + ':' + hash64Hex(git status --porcelain)`. Tools other than `scan` trigger a scan if no cached report exists. Unknown ID → tool error: "No yokai with id X. Run tsukumogami_scan with refresh: true — it may already be purified."

When a scan replaces a cached report whose key differs, the server runs `diffReports({ yokai, scannedAt, hauntIndex } of the previous report, current.yokai)` and prepends a purification block to the `tsukumogami_scan` output (also in `structuredContent.sinceLastScan`):

```
✨ 1 yokai purified since the last scan (haunt index 64 → 61):
  - Nue 鵺 · src/server/queue.ts:88 · "HACK: bypass retry for now" (811 days)
1 new yokai summoned.
```

This closes the exorcism loop inside the Kiro conversation (scan → exorcise → fix → scan) without leaving the editor.

Kiro registration (workspace `.kiro/settings/mcp.json`) is described in `docs/kiro-playbook.md`.

### Web App (`apps/web`)

#### Routes

| Route | Rendering | Data |
|---|---|---|
| `/` | static | `public/demo/index.json` |
| `/r/[owner]/[repo]` | static via `generateStaticParams` from the demo index; (P1) client-side live scan when not in the index | `public/demo/{owner}__{repo}.json` |
| `/report` | client | report from `sessionStorage` (set by the upload flow) |
| `/bestiary` | static | `taxonomy.ts` |
| `/api/scan` (P1) | Node runtime route handler, `maxDuration` 60 s | GitHub tarball + GraphQL |

#### Experience design — signature moments

The video and the first 30 seconds of a judge's visit are built around four moments. Each one is a data visualization first and an effect second.

| # | Moment | What the data means | Effect (calm mode) |
|---|---|---|---|
| 1 | **Hyakumonogatari candles** (百物語) | In the Edo ghost-story game, a candle is blown out after each of 100 tales; when the last goes out, a spirit appears. Here, *haunt index = candles extinguished*. | Extinguished candles leave a thin smoke curl; lit ones flicker gently (static). |
| 2 | **The dark mansion** | Room darkness = summed score; sprite size and shape = stage. A warm lantern glow follows the pointer / focused room. | Glow off; rooms fully readable. |
| 3 | **Scroll and seal** | Opening a yokai unrolls its emaki scroll; copying the ofuda stamps a vermilion 封 seal — the fix prompt is "sealed" and ready to hand to an agent. | 150 ms fade; seal appears without motion. |
| 4 | **Ascension and relighting** | Purified yokai rise and fade with paper petals, and the gauge relights candles from `diff.previousHauntIndex` to the current index. | Static "成仏 Purified" badges; gauge drawn in its final state. |

Optional sound (off by default): Web Audio synthesized *rin* bell on seal and purification; no audio files.

#### Components

| Component | Responsibility |
|---|---|
| `ReportView` | Owns view state: `view` (mansion/list/parade), `roomPath`, `selectedId`, list sort. Validates the report with the core schema before rendering. |
| `CandleGauge` | 100 candles in a 10 × 10 grid (one SVG, `aria-hidden`), `hauntIndex` of them extinguished, plus curse level (kanji + English + plain line) and "Haunt index 64 / 100". Wrapper is `role="meter"` with `aria-valuenow/min/max` and `aria-valuetext` "Haunt index 64 of 100, Cursed". With a diff, animates from `previousHauntIndex` to `hauntIndex` once (≤ 1.5 s continuous fade). A compact 1-row variant is used on landing cards. |
| `StageCounts` | Counts per stage (kanji + English + small sprite), plus the omen line "N yokai will evolve within 30 days" from `countEvolvingWithin`. |
| `MansionMap` | `d3-hierarchy` `treemap().tile(treemapSquarify).paddingTop(28).paddingInner(6)` over the current room's subtree, depth 2. Room fill darkness = `scoreSum / maxScoreSum`. |
| `LanternGlow` | `pointer-events: none` overlay on the mansion; `radial-gradient` positioned by CSS variables updated on `pointermove` (throttled with `requestAnimationFrame`) or on room focus. Disabled in calm mode and for `(pointer: coarse)`. Never darkens content. |
| `Room` | Button with name, file count, yokai count; renders up to 12 `YokaiSprite`s and a "+N" badge. |
| `YokaiSprite` | `<button>` wrapping the species SVG; stage → scale, outline, aura; idle animation off in calm mode; `aria-label` per web-design steering. |
| `YokaiScroll` | Dialog panel with unroll animation; details, highlighted context, origin commit link, lore, omen in plain words, `Ofuda`. |
| `Ofuda` | Shows `buildOfuda` output, copy button (Clipboard API) that stamps the 封 `SealStamp` and announces "Sealed. Copied to clipboard." via `aria-live`, GitHub issue link `https://github.com/{o}/{r}/issues/new?title=…&body=…` (body truncated to 6,000 chars). |
| `YokaiList` | Sortable table (score, age, kind, path); rows are buttons opening `YokaiScroll`; filter by room. |
| `PurificationBanner` | When `diff` exists: "N yokai purified since {date}", ascension animation for purified sprites, triggers the `CandleGauge` relight. |
| `FileDrop` | File picker + drag-and-drop → `JSON.parse` → `HauntingReportSchema.safeParse` → error message or `sessionStorage` + navigate to `/report`. |
| `CalmModeProvider` | Context + `useCalmMode()`; init from `localStorage` else `matchMedia('(prefers-reduced-motion: reduce)')`; sets `data-calm` on `<html>` so CSS can disable keyframes. |
| `SoundProvider` (P0-polish, cut first) | Context + `useSound()`; `localStorage` "tsukumogami:sound", default off; lazily creates one `AudioContext` on the first user gesture; `playBell()` = 3 sine partials with exponential decay. |
| `HyakkiYagyo` (P1) | Horizontal parade ordered by `origin.authoredAt`, year markers, auto-scroll unless calm. |

#### Sprite placement (`lib/placement.ts`, pure)

`spritePosition(id, index, rect)`: take `hash64Hex(id)`, split into two 32-bit numbers → `u, v ∈ [0, 1)`; position = `rect.x + pad + u × (rect.w − 2·pad − size)`, same for y, with `pad = 8 px` below the room title. Deterministic, always inside the room rect. Overlap is acceptable.

#### Yokai art

Six original SVGs in `public/yokai/`: `hitodama.svg` (wisp, all kinds), `chochin-obake.svg`, `kasa-obake.svg`, `nue.svg`, `bake-zori.svg`, `funayurei.svg`. Monochrome sumi line art using `currentColor` so stage styling (outline, aura, tint) is applied with CSS. Stage overlays (`shimenawa`, aura ring, eyes-open variant) are separate SVG layers composed in `YokaiSprite`.

Ink look: one shared inline SVG filter `#sumi` (`feTurbulence` baseFrequency ≈ 0.04 + `feDisplacementMap` scale ≈ 2) gives every stroke a slightly bled brush edge; applied via CSS `filter: url(#sumi)` and dropped at sizes below 24 px.

Art review loop: the agent renders `/dev/sprites` (all species × stages at 32 px and 128 px, on `night` and `washi`) and inspects screenshots through a browser-automation MCP server, then revises the SVGs until each silhouette is recognizable at 32 px. Each revision round is recorded in the devlog.

### Live scan (P1, `GitHubSource` in `packages/core/src/adapters/github.ts`)

1. Validate input `^[A-Za-z0-9-]+/[A-Za-z0-9._-]+$` (or parse a GitHub URL).
2. `GET /repos/{o}/{r}` → reject private, missing, or `size` > 50,000 KB; read `default_branch`; resolve head SHA.
3. `GET /repos/{o}/{r}/tarball/{sha}` → gunzip + untar in memory (`tar-stream`), strip the top-level folder, apply `isScannablePath` and the size/binary rules. Nothing is written to disk.
4. Rank files by marker count; blame the top 40 through GraphQL `repository.object(expression: sha).blame(path)`, 5 files per query via aliases.
5. Registry lookups capped at 50 packages. Authors always anonymized.
6. Response header `Cache-Control: public, s-maxage=86400` and the head SHA in the payload; the client caches by SHA in `sessionStorage`.

## Build & Packaging

| Package | How it is consumed |
|---|---|
| `@tsukumogami/core` | Source-only internal package: `"exports": { ".": "./src/index.ts" }`, no build step. Consumers compile it. |
| `@tsukumogami/cli` | Built with `tsup` (ESM, `target: node22`, `noExternal: ['@tsukumogami/core']`, shebang banner) to `dist/index.js`; `bin: { "tsukumogami": "dist/index.js" }`. Dev: `tsx src/index.ts` (`start` script). |
| `@tsukumogami/web` | Next.js with `transpilePackages: ['@tsukumogami/core']`. Vercel project root: `apps/web`. |

### Distribution (P0-late, Requirement 18)

- **npm**: the bundled CLI is published as one package (name decided at publish time: `@tsukumogami/cli` if the npm org can be created, otherwise `tsukumogami-cli`; the unscoped `tsukumogami` is taken). Runtime dependencies that cannot be bundled stay in `dependencies`; `files: ["dist"]`.
- **Kiro power** in `power/` (Agent Plugins format):

```
power/
├── plugin.json      # name "tsukumogami", keywords: tech debt, todo, fixme, hack, yokai, exorcise, haunted
├── mcp.json         # { "mcpServers": { "tsukumogami": { "type": "stdio", "command": "npx", "args": ["-y", "<package>", "mcp"] } } }
└── skills/
    └── exorcise/
        └── SKILL.md # ritual: scan → pick by score/omen → inspect → exorcise → minimal fix + tests → scan refresh → report purification
```

  Installable from the GitHub repository URL; tested locally with "Import power from a folder".
- **CI**: `.github/workflows/curse-gate.yml` builds the CLI and runs `scan . --no-deps --fail-on tatarigami` on every push; the same snippet is documented in the README.

TypeScript: `module: "ESNext"`, `moduleResolution: "Bundler"`, `target: "ES2022"`, extension-less relative imports. Vitest runs TS directly.

## Data Models

Defined once as zod schemas in `packages/core/src/report/schema.ts`; types are `z.infer`.

```ts
type Kind = 'todo' | 'fixme' | 'hack' | 'outdated-dependency' | 'stale-branch';
type Stage = 'wisp' | 'yokai' | 'oyokai' | 'tatarigami';
type CurseLevel = 'peaceful' | 'uneasy' | 'haunted' | 'cursed';
type SpeciesId = 'chochin-obake' | 'kasa-obake' | 'nue' | 'bake-zori' | 'funayurei';

interface Yokai {
  id: string;                         // /^[0-9a-f]{12}(-\d+)?$/
  kind: Kind;
  species: SpeciesId;
  stage: Stage;
  ageDays: number;                    // integer ≥ 0
  score: number;                      // integer 0..100
  room: string;                       // directory, "" = root
  file: string | null;                // null for branches
  line: number | null;                // 1-based
  text: string;                       // marker text, "react 17.0.2 → 19.1.0", or branch name
  tag?: string;
  issueRef?: number;
  origin: Origin | null;
  context?: { startLine: number; lines: string[] };        // ≤ 7 lines
  dependency?: { name: string; current: string; latest: string; majorsBehind: number };
  branch?: { name: string; lastCommitAt: string };
}

interface RoomNode {
  path: string;                       // "" for root
  name: string;                       // last segment, repo name for root
  fileCount: number;                  // scannable files in this subtree
  yokaiCount: number;                 // yokai in this subtree
  scoreSum: number;
  children: RoomNode[];               // sorted by name
}

interface HauntingReport {
  schemaVersion: 1;
  tool: { name: 'tsukumogami'; version: string };
  repo: RepoInfo;
  scannedAt: string;                  // = options.now ISO
  options: { includeDependencies: boolean; anonymized: boolean; thresholds: [number, number, number] };
  summary: {
    total: number;                    // all detected, before truncation
    byStage: Record<Stage, number>;
    byKind: Record<Kind, number>;
    hauntIndex: number;
    curseLevel: CurseLevel;
  };
  rooms: RoomNode;
  yokai: Yokai[];                     // ranked, ≤ 500
  truncated: boolean;
  diff: {
    previousScannedAt: string;
    previousHauntIndex: number;       // integer 0..100
    purified: Yokai[];
    summonedIds: string[];
    persistedCount: number;
  } | null;
  warnings: { code: string; message: string; path?: string }[];
}
```

`.tsukumogami.json` (optional, repo root): `{ "thresholds": [30, 180, 365], "ignore": ["docs/**"] }` — `ignore` globs are P1.

Demo data: `public/demo/index.json` = `[{ owner, repo, curseLevel, hauntIndex, total, scannedAt }]`; each demo report is generated with `--anonymize` and `--previous` (from an older ref) so purification can be shown.

## Correctness Properties

*A property is a characteristic that must hold for all valid inputs. Each property below is implemented as one fast-check test.*

### Property 1: Marker detection finds well-formed markers
*For any* comment token from the supported set, any marker word, any optional code prefix and text drawn from characters that cannot form comment tokens or closing delimiters (no `/`, `#`, `*`, `-`, `<`, `>`, newlines), and any optional tag without `)` (for the leading-`*` token the prefix is whitespace only), the line `prefix + token + " " + MARKER + tag? + ": " + text` yields exactly one hit whose kind is `kindOf(MARKER)` and whose text equals `text.trim()` (with trailing `*/` or `-->` removed).
**Validates: Requirements 1.1, 1.2, 1.4, 1.5**

### Property 2: Non-markers are never detected
*For any* line containing marker letters only in lowercase, mixed case, or as part of a longer word (e.g. `TODOS`, `XTODO`, `todoList`), and for any line with no comment token, `findMarkers` returns no hits.
**Validates: Requirements 1.1, 1.3**

### Property 3: Stage is monotonic in age and respects thresholds
*For any* valid thresholds `t1 < t2 < t3` and ages `a ≤ b`, `stageIndex(stageForAge(a)) ≤ stageIndex(stageForAge(b))`; and for every threshold `t`, ages `t − 1` and `t` fall into adjacent stages.
**Validates: Requirements 4.2, 4.3, 4.4**

### Property 4: Age is never negative
*For any* origin date (including dates after `now`) and any `now`, `ageInDays` returns an integer ≥ 0, and returns 0 for a `null` origin.
**Validates: Requirements 2.2, 2.3**

### Property 5: Score is bounded and monotonic
*For any* kind, ages `a ≤ b`, and `majorsBehind` values `m ≤ n`: `0 ≤ hauntScore ≤ 100`, `hauntScore(age 0) = 0`, `hauntScore(a) ≤ hauntScore(b)`, and for dependencies `hauntScore(m) ≤ hauntScore(n)` at equal age.
**Validates: Requirement 5.1**

### Property 6: Haunt index and curse level are consistent
*For any* list of integer scores in [0, 100], `hauntIndex` is in [0, 100], equals the rounded mean of the top 20 scores (all of them when there are fewer than 20), equals 0 for an empty list, and never exceeds the maximum score; and `curseLevel` is monotonic in the index.
**Validates: Requirements 5.2, 5.3**

### Property 7: Ranking is a deterministic total order
*For any* list of Yokai, `rankYokai` returns a permutation of the input sorted by `compareYokai`, and ranking any shuffle of the same list yields the same order.
**Validates: Requirement 5.4**

### Property 8: IDs survive unrelated edits
*For any* file content and any insertion or deletion of lines that contain no markers, the set of IDs of the markers originally present is unchanged.
**Validates: Requirement 6.1**

### Property 9: IDs are unique
*For any* multiset of debt drafts, including exact duplicates in the same file, `assignIds` returns pairwise distinct IDs matching `/^[0-9a-f]{12}(-\d+)?$/`.
**Validates: Requirement 6.2**

### Property 10: Diff partitions previous and current
*For any* two Yokai lists `prev` and `curr` (unique IDs), `purified ∪ persisted = prev`, `summoned ∪ persisted = curr`, the parts are pairwise disjoint, and `persistedCount = |prev ∩ curr|`.
**Validates: Requirement 6.3**

### Property 11: Report round-trip
*For any* report produced by the generator `arbitraryReport()`, `HauntingReportSchema.parse(JSON.parse(JSON.stringify(report)))` deep-equals the report.
**Validates: Requirements 7.1, 7.2**

### Property 12: Summary and truncation are consistent
*For any* set of detected Yokai and any `maxYokai`, the built report satisfies `sum(byStage) = sum(byKind) = total`, `yokai.length = min(total, maxYokai)`, `truncated ⇔ total > maxYokai`, and `yokai` is the ranked prefix of all detected Yokai.
**Validates: Requirements 5.4, 7.1, 7.3**

### Property 13: Room tree is consistent
*For any* set of file paths and Yokai located in them, every Yokai's room exists in the tree, each node's `yokaiCount` and `scoreSum` equal its own Yokai plus the sum over its children, and the root's `fileCount` equals the number of files.
**Validates: Requirement 12.1**

### Property 14: Dependency evaluation matches semver
*For any* generated version timeline and range: if the range is invalid the result is `null`; otherwise the result is non-null exactly when `major(latest) > major(minVersion(range))`, and then `majorsBehind` equals that difference and the age is non-negative.
**Validates: Requirements 3.2, 3.3, 3.4**

### Property 15: Sprite placement is deterministic and in bounds
*For any* ID, index, and room rectangle larger than the sprite, `spritePosition` returns the same point on repeated calls and the sprite box lies inside the rectangle.
**Validates: Requirement 12.3**

### Property 16: Omen points exactly at the next evolution
*For any* valid thresholds and age `a`: if `omen(a)` is `null` then `stageForAge(a)` is the final stage; otherwise `d = omen(a) ≥ 1`, `stageForAge(a + d − 1) = stageForAge(a)`, and `stageIndex(stageForAge(a + d)) = stageIndex(stageForAge(a)) + 1`.
**Validates: Requirement 4.5**

## Error Handling

| Situation | Behavior |
|---|---|
| Path not in a git repo (CLI) | `TsukumogamiError('NOT_A_GIT_REPO')` → message + exit 2 |
| Invalid CLI flag value | commander/zod error → exit 2 |
| File unreadable / blame fails | warning `FILE_SKIPPED` / `BLAME_FAILED`, item kept with `origin: null` for blame failures |
| Registry error or timeout | warning `REGISTRY_FAILED` per package; scan continues |
| Registry cap reached | warning `REGISTRY_CAP` |
| Invalid `.tsukumogami.json` | warning `CONFIG_INVALID`, defaults used |
| Invalid previous report | warning `PREVIOUS_IGNORED`, `diff: null` |
| MCP invalid args / unknown ID | tool result with `isError: true` and guidance text; server keeps running |
| Upload invalid (web) | inline error: "This scroll is unreadable: {first zod issue path + message}" |
| Live scan errors (P1) | 400 invalid input, 404 not found / private, 413 too large, 429 rate-limited, 504 timeout → themed message plus plain explanation |

## Testing Strategy

- **Unit tests (Vitest)** for every domain module, using examples in the requirements (e.g. `TODO(#123): retry`, thresholds at 29/30/179/180/364/365 days).
- **Property tests (fast-check, ≥ 200 runs)** for Properties 1–16, file names `*.property.test.ts`, test titles `property N: …`.
- **Scanner integration test** with an in-memory `FakeRepoSource` and `FakeRegistry`.
- **Git adapter integration tests** create temp repos via `git init`, commit files with fixed `GIT_AUTHOR_DATE` / `GIT_COMMITTER_DATE`, then check blame dates, uncommitted lines (age 0), and `ls-files` filtering.
- **MCP tests** use the SDK's in-memory client/server transport pair to call each tool, including the error paths.
- **Registry / GitHub adapters** tested against recorded JSON fixtures in `test/fixtures/`.
- **Web**: component tests for `FileDrop` validation and `YokaiList` sorting; manual accessibility checklist (keyboard-only pass, screen reader labels, contrast, calm mode). P1: Playwright smoke test (landing → demo repo → open scroll → copy ofuda).

## Performance & Limits

| Limit | Value |
|---|---|
| Max file size scanned | 1 MB |
| File read concurrency / blame concurrency | 16 / 8 |
| Registry packages per scan | 150 (CLI), 50 (live scan) |
| Yokai kept in report | 500 (summary counts all) |
| Sprites per room | 12 + "+N" |
| Live scan (P1) | ≤ 50 MB repo, ≤ 40 blamed files, 60 s max |
| Target | Local scan of a ~5k-file repo in < 30 s; demo pages interactive in < 2 s |

## Security & Privacy

- All git calls use `execFile` with argument arrays; paths are passed after `--`.
- MCP `path` arguments are resolved to a git toplevel; the server never writes files.
- Uploaded reports stay in the browser (`sessionStorage`).
- Demo data and live scans are anonymized; the UI never ranks or lists people.
- P1: `GITHUB_TOKEN` lives only in server env; tarballs are processed in memory, and entries with `..` or absolute paths are ignored.
