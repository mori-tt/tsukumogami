# Requirements Document

## Introduction

Tsukumogami scans a code repository for neglected technical debt — TODO / FIXME / HACK / XXX comments and outdated npm dependencies — and represents each item as a yokai. The yokai's species reflects the kind of debt; its evolution stage reflects how long the debt has been neglected. Results are produced as a versioned JSON report (`haunting.json`) by a CLI, exposed to AI agents through an MCP server, and visualized by a web app as a haunted mansion whose rooms are the repository's directories. Every yokai provides an *ofuda*: a fix prompt for exorcising it. Rescanning with a previous report reveals which yokai were purified.

Priorities: Requirements 1, 2, and 4–14 are **P0** (must ship). Requirements 3 and 18 are **P0-late**: built only after the P0 web app is deployed (task 19), cut first if behind schedule. Requirements 15–17 are **P1** (stretch; not planned for this submission).

## Glossary

- **Scanner**: the `scanRepository` orchestrator in `@tsukumogami/core`.
- **Debt Item**: a detected piece of neglected work (a marker comment, an outdated dependency, or a stale branch).
- **Marker**: one of the uppercase words `TODO`, `FIXME`, `HACK`, `XXX` appearing inside a code comment.
- **Kind**: category of a Debt Item: `todo`, `fixme`, `hack`, `outdated-dependency`, `stale-branch`.
- **Yokai**: the representation of a Debt Item, with species, stage, score, and stable ID.
- **Species**: the yokai type assigned to a Kind (defined in the taxonomy).
- **Stage**: evolution level derived from Age: `wisp`, `yokai`, `oyokai`, `tatarigami`.
- **Age**: whole days between a Debt Item's origin date and the scan's `now`.
- **Haunt Score**: integer 0–100 expressing the urgency of one Yokai.
- **Haunt Index**: integer 0–100 expressing the urgency of the whole repository.
- **Curse Level**: named level derived from the Haunt Index: `peaceful`, `uneasy`, `haunted`, `cursed`.
- **Room**: a directory of the repository, shown as a room of the haunted mansion.
- **Haunting Report**: the versioned JSON output (`haunting.json`).
- **Ofuda**: a generated, copyable fix prompt for one Yokai.
- **Omen**: the number of whole days until a Yokai reaches its next Stage (`null` for a Tatarigami).
- **Candle Gauge**: the *Hyakumonogatari* (百物語) visualization of the Haunt Index: 100 candles, one extinguished per index point.
- **Purified Yokai**: a Yokai present in a previous report and absent from the current one.
- **CLI**: the `tsukumogami` command in `@tsukumogami/cli`.
- **MCP Server**: the stdio MCP server started by `tsukumogami mcp`.
- **Web App**: the Next.js application in `apps/web`.

## Requirements

### Requirement 1: Detect marker comments

**User Story:** As a developer, I want every TODO / FIXME / HACK / XXX comment in my repository detected, so that no forgotten work stays invisible.

#### Acceptance Criteria

1. WHEN the Scanner reads a text file, THE Scanner SHALL detect each Marker that appears after a comment token (`//`, `#`, `/*`, `*`, `<!--`, `--`) on the same line, including comments that follow code.
2. THE Scanner SHALL map `TODO` to kind `todo`, `FIXME` to kind `fixme`, and both `HACK` and `XXX` to kind `hack`.
3. THE Scanner SHALL only match Markers that are uppercase and bounded by non-word characters, so that words such as `todoList`, `TODOS`, or `XTODO` are not detected.
4. WHEN a Marker is followed by an optional parenthesized tag and/or a colon (e.g. `TODO(#123): retry on 429`), THE Scanner SHALL record the trimmed remaining text as the Debt Item text and the tag content as `tag`.
5. WHEN a tag matches `#<number>`, THE Scanner SHALL record the number as `issueRef`.
6. THE Scanner SHALL skip paths under `node_modules`, `vendor`, `dist`, `build`, `out`, `.next`, `coverage`, `.git`; lockfiles (`package-lock.json`, `pnpm-lock.yaml`, `yarn.lock`, `bun.lockb`); files matching `*.min.*`; files whose first 8,000 bytes contain a NUL byte; and files larger than 1 MB.
7. WHEN scanning a local git repository, THE Scanner SHALL only consider files tracked by git.

