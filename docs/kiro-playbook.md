# Tsukumogami — Kiro 進行ガイド（Kiroween 2026）

このリポジトリには、まだ設計ドキュメントしかありません。実装は **Kiro** で行います。

- `.kiro/steering/` … Kiroが毎回参照するプロジェクト規約（product / tech / structure は常時読み込み、web-design は `apps/web/**` を触るときだけ読み込み）
- `.kiro/specs/tsukumogami/` … spec（requirements → design → tasks）
- このファイル … 人間向けの進め方メモ（全体像）
- **`docs/runbook/` … コピペで進める手順書（実際の作業はこちら。`docs/runbook/README.md` から開始）**
- `docs/devlog.md` … 毎日の記録（提出文の材料）

> これらのドキュメント（steering・spec・計画）の初期ドラフトは、外部のAIツールで作成しました。Kiroにレビューさせて改訂し、実装はKiroで行います。その過程を記録しておくと、提出時の「Kiroをどう使ったか」の説明に使えます。解説文には事実どおりに書いてください。

---

## 0. 状況（12/1 時点）

- [x] GitHub の public リポジトリ作成（`.kiro/` を含む）
- [x] Kiroクレジット申請（届くまで最大48営業時間）
- [ ] Kiro IDE のインストールとサインイン（CLIも入れるなら両方の違いを記録する）
- [ ] クレジットが届くまでは **Kiro Free（月50クレジット、Claude Sonnet 4.5 も使える）** で spec レビューとタスク1を進める
  - 足りなくなった場合の保険：料金ページでは「Free から初めて Pro にアップグレードすると、その月の残りが無料＋トライアル500クレジット」と案内されている。請求日・解約方法は自分で確認してから判断する

## 日程（JST）— 実装の順番は `.kiro/specs/tsukumogami/tasks.md` 冒頭の表が正

| 日 | レーンA（packages/） | レーンB（apps/web/、別チャットで並列） | その日のゲート |
|---|---|---|---|
| 12/1(火) | specレビュー（60分で打ち切り）→ タスク1 → hooks H1・H5・H6 | — | `pnpm test` が通る |
| 12/2(水) | 2→3→4→5→7→8→9→10（依存パッケージ＝タスク6は後回し） | 14 → 15.1 → 15.4（絵の改善ループ）→ タスク5の後に 15.2・15.3 | 実リポジトリで `tsukumogami scan` が動く／`/dev/sprites` に全妖怪 |
| 12/3(木) | 11 → 12（**直後にKiroのMCP会話を録画**）→ 13 | 16.1 → 16.2 → 16.3 → 16.4 | デモデータでマップ・巻物・お札が動く |
| 12/4(金) | 18.3 → 25 → 24 | 16.5 → 16.6 → 17 → **15:00までにデプロイ** → 19 | **18:00 機能凍結** → 動画・提出文・ブログ・SNS → **24:00までに提出** |
| 12/5(土) | — | — | 07:00 締切。予備時間のみ |

- **レーンBを並列で回す**：触るディレクトリが別なので2つ目のチャット（または Kiro Crew を使えるならそちら）で同時に進める。依存の追加は片方ずつ、タスクごとにコミット
- **毎晩ゲートを確認**し、届いていなければ tasks.md の「Cut ladder」の上から削る（6 依存 → 17.6 音 → 16.6 灯り → 24+25 power/npm → …）
- **絶対に削らない**：屋敷マップ、巻物とお札、成仏＋蝋燭の再点灯、KiroでのMCPお祓い、calm mode、一覧表示、デプロイ

## 勝ち筋（審査基準との対応）

| 審査基準 | 何で取るか |
|---|---|
| Design（Costume Contest の核） | 演出が全部データを表す：**百物語の蝋燭ゲージ**（haunt index＝消えた蝋燭の数）、暗い部屋＝負債の集中、**封の朱印**（お札コピー）、**成仏と蝋燭の再点灯**（diff）。calm mode でも全情報が読める |
| Technological Implementation | spec（EARS＋16個の正しさの性質＝PBT）、steering 4枚（always / fileMatch）、hooks 8本（File Save / Agent Stop / Post Task Execution / Pre Tool Use / Session Start）、自作MCPをKiroに接続、ブラウザ操作MCPで絵を自己レビュー、自作 **Kiro power**、カスタムエージェント |
| Potential Impact | `npx` で即使える CLI、CI の「祟りゲート」（`--fail-on tatarigami`）、Kiro power でワンクリック導入 |
| Innovation | 付喪神（放置された物に魂が宿る）× 技術的負債。**予兆**（「あと12日で祟り神になる」）で次に直すものが分かる。Kiroの会話の中で成仏まで完結する |
| Presentation | 4つの見せ場を3分に配置（下の動画台本）。MCP会話は12/3に先に録っておく |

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

## 2. 作成するhooks（Kiroの Hooks パネル、またはチャットで「hookを作って」と頼む）

2026年版の Kiro では hook は `.kiro/hooks/*.json` に保存され、トリガーは File Save / Agent Stop / Post Task Execution / Pre Tool Use / Session Start などです。IDE では Manual トリガーが legacy 扱いなので使いません。作成文は [runbook/06-hooks.md](runbook/06-hooks.md)。

