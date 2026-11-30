# 06. Agent Hooks の作成文

Kiroパネルの **Agent Hooks** で「+」を押し、自然言語の入力欄に下の ```` ```text ```` を貼ります。Kiroが hook の設定（`.kiro/hooks/` 配下のファイル）を生成するので、トリガーと対象ファイルが表の内容と合っているか確認して保存します。

- hook の中身は審査員が読むので**英語**で書いてあります
- トリガー名はKiroのバージョンによって違うことがあります。近いものを選んでください
- 作ったら一度わざと発火させて動くことを確認し、devlog に「何を自動化し、何が良くなったか」を書きます

| # | 作るタイミング | トリガー | 対象 |
|---|---|---|---|
| H1 | タスク1の後 | ファイル保存 | `packages/core/src/**/*.ts` |
| H6 | タスク1の後 | エージェント停止時（Agent Stop） | — |
| H2 | タスク2の後 | ファイル保存 | `packages/core/src/domain/taxonomy.ts` |
| H5 | タスク13の後 | 手動 | — |
| H4 | タスク14の後 | ファイル保存 | `apps/web/components/**/*.tsx` |
| H3 | タスク12の後 | ファイル保存 | `**/*.{ts,tsx}` |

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

## H5 — Regenerate demo data

```text
Manual hook. Run `pnpm demo:generate`. When it finishes, validate every JSON file in apps/web/public/demo/ against HauntingReportSchema from @tsukumogami/core, then summarize each repository in one line: owner/repo, curse level, haunt index, total yokai, purified count from the diff. Report any validation errors with the JSON path.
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