### Requirement 2: Determine age

**User Story:** As a developer, I want to know how long each debt item has been neglected, so that the oldest problems surface first.

#### Acceptance Criteria

1. WHEN a marker Debt Item is detected, THE Scanner SHALL set its origin to the commit SHA, author date, and author name of the commit that last changed that line (git blame).
2. WHEN a line is not committed yet, THE Scanner SHALL set the origin to `null` and the Age to 0.
3. THE Scanner SHALL compute Age as the number of whole days between the origin date and `now`, and SHALL never produce a negative Age.
4. THE Scanner SHALL receive `now` as an input instead of reading the system clock inside domain logic.

### Requirement 3: Detect outdated npm dependencies

**User Story:** As a tech lead, I want dependencies that are a major version behind to appear as yokai, so that rotting upgrades get the same attention as TODOs.

#### Acceptance Criteria

1. WHEN the repository contains `package.json` files outside skipped paths, THE Scanner SHALL evaluate every entry of `dependencies` and `devDependencies`.
2. WHEN the minimum version satisfying the declared range is at least one major version behind the registry's `latest` dist-tag, THE Scanner SHALL create a Debt Item of kind `outdated-dependency` recording package name, current version, latest version, majors behind, and the line of the declaration in `package.json`.
3. THE Scanner SHALL set the Age of an outdated dependency to the days since the earliest stable version with a higher major than the current version was published.
4. IF a declared range is not a valid semver range (e.g. `workspace:*`, git URLs, `file:` paths), THEN THE Scanner SHALL skip that entry without a warning.
5. IF the registry is unreachable, times out (10 s), or returns an error for a package, THEN THE Scanner SHALL skip that package and add a warning.
6. WHERE dependency scanning is disabled (`--no-deps` or `includeDependencies: false`), THE Scanner SHALL not contact the registry.
7. THE Scanner SHALL look up each distinct package name at most once per scan and at most 150 distinct packages, adding a warning when the cap is hit.

### Requirement 4: Classify into species and stage

**User Story:** As a user, I want each debt item shown as a recognizable yokai that evolves with age, so that I understand its type and urgency at a glance.

#### Acceptance Criteria

1. THE Scanner SHALL assign species by kind: `todo` → Chōchin-obake (提灯お化け), `fixme` → Kasa-obake (唐傘お化け), `hack` → Nue (鵺), `outdated-dependency` → Bake-zōri (化け草履), `stale-branch` → Funayūrei (船幽霊).
2. THE Scanner SHALL assign stage by Age using default thresholds: `wisp` when Age < 30, `yokai` when 30 ≤ Age < 180, `oyokai` when 180 ≤ Age < 365, `tatarigami` when Age ≥ 365.
3. WHERE a `.tsukumogami.json` file at the repository root defines `thresholds` that are positive and strictly increasing, THE Scanner SHALL use them; otherwise THE Scanner SHALL use the defaults and add a warning.
4. THE Scanner SHALL ensure that a greater Age never yields an earlier stage.
5. THE system SHALL provide a pure function in core that returns the Omen for a given Age and thresholds: the smallest threshold greater than the Age minus the Age, or `null` when the Age is already at the final stage.

### Requirement 5: Score urgency

**User Story:** As a tech lead, I want one urgency score per yokai and per repository, so that I can prioritize.

#### Acceptance Criteria

1. THE Scanner SHALL compute each Haunt Score as `clamp(round(20 × weight × log2(1 + Age / 30)), 0, 100)`, where weight is 1.0 for `todo`, 1.3 for `fixme`, 1.5 for `hack`, 0.8 for `stale-branch`, and `min(3, 1 + 0.5 × majorsBehind)` for `outdated-dependency`.
2. THE Scanner SHALL compute the Haunt Index as the rounded mean of the 20 highest Haunt Scores of all detected Yokai (all of them if fewer than 20), and 0 when there are none.
3. THE Scanner SHALL map the Haunt Index to a Curse Level: `peaceful` (平穏) below 15, `uneasy` (不穏) from 15, `haunted` (怪異) from 35, `cursed` (祟り) from 60.
4. THE Scanner SHALL order Yokai by Haunt Score descending, then Age descending, then ID ascending.

