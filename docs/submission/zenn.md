---
title: "技術負債を妖怪に変える「Tsukumogami」を作った話 — Kiro の spec 駆動開発と16の正しさの性質"
emoji: "👻"
type: "tech"
topics: ["kiro", "ハッカソン", "mcp", "ai", "typescript"]
published: true
---

> この記事は **Kiroween 2026 ハッカソン** の一環として書いています。

## 道具は、百年放っておくと化ける

日本の folklore には「付喪神（つくもがみ）」という概念があります。百年間放置された道具には魂が宿り、持ち主を怨んで化けて出る、という話です。

コードベースにもいます。誰のものでもない `TODO` コメント。3年前の「とりあえず」の `FIXME`。もう2メジャー遅れている依存パッケージ。`grep` で一覧を出すことはできますが、一覧は簡単に無視できます。でも **`api/` ディレクトリに祟り神が住み着いている** と言われたら、無視しづらくないですか？

**Tsukumogami** はそういうツールです。技術負債をスキャンして、一つひとつを「妖怪」として可視化し、AIエージェントの手で成仏（解消）させます。Kiroween 2026 の **Costume Contest**（コード・ヘルス系ツールに仮装を着せる部門）への参加作品です。

https://tsukumogami.lolipop-now.app

[画像: お屋敷マップのスクリーンショット — mochajs/mocha の屋敷（docs/screenshots/mansion-mocha.png）]

## 作ったもの

### 1. スキャナ（CLI — npm公開済み）

```bash
npx -y tsukumogami-cli scan .
```

git リポジトリを走査して、`TODO` / `FIXME` / `HACK` / `XXX` のマーカーコメントと、メジャーバージョンが遅れている npm 依存を拾い上げます。

ポイントは**齢の測り方**です。コメント系は `git blame` で「書かれた日」を特定。依存パッケージは「現在の最新版の公開日」ではなく「**最初の上位メジャー安定版が出た日**」を齢の起点にしています — 「遅れ始めてから何日経ったか」のほうが正直な計測だからです（このルールも spec に明記してあります）。

齢に応じて妖怪が4段階で進化します：

```text
人魂 (wisp)  →  妖怪 (yōkai)  →  大妖怪 (ō-yōkai)  →  祟り神 (tatarigami)
```

各妖怪は「予兆（omen）」— 次の進化まであと何日か — を持ち、ID は `ファイル + 種類 + 正規化テキスト` のハッシュで安定しています。行番号は含みません。だから周辺コードを編集しても妖怪の同一性が保たれ、「本当に成仏したか」をスキャン間の diff で証明できます。

### 2. お屋敷 UI（Next.js 静的エクスポート）

スキャン結果を「お化け屋敷」として描画します。

- **百物語の蝋燭ゲージ** — 江戸の怪談遊びにならい、haunt index 1ポイントごとに蝋燭が1本消えます。デモの mocha は 99/100。ほぼ全滅です
- **屋敷マップ** — ディレクトリ = 部屋の d3 treemap。負債が多い部屋ほど暗く、ズームで降りていくと妖怪の姿（提灯お化け、骨傘、化け草履…）が見える
- **巻物とお札** — 妖怪をクリックすると由来コミット・齢・予兆・**お札**（すぐ使える修復プロンプト）が開く。コピーすると朱印で封がされる
- **成仏** — 負債を解消して再スキャンすると、桜吹雪の成仏バナーと蝋燭の再点灯
- **calm mode** — 動きの演出だけを全部消すアクセシビリティモード。情報は失われません

設計ルールとして「**すべての演出はデータを表す**」を steering に明記しました。暗さも蝋燭も桜吹雪も、全部レポートの数値の射影です。仮装はあっても虚飾はない、というのがコンセプトです。

デプロイ版には mocha・jshint・jQuery の実リポジトリを事前スキャンした結果を載せています（例: mocha は祟り神14体）。

### 3. MCPサーバー — エージェントに妖怪が見える

自作の MCP サーバーを同梱していて、4つのツールを公開します：

```text
tsukumogami_scan     リポジトリをスキャンして Haunting Report を返す
tsukumogami_list     最悪の妖怪をランク順にリスト
tsukumogami_inspect  1体の妖怪の巻物（由来・齢・予兆・コンテキスト）
tsukumogami_exorcise お札 = 修復プロンプトを返す
```

ここが本質的な部分で、**お祓いのループが会話の中で閉じます**。エージェントは scan → list → inspect → exorcise で修復プロンプトを受け取り、コードを直してコミットし、再度 scan すると応答の先頭に `✨ N yokai purified` が入る。成仏を会話内で確認できます。

キャッシュは `HEAD SHA + git status --porcelain` のハッシュをキーにしているので、未変更リポジトリの再スキャンは実質無料です。

さらに `power/` 配下に Kiro power（Agent Plugins 形式）としてもパッケージングしてあり、`mcp.json` と `exorcise` スキルを含みます。インストールすれば Kiro にこの全ループがそのまま入ります。

## Kiro でどう作ったか

ここが審査の本丸なので、正直に詳しく書きます。

### spec 駆動開発：コードより先に契約を書く

`.kiro/specs/tsukumogami/` に requirements（18件）・design・tasks を先に書き切りました。design.md はアルゴリズムの契約書です：

- 依存の齢は「最初の上位メジャー安定版の公開日」から数える
- 妖怪 ID は行番号を含まない
- 再スキャンの diff は同一性の集合比較で、削除も修正も「成仏」として数える

そして **16個の正しさの性質（correctness properties）** を定義し、各性質を fast-check 200 runs の property-based test に落としました。

```text
Property 8:  ID は無関係な編集に耐える
Property 9:  ID は一意である
Property 10: diff は previous/current を完全分割する
Property 14: 依存評価は semver と一致する
Property 15: スプライト配置は決定的で範囲内（web）
Property 16: 予兆は次の進化を正確に指す
```

