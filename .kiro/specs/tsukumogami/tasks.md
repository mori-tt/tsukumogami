# Implementation Plan

Tasks are ordered so that a demoable product exists as early as possible: core → CLI → MCP → web → deploy. **Cut line:** if the P0 tasks are not finished by the end of 2026-12-03 (JST), skip the P1 section entirely and go straight to polish and submission.

## P0

- [ ] 1. Set up the monorepo
  - Create a pnpm workspace with `apps/web`, `packages/core`, `packages/cli`, `scripts/`
  - Shared `tsconfig.base.json` (strict, ESM), Vitest + fast-check in core and cli, ESLint
  - Root scripts: `dev`, `build`, `test`, `typecheck`, `lint`, `demo:generate`
  - Add MIT `LICENSE`, `README.md` skeleton, `.gitignore` (must NOT ignore `.kiro/`)
  - _Requirements: 7.2_

- [ ] 2. Core: taxonomy, stage, and score
  - [ ] 2.1 Implement `domain/taxonomy.ts`
    - Kinds, species (id, romaji, kanji, lore), stages (id, kanji, label, plain description), default thresholds, kind weights, curse levels (id, kanji, label, lower bound)
    - _Requirements: 4.1, 4.2, 5.1, 5.3_
  - [ ] 2.2 Implement `domain/stage.ts`: `ageInDays`, `stageForAge`, `parseThresholds`
    - _Requirements: 2.2, 2.3, 2.4, 4.2, 4.3, 4.4_
  - [ ] 2.3 Write property tests for stage and age
    - **Property 3: Stage is monotonic in age and respects thresholds**
    - **Property 4: Age is never negative**
    - **Validates: Requirements 2.2, 2.3, 4.2, 4.3, 4.4**
  - [ ] 2.4 Implement `domain/score.ts` (`kindWeight`, `hauntScore`, `hauntIndex`, `curseLevel`) and `domain/rank.ts`
    - _Requirements: 5.1, 5.2, 5.3, 5.4_
  - [ ] 2.5 Write property tests for scoring and ranking
    - **Property 5: Score is bounded and monotonic**
    - **Property 6: Haunt index and curse level are consistent**
    - **Property 7: Ranking is a deterministic total order**
    - **Validates: Requirements 5.1, 5.2, 5.3, 5.4**

- [ ] 3. Core: marker detection and path filtering
  - [ ] 3.1 Implement `domain/paths.ts` (`isScannablePath`) and `domain/markers.ts` (`findMarkers`) as specified in the design
    - Unit tests for every comment token, tags, `issueRef`, trailing `*/` and `-->`, URLs before comments
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_
  - [ ] 3.2 Write property tests for marker detection
    - **Property 1: Marker detection finds well-formed markers**
    - **Property 2: Non-markers are never detected**
    - **Validates: Requirements 1.1, 1.2, 1.3, 1.4, 1.5**

- [ ] 4. Core: identity and diff
  - [ ] 4.1 Implement `domain/hash.ts` (FNV-1a 64-bit, browser-safe) and `domain/identity.ts` (`normalizeText`, `assignIds`)
    - _Requirements: 6.1, 6.2_
  - [ ] 4.2 Implement `domain/diff.ts` (`diffReports`)
    - _Requirements: 6.3_
  - [ ] 4.3 Write property tests for identity and diff
    - **Property 8: IDs survive unrelated edits**
    - **Property 9: IDs are unique**
    - **Property 10: Diff partitions previous and current**
    - **Validates: Requirements 6.1, 6.2, 6.3**

- [ ] 5. Core: report schema, rooms, and summary
  - [ ] 5.1 Implement `report/schema.ts` (zod) with inferred types and an `arbitraryReport()` fast-check generator in test utilities
    - _Requirements: 7.1, 7.2_
  - [ ] 5.2 Implement `domain/rooms.ts` (`roomOf`, `buildRoomTree`) and `domain/summary.ts` (`summarize`)
    - _Requirements: 5.2, 5.3, 7.1, 7.3, 12.1_
  - [ ] 5.3 Write property tests for the report
    - **Property 11: Report round-trip**
    - **Property 12: Summary and truncation are consistent**
    - **Property 13: Room tree is consistent**
    - **Validates: Requirements 5.4, 7.1, 7.2, 7.3, 12.1**