### Requirement 6: Stable identity and purification

**User Story:** As a developer, I want each yokai to keep its identity across scans, so that I can see which ones I have exorcised.

#### Acceptance Criteria

1. THE Scanner SHALL derive each Yokai ID from kind, file path, normalized text (trimmed, internal whitespace collapsed), and the occurrence index among identical (kind, path, normalized text) items in that file — never from line numbers.
2. THE Scanner SHALL guarantee that IDs are unique within a report.
3. WHEN a previous Haunting Report is supplied, THE Scanner SHALL include a diff containing the purified Yokai (full objects from the previous report), the IDs of newly summoned Yokai, and the count of persisting Yokai.
4. IF the previous report fails schema validation or has a different `schemaVersion`, THEN THE Scanner SHALL ignore it and add a warning.
5. WHEN a diff is produced, THE diff SHALL also contain the previous report's Haunt Index, so that consumers can show how much the curse has lifted.

### Requirement 7: Haunting Report

**User Story:** As an integrator, I want a stable, validated JSON format, so that the CLI, MCP server, and web app share one contract.

#### Acceptance Criteria

1. THE Scanner SHALL output a Haunting Report containing `schemaVersion` (1), tool info, repository info (name, URL or null, head SHA, default branch or null), `scannedAt`, scan options, summary (total, counts by stage and by kind, Haunt Index, Curse Level), a Room tree, the Yokai list, `truncated`, an optional diff, and warnings.
2. THE Haunting Report SHALL validate against the zod schema exported by `@tsukumogami/core`.
3. WHEN more than 500 Yokai are detected, THE Scanner SHALL keep the 500 highest-ranked in `yokai`, set `truncated` to true, and compute summary counts and Haunt Index from all detected Yokai.
4. THE Scanner SHALL include up to 3 lines of code before and after each marker Yokai as context.
5. WHERE anonymization is enabled, THE Scanner SHALL omit author names from the report.

### Requirement 8: CLI

**User Story:** As a developer, I want to scan my repo from the terminal and in CI, so that I can adopt it without a browser.

#### Acceptance Criteria

1. WHEN the user runs `tsukumogami scan [path]`, THE CLI SHALL scan the git repository containing `path` (default: current directory) and write the report to `--out` (default: `haunting.json`).
2. THE CLI SHALL print a terminal summary with the Curse Level, counts by stage, and the 5 highest-scoring Yokai with `file:line`.
3. THE CLI SHALL support `--previous <file>`, `--no-deps`, `--anonymize`, `--format text|json`, and `--fail-on <stage>`.
4. WHEN `--format json` is given, THE CLI SHALL print the report to stdout instead of the summary.
5. WHEN `--fail-on <stage>` is given and at least one Yokai is at or above that stage, THE CLI SHALL exit with code 3.
6. IF `path` is not inside a git repository or an argument is invalid, THEN THE CLI SHALL print a clear message and exit with code 2.

### Requirement 9: MCP server

**User Story:** As a developer using Kiro, I want my agent to find and exorcise yokai, so that cleaning debt becomes a conversation.

#### Acceptance Criteria

