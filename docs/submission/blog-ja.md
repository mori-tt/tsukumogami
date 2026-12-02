# Zenn ブログ下書き — 要レビュー

> この記事は **Kiroween 2026 ハッカソン** の一環として書いています。

## 技術負債を妖怪にするツール「Tsukumogami」を作った話

日本の folklore では、百年放置された道具には魂が宿る — 付喪神。
コードベースにもいます。誰のものでもない TODO、何年も前の FIXME、
3 メジャー遅れの依存。grep の一覧は簡単に無視できますが、
`api/` フォルダに住み着いた祟り神は無視できません。

Tsukumogami は技術負債を妖怪に変え、成仏させるツールです。

[画像: 屋敷マップのスクリーンショット — mocha の屋敷]

## 何を作ったか

- `npx -y tsukumogami-cli scan .` でローカルリポジトリをスキャン
  - TODO/FIXME/HACK マーカー＋ npm 依存の outdated 検出
  - `git blame` とレジストリ公開日から「齢」を計算
- 齢で進化: 人魂 → 妖怪 → 大妖怪 → 祟り神（threshold は `.tsukumogami.json` で変更可）
- お屋敷 UI（Next.js 静的エクスポート）: ディレクトリ=部屋の treemap、
  百物語の蝋燭ゲージ、巻物、お札（fix prompt）、成仏の桜吹雪
- MCP サーバー同梱: `tsukumogami_scan/list/inspect/exorcise` の4ツール
  → エージェントが会話の中でお祓い→成仏まで完結できる

## Kiro の spec 駆動でどう進めたか

`.kiro/specs/` に requirements（18件）・design・tasks を先に書き、
design には **16 の正しさの性質**を定義。各 property を fast-check
（200回）の PBT に落としました。

```
Property 8:  ID は無関係な編集に耐える
Property 10: diff は previous/current を完全分割する
Property 14: 依存評価は semver と一致する
Property 16: 予兆は次の進化を正確に指す
```

書き方のコツ: 「何をするか」だけでなく「何が常に真か」を書く。
例えば妖怪の ID は行番号を含まない（file + kind + 正規化テキストの
ハッシュ）。先に不変条件を書いたおかげで、長い自走セッションでも
実装がドリフトしませんでした。

## hooks と steering で自動化したこと

`.kiro/hooks/` に5本:

| hook | trigger | 効果 |
|---|---|---|
| core-test-guardian | PostFileSave | core の保存で影響テストを実行 |
| quality-gate | Stop | ターン終了前に typecheck+lint |
| devlog-scribe | PostTaskExec | タスク完了ごとに devlog へ追記 |
| bestiary-sync | PostFileSave | taxonomy 変更で図鑑/README を整合 |
| session-omen | SessionStart | セッション開始時にこのリポ自身の予兆を表示 |

steering は product / tech / structure / web-design の4つ。
特に web-design の「演出は必ずデータを表す」「calm mode はアニメを
消すだけ」というルールが、不気味さとアクセシビリティの両立に効きました。

## 自作 MCP をエージェントにつないだ話

`tsukumogami_scan` でレポートを返し、`_inspect` で巻物、
`_exorcise` でお札（修復プロンプト）を返す。修正後の再スキャンでは
diff が「✨ N yokai purified」を応答に含める — エージェントは
成仏を会話内で確認できます。キャッシュは `HEAD SHA + git status`
のハッシュで、未変更なら再スキャンしません。

## 正直な制作経緯

spec・steering の初期ドラフトは外部 AI ツールで作成し、Kiro CLI で
レビュー・改訂。core エンジン（tasks 1–10）は Kiro CLI autopilot が
自走実装しました。**途中で Kiro クレジットが届かなくなり**、残り
（MCP実装・Web UI・依存検出・パッケージング）は別エージェント
（Devin）で実装しました。全部 `docs/devlog.md` に記録しています。

意外な学び: **良い spec は書いたツールを超える**。16 の性質と
requirements が書かれていれば、実装者が変わってもアーキテクチャも
テスト契約も揺らぎませんでした。

## 良かった点・困った点

- ○ PBT が本物のバグを掴んだ（treemap の内部ノード `.sum` が
  累積値でデッドスペースを作る問題など）
- ○ 「演出=データ」ルールが Costume Contest の要件と噛み合った
- × `.paddingOuter` が `paddingTop` を上書きする d3 の仕様に半日
- × `workspace:*` 依存でデプロイホストの npm install が死ぬ
  → core を vendor して alias で回避

## リンク

- デモ: https://tsukumogami.lolipop-now.app
- GitHub: https://github.com/mori-tt/tsukumogami
- 動画: {YouTube URL}
