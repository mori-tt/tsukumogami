# Devlog

提出文（How Kiro was used）とブログの材料です。その日のうちに短く書いてください。箇条書きで十分です。スクリーンショットは `docs/devlog-images/` に保存してリンクします。

<!-- コピー用テンプレート
## YYYY-MM-DD

### やったこと
- タスク:

### Kiroの使い方
- IDE / CLI:
- spec（改訂した点・Kiroに指摘された点）:
- steering（追記したルールと理由）:
- hooks（発火して役に立った場面）:
- MCP:
- PBT（反例: 入力 → 原因 → 修正）:
- spec と vibe coding の比較:

### 困ったこと・判断したこと
-

### スクリーンショット
-
-->

## 2026-11-29

### やったこと
- spec と steering の初期ドラフトを Claude Code で作成（requirements / design / tasks、steering 4ファイル）
- タスク:

### Kiroの使い方
- IDE / CLI:
- spec（Kiroのレビューで指摘された点・改訂した点）:
- steering:

### 困ったこと・判断したこと
-

## 2026-12-02

### やったこと
- タスク A0: spec 事前確認 — Property 6 の「at least the rounded mean」文言が top-20 mean と乖離するため修正
- タスク 1: pnpm monorepo セットアップ完了
  - 作成: `pnpm-workspace.yaml`, `tsconfig.base.json`, `package.json`, `eslint.config.js`, `.npmrc`
  - `packages/core` (@tsukumogami/core): zod, vitest, fast-check。src/index.ts は空 export
  - `packages/cli` (@tsukumogami/cli): commander, p-limit, tsup, @types/node。shebang バナー付き
  - `apps/web` (@tsukumogami/web): package.json + tsconfig.json のみ（Next.js 本体はタスク14）
  - `scripts/generate-demo-data.ts`: プレースホルダー（タスク13で実装）
  - `LICENSE` (MIT, T Mori), `README.md` (見出しのみ), `.gitignore` に `*.tsbuildinfo` 追記
  - esbuild の onlyBuiltDependencies を pnpm-workspace.yaml に設定して `pnpm install` 通過
  - 確認: `pnpm install && pnpm typecheck && pnpm test && pnpm lint` 全部 ✓
- タスク 2: taxonomy, stage, score, ranking 実装。Property 3,4,5,6,7,16 の PBT 全200回 ✓
- タスク 3: markers, paths 実装。Property 1,2 PBT ✓。ユニットテスト26本
- タスク 4: hash(FNV-1a 64bit BigInt), identity, diff 実装。Property 8,9,10 PBT ✓
- タスク 5: zod schema (HauntingReport), rooms, summary, test/arbitraries 実装。Property 11,12,13 PBT ✓
- タスク 7: ofuda, ports, errors, scanRepository 実装。FakeRepoSource 統合テスト8本 ✓
- タスク 8: `pnpm test && pnpm typecheck && pnpm lint` 全部 ✓（171テスト）

### Kiroの使い方
- IDE / CLI: Kiro CLI で自走実装
- spec（Kiroのレビューで指摘された点・改訂した点）: Property 6 の文言を修正（top-20 mean を明記）
- steering: 適用（tech, structure, product）
- hooks: H1 (Core test guardian), H5 (Devlog scribe), H6 (Quality gate) を作成・動作確認
- MCP:
- PBT（反例: 入力 → 原因 → 修正）: なし（タスク1はロジックなし）
- spec と vibe coding の比較:

### 困ったこと・判断したこと
- esbuild の ignoredBuilds エラー: `.modules.yaml` を直接編集して解消。`pnpm-workspace.yaml` に `onlyBuiltDependencies: [esbuild]` を追加して再発防止
- `pnpm typecheck` は `apps/web` を除外（tsconfig のみ存在、Next.js 未インストール）: `--filter @tsukumogami/core && --filter @tsukumogami/cli` に変更
- `Thresholds` 型を `readonly` にした（`DEFAULT_THRESHOLDS` が `as const` で readonly なため）。spec には記載なかったが型安全のため採用
- `report/schema.ts` と `taxonomy.ts` / `ports.ts` で `Kind`, `Stage`, `Origin`, `RepoInfo` が重複 → `index.ts` で明示的にどちらを re-export するか指定して解消
- `packages/core` に `p-limit` を追加（`scan-repository.ts` で必要）: `pnpm --filter @tsukumogami/core add p-limit`