1. WHEN the user runs `tsukumogami mcp`, THE MCP Server SHALL start on stdio and expose the tools `tsukumogami_scan`, `tsukumogami_list`, `tsukumogami_inspect`, and `tsukumogami_exorcise`.
2. `tsukumogami_scan` SHALL accept optional `path` (default: server working directory), `includeDependencies` (default true), and `refresh`, and SHALL return the summary plus the top 10 Yokai.
3. `tsukumogami_list` SHALL accept optional filters `minStage`, `kind`, `room` (path prefix), and `limit` (default 20, max 100).
4. `tsukumogami_inspect` SHALL return the full Yokai plus ±10 lines of the file's current content around it.
5. `tsukumogami_exorcise` SHALL return the Ofuda for the Yokai.
6. THE MCP Server SHALL keep the latest scan per repository in memory, keyed by head SHA and a hash of `git status --porcelain`, and reuse it while the key is unchanged and `refresh` is not set.
7. IF a tool receives invalid arguments or an unknown Yokai ID, THEN THE MCP Server SHALL return a tool error with an actionable message and keep running.
8. THE MCP Server SHALL write nothing to stdout except MCP protocol messages; logs go to stderr.
9. WHEN `tsukumogami_scan` produces a new report for a repository that already has a cached report with a different key, THE MCP Server SHALL report the Yokai purified and the number summoned since that cached report.
10. `tsukumogami_list` and `tsukumogami_inspect` SHALL include each Yokai's Omen.

### Requirement 10: Ofuda (fix prompt)

**User Story:** As a developer, I want a ready-made, context-rich prompt for each yokai, so that I can hand it to an AI agent or turn it into an issue.

#### Acceptance Criteria

1. THE system SHALL generate an Ofuda with a title and a Markdown body containing: kind and species, location (`file:line` or package), Age in days and stage, original text, code context (if any), and a ritual: decide whether the work is still needed, then either resolve it with tests or remove the stale marker with a justification; for dependencies, review the migration notes between current and latest major and upgrade.
2. THE Ofuda generator SHALL be a pure function in core, shared by the MCP Server and the Web App.
3. WHERE the repository URL is a GitHub URL, THE Web App SHALL offer an "Open as GitHub issue" link prefilled with the Ofuda title and body.

### Requirement 11: Web — landing and report sources

**User Story:** As a judge or new user, I want to see a haunted repository within seconds, so that I understand the product without installing anything.

#### Acceptance Criteria

1. THE Web App landing page SHALL explain the concept in one sentence, list the pre-scanned demo repositories with their Curse Level, offer a report upload, and show CLI and MCP setup instructions.
2. WHEN the user selects a demo repository, THE Web App SHALL render its report at `/r/[owner]/[repo]` as a statically generated page.
3. WHEN the user uploads a `haunting.json` (file picker or drag-and-drop), THE Web App SHALL parse and validate it in the browser without sending it to any server, and render it at `/report`.
4. IF an uploaded file is not valid JSON or fails schema validation, THEN THE Web App SHALL show a friendly error naming the first problem.

### Requirement 12: Web — haunted mansion

**User Story:** As a tech lead, I want to see where the debt concentrates, so that I know which area to clean first.

#### Acceptance Criteria

1. THE Web App SHALL render the Room tree as a squarified treemap showing the current room's children and grandchildren, sized by file count and darkened by summed Haunt Score.
2. WHEN the user selects a room, THE Web App SHALL zoom into it and show breadcrumbs that navigate back.
3. THE Web App SHALL place Yokai sprites inside their room at positions derived deterministically from their IDs, showing at most 12 per room (highest ranked) plus a "+N" badge that opens the List view filtered to that room.
4. THE Web App SHALL show the Curse Level gauge and counts by stage above the mansion.
5. THE Curse Level gauge SHALL be a Candle Gauge in which as many of the 100 candles as the Haunt Index are extinguished, exposed to assistive technology as a `meter` whose text states the Haunt Index and Curse Level.
6. WHILE calm mode is off and the pointer is a fine pointer, THE mansion SHALL show a lantern glow that follows the pointer or the focused room; the glow SHALL be decorative only and never hide content.

### Requirement 13: Web — yokai scroll and purification

**User Story:** As a developer, I want the details of a yokai and a one-click way to start fixing it.

#### Acceptance Criteria

