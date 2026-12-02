# 再開手順書（12/3 版・Kiro クレジット待ち）

締切は **12/5(土) 07:00 JST**（延長なし）。クレジットが届いたら、ここに書いてある順に進めばよい。各タスクの詳しいプロンプトは既存の runbook ファイルを使う（このファイルは地図）。

---

## 0. 現状（12/3 に実機検証済み・全グリーン）

`pnpm install` / `pnpm test`（core 171 + cli 9 + web 4）/ `pnpm typecheck` / `pnpm lint` / `pnpm --filter @tsukumogami/web build` すべて通過。

### 完了・コミット済み
- タスク 1〜5, 7〜10：core 全部（PBT 16項目中 Property 1〜13,16）＋ CLI `scan`
- タスク 14：Next.js 土台（トークン、フォント、calm mode、Header）
- タスク 15.1・15.4：妖怪 SVG 6種＋オーバーレイ、スクリーンショット 3ラウンドの改善済み（`docs/devlog-images/`）

### 完了・**未コミット**（タスク 15.2・15.3 の仕上げ分）
- `YokaiSprite.tsx`：`<img>` から `@svgr/webpack` import 方式に変更（currentColor が効く）
- `CalmModeProvider.tsx`：`mounted` 追加（SSR とハイドレーションのちらつき防止）
- `next.config.ts`：SVGR 設定、`types/svg.d.ts`（新規）、`app/dev/sprites/page.tsx`、`package.json`（@svgr/webpack, @vitejs/plugin-react, vitest, fast-check）、`pnpm-lock.yaml`

→ 検証済みなので **A-1 でそのままコミットしてよい**

### tasks.md とのずれ（この更新で解消済み）
- タスク 14・15.x のチェックボックスを `[x]` に更新した（実装済みだった）
- `.playwright-mcp/`（Playwright MCP のログ）を `.gitignore` に追加した

### 残りタスク
| レーン | 残り |
|---|---|
| A（packages/, ルート） | 11 MCP → 12 Kiro接続＋録画 → 13 デモデータ → 18.3 CI →（余れば 25→24→6） |
| B（apps/web/） | 16.1〜16.6 レポート画面 → 17.1〜17.6 ページ → 18.1 デプロイ・18.2 a11y → 19 README |
| hooks | H7（12-1 の後）・H3（12 の後）・H4（web 一括が終わってから） |

---

## A. クレジットを待っている間にできること（Kiro 不要）

### A-1. 保留分のコミット（自分で・2分）

```bash
git add apps/web pnpm-lock.yaml && git commit -m "feat(web): render sprites via SVGR so currentColor styling applies" && git push
```

### A-2. デモリポジトリを確定する（自分で・検証済み）

12/3 に実測した候補。このまま `scripts/demo-repos.json` の中身に使える（タスク 13-0 のスキップ可）。

| owner/repo | previousRef | 実測値 |
|---|---|---|
| **mochajs/mocha** | `v12.0.0` | MIT。699 files。17 markers（2015〜2026年で全段階）。removed 1 件 ✓ |
| **jshint/jshint** | `2.12.0` | MIT。213 files。35 markers（大半が祟り神級の「深く祟られた屋敷」）。removed 2 件 ✓ |
| （任意・3個目）jquery/jquery | `4.0.0` | MIT。351 files。9 markers。removed 8 件（成仏が半分近くで見栄えする） |

- mocha は「健全だが一部が祟っている」、jshint は「全面的に荒れた屋敷」と対比のデモになる
- 落選メモ：axios（0件）、express（0件）、webpack（72,552 files で上限超過）、koa（2件）、jekyll（3件）、requests（11件だが直近で removed 0）
- 別の候補を試すときの検証コマンドは [04-web.md](04-web.md) の 13-0

### A-3. Vercel デプロイを今のうちに検証（自分で・強く推奨）

今のスケルトンのままデプロイし、monorepo の設定を潰しておく。手順は [04-web.md](04-web.md) 18-1（Root Directory = `apps/web`）。ここで失敗が出るなら、切羽詰まった 12/4 ではなく今のうちに直せる。**デプロイできれば提出フォームの URL 欄も先に埋められる**。

### A-4. その他の準備（自分で）
- `npm whoami`（ログイン確認）と `npm view tsukumogami-cli name`（404 なら空き）— タスク 25 の準備
- **録画用リポジトリ**：`mochajs/mocha` か `jshint/jshint` を自分のアカウントに fork（タスク 12-2 の録画は、古い TODO があるリポジトリで撮る必要がある。このリポジトリ自身はマーカーが全て人魂で撮影に向かない）
- **Devpost**：提出フォームを開いて下書き保存。先に埋められる項目：Project name `Tsukumogami`、Category `Costume Contest`、Elevator pitch と Built with（[07-submission.md](07-submission.md) §4）
- `~/.kiro/settings/mcp.json` の playwright MCP 設定が残っているか確認（タスク 15.4 で使用済み）

### A-5.（任意）デモデータを手動で先行生成

タスク 13 のスクリプトがなくても、できている CLI で作れる。タスク 16 の実データでの動作確認に使える：

