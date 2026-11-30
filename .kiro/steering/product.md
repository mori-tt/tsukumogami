---
inclusion: always
---

# Product: Tsukumogami

## One-liner

Tsukumogami turns neglected technical debt into yokai so teams can *see* what is rotting in their codebase — and exorcise it.

> In Japanese folklore, *tsukumogami* (付喪神) are household objects that gain a spirit after being neglected for a long time. Neglected code does the same.

Tagline: **"Your neglected code comes back to haunt you."**

## Hackathon context

- Kiroween 2026, category: **Costume Contest** (a haunting UI whose spooky design enhances the app's function).
- Submission deadline: 2026-12-04 14:00 PT (2026-12-05 07:00 JST). Solo developer, ~4 days. Scope every decision accordingly; the schedule and cut ladder live at the top of `.kiro/specs/tsukumogami/tasks.md`.
- Judging: Potential Impact, Technological Implementation (depth of Kiro usage), Design, Innovation, Presentation (3-minute video).

## Problem

TODO / FIXME / HACK comments and outdated dependencies are invisible. They pile up silently, nobody owns them, and a flat `grep` list is too dull to act on. Teams cannot tell which debt is old, where it concentrates, or what to fix first.

## Target users

- Primary: developers and tech leads maintaining a codebase older than ~6 months.
- Secondary: OSS maintainers who want to show contributors where help is needed.
- In-editor: developers using Kiro (or any MCP client) who want an agent to find and fix the oldest debt.

## Core idea: scary = urgent

The horror is functional, not decoration:

- **Age → evolution.** Debt starts as a harmless wisp (hitodama) and evolves into a yōkai, an ō-yōkai, and finally a tatarigami (curse god) as it ages.
- **Kind → species.** Each kind of debt has its own yokai, so the type is recognizable at a glance.
- **Location → haunted mansion.** Directories are rooms; the darkest rooms need attention first.
- **Fixing → exorcism.** Every yokai carries an *ofuda* (charm): a ready-to-use fix prompt. When the debt disappears in a later scan, the yokai is *purified* with an animation.
- **Urgency → omen.** Each yokai shows how many days remain until it evolves ("Becomes a Tatarigami in 12 days"), so the next thing to fix is obvious.
- **Repository health → Hyakumonogatari candles.** In the Edo ghost-story game, one of 100 candles is blown out after each tale. Here the haunt index is the number of candles already out; exorcisms relight them.

## Product principles

1. **Blame the yokai, never the person.** Copy never shames authors. Author names are optional, and always hidden in demo data and web live scans.
2. **Scary but readable.** Stage is conveyed by shape, size, and a text label — never by color or motion alone.
3. **Calm mode is first-class.** Respect `prefers-reduced-motion`; a toggle removes flicker, shake, and looping motion.
4. **Transparent scoring.** The bestiary page explains exactly how age and kind map to stage and score.
5. **Works where developers are.** The CLI and MCP server are first-class; the web app is the showcase and viewer.
6. **Local-first and private.** Uploaded reports are parsed in the browser and never sent to a server.

## Surfaces

| Surface | Purpose | Priority |
|---|---|---|
| `packages/core` | Detection, classification, scoring, identity, diff, omen, ofuda, report schema | P0 |
| CLI `tsukumogami scan` | Scan a local git repo → `haunting.json` + terminal summary | P0 |
| MCP server `tsukumogami mcp` | Let Kiro / agents scan, list, inspect, and exorcise yokai; reports purification between scans | P0 |
| Web app | Landing, candle gauge, haunted mansion, yokai scroll + ofuda seal, list view, bestiary, report upload | P0 |
| CI curse gate | GitHub Actions workflow with `--fail-on tatarigami` | P0 |
| Outdated npm dependencies (Bake-zōri) | Registry lookups | P0-late |
| npm package + Kiro power | `npx` install; one-click Kiro power with an exorcism skill | P0-late |
| Web live scan of public GitHub repos | "Paste a URL" experience | P1 |
| Hyakki Yagyō timeline | Night parade of yokai ordered by age | P1 |
| Stale branches (Funayūrei) | Abandoned branches as ghost ships | P1 |

## Demo story (must work end-to-end for the video)

1. Open the web app → pick a pre-scanned OSS repo → the candle gauge shows how many of the 100 candles are out → the haunted mansion appears.
2. Click the darkest room → find a tatarigami (a TODO older than a year) → open its scroll → copy the ofuda (the 封 seal stamps).
3. In Kiro, ask "Which yokai haunt this repo?" → the MCP server returns the worst ones → Kiro exorcises one → the refreshed scan reports "1 yokai purified" inside the conversation.
4. Rescan with `--previous` and upload the report → the web app shows the yokai ascending and the candles relighting.

## Out of scope

- OAuth, accounts, private repo access from the web, server-side persistence.
- AST-level code analysis (detection is comment-marker based).
- Dependency ecosystems other than npm.
