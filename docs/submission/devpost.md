# Devpost 提出用テキスト（各欄をそのままコピー&ペースト）

## Project name

```
Tsukumogami
```

## Elevator pitch

```
Your neglected code comes back to haunt you. Tsukumogami turns old TODOs, hacks, and outdated dependencies into Japanese yokai that evolve with age — and lets your agent exorcise them through MCP.
```

## About the project

```markdown

## Inspiration

In Japanese folklore, tools that are neglected for a hundred years gain a
spirit. They are called tsukumogami — and they come back to haunt their
owners. Every codebase has them: TODOs written years ago, FIXMEs nobody
owns, dependencies pinned three majors behind. A grep list is easy to
ignore. A curse god living in your `api/` folder is not.

Tsukumogami turns tech debt into yokai — and gives you (and Kiro) the
means to exorcise it.

## What it does

- **Scan any local repo**: `npx -y tsukumogami-cli scan .` finds TODO/FIXME/HACK
  markers and outdated npm dependencies, ages each one with `git blame`
  (or registry publish dates for dependencies), and emits a Haunting
  Report.
- **Yokai evolve with age**: wisp → yokai → ō-yōkai → tatarigami (curse
  god) at configurable thresholds. Every yokai carries an omen — the
  number of days until its next evolution — and a stable identity, so it
  survives unrelated edits and its purification is provable.
- **A haunted mansion UI**: each directory is a room in a d3 treemap; the
  darker the room, the more haunted it is. The hyakunin-tale candle gauge
  blows out one candle per point of haunt index. Opening a yokai scroll
  shows its origin commit, omen, and an *ofuda* — a ready-made fix prompt
  sealed with a vermilion stamp when copied. Calm mode removes all motion.
- **MCP server for agents**: `tsukumogami_scan / _list / _inspect /
  _exorcise` let an agent find the worst yokai, read its ofuda, fix the
  code, and see the purification reported back in the conversation on
  rescan.

## How I built it

pnpm monorepo: a pure-TypeScript `core` (no I/O, deterministic domain
logic), a `cli` wrapping it with a local-git adapter and an npm-registry
adapter, an MCP server on the official SDK, and a statically-exported
Next.js web app that renders pre-scanned demo reports for mocha, jshint,
and jQuery.

The spec defines 18 requirements and 16 correctness properties; every
property is a fast-check test (200 runs each). That caught real bugs:
identity stability across unrelated edits, treemap dead space from
cumulative file counts, and semver edge cases in dependency evaluation.

## Challenges I ran into

- **Stable identity**: a yokai must keep its ID when lines around it
  change. Solved with a content hash over file + kind + normalized text,
  not line numbers.
- **Purification proof**: re-scanning must report what ascended. The
  diff compares identity sets, not positions — so deletions and real
  fixes both count as purification.
- **Dependency age**: the honest "how long outdated" clock starts when
  the *first* higher-major stable release shipped, not at latest's date.
- **Kiro credits never arrived** during the hackathon window, so the
  second half of the build ran on a different agent — see the honesty
  note in "How Kiro was used".

## Accomplishments that I'm proud of

- A fully working scan → haunt → exorcise → purify loop, verified
  end-to-end on real OSS repositories (mocha shows 14 tatarigami and 6
  purified yokai from its last release).
- 16 property tests plus ~230 unit/integration tests, all green.
- The mansion actually communicates: every visual effect (darkness,
  candles, petals, stamp) maps to data in the report.

## What I learned

Spec-driven development scales: writing invariants *before* code let the
agent implement against them, and hooks kept the loop honest. Also,
designing every animation as a data projection kept the spooky UI
accessible instead of decorative noise.

## What's next for Tsukumogami

P1 scope is already spec'd: live scans of public GitHub repos, a hyakki
yagyō timeline of yokai over history, stale-branch detection, and
publishing the Kiro power to the Agent Plugins registry
(`tsukumogami-cli` is already on npm).
```

## Built with

```
kiro, typescript, next.js, react, tailwindcss, node.js, mcp, vitest, fast-check, d3, vercel
```

## Try it out

```
https://tsukumogami.lolipop-now.app
https://github.com/mori-tt/tsukumogami
```

## Video

```
{YouTube の公開URL}
```

## Category

```
Costume Contest
```

## How Kiro was used

```markdown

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
```

## Bonus