```bash
pnpm --filter @tsukumogami/cli build
rm -rf /tmp/demo-mocha && git clone --quiet https://github.com/mochajs/mocha /tmp/demo-mocha
git -C /tmp/demo-mocha checkout -q v12.0.0
node packages/cli/dist/index.js scan /tmp/demo-mocha --anonymize --out /tmp/mocha-prev.json
git -C /tmp/demo-mocha checkout -q main
mkdir -p apps/web/public/demo
node packages/cli/dist/index.js scan /tmp/demo-mocha --anonymize --previous /tmp/mocha-prev.json --out apps/web/public/demo/mochajs__mocha.json
```

※ この方法だと `scannedAt` が実行時刻になるため、成仏の表示は「数分前から」になる。本番用はタスク 13 のスクリプト（`--now` 付き）で作り直す。**タスク 13 を先にやるならこの手順は不要**。

---

## B. クレジットが届いたら（最初の10分）

1. **すぐ引き換える**。コードの引き換え期限は PT 12/4（JST 12/5 日中まで）。届いてから後回しにしない
2. Kiro IDE でこのフォルダを開き、Autopilot ON。`pnpm` `git` `node` `npx` を信頼済みコマンドにする（[batch-12-02.md](batch-12-02.md) §0 と同じ）
3. 新しいチャットを開き、[README.md](README.md) の「最初に貼る」を貼る
4. レーンA（チャット1）を始め、タスク 11 のコミット後にレーンB（チャット2）を並列で始める

## C. 再開プラン（圧縮版：元の 12/3＋12/4 分）

| 順 | レーンA | レーンB | 使うプロンプト |
|---|---|---|---|
| 1 | **11 MCP サーバー** | **16.1＋16.2** ゲージ＋屋敷 | [03 §タスク11](03-cli-mcp.md) / [04 §16-1](04-web.md) |
| 2 | **12 Kiro接続＋録画**＋H7・H3 | **16.3** 巻物＋お札 | [03 §タスク12](03-cli-mcp.md) / [04 §16-2](04-web.md) |
| 3 | **13 デモデータ**（A-2 の値を使う） | **16.4＋16.5** 一覧＋成仏 | [04 §タスク13](04-web.md) / [04 §16-3](04-web.md) |
| 4 | **18.3** CI 祟りゲート | **16.6**＋**17.1〜17.5** ページ | [04 §18-3](04-web.md) / [04 §17](04-web.md) |
| 5 | — | **18.1 デプロイ**（12/4 15:00 まで）＋18.2 a11y | [04 §18](04-web.md) |
| 6 | **19** README＋通し確認 | 19 | [04 §19](04-web.md) |
| 7 | 余れば P0-late：25→24→6 | — | [05-p1-stretch.md](05-p1-stretch.md) |

### 依存の追加が必要な場面（lockfile 衝突注意・片方のレーンずつ）

- レーンA・タスク11：`pnpm --filter @tsukumogami/cli add @modelcontextprotocol/sdk`
- レーンB・タスク16.2：`pnpm --filter @tsukumogami/web add d3-hierarchy && pnpm --filter @tsukumogami/web add -D @types/d3-hierarchy`
- レーンB・タスク16.5/17.6：アニメーション用（`motion` または素の CSS — Kiro に任せる）

### ルール（既存 runbook と同じ）
- 1プロンプト1タスク、タスクごとに確認コマンド→自分でコミット
- 2〜3タスクごとに新しいチャット＋README の「最初に貼る」
- 詰まったら [troubleshooting.md](troubleshooting.md)

---

## D. クレジット到着時刻で分岐する Cut プラン

| 届く時期 | 方針 |
|---|---|
| 12/3 中 | 上の表どおりフルで進められる。P0-late まで届く可能性あり |
| 12/4 午前 | Cut ladder 上から削る：17.6（音）→ 16.6（灯り）→ P0-late 全部。16.2 のズームは即時切替に簡略化 |
| 12/4 午後 | さらに 17.4 図鑑を表だけに、17.5 テストを削る。16.5 の成仏アニメーションはバッジ静止画だけに（calm mode と同じ見た目で妥協） |
| 12/4 夜以降 | **死守セット**のみ：16.1 蝋燭＋16.3 巻物＋16.5 成仏（静止画可）＋17.1〜17.3 ＋デプロイ＋11＋12（MCP お祓いと録画）。それでも動画の山場（Kiro でお祓い → 成仏）は撮る |

### クレジットが期限までに届かない場合の保険（判断はユーザー）
- Kiro Free（月50）または Pro トライアル（初回アップグレードで当月500）で重要タスクだけ進める（kiro-playbook §0 の保険と同じ）
- どうしても間に合わないなら、タスク 11（MCP 実装）だけは別手段で作り、Kiro の作業をタスク 12（接続と会話）に絞る。「How Kiro was used」は spec・steering・hooks・PBT・絵のレビューですでに十分語れる。ただし提出文には事実どおり書くこと（ドラフト作成経緯の正直な記述は当初からの方針どおり）

---

## E. 提出（12/4 夜、締切は 12/5 07:00 JST）

[07-submission.md](07-submission.md) をそのまま使う。動画の台本・Devpost の文・ブログ・SNS のプロンプトが全部入っている。A-4 で下書きを保存しておけば当日は転記するだけ。
