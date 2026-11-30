---
inclusion: always
---

# Tech Stack & Conventions

## Stack

- Package manager: **pnpm workspaces**. Node.js >= 22. ESM only.
- Language: **TypeScript** with `strict: true`.
- Web: **Next.js** (latest stable, App Router) + React 19, **Tailwind CSS v4**, `motion` for animation, `d3-hierarchy` for the treemap layout. Deployed on **Vercel**.
- Core: plain TypeScript, `zod` for the report schema and all input validation, `semver` for version math.
- CLI: `commander`; git via `node:child_process` `execFile` (argument arrays, never a shell string); `p-limit` for concurrency.
- MCP: `@modelcontextprotocol/sdk` with stdio transport.
- Tests: **Vitest** + **fast-check** (property-based tests). Playwright smoke test is P1.

## Language

- Code, comments, commit messages, README, UI copy, hooks, and spec/steering files are written in **English**.
- Japanese appears only in yokai kanji names (from `taxonomy.ts`) and in the human notes under `docs/` (`kiro-playbook.md`, `runbook/`, `devlog.md`).
- The developer may write chat prompts in Japanese; answer in Japanese, but keep all files in English.

## Packaging

- `@tsukumogami/core` is source-only (`exports` → `./src/index.ts`, no build). The CLI bundles it with `tsup`; the web app compiles it via `transpilePackages`.
- TypeScript uses `module: "ESNext"` and `moduleResolution: "Bundler"` with extension-less relative imports.

## Commands (keep these working at all times)

- `pnpm install`
- `pnpm dev` — web dev server
- `pnpm build` — build all packages
- `pnpm test` — all unit + property tests
- `pnpm typecheck`
- `pnpm lint`
- `pnpm --filter @tsukumogami/cli start scan <path>` — run the CLI from source
- `pnpm demo:generate` — regenerate demo reports for the web app

## Architecture rules

- `packages/core/src/domain/**` is **pure**: no `fs`, `child_process`, `fetch`, `Date.now()`, `new Date()` without arguments, or randomness. Time is passed in as `now`.
- IO happens behind ports (`RepoSource`, `PackageRegistry` in `packages/core/src/ports.ts`).
  - Web-standard adapters (only `fetch`) live in `packages/core/src/adapters/` so both CLI and web can use them.
  - Node-only adapters (git, fs) live in `packages/cli/src/adapters/`.
- The `HauntingReport` zod schema in core is the **single contract** between CLI, MCP, and web. Bump `schemaVersion` on any breaking change.
- `packages/core/src/domain/taxonomy.ts` is the **single source of truth** for kinds, species, stages, thresholds, weights, curse levels, and lore text. UI and docs read from it; never hard-code species names or thresholds elsewhere.
- Validate every external input (CLI args, MCP tool args, uploaded JSON, API query params, `.tsukumogami.json`) with zod.

## Code style

- Small pure functions; explicit return types on exported functions.
- No `any`. No default exports except where Next.js requires them (pages, layouts, route handlers).
- Fatal errors: throw `TsukumogamiError` with a `code` at boundaries. Non-fatal problems: append to the report's `warnings`.
- File names: kebab-case for modules, PascalCase for React component files.

## Testing

- Every function in `domain/` has unit tests.
- Each Correctness Property in `.kiro/specs/tsukumogami/design.md` has exactly one fast-check test titled `property N: <name>` with at least 200 runs.
- Git adapter integration tests create temporary repositories with fixed `GIT_AUTHOR_DATE` / `GIT_COMMITTER_DATE`.
- Tests never hit the network. Registry and GitHub adapters are tested against recorded JSON fixtures.

## Assets & licensing

- Project license: MIT (`LICENSE` at repo root, detectable by GitHub).
- Fonts: OFL-licensed Google Fonts via `next/font/google` only.
- Yokai art: original SVGs in `apps/web/public/yokai/`. Public-domain historical prints are allowed only with source URL and license recorded in `apps/web/public/CREDITS.md`.
- Textures are generated (SVG `feTurbulence`, CSS gradients), not downloaded.
- Sounds are synthesized at runtime with the Web Audio API; no audio files are committed.
- No copyrighted music, no third-party trademarks in UI or video.
- Never commit secrets. `GITHUB_TOKEN` is read from env only (P1 live scan).
- `.kiro/` must never be added to `.gitignore`.