| # | トリガー | 対象 | 指示内容 | 狙い |
|---|---|---|---|---|
| H1 | File Save | `packages/core/src/**/*.ts` | 保存されたモジュールのユニットテストとプロパティテストだけを実行し、失敗したら原因を説明する（自動修正はしない） | 純粋ロジックの即時検証 |
| H2 | File Save | `packages/core/src/domain/taxonomy.ts` | bestiaryページとREADMEの妖怪一覧が taxonomy と一致しているか確認し、ずれていれば更新する | 唯一の情報源を守る |
| H3 | File Save | `**/*.{ts,tsx}` | 新しく追加された TODO/FIXME/HACK に `(#issue番号)` が付いているか確認し、付いていなければ警告。自作MCPで同じ部屋の古い妖怪の数も伝える | **自分のツールで自分を監視する**（ストーリーとして強い） |
| H4 | File Save | `apps/web/components/**/*.tsx` | web-design steering に照らして aria-label、キーボード操作、calm mode 対応、色だけに頼らない表現を確認する | アクセシビリティの品質 |
| H5 | Post Task Execution | spec のタスク | タスクが終わるたびに、タスク番号・変更したファイル・実行したテスト・PBTの反例を `docs/devlog.md` の今日の欄に事実だけ追記する | **Kiroが自分の開発記録を書く**。提出文の材料が自動で貯まる |
| H6 | Agent Stop | — | `pnpm typecheck && pnpm lint` を実行し、エラーがあれば報告する | 作業の終わりに必ず品質チェック |
| H7 | Pre Tool Use | `tsukumogami_exorcise` | お祓いの前に作業ツリーがきれいか（`git status --porcelain`）確認し、汚れていれば先にコミットを促す | 1体＝1コミットで成仏の差分がきれいに出る |
| H8 | Session Start | — | CLI でこのリポジトリをスキャンし、curse level と「30日以内に進化する妖怪の数」を1行で伝える | 毎回のセッションが「予兆」から始まる |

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
2. 「一番古い祟り神を調べて」→ `tsukumogami_inspect`（予兆＝あと何日で進化するかも出る）
3. 「それをお祓いして」→ H7 が作業ツリーを確認 → `tsukumogami_exorcise` → Kiro がお札（修正プロンプト）に従ってコードを直す
4. 「もう一度スキャンして」→ `tsukumogami_scan`（refresh）が **「✨ 1 yokai purified since the last scan (64 → 61)」** と返す ← 会話の中で成仏が完結する
5. CLIで `--previous` 付きで再スキャン → Webにアップロード → 成仏アニメーションと蝋燭の再点灯

### 外部MCP
- **ブラウザ操作系のMCP（タスク15.4で使う）**：Kiro が `/dev/sprites` のスクリーンショットを見て、自分が描いた妖怪のSVGを直す。改善前後の画像を devlog に残す（「Kiroが自分の絵を見て直した」はブログでも強い）
- GitHub系のMCP（任意）：お札からIssueを作る、デモ用リポジトリを調査する

### 自作 Kiro power（タスク24、P0-late）
- `power/` に Agent Plugins 形式（`plugin.json` / `mcp.json` / `skills/exorcise/SKILL.md`）で作る。キーワード（"tech debt"、"exorcise" など）で自動的に有効になり、MCPサーバーとお祓いの手順が読み込まれる
- Kiro の Powers パネル → Add Custom Power → Import power from a folder で動作確認
- `mcp.json` は `npx -y <公開したパッケージ名> mcp` で起動するので、**先に npm 公開（タスク25）が必要**。npm の `tsukumogami` は他人が使用済みなので、`@tsukumogami/cli`（npm org を作れた場合）か `tsukumogami-cli` にする

### カスタムエージェント（任意）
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

| 時間 | 内容 | 見せ場 |
|---|---|---|
| 0:00–0:15 | 問題提起：grepしたTODO一覧は誰にも読まれない。付喪神の伝承を紹介 | — |
| 0:15–1:10 | Web：デモリポジトリ → **百物語の蝋燭が消えていく** → 一番暗い部屋（灯りが追う）→ 祟り神 → 巻物 → 予兆 → お札をコピーして**封の朱印**。calm modeの切り替えも一瞬見せる | 1・2・3 |
| 1:10–2:05 | Kiro：MCPで妖怪を一覧 → お祓い → 修正 → 再スキャンで**会話の中に「1 yokai purified」** → Webで**成仏と蝋燭の再点灯** | 4 |
| 2:05–2:50 | Kiroでどう作ったか：steering、spec→tasks、PBTが捕まえたバグ、hooks（H3の自己監視、H5の自動devlog）、Kiroが自分の絵をスクショで直した過程、power | — |
| 2:50–3:00 | URLとタグライン "Your neglected code comes back to haunt you." | — |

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
- [ ] ドラフトの作成経緯を正直に書く（初期の steering・spec・計画のドラフトは外部のAIツールで作り、Kiroでレビュー・改訂・実装した）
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
| Web | ランディング、百物語の蝋燭ゲージ、お化け屋敷マップ（ディレクトリ＝部屋）＋灯り、妖怪の巻物、予兆、お札と封の朱印、成仏と蝋燭の再点灯、一覧表示、図鑑、レポートのアップロード、calm mode、（任意）合成音の鈴 |
| 予兆（omen） | 次の段階に進化するまでの日数。閾値と年齢から計算（Property 16） |
| 配布（P0-late） | npm公開（`npx`）、Kiro power、CI の祟りゲート（`--fail-on tatarigami`） |
| P1（今回はやらない） | 公開GitHubリポジトリのライブスキャン、百鬼夜行タイムライン、放置ブランチ、Playwright |