- [ ] 6. Core: dependencies
  - [ ] 6.1 Implement `domain/dependencies.ts` (`evaluateDependency`) using `semver`
    - _Requirements: 3.2, 3.3, 3.4_
  - [ ] 6.2 Write property test for dependency evaluation
    - **Property 14: Dependency evaluation matches semver**
    - **Validates: Requirements 3.2, 3.3, 3.4**
  - [ ] 6.3 Implement `adapters/npm-registry.ts` (`fetch`, 10 s timeout via `AbortSignal.timeout`, in-memory cache) with fixture-based tests
    - _Requirements: 3.5, 3.7_

- [ ] 7. Core: ofuda and scan orchestrator
  - [ ] 7.1 Implement `domain/ofuda.ts` (`buildOfuda`) for marker and dependency yokai, with snapshot tests
    - _Requirements: 10.1, 10.2_
  - [ ] 7.2 Implement `ports.ts`, `errors.ts`, and `scan/scan-repository.ts` following the pipeline in the design (concurrency limits, warnings, truncation, context lines, anonymization, previous-report diff, `.tsukumogami.json` thresholds)
    - _Requirements: 1.7, 2.1, 2.2, 3.1, 3.5, 3.6, 3.7, 4.3, 6.3, 6.4, 7.1, 7.3, 7.4, 7.5_
  - [ ] 7.3 Write an integration test with `FakeRepoSource` and `FakeRegistry` covering a mixed repo (markers, uncommitted lines, outdated deps, registry failure, invalid previous report)
    - _Requirements: 2.2, 3.5, 6.4, 7.1_

- [ ] 8. Checkpoint — run `pnpm test` and `pnpm typecheck`; all core tests and properties pass. Ask the user before continuing if anything is ambiguous.

- [ ] 9. CLI: local git source
  - [ ] 9.1 Implement `adapters/local-git.ts` (`LocalGitSource`) with `execFile`, porcelain blame parsing, remote URL normalization, default branch detection
    - _Requirements: 1.6, 1.7, 2.1, 2.2_
  - [ ] 9.2 Write integration tests with temporary git repos and fixed commit dates
    - _Requirements: 1.7, 2.1, 2.2_

- [ ] 10. CLI: `scan` command
  - [ ] 10.1 Implement `index.ts` (commander) and `commands/scan.ts` with all flags and exit codes
    - _Requirements: 8.1, 8.3, 8.4, 8.5, 8.6_
  - [ ] 10.2 Implement `format/text.ts` terminal summary (stage kanji, top 5 yokai, curse level)
    - _Requirements: 8.2_
  - [ ] 10.3 Run the CLI against this repository and commit nothing it generates (add `haunting.json` to `.gitignore`)
    - _Requirements: 8.1_

- [ ] 11. CLI: MCP server
  - [ ] 11.1 Implement `mcp/cache.ts` (key = head SHA + status hash) and `mcp/tools.ts` handlers for `tsukumogami_scan`, `tsukumogami_list`, `tsukumogami_inspect`, `tsukumogami_exorcise` with zod inputs
    - _Requirements: 9.2, 9.3, 9.4, 9.5, 9.6, 9.7_
  - [ ] 11.2 Implement `mcp/server.ts` and `commands/mcp.ts` (stdio, logs to stderr only)
    - _Requirements: 9.1, 9.8_
  - [ ] 11.3 Write MCP tests using the SDK in-memory transport, including invalid args and unknown IDs
    - _Requirements: 9.1, 9.7_

- [ ] 12. Checkpoint — build the CLI, register it as a workspace MCP server in Kiro (see `docs/kiro-playbook.md`), and ask Kiro "Which yokai haunt this repo?". Fix anything that feels awkward in the tool output before continuing.

- [ ] 13. Demo data
  - [ ] 13.1 Create `scripts/demo-repos.json` (2–3 public, permissively licensed repos with an older `previousRef`) and `scripts/generate-demo-data.ts` (clone to a temp dir, scan at `previousRef`, scan at HEAD with `--previous`, `--anonymize`, write `apps/web/public/demo/{owner}__{repo}.json` and `index.json`)
    - _Requirements: 6.3, 7.5, 11.1, 11.2_
  - [ ] 13.2 Generate the data and validate every file against the schema
    - _Requirements: 7.2_

- [ ] 14. Web: foundation
  - [ ] 14.1 Create the Next.js app (App Router, TypeScript, Tailwind v4), design tokens and fonts from the web-design steering, generated washi/noise texture, `Header`
    - _Requirements: 14.3_
  - [ ] 14.2 Implement `CalmModeProvider` / `useCalmMode` and `data-calm` CSS switch
    - _Requirements: 14.2_