### core の公開 API 一覧（タスク8チェックポイント）

**domain:**
- taxonomy: `KINDS`, `STAGES`, `SPECIES`, `STAGE_INFO`, `CURSE_LEVELS`, `DEFAULT_THRESHOLDS`, `KIND_WEIGHTS`, `KIND_LABELS`, `speciesForKind`, `stagePlainWording`
- stage: `ageInDays`, `stageForAge`, `stageIndex`, `parseThresholds`, `omen`, `countEvolvingWithin`
- score: `kindWeight`, `hauntScore`, `hauntIndex`, `curseLevel`
- rank: `compareYokai`, `rankYokai`
- hash: `hash64Hex`
- identity: `normalizeText`, `assignIds`
- diff: `diffReports`
- paths: `isScannablePath`
- markers: `findMarkers`
- rooms: `roomOf`, `buildRoomTree`
- summary: `summarize`
- ofuda: `buildOfuda`

**report/schema:** `HauntingReportSchema`, `YokaiSchema`, `RoomNodeSchema`, `DiffSchema`, types

**scan:** `scanRepository`

**ports:** `RepoSource`, `PackageRegistry`, `ScanOptions`, `Origin`, `RepoInfo`

**errors:** `TsukumogamiError`

### design.md と実装の食い違い（タスク8）
- `diff.ts` の `diffReports` 第1引数: design.md は `prev: { yokai, scannedAt, hauntIndex }` → 実装で `DiffInput<T>` として定義。一致している
- `scan-repository.ts` の `tool.version`: design では `package.json` から読む想定だが、現在は "0.1.0" ハードコード → タスク10（CLI）で `package.json` から読むよう修正予定（実装の問題、spec は正しい）

### スクリーンショット
-

## 2026-12-01

### やったこと
- git init → GitHub public リポジトリ作成（mori-tt/tsukumogami）→ 初回push
- `.kiro/` が .gitignore に入っていないことを確認済み
- Kiroクレジットを申請
- 残り日数に合わせて spec・steering・runbook の計画を改訂（外部のAIツールで下書き。Kiroでのレビューはこの後）
  - 日程を4日に圧縮し、レーンA（packages）/レーンB（apps/web）の並列化、毎晩のゲート、削る順番（Cut ladder）を tasks.md に追加
  - 依存パッケージ検出（タスク6）を P0-late に後回し。P1（タスク20〜23）は今回やらない
  - Costume Contest 向けに「演出は必ずデータを表す」方針で見せ場を4つ追加：百物語の蝋燭ゲージ、灯り、封の朱印、成仏と蝋燭の再点灯
  - 予兆（次の段階まで何日か）を追加し、Property 16 として定義
  - MCP の再スキャンで「前回から成仏した妖怪」を返す要件を追加（Kiroの会話の中でお祓いが完結する）
  - 配布（npm 公開、Kiro power、CI の祟りゲート）を Requirement 18 として追加
  - 2026年版の hook トリガー（Post Task Execution / Pre Tool Use / Session Start）に合わせて hooks を8本に再設計
- タスク:

### Kiroの使い方
- IDE / CLI:
- spec（Kiroのレビューで指摘された点・改訂した点）:
- steering（追記したルールと理由）:
- hooks（発火して役に立った場面）:
- MCP:
- PBT（反例: 入力 → 原因 → 修正）:
- spec と vibe coding の比較:

### 困ったこと・判断したこと
- 予定より2日遅れての開始。P1（タスク20〜23）は切り捨て前提で P0 の完成度を優先する方針にした

### スクリーンショット
-

## 2026-12-03