vibe coding との違いは歴然でした。「何を作るか」だけでなく「**何が常に真か**」が書かれているので、エージェントが長時間自走しても設計が揺らぎません。書き方のコツは、性質を「入力→出力」ではなく「不変条件」として書くことです。

### Kiro CLI での実装と、spec レビューの実績

core エンジン（タスク1–10相当：taxonomy, stages, scores, ranking, markers, identity, diff, rooms, ofuda, スキャンオーケストレーター）は **Kiro CLI autopilot が自走実装**し、タスク8のチェックポイントで171テストがグリーンになりました。

印象に残っているのは、実装前の spec レビューで Kiro 自身が **Property 6 の文言バグ** を発見したことです — 「at least the rounded mean」という書き方が、design が意図する「top-20 の平均」とずれていた。実装前に spec を直せました。spec が先にあると、こういう齟齬をコードに持ち込まずに済みます。

### steering docs：ルールが品質を作る

`.kiro/steering/` に4つのルールファイル：

| ファイル | 内容 |
|---|---|
| product.md | 演出は必ずデータを表す、という fiction ルール |
| tech.md | ports & adapters、core に I/O を書かない |
| structure.md | モノレポ構成の約束 |
| web-design.md | パレット・タイポグラフィ・モーション予算・calm mode 規則 |

特に web-design の「calm mode はアニメを消すだけ、情報を消さない」ルールが、ハロウィン演出とアクセシビリティの両立に効きました。

### Agent hooks：開発ループの自動化

`.kiro/hooks/` に5本：

| hook | trigger | 効果 |
|---|---|---|
| core-test-guardian | File Save | `packages/core` の保存で影響テストを即実行 |
| quality-gate | Agent Stop | ターン終了前に typecheck + lint |
| devlog-scribe | Post Task Execution | タスク完了ごとに devlog へ事実記録を追記 |
| bestiary-sync | File Save | taxonomy 変更で図鑑/README を整合 |
| session-omen | Session Start | セッション開始時に自リポの呪いレベルを表示（ドッグフーディング） |

devlog-scribe のおかげで `docs/devlog.md` が逐次溜まり、これが提出文やこの記事の一次資料になりました。

### Property-based testing が掴んだ本物のバグ

PBT は建前ではなく、実際に例示テストが逃すバグを掴みました：

- **treemap のデッドスペース** — d3 treemap は内部ノード自身の value 分の面積を残す。累積 `fileCount` をそのまま渡すと約63%しか描画領域を使えない。木の葉カバレッジを assert する性質が初めてこれを露呈させた
- **semver のエッジケース** — `semver.validRange("")` は `*` 相当（minVersion 0.0.0）で、空文字は invalid ではない。`workspace:*` のような無効 range はレジストリフェッチ前に除外しないと「silently skip」の仕様に違反する

### MCP の双方向活用

MCP は「出す」だけでなく「入れる」側にも使いました。ブラウザ操作 MCP でレンダリング結果のスクリーンショットを撮り、妖怪の絵と各ページをセルフレビュー → 批評 → 修正、のラウンドを回しています（`docs/devlog-images/` に3ラウンドの記録）。実際、この視覚検証で `<button>` 内 `<button>` の hydration エラーなど実バグ3件を修正できました。

## 実際に動いた話 — scan から成仏まで

作ったものは見た目だけではなく、ループ全体が実リポジトリで検証済みです。

mocha の最新リリースと HEAD をスキャン差分で比較すると、**6体の妖怪が成仏していた**ことが diff で確認できます — つまり、このツールの判定ロジックは実際のプロジェクトの「負債が解消された」というイベントと一致します。祟り神14体・haunt index 99 という絶望的な数字が出るのも、実データだからこそです。

そして PBT が先に書かれていたおかげで、後半戦の機能追加（MCP サーバー、Web UI、依存パッケージ検出）も spec の契約に沿って着実に積み上げられました。16の性質と18の要件があれば、実装がどんな順番で進んでもアーキテクチャとテスト契約は揺らぎません。**良い spec は、作業を誰が・どの順で進めても結果を同じに近づけてくれる** — これが今回いちばんの実感です。

## これから

spec にはすでに P1 スコープも書いてあります：

- 公開 GitHub リポジトリのライブスキャン（現在は事前スキャンのみ）
- 百鬼夜行タイムライン — リポジトリの歴史をたどる妖怪の変遷
- stale-branch の検出
- `power/` を Agent Plugins registry へ公開

## 良かった点・困った点

- ⭕ spec 先出しで、タスクごとの成果物を機械的にレビューできた（property tests が契約）
- ⭕ hooks による devlog 自動記録が、提出文とこの記事の材料になった
- ⭕ 「演出=データ」ルールが、見た目の派手さと実用性の両立を可能にした
- ❌ d3 の `.paddingOuter` が `paddingTop` を上書きする仕様に半日溶かした
- ❌ `workspace:*` 依存でデプロイホストの npm install が死亡 → core を `apps/web/vendor/` に vendoring して回避

## まとめ

- spec 駆動開発はスケールする：不変条件を先に書けば、エージェントはその契約に対して実装できる
- hooks と steering は「ルールの資産化」：一回書けば全セッションに効く
- 自作 MCP でエージェントにドメインの目を与えると、修正→検証のループが会話内で閉じる
- そして技術負債は、妖怪にすると無視しにくくなる

### リンク

- **デモ**: https://tsukumogami.lolipop-now.app
- **GitHub**: https://github.com/mori-tt/tsukumogami
- **CLI**: `npx -y tsukumogami-cli scan .`（npm 公開済み）
- **デモ動画**: {YouTube URL}