1. WHEN the user activates a Yokai sprite or list row, THE Web App SHALL open a scroll panel showing species (romaji + kanji), stage label, Age in plain words, location, code context with the marker line highlighted, origin commit (linked when the repository URL is on GitHub), and the species lore.
2. THE scroll panel SHALL show the Ofuda with a copy button that confirms success.
3. WHEN the report contains a diff with purified Yokai, THE Web App SHALL show a purification banner with the count and play an ascension animation for those Yokai (a static badge in calm mode).
4. WHEN the Ofuda is copied, THE Web App SHALL stamp a vermilion seal (封) on the Ofuda and announce the result through an `aria-live` region.
5. THE scroll panel SHALL show the Omen in plain words (e.g. "Becomes a Tatarigami 12 days after this scan") unless the Yokai is a Tatarigami.
6. WHEN the report contains a diff, THE Candle Gauge SHALL relight candles from the previous Haunt Index to the current one as one continuous fade without blinking (rendered directly in its final state in calm mode).

### Requirement 14: Web — accessibility, calm mode, bestiary

**User Story:** As any user, I want the spooky UI to stay usable and understandable.

#### Acceptance Criteria

1. THE Web App SHALL provide a List view of Yokai, sortable by score, age, kind, and path, and fully operable by keyboard.
2. THE Web App SHALL provide a calm mode toggle that defaults to the user's `prefers-reduced-motion` setting, persists in `localStorage`, and removes looping motion, flicker, and shake.
3. THE Web App SHALL convey stage through size, shape, and text label, never by color alone.
4. THE Web App SHALL provide `/bestiary`, generated from the taxonomy, listing every species × stage with art, the stage thresholds, and the scoring formula in plain language.
5. WHERE the user turns sound on (off by default, persisted in `localStorage`), THE Web App SHALL play short sounds synthesized with the Web Audio API (no recorded audio files) for sealing and purification.

### Requirement 15 (P1): Live scan of public GitHub repositories

**User Story:** As a visitor, I want to paste any public GitHub repository and see its yokai.

#### Acceptance Criteria

1. WHEN the user submits `owner/repo` or a GitHub URL, THE Web App SHALL request `/api/scan`, which scans the default branch using the repository tarball and GitHub GraphQL blame.
2. IF the repository is private, does not exist, or is larger than 50 MB, THEN THE Web App SHALL show a clear message.
3. THE API SHALL blame at most the 40 files with the most markers, skip dependency lookups beyond 50 packages, and set `truncated` when a limit applies.
4. THE API SHALL anonymize author names and allow caching of the response per repository head SHA.
5. WHILE a scan is running, THE Web App SHALL show staged progress copy (e.g. "Lighting the lanterns…", "Counting the restless…").

### Requirement 16 (P1): Hyakki Yagyō timeline

**User Story:** As a presenter, I want a night-parade view of yokai ordered by age, so that the history of neglect is memorable.

#### Acceptance Criteria

1. THE Web App SHALL render a horizontally scrolling parade of Yokai ordered by origin date with year markers.
2. WHILE calm mode is on, THE parade SHALL not auto-scroll.

### Requirement 17 (P1): Stale branches

**User Story:** As a maintainer, I want abandoned branches to appear as Funayūrei.

#### Acceptance Criteria

1. WHEN scanning a local repository, THE Scanner SHALL create a `stale-branch` Debt Item for each local or remote branch that is not merged into the default branch and whose last commit is older than 30 days.
2. THE Scanner SHALL set the Age of a stale branch to the days since its last commit and its room to `""`.

### Requirement 18 (P0-late): Distribution

**User Story:** As a developer, I want to adopt Tsukumogami in one step from my terminal, my CI, and Kiro, so that trying it costs nothing.

#### Acceptance Criteria

1. THE CLI SHALL be publishable to npm as a single bundled package that runs with `npx <package> scan` and `npx <package> mcp`.
2. THE repository SHALL contain a Kiro power in the Agent Plugins format (`plugin.json`, `mcp.json`, `skills/`) that starts the MCP Server through `npx` and includes an exorcism skill describing the ritual: scan → inspect → exorcise → fix → rescan.
3. THE README SHALL include a GitHub Actions workflow that fails the build with `--fail-on tatarigami`, and THE repository SHALL run that workflow on itself.