### やったこと
- Kiro クレジットが未着のため待機中。再開に備えて外部ツール（Devin）で現状検証と手順書を整備
  - 検証: `pnpm install` / `pnpm test`（core 171 + cli 9 + web 4）/ `pnpm typecheck` / `pnpm lint` / `web build` 全通過
  - tasks.md: タスク 14・15.x が未チェックだったので実態どおり `[x]` に更新（コミット 1207b9a〜e9a2028 で実装済み）
  - `.playwright-mcp/` を `.gitignore` に追加
  - タスク 15.2・15.3 の仕上げ分（SVGR 化・CalmModeProvider の mounted 追加）が未コミットで残っているのを確認 → コミット待ち
  - デモリポジトリ候補を実測で確定: mochajs/mocha（v12.0.0→HEAD で成仏1件）、jshint/jshint（2.12.0→HEAD で2件）。落選: axios/express（マーカー0）、webpack（72,552ファイル）、koa/jekyll（2〜3件）
  - `docs/runbook/resume-12-03.md` を作成（再開手順・デモリポジトリ確定値・到着時刻別 Cut プラン）

### Kiroの使い方
- IDE / CLI: クレジット待ちのため本日は実装作業なし（ドキュメント整備のみ外部ツールで実施）

### 困ったこと・判断したこと
- クレジット到着が遅れた場合の分岐を手順書に明記（Kiro Free/Pro トライアルでの継続、または MCP 実装のみ別手段＋提出文に正直に記載）

## 2026-12-03 (2)

### やったこと
- タスク11: MCP サーバー実装（Devin で実施 — クレジット未着のため）
  - `mcp/cache.ts`: スキャン結果のキャッシュ（key = HEAD SHA + `git status --porcelain` のハッシュ）。同一キーなら再スキャンをスキップ
  - `mcp/tools.ts`: `tsukumogami_scan` / `_list` / `_inspect` / `_exorcise` の4ツール。Markdown 表 + structuredContent を返す。re-scan で差分があれば成仏ブロック（"✨ N yokai purified"）を先頭に挿入
  - `mcp/server.ts` + `commands/mcp.ts`: `McpServer` + `StdioServerTransport` 配線（ログは stderr のみ）
  - `LocalGitSource` に `root` getter と `statusPorcelain()` を追加
  - SDK: `@modelcontextprotocol/sdk@1.32.2`（2026-10-23 公開、7日超ルール適合）
  - テスト: `InMemoryTransport.createLinkedPair()` + `Client` で E2E。成仏テスト（マーカー削除→コミット→refresh再スキャン→purified 表示）を含む 19 テスト全通過
  - 実機スモーク: `node dist/index.js mcp` に JSON-RPC を流して initialize + scan を確認（本リポジトリで 58 wisps 検出）

### Kiroの使い方
- IDE / CLI: クレジット未着のため本タスクは外部ツール（Devin）で実施

### 困ったこと・判断したこと
- SDK のツール結果型は index signature が必要（`ToolResult` に `[key: string]: unknown` を追加）
- 無効な引数は throw ではなく `isError: true` のツール結果として返る SDK 仕様に合わせてテストを修正

## 2026-12-03 (3)

### やったこと
- タスク13: デモデータ生成（`tools/generate-demo.ts` + `demo/`）。mochajs/mocha v12.0.0→HEAD（成仏6・祟り神14・祟り度91）、jshint 2.11.0→HEAD、jquery 4.0.0→HEAD の3レポート。隠し `--now` フラグで旧ref基準の日付計算に対応
- タスク16+17: Web UI 全実装＋Playwright での視覚検証
  - MansionMap（d3 treemap + zoom + breadcrumb）、Room、LanternGlow、CandleGauge、StageCounts、Ofuda、YokaiList、YokaiScroll（focus trap・Esc・focus restore・`?yokai=`）、PurificationBanner（petal アニメ）、FileDrop、SoundProvider、ランディング/`/r/[owner]/[repo]`/`/report`/`/bestiary`/OG画像
  - 視覚検証で実バグ3件を修正: (1) `<button>` 内 `<button>` の hydration エラー（Room を絶対配置ボタン＋兄弟スプライト構造に）、(2) treemap が ~63% 幅しか使わない（`fileCount` は累積値なので内部ノードは `.sum` 寄与0に）、(3) `.paddingOuter` が `paddingTop` を上書きする d3 仕様（呼出順入替）
  - Tailwind v4 が webpack で未コンパイルだった問題を `@tailwindcss/postcss` で解決
