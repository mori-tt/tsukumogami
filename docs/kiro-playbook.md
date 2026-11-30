# Tsukumogami — Kiro 進行ガイド（Kiroween 2026）

このリポジトリには、まだ設計ドキュメントしかありません。実装は **Kiro** で行います。

- `.kiro/steering/` … Kiroが毎回参照するプロジェクト規約（product / tech / structure は常時読み込み、web-design は `apps/web/**` を触るときだけ読み込み）
- `.kiro/specs/tsukumogami/` … spec（requirements → design → tasks）
- このファイル … 人間向けの進め方メモ（全体像）
- **`docs/runbook/` … コピペで進める手順書（実際の作業はこちら。`docs/runbook/README.md` から開始）**
- `docs/devlog.md` … 毎日の記録（提出文の材料）

> これらのドキュメントは初期ドラフトとして別のAIツール（Claude Code）で作成しました。Kiroにレビューさせて改訂し、その過程を記録しておくと、提出時の「Kiroをどう使ったか」の説明に使えます。解説文には事実どおりに書いてください。

---

## 0. 今日やること

1. **Kiroのインストールとサインイン**（IDEを推奨。CLIも使うなら両方入れて違いを記録する）
2. **Kiroクレジットの申請**（Devpostの Resources タブにあるフォーム）
   - 締切は **12/2(水) 05:00 JST**。審査に最大48営業時間かかるので今日申請する
3. GitHubにpublicリポジトリを作成し、このフォルダをpushする（`.kiro/` を含めること）
4. Kiroでこのフォルダを開き、次の「1. Kiroでの進め方」を始める

## 日程（JST）

| 日 | ゴール | 対応タスク |
|---|---|---|
| 11/29(日) | Kiro環境構築、spec のレビューと改訂、monorepo作成 | 1 |
| 11/30(月) | core完成（PBT含む） | 2〜8 |
| 12/1(火) | CLI と MCP サーバー、Kiroに自作MCPを接続 | 9〜12 |
| 12/2(水) | デモデータ、Web基盤、妖怪SVG、屋敷マップ | 13〜16 |
| 12/3(木) | Webの残り、デプロイ、a11y。**夜にカットライン判定**（遅れていればP1は捨てる） | 17〜19（＋余裕があればP1） |
| 12/4(金) | 動画撮影と編集、README、Kiro活用の解説文、ブログ、提出 | — |
| **12/5(土) 07:00** | **提出締切**（PST 12/4 14:00）。12/4夜に提出し終える | — |

---

## 1. Kiroでの進め方

### Steering
1. Kiroの Steering パネルで4ファイルが認識されていることを確認する
2. 気になる点は Kiro に「steering をレビューして矛盾や不足を指摘して」と頼んで直す
3. 実装中にKiroが同じ間違いを繰り返したら、そのルールを steering に追記する（追記した理由と効果を devlog に残す。審査の質問「steering でどの戦略が一番効いたか」の答えになる）

### Spec
1. Specs パネルで `tsukumogami` を開く
2. **requirements.md** を Kiro にレビューさせる（「EARS形式として曖昧な受け入れ基準を指摘して」）。改訂したら承認する
3. **design.md** を同様にレビューさせる。特に Correctness Properties が要件を網羅しているかを確認させる
4. **tasks.md** を確認し、1から順に「Start task」で実行する
   - チェックポイント（8・12・19）では必ず自分で動作確認する
   - タスクが大きすぎると感じたら Kiro に分割させる（分割した事実も記録する）

### Property-based testing
- design.md の Property 1〜15 は fast-check のテストとして実装されます
- PBT が実際に見つけたバグ（反例）は**必ずメモ**する。審査の質問「PBTはユニットテストで見逃す問題を捕まえたか」の答えになる

---

## 2. 作成するhooks（Kiroの Agent Hooks パネルから自然言語で作成）

トリガー名はKiroのバージョンによって違うことがあります。近いものを選んでください。