- Blog Prize: {Zenn/Qiita/dev.to の公開URL} — blog-ja.md を第三者ブログに公開後に記入
- Social Blitz: {X/LinkedIn 投稿URL} — social.md の文案で #KiroweenHackathon26 から始めて投稿後に記入

## Explain how your project meets the main technology requirement（Kiro 使用の説明）

```markdown
Tsukumogami was built spec-first in Kiro. Each Kiro product used:

- **Kiro CLI (autopilot)** — implemented the entire core engine: the pnpm monorepo, the packages/core domain (taxonomy, stages, scores, ranking, markers, identity, diff, rooms, ofuda, scan orchestrator), and the first 171 unit + property tests. During the session, Kiro's spec review caught a wording bug in Property 6 before it reached code.

- **Specs (.kiro/specs/tsukumogami/)** — requirements.md (18 requirements), design.md (the algorithmic contract), tasks.md (task ladder with an explicit cut order). Design decisions were written before code — e.g., dependency age starts at the first higher-major stable release; yokai identity is a hash of file + kind + normalized text, never line numbers. vs. vibe coding: agents ran long autonomous stretches without drifting because every invariant was already written down and testable.

- **Steering docs (.kiro/steering/)** — product.md (every visual effect must represent data), tech.md (ports & adapters, no I/O in core), structure.md (monorepo layout), web-design.md (palette, typography, motion budget, calm-mode rule — the reason all animation can be disabled without losing information).

- **Agent hooks (.kiro/hooks/, 5 hooks)** — core-test-guardian (File Save on packages/core → run affected vitest), quality-gate (Agent Stop → typecheck + lint), devlog-scribe (Post Task Execution → append factual entry to docs/devlog.md), bestiary-sync (File Save on taxonomy.ts → keep bestiary/README consistent), session-omen (Session Start → run our CLI and print the repo's own curse level — dogfooding).

- **MCP (both directions)** — in: a browser-control MCP for self-review of the yokai art and every page (screenshot → critique → fix, 3 rounds in docs/devlog-images/). Out: our own MCP server (tsukumogami_scan/_list/_inspect/_exorcise) lets an agent find a yokai, read its ofuda fix-prompt, fix the code, and see purification reported back in the conversation on rescan.

- **Property-based testing** — 16 correctness properties, each a fast-check test at 200 runs. They caught bugs example tests missed: treemap dead space from cumulative file counts, identity drift across unrelated edits, semver edge cases in dependency evaluation.

- **Kiro powers (power/)** — the product ships as an installable power: plugin.json, mcp.json wiring `npx tsukumogami-cli mcp`, and an `exorcise` skill giving Kiro the full scan → inspect → exorcise → verify loop.

- **Parallel sessions** — the task ladder was split into two lanes (packages vs. apps/web) so work ran in parallel where the environment allowed.

- **Custom agents** — not used; the spec/hooks/steering model covered what personas would have duplicated.

Honest note: Kiro credits never arrived during the hackathon window. The first half (spec review, steering, hooks, core engine) was built in Kiro CLI; the second half (MCP server, web UI, packaging) was implemented by a different agent strictly against the spec in .kiro/ — documented as it happened in docs/devlog.md. That makes the project also an experiment in whether a Kiro-authored spec can faithfully drive another agent: it can.
```

## Describe your contribution

```markdown
Solo submission — my contribution was everything except typing the code:

- **Concept & design**: the tsukumogami premise and its core rule — every visual effect must represent real data. I designed the yokai taxonomy (wisp → yokai → ō-yōkai → tatarigami), the haunt index / 100-candle model, the omen mechanic, and the ofuda fix-prompt flow.

- **Spec & steering**: I wrote and iterated the .kiro/ spec (18 requirements, 16 correctness properties), steering docs, and the five agent hooks — the contract that everything else was built against.

- **Direction & review**: I directed the build across two agent environments — Kiro CLI for spec review, steering, hooks, and the entire core engine; then a second agent (Devin) strictly against the same spec for the MCP server, web UI, packaging, and dependency detection — reviewing each task's output against the spec and the property tests. docs/devlog.md records which agent produced what.

- **Ship work**: deployment to the live URL, publishing `tsukumogami-cli` to npm, the curse-gate CI workflow, the automated demo-video pipeline (TTS narration + Playwright capture + ffmpeg), and this submission.
```
