# Social Blitz drafts

Requirement: post must **start** with `#KiroweenHackathon26`, mention
your favorite thing about Kiro, and how it changed the way you build.
Replace `https://tsukumogami.lolipop-now.app` with the deployed site and `https://github.com/mori-tt/tsukumogami` with the repo.

## X (≤280 chars)

```text
#KiroweenHackathon26 My favorite thing about Kiro: specs with correctness properties. I wrote 16 invariants before any code and property tests caught real bugs (treemap dead space, semver edge cases) that examples missed. I now design invariants first, then let the agent build against them. 👻 https://tsukumogami.lolipop-now.app
```

## LinkedIn (long)

```text
#KiroweenHackathon26

I built Tsukumogami for Kiroween 2026 — it turns neglected TODOs, hacks, and outdated dependencies into Japanese yokai that evolve the longer you ignore them, and ships an MCP server so agents can exorcise them.

My favorite thing about Kiro: spec-driven development with correctness properties. Before writing code, the spec defined 16 invariants — like "a yokai's ID survives unrelated edits" and "diff partitions previous and current exactly." Each became a property-based test (fast-check, 200 runs), and they caught bugs my example tests never would — treemap dead space from cumulative values, and semver edge cases in dependency evaluation.

How it changed my approach: I used to write code first and tests later. Now I write invariants first and let the agent implement against them. Agent hooks kept the loop honest — affected tests on save, devlog after every task, a quality gate at stop.

The unexpected lesson: when Kiro's credits ran out mid-build, the spec was strong enough to drive a different agent without drift. A good spec outlives the tool that wrote it.

Demo: https://tsukumogami.lolipop-now.app
Code: https://github.com/mori-tt/tsukumogami
```