| # | トリガー | 対象 | 指示内容 | 狙い |
|---|---|---|---|---|
| H1 | ファイル保存 | `packages/core/src/**/*.ts` | 保存されたモジュールのユニットテストとプロパティテストだけを実行し、失敗したら原因を説明する（自動修正はしない） | 純粋ロジックの即時検証 |
| H2 | ファイル保存 | `packages/core/src/domain/taxonomy.ts` | bestiaryページとREADMEの妖怪一覧が taxonomy と一致しているか確認し、ずれていれば更新する | 唯一の情報源を守る |
| H3 | ファイル保存 | `**/*.{ts,tsx}` | 新しく追加された TODO/FIXME/HACK に `(#issue番号)` が付いているか確認し、付いていなければ警告する | **自分のツールで自分を監視する**（ストーリーとして強い） |
| H4 | ファイル保存 | `apps/web/components/**/*.tsx` | web-design steering に照らして aria-label、キーボード操作、calm mode 対応、色だけに頼らない表現を確認する | アクセシビリティの品質 |
| H5 | 手動 | — | `pnpm demo:generate` を実行し、生成されたJSONをスキーマで検証して結果を要約する | デモデータ更新 |
| H6 | エージェント停止時 | — | `pnpm typecheck && pnpm lint` を実行し、エラーがあれば報告する | 作業の終わりに必ず品質チェック |

hookが改善したこと（例：「H1のおかげでスコア計算の境界バグをすぐ発見」）を devlog に残してください。

---

## 3. MCP

### 自作MCPサーバーを開発中のKiroに接続する（タスク12）

ワークスペースの `.kiro/settings/mcp.json` に以下を設定します（Kiroの MCP パネルからも追加できます）。

```json
{
  "mcpServers": {
    "tsukumogami": {
      "command": "node",
      "args": ["packages/cli/dist/index.js", "mcp"],
      "disabled": false,
      "autoApprove": [
        "tsukumogami_scan",
        "tsukumogami_list",
        "tsukumogami_inspect"
      ]
    }
  }
}
```

- 相対パスで起動しない場合は絶対パスにする。ただし絶対パスにはローカルのユーザー名が入るので、その場合は publicリポジトリに入らない**ユーザー設定**（`~/.kiro/settings/mcp.json`）側に書く
- `tsukumogami_exorcise` はあえて autoApprove に入れず、承認してから実行する流れをデモで見せる

**デモで見せる会話の例:**
1. 「このリポジトリにどんな妖怪がいる？」→ `tsukumogami_scan`
2. 「一番古い祟り神を調べて」→ `tsukumogami_inspect`
3. 「それをお祓いして」→ `tsukumogami_exorcise` → Kiro がお札（修正プロンプト）に従ってコードを直す
4. CLIで `--previous` 付きで再スキャン → Webにアップロード → 成仏アニメーション

### 外部MCP（任意、使えたら記録する）
- GitHub系のMCP：お札からIssueを作る、デモ用リポジトリを調査する
- ブラウザ操作系のMCP：デプロイしたUIをKiroに確認させる

### Kiro powers / カスタムエージェント（任意）
- Kiroの powers パネルで、Next.js、デプロイ、テストなどに関係する power があれば導入し、何が楽になったかを記録する
- Kiro CLI のカスタムエージェントとして「exorcist」（tsukumogami MCPのツールだけを持ち、妖怪を1体ずつ退治するエージェント）を作ると、「カスタムエージェント」の審査質問に答えられる

---

## 4. 記録しておくこと（`docs/devlog.md` に毎日追記）

提出時の「How Kiro was used」の材料です。後から思い出すのは難しいので、その場で書いてください。

- 使ったKiroの種類（IDE / CLI / Web）とその違い
- specの改訂履歴（何をKiroに指摘され、どう直したか）
- spec駆動とvibe codingの比較（例：UIの細部はvibeで、coreはspecで、など）
- steeringの追記とその効果
- 各hookで自動化したことと効果
- MCPで初めて可能になったこと（自作MCPでの自己監視、退治の流れ）
- PBTが見つけた反例
- スクリーンショット（spec画面、hook実行、MCPツール呼び出し）

