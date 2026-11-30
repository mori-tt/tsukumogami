# 01. steering と spec のレビュー（12/1）

目的は2つあります。仕様の穴を実装前に潰すことと、「Kiroでspecを改訂した」という実績を作ることです。**日程が押しているので60分で打ち切る**。時間がなければ Step 1・2・4 だけ行い、Step 3（design）は実装中に Kiro が質問してきた点で代える。

無料枠のクレジットを節約するため、指摘は「重要度順に最大5個」に減らしてもよい。

最初に [README.md](README.md) の「新しいチャットを開くたびに最初に貼る」を貼ってから始めます。

---

## Step 1. steering のレビュー

```text
.kiro/steering/ の4ファイル（product.md, tech.md, structure.md, web-design.md）を読んで、次の観点で問題点を重要度順に最大10個挙げてください。まだファイルは編集しないでください。
- ファイル間の矛盾
- 実装時にAIエージェントが迷いそうな曖昧さ
- 5日間・1人で作るには過剰な要求
各指摘には「どのファイルのどこか」と「修正案」を付けてください。
```

指摘を読み、採用するものを選んでから貼ります（`{ }` の中を書き換える）。

```text
指摘のうち {1, 3, 4} を採用して steering を更新してください。採用しなかった指摘は理由を一言添えて一覧にしてください。
```

## Step 2. requirements のレビュー

```text
.kiro/specs/tsukumogami/requirements.md をレビューしてください。観点:
- EARS形式として、テストできない・曖昧な受け入れ基準
- requirements と design.md の食い違い
- 抜けている異常系
重要度順に最大10個。まだ編集しないでください。
```

```text
指摘のうち {番号} を requirements.md に反映してください。要件番号は変えないでください（tasks.md が番号を参照しているため）。新しい受け入れ基準は既存要件の末尾に追加してください。
```

## Step 3. design のレビュー

```text
.kiro/specs/tsukumogami/design.md をレビューしてください。観点:
- requirements.md の各受け入れ基準が、design のどこで実現されるか対応表を作り、対応のないものを挙げる
- Correctness Properties（Property 1〜16）が fast-check で実装可能か。ジェネレーターの作り方に問題があるものを挙げる
- インターフェース（ports.ts、各 domain モジュール）の型の矛盾
まだ編集しないでください。
```

```text
指摘のうち {番号} を design.md に反映してください。Property の番号は変えないでください。
```

## Step 4. tasks のレビュー

```text
.kiro/specs/tsukumogami/tasks.md をレビューしてください。観点:
- タスクの依存順序の誤り（冒頭の Schedule 表のレーンA/Bの並列化で衝突するものも）
- 1回の依頼で終わらないほど大きいタスク（分割案を出す）
- requirements の参照漏れ
- 12/4 15:00 のデプロイまでに P0 を終えるのに危険なタスクと、Cut ladder の順番の妥当性
まだ編集しないでください。
```

```text
指摘のうち {番号} を tasks.md に反映してください。タスク番号を振り直す場合は、docs/runbook/ のファイルが番号を参照していることに注意し、番号を変えずに「2.6」のような枝番追加で対応してください。
```

## Step 5. 確定してコミット

```bash
git add -A
git commit -m "docs(spec): refine steering and spec after Kiro review"
git push
```

## devlogに書くこと

- Kiroに指摘された主な問題と、採用・不採用の理由
- 「spec駆動にしたことで、実装前に気づけたこと」の具体例を1つ

次は [02-core.md](02-core.md)。