- タスク18.3: `.github/workflows/curse-gate.yml`（CLI build → `scan . --no-deps --fail-on tatarigami`）。自リポは PEACEFUL で exit 0 を実機確認
- タスク18.2: アクセシビリティパス — 375px オーバーフロー修正（Header・CandleGauge）、コントラスト実測（washi/night 15.16, lantern/night 9.03, spirit/night 13.35 は AAA；shu/night 4.23 → `shu-bright` #e04a24 で 4.64、washi 上の小さい赤は `curse` 5.56 に変更）、キーボード/Esc/フォーカス復帰/calm mode 検証済み
- タスク19: README 全面執筆（英語）
- タスク24.1/25: `power/`（Agent Plugins 形式 + MCP + exorcise SKILL）、npm 公開名を `tsukumogami-cli` に確定（`tsukumogami` は取得済みだった）、`npx` 表記へ統一、`pnpm pack` 検証済み
- タスク6: 依存パッケージ検出を前倒し実装
  - `domain/dependencies.ts`: `evaluateDependency`（minVersion 基準、major≥1 差、nextMajor の公開日が年齢、無効range/未来公開/パース不能は silently skip）
  - `adapters/npm-registry.ts`: fetch + `AbortSignal.timeout(10s)` + メモリキャッシュ（失敗もキャッシュ）
  - scan-repository: package.json 走査・名前 dedupe・150件 cap（DEPS_CAPPED）・≤8並行・失敗は REGISTRY_FAILED warning
  - CLI scan / MCP cache に registry 配線。実機で本リポ自身をスキャン → 10件検出（@types/node 20→26 で -6 majors 等）・warning 0
  - Property 14（semver 整合）+ 単体12 + FakeRegistry 統合5 + adapter fixture 6 テスト

### Kiroの使い方
- IDE / CLI: クレジット未着のため本セッションも外部ツール（Devin）で実施。power/ と MCP サーバーは Kiro から使う道具なので、クレジット到着後に Kiro 側での実演エビデンスを取得する

### 困ったこと・判断したこと
- `semver.validRange("")` は `*` と同等（minVersion 0.0.0）— 空文字は invalid ではないことに注意
- `workspace:*` 等の無効 range は registry フェッチ**前**に除外しないと REGISTRY_FAILED warning が出て「silently skip」に違反する → 収集段階で `validRange` フィルタ
- npm `time` map の `created`/`modified` キーはアダプタで除外（`published` には版のみ）
- d3 treemap は内部ノード自身の value 分の面積を残す — 累積 `fileCount` をそのまま渡すと死にスペースができる

## 2026-12-03 (4)

### やったこと
- コミットメッセージから Devin トレーラーを全除去（8件、未push分のみ書き換え）
- `output: 'export'` 化 → `out/` 静的エクスポート。ローカル静的サーバーで全ルート+hydration検証
- favicon を鳥居アイコン（app/icon.svg）に差替え、cna 残り素材削除
- Lolipop Deploy Now へのデプロイ成功（ユーザー実施: core を `apps/web/vendor/` に vendoring + webpack/vitest alias + `trailingSlash`）
- 提出物: `docs/submission/` に about.md・how-kiro-was-used.md・video-script.md（no-Kiro版=MCP Inspector実演）・social.md・blog-ja.md を作成

### Kiroの使い方
- クレジット未着。提出文には「前半Kiro CLI（core+hooks+spec review）、後半Devin」を正直に記載

### 困ったこと・判断したこと
- Deploy Now は monorepo の workspace:* を解決できない → vendor + alias で回避（ユーザーの対応）
- 動画のKiro MCPデモは不可能 → MCP Inspector で tool 実演に切替
