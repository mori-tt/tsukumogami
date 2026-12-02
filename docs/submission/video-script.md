# Video script — Tsukumogami (no-Kiro variant)

> **Status: RECORDED.** The video was generated automatically by `tools/video/` (TTS narration + Playwright capture + ffmpeg). Output: `tools/video/out/tsukumogami-demo.mp4` (2:06, 1080p30). The actual narration text lives in `tools/video/narration.mjs`; this document keeps the human-readable shot list.

Target: **2:45–2:55** (hard limit 3:00). Narration in English. No BGM
(licensed music is prohibited). Record at 1920×1080, hide bookmark bar
and notifications, bump editor font size.

Since Kiro credits never arrived, the MCP demo runs through the
**MCP Inspector** instead of a Kiro conversation. Everything else is
identical to the runbook plan.

## Pre-flight checklist (before pressing record)

```bash
cd kiroween
pnpm --filter tsukumogami-cli build     # fresh dist for MCP/CLI shots
# terminal tab A (MCP Inspector):
npx @modelcontextprotocol/inspector node packages/cli/dist/index.js mcp
# → inspector UI on http://localhost:6274 — open it in a second browser window
```

- [ ] Two browser windows ready: (1) deployed site, (2) MCP inspector
- [ ] Repo open in editor at `.kiro/` tree visible
- [ ] Terminal at repo root, prompt clean, font large
- [ ] Practice the inspect→exorcise→scan flow once in the inspector

## Storyboard

| Time | Screen | Action | Narration |
|---|---|---|---|
| 0:00–0:15 | Black card: 付喪神 → wall of grep TODO hits fading into the mansion | Cut or slow-dissolve | "In Japanese folklore, objects neglected long enough gain a spirit — tsukumogami. Your codebase has them too." |
| 0:15–0:30 | `grep -rn TODO lib/` scrolling on a real repo | Scroll slowly | "Every team has TODOs, hacks, and outdated dependencies nobody owns. A grep list is easy to ignore. A curse god living in your API folder is not." |
| 0:30–1:10 | Deployed site `/` → click mocha card | Watch candles blow out → mansion map → zoom into `test` floor → click a tatarigami sprite → scroll: origin, omen, **"react 17 → 19, 2 majors behind"** line → copy ofuda (vermilion seal) → toggle calm | "This is mocha, a real OSS repo, scanned by Tsukumogami. Every candle that's out is a point of haunting — 91 of 100 here. Each directory is a room; darker means more haunted. TODOs become paper lanterns, FIXMEs broken umbrellas, outdated packages straw sandals. They evolve with age — wisp to tatarigami — and the scroll shows the omen: days until the next evolution. The ofuda is a ready-made fix prompt — copying it seals it with a vermilion stamp. Calm mode strips the motion, keeps the data." |
| 1:10–2:00 | MCP Inspector window | Tools tab → `tsukumogami_list` (run on the demo repo path) → `tsukumogami_inspect` on a tatarigami → `tsukumogami_exorcise` returns the ofuda prompt → after a fix, `tsukumogami_scan` returns the **purified** block | "The same eyes are exposed over MCP, so any agent — Kiro, Claude Code, Cursor — can see the yokai. Here through the MCP inspector: list the worst offenders, inspect one, and the exorcise tool hands back its ofuda — the fix prompt. Fix the code, rescan, and the server reports the purification in the response itself." |
| 2:00–2:40 | Editor: `.kiro/` tree → requirements/design/tasks panes → `hooks/*.json` → `pnpm test` output scrolling (230 tests) → `.github/workflows/curse-gate.yml` | Slow pans / quick cuts | "It was built spec-first in Kiro: eighteen requirements, sixteen correctness properties — every one a property-based test. Agent hooks run affected tests on save, write the devlog after every task, and print the repo's own omen at session start. A curse-gate workflow fails CI on curse gods. The second half shipped on schedule even after Kiro's credits ran out — the spec was strong enough to drive another agent without drift." |
| 2:40–2:55 | Landing page hero → URL + GitHub on card | Hold 3 s | "Tsukumogami. Your neglected code comes back to haunt you. Try it at https://tsukumogami.lolipop-now.app." |

## Recording tips

- **MCP inspector path**: if `tsukumogami_scan` on the demo repo is slow
  (registry lookups), pass `includeDependencies: false` in the inspector
  form, or pre-warm by scanning once before recording.
- If the inspector won't cooperate on camera, fallback: terminal +
  `node packages/cli/dist/index.js mcp` won't show JSON-RPC readably —
  instead run the CLI directly (`scan`, `list`) and *say* "the same
  tools are exposed over MCP" while showing `power/mcp.json` in the
  editor.
- Keep each web interaction under ~8 s; cut dead air in the edit.
- Export H.264, upload to YouTube **public**, confirm duration < 3:00.

## Fact check (all verified)

- mocha demo: haunt index 91, 14 tatarigami, 2 ō-yōkai, 1 yōkai,
  6 purified — safe to quote.
- 16 properties, ~230 tests, 5 hooks, 18 requirements.
- "2 majors behind" depends on which yokai is clicked — pick any
  `outdated-dependency` and read its actual numbers on camera.