- [ ] 15. Web: yokai art and sprite
  - [ ] 15.1 Create original SVGs: `hitodama`, `chochin-obake`, `kasa-obake`, `nue`, `bake-zori`, `funayurei`, plus stage overlays (eyes-open, shimenawa, aura); add `public/CREDITS.md`
    - _Requirements: 4.1, 14.3_
  - [ ] 15.2 Implement `YokaiSprite` (stage scale/outline/aura, idle motion, `aria-label`) and `lib/placement.ts`
    - _Requirements: 12.3, 14.3_
  - [ ] 15.3 Write property test for sprite placement
    - **Property 15: Sprite placement is deterministic and in bounds**
    - **Validates: Requirement 12.3**

- [ ] 16. Web: report view
  - [ ] 16.1 Implement `ReportView`, `CurseGauge`, `StageCounts`
    - _Requirements: 12.4_
  - [ ] 16.2 Implement `MansionMap`, `Room`, `Breadcrumbs` (d3-hierarchy squarified treemap, depth 2, zoom, "+N" badge)
    - _Requirements: 12.1, 12.2, 12.3_
  - [ ] 16.3 Implement `YokaiScroll` dialog and `Ofuda` (copy with confirmation, GitHub issue link)
    - _Requirements: 10.3, 13.1, 13.2_
  - [ ] 16.4 Implement `YokaiList` (sortable, keyboard operable, room filter)
    - _Requirements: 14.1_
  - [ ] 16.5 Implement `PurificationBanner` and the ascension animation (static badge in calm mode)
    - _Requirements: 13.3_

- [ ] 17. Web: pages
  - [ ] 17.1 Landing page `/`: concept line, demo repo cards with curse level, `FileDrop`, CLI and MCP setup snippets
    - _Requirements: 11.1, 11.3, 11.4_
  - [ ] 17.2 `/r/[owner]/[repo]` with `generateStaticParams` from the demo index
    - _Requirements: 11.2_
  - [ ] 17.3 `/report` reading the uploaded report from `sessionStorage`, with an empty state linking back to upload
    - _Requirements: 11.3, 11.4_
  - [ ] 17.4 `/bestiary` generated from the taxonomy (species × stage grid, thresholds, scoring in plain language)
    - _Requirements: 14.4_
  - [ ] 17.5 Component tests for `FileDrop` validation errors and `YokaiList` sorting
    - _Requirements: 11.4, 14.1_

- [ ] 18. Deploy and verify
  - [ ] 18.1 Deploy `apps/web` to Vercel; confirm demo routes are statically generated and load in < 2 s
    - _Requirements: 11.2_
  - [ ] 18.2 Accessibility pass: keyboard-only walkthrough, screen reader labels, contrast check, calm mode on/off, 375 px width
    - _Requirements: 14.1, 14.2, 14.3_

- [ ] 19. Checkpoint — full demo story from `product.md` works end-to-end on the deployed site and in Kiro. Update `README.md` (what it is, quick start, CLI, MCP setup, limitations, license).

## P1 (stretch — only after the cut line check)

- [ ] 20. Live scan of public GitHub repositories
  - [ ] 20.1 Implement `adapters/github.ts` (`GitHubSource`: metadata, in-memory tarball extraction, batched GraphQL blame) with fixture tests
    - _Requirements: 15.1, 15.2, 15.3, 15.4_
  - [ ] 20.2 Implement `app/api/scan/route.ts` (validation, limits, anonymization, cache headers, error mapping)
    - _Requirements: 15.2, 15.3, 15.4_
  - [ ] 20.3 Add the "Summon from GitHub" input on the landing page and staged progress copy; fall back to live scan on `/r/[owner]/[repo]` for non-demo repos
    - _Requirements: 15.1, 15.5_

- [ ] 21. Hyakki Yagyō timeline view (`HyakkiYagyo`, auto-scroll disabled in calm mode)
  - _Requirements: 16.1, 16.2_

- [ ] 22. Stale branches in `LocalGitSource.listBranches` and the scanner
  - _Requirements: 17.1, 17.2_

- [ ] 23. Playwright smoke test: landing → demo repo → open scroll → copy ofuda
  - _Requirements: 11.2, 13.1, 13.2_
