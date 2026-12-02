# How Kiro was used

## Kiro IDE / CLI

The core engine was implemented by **Kiro CLI on autopilot** (devlog
2026-12-02): the pnpm monorepo scaffold, the entire `packages/core`
domain (taxonomy, stages, scores, ranking, markers, identity, diff,
rooms, summary, ofuda, the scan orchestrator), and the first pass of
unit + property tests — 171 tests green at the task-8 checkpoint. During
that session Kiro's own spec review caught a wording bug: Property 6
said "at least the rounded mean" where the design meant the top-20 mean;
the spec was corrected before implementation.

## Spec-driven development

`.kiro/specs/tsukumogami/` holds requirements.md (18 requirements),
design.md (the algorithmic contract), and tasks.md (the task ladder with
an explicit cut order for deadline pressure). Design decisions are
written *before* code — e.g. that dependency age starts at the first
higher-major stable release, or that yokai identity is a hash of
file + kind + normalized text, never line numbers. Compared to vibe
coding, the difference was night and day: agents could run long
autonomous stretches without drifting, because every invariant was
already written down — and testable.

## Steering docs

Four files under `.kiro/steering/`: `product.md` (the fiction rules —
every effect must represent data), `tech.md` (ports & adapters, no I/O
in core), `structure.md` (monorepo layout), `web-design.md` (the Night
Parade palette, typography, motion budget, calm-mode rule). The web
design steering is the reason every animation in the app can be disabled
without losing information.

## Agent hooks

Five hooks live in `.kiro/hooks/`:

- `core-test-guardian.json` — PostFileSave on `packages/core/src/**`:
  runs `vitest run --changed` so core edits are instantly tested.
- `quality-gate.json` — Stop: typecheck + lint before the agent can
  finish a turn.
- `devlog-scribe.json` — PostTaskExec: appends a factual entry to
  `docs/devlog.md` after each spec task, which became the source for
  this document.
- `bestiary-sync.json` — PostFileSave on `taxonomy.ts`: keeps the
  bestiary, README, and species list consistent.
- `session-omen.json` — SessionStart: runs the CLI and reports the
  repo's own curse level as an omen line (dogfooding our scanner).

## MCP

Two directions. **In**: the browser-control MCP was used for self-review
of the yokai art and every page — screenshot, critique, fix, repeat
(`docs/devlog-images/`, 3 sprite rounds + component revisions).
**Out**: we built our own MCP server
(`packages/cli/src/mcp/`, tools `tsukumogami_scan/_list/_inspect/
_exorcise`) so an agent can inspect yokai, copy an ofuda, fix the code,
and have the purification reported back inside the conversation via the
rescan diff — no tab-switching required. The same server ships inside
`power/` as a Kiro power with an `exorcise` skill.

## Property-based testing

16 correctness properties, each a fast-check test at 200 runs — e.g.
"IDs survive unrelated edits" (P8), "IDs are unique" (P9), "diff
partitions previous and current" (P10), "dependency evaluation matches
semver" (P14), "omen points exactly at the next evolution" (P16), and
"sprite placement is deterministic and in bounds" (P15, web). Example
counterexample found by PBT rather than example tests: `.sum` values on
internal treemap nodes — cumulative file counts reserved dead space,
which only showed up once the tree property asserted leaf coverage.

## Parallel sessions

The task ladder was deliberately split into two lanes (packages vs.
apps/web) so work could run in parallel where the environment allowed;
tasks.md records which lane each task belonged to.

## Custom agents

Not used — the spec/hooks model covered what was needed; custom agent
personas would have duplicated steering docs.

## Kiro powers

`power/` packages the product *as* a Kiro power (Agent Plugins format):
`plugin.json`, an `mcp.json` wiring `npx tsukumogami-cli mcp`, and an
`exorcise` SKILL.md so installing the power gives Kiro the full
scan → inspect → exorcise → verify loop.

## Honest production note

Kiro credits were applied for on 12/1 but never arrived during the
hackathon window. The first half — spec review, steering, hooks, and the
entire core engine — was built in Kiro CLI (see devlog 2026-12-02). The
second half (MCP server implementation, web UI wiring, packaging, and
dependency detection) was implemented with Devin, a different agent,
strictly against the spec and steering already in `.kiro/`. Everything
was documented in `docs/devlog.md` as it happened — including which
agent did what. The project is, in that sense, also an experiment in
whether a Kiro-authored spec can drive a *different* agent faithfully.
It can: the spec + properties were strong enough that switching
implementers mid-flight did not change the architecture or the test
contract.