---

## 5. デモ動画（3分以内、YouTubeで公開）

| 時間 | 内容 |
|---|---|
| 0:00–0:15 | 問題提起：grepしたTODO一覧は誰にも読まれない。付喪神の伝承を紹介 |
| 0:15–1:15 | Web：デモリポジトリ → 祟りゲージ → 一番暗い部屋 → 祟り神 → 巻物 → お札をコピー。calm modeの切り替えも一瞬見せる |
| 1:15–2:10 | Kiro：MCPで妖怪を一覧 → お祓い → 修正 → 再スキャン → 成仏アニメーション |
| 2:10–2:50 | Kiroでどう作ったか：steering、spec→tasks、PBTが捕まえたバグ、hooks |
| 2:50–3:00 | URLとタグライン "Your neglected code comes back to haunt you." |

- 著作権のある音楽は使わない（BGMなしか、自作の音）
- 実際に動いている画面を必ず映す

---

## 6. 提出チェックリスト

- [ ] GitHubリポジトリが public で、MIT `LICENSE` が About 欄に表示されている
- [ ] ルートの `.kiro/`（specs・steering・hooks・settings）がコミットされ、`.gitignore` に入っていない
- [ ] デプロイURLがシークレットウィンドウで動く（ログイン不要）
- [ ] READMEにセットアップ手順（CLI・MCP）と既知の制限が書かれている
- [ ] YouTube動画が公開設定で、3分未満
- [ ] カテゴリ：**Costume Contest**
- [ ] Kiro活用の解説文（devlogを元に、上の審査質問に1つずつ答える）
- [ ] ドラフトの作成経緯を正直に書く（初期ドラフトは別ツールで作り、Kiroでレビュー・改訂・実装した）
- [ ] ボーナス：**Blog賞**（Zenn・Qiita・dev.toなど第三者のブログに公開。本文に「Kiroween 2026ハッカソンのために書いた」と明記）
- [ ] ボーナス：**Social Blitz**（投稿の先頭を `#KiroweenHackathon26` にする。Kiroで一番気に入った点と、開発の仕方がどう変わったかを書く）
- [ ] 提出は **12/4(金)夜** までに終える（締切は 12/5 07:00 JST）

---

## 付録：仕様の日本語サマリー

| 項目 | 内容 |
|---|---|
| 検出対象 | コメント内の `TODO` / `FIXME` / `HACK` / `XXX`、メジャーバージョンが遅れているnpm依存、（P1）放置ブランチ |
| 妖怪の種類 | TODO→提灯お化け、FIXME→唐傘お化け、HACK/XXX→鵺、古い依存→化け草履、放置ブランチ→船幽霊 |
| 段階（放置日数） | 30日未満：人魂 → 180日未満：妖怪 → 365日未満：大妖怪 → 365日以上：祟り神 |
| スコア | `20 × 種類の重み × log2(1 + 日数/30)` を0〜100に丸める。重みは TODO 1.0、FIXME 1.3、HACK 1.5、依存は遅れたメジャー数に応じて最大3 |
| リポジトリ全体 | 上位20件の平均 → 平穏(<15) / 不穏(<35) / 怪異(<60) / 祟り |
| ID | 種類＋ファイル＋正規化した本文＋同じ本文の出現順から作る（行番号は使わない）ので、関係ない行を編集してもIDは変わらない → 成仏の判定ができる |
| CLI | `tsukumogami scan`（`--previous`、`--no-deps`、`--anonymize`、`--format`、`--fail-on`）と `tsukumogami mcp` |
| MCPツール | scan / list / inspect / exorcise の4つ |
| Web | ランディング、お化け屋敷マップ（ディレクトリ＝部屋）、妖怪の巻物、お札、一覧表示、図鑑、レポートのアップロード、calm mode |
| P1 | 公開GitHubリポジトリのライブスキャン、百鬼夜行タイムライン、放置ブランチ、Playwright |
