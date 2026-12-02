# About the project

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
