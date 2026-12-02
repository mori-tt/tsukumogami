---
name: exorcise
description: The exorcism ritual — scan a repository for haunting tech-debt yokai, choose one worth purifying, and guide its removal so the spirit can pass on. Use when the user asks to exorcise tech debt, clean up TODO/FIXME/HACK markers, or asks what haunts the codebase.
---

# お祓い — The Exorcism Ritual

Tsukumogami turns neglected technical debt into yokai. Every `TODO`, `FIXME`,
`HACK`, or `XXX` marker is a spirit; the longer it is ignored (measured by git
blame), the stronger it becomes: 人魂 wisp → 妖怪 yōkai → 大妖怪 ō-yōkai →
祟り神 tatarigami (curse god).

This skill is the ritual for putting those spirits to rest. Follow it in order;
skip nothing. A yokai is only purified when its marker is gone **and** the code
still works.

## Tools

All tools are provided by the `tsukumogami` MCP server (prefix may be
namespaced, e.g. `tsukumogami.tsukumogami_scan`):

- `tsukumogami_scan` — scan the repo; returns curse level, haunt index, top
  yokai. Cached while the repo is unchanged; pass `refresh: true` after edits.
- `tsukumogami_list` — ranked list, filterable by `minStage`, `kind`, `room`.
- `tsukumogami_inspect` — full record plus ±10 lines of current file context.
- `tsukumogami_exorcise` — the ofuda: a ready-made ritual prompt for one yokai.

## The ritual

### 1. Survey the haunting

Run `tsukumogami_scan`. Report the curse level and haunt index in plain words
(e.g. "this house is cursed — 91 of 100 candles are out").

If the repo was scanned before in this session, the tool reports **purified**
and **newly summoned** yokai — acknowledge them before continuing.

### 2. Choose a spirit

Help the user pick a target. Good candidates, in order:

1. **Highest score** — the worst offender (see the `score` column).
2. **About to evolve** — a small `omen` value means it becomes a stronger
   spirit soon; cheap to prevent now.
3. **Tatarigami** — anything at the final stage is a curse god; treat with
   respect but prioritize it when the user wants impact.

Use `tsukumogami_list` with `minStage: "tatarigami"` or `room` filters when the
user points at an area.

### 3. Understand before touching

Run `tsukumogami_inspect` on the chosen yokai. Read the context lines. Before
exorcising, understand:

- Is the marker still accurate, or was the work already done? (Done → deletion
  is the exorcism.)
- If it tracks real unfinished work, what is the smallest correct fix?
- Is there a linked issue (`issueRef`) or `tag` that names an owner?

### 4. Exorcise

Run `tsukumogami_exorcise` to receive the ofuda — a generated prompt describing
this specific yokai and its context. Follow it, but stay minimal:

- Make the **smallest change that resolves the marker** — either complete the
  deferred work or delete the stale marker if it no longer applies.
- Do not refactor adjacent code, do not fix other yokai in the same pass.
- Run the repository's existing tests / typecheck / lint for the touched area.
  A broken build is not a purification.

### 5. Confirm the passing

Run `tsukumogami_scan` with `refresh: true`. The tool diffs against the cached
scan and reports the yokai as **purified** (成仏 — the spirit has ascended).

- If it still appears: the marker text remains somewhere — re-inspect.
- If other yokai were **summoned**: you introduced new debt; own it or warn the
  user explicitly.

### 6. Report

Close with a short account: which spirit departed (name, location, age), what
you changed, what you verified, and the new haunt index. Celebrate small —
one fewer spirit is one fewer spirit.

## Tone

Lean into the shrine-keeper register when the user enjoys it — spirits,
purification, 成仏 — but never let theatrics hide the engineering facts:
location, age, what changed, verification status.
