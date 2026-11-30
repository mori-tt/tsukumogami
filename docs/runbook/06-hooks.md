# 06. Agent Hooks の作成文

Kiroの **Hooks** パネルで「+」を押し、自然言語の入力欄に下の ```` ```text ```` を貼ります（チャットで「次の内容で hook を作って」と頼んでもよい）。Kiroが `.kiro/hooks/<id>.json` を生成するので、トリガーと対象ファイルが表の内容と合っているか確認して保存します。

- hook の中身は審査員が読むので**英語**で書いてあります
- 2026年版のトリガー名（File Save / Agent Stop / Post Task Execution / Pre Tool Use / Session Start）で表を書いています。IDE では Manual トリガーは legacy 扱いなので使いません
- 作ったら一度わざと発火させて動くことを確認し、devlog に「何を自動化し、何が良くなったか」を書きます（H5 を作った後は H5 が事実の部分を自動で追記します）

| # | 作るタイミング | トリガー | 対象 |
|---|---|---|---|
| H1 | タスク1の後 | File Save | `packages/core/src/**/*.ts` |
| H5 | タスク1の後 | Post Task Execution | spec のタスク |
| H6 | タスク1の後 | Agent Stop | — |
| H2 | タスク2の後 | File Save | `packages/core/src/domain/taxonomy.ts` |
| H8 | タスク10の後 | Session Start | — |
| H7 | タスク12-1の後（MCP接続後） | Pre Tool Use | MCP ツール `tsukumogami_exorcise` |
| H3 | タスク12の後 | File Save | `**/*.{ts,tsx}` |
| H4 | タスク14の後 | File Save | `apps/web/components/**/*.tsx` |

---

## H1 — Core test guardian

```text
When a TypeScript file under packages/core/src/ is saved, run only the tests related to that module: the matching *.test.ts and *.property.test.ts files next to it (use `pnpm --filter @tsukumogami/core exec vitest run <files>`). If there are no matching test files, say so and suggest which tests are missing. If a test fails, explain the failure in two or three sentences, including any fast-check counterexample, but do not modify any files. Keep the response short.
```

## H6 — Quality gate on agent stop

```text
When the agent finishes a task, run `pnpm typecheck` and `pnpm lint` from the repository root. If both pass, reply with a single line "Quality gate passed." If either fails, list each error with file:line and a one-line suggested fix. Do not modify files automatically.
```

## H2 — Bestiary sync

```text
When packages/core/src/domain/taxonomy.ts is saved, check that everything derived from it is still consistent: the bestiary table in README.md, the "Taxonomy content" tables in .kiro/specs/tsukumogami/design.md, and any species, stage, or curse level names used in apps/web (they must be read from taxonomy, never hard-coded). Report every mismatch. Update README.md and design.md to match taxonomy.ts, but only report problems found in apps/web without editing them.
```

## H5 — Devlog scribe (Post Task Execution)

```text
After a spec task in .kiro/specs/tsukumogami/tasks.md finishes, append a factual entry to docs/devlog.md under the heading for today's date (create "## YYYY-MM-DD" with the template sections if it does not exist yet). Write in Japanese, as 3 to 6 short bullet points under "### やったこと" and "### Kiroの使い方": the task number and title, the files created or changed (from `git status --porcelain`), the verification commands that were run and whether they passed, any fast-check counterexample (input → cause → fix), and any question the agent had to ask because the spec was unclear. Only record facts visible in this session or in git; never invent results. Do not edit any other file.
```

## H7 — Ritual check before an exorcism (Pre Tool Use)

```text
Before the MCP tool tsukumogami_exorcise runs, check the working tree with `git status --porcelain`. If it is clean, reply with one line: "The ritual may begin." If it is not clean, list the changed files and ask the developer to commit or stash them first, so that each exorcism is a single focused commit and the purification diff stays readable. Do not modify any files.
```

## H8 — Omen at session start (Session Start)

```text
At the start of a session, if packages/cli/dist/index.js exists, run `node packages/cli/dist/index.js scan . --no-deps --format json` and reply with one line in this format: "Omen: <curse level kanji> <curse level> (haunt index N) — K yokai will evolve within 30 days." using summary.curseLevel, summary.hauntIndex, and the number of yokai whose next stage is at most 30 days away according to options.thresholds. If the CLI is not built yet, reply "Omen: the CLI is not built yet." Do not write haunting.json to the repository; use --out with a path in the system temp directory.
```

## H4 — Accessibility and calm-mode reviewer

```text
When a React component under apps/web/components/ is saved, review only that file against .kiro/steering/web-design.md. Check: every interactive element is a real button or link and is keyboard reachable; yokai sprites have the aria-label format from the steering; stage is not conveyed by color alone; every animation is disabled or reduced when calm mode is on (useCalmMode or the data-calm CSS rule); dialogs move and restore focus; species/stage/curse names come from taxonomy. Reply with a short checklist of violations with line numbers, or "No issues found." Do not edit files.
```

## H3 — No orphan yokai (dogfooding)

自作の MCP サーバーを開発中のKiroが使う hook です。審査で一番語れるポイントになります。

```text
When a .ts or .tsx file is saved, look for TODO, FIXME, HACK, or XXX comments that were added in this save (compare against `git diff --unified=0 -- <file>`). Every new marker must reference an issue, like TODO(#12): ... If a new marker has no issue reference, warn the developer: name the line, explain that it will become a yokai, and suggest a tagged version of the comment. Then call the tsukumogami MCP tool tsukumogami_list with room set to the file's directory and minStage "yokai", and mention how many older yokai already haunt that room. Do not edit files.
```

---

## devlogに書くこと（hookごとに）

- 何を自動化したか（1行）
- 実際に発火して役に立った場面（例：H1 が Property 5 の反例をその場で出した）
- 調整したこと（例：H3 の出力が長すぎたので短くした）
