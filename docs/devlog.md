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
- タスク: A0 spec 事前確認

### Kiroの使い方
- IDE / CLI:
- spec（Kiroのレビューで指摘された点・改訂した点）: Property 6 の「at least the rounded mean of all scores」が「top-20 の mean」と矛盾するように読めるため、design.md の Property 6 を「equals the rounded mean of the top 20 scores」に修正した
- steering:
- hooks:
- MCP:
- PBT（反例: 入力 → 原因 → 修正）:
- spec と vibe coding の比較:

### 困ったこと・判断したこと
-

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
