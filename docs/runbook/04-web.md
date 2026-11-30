# 04. デモデータと Web（タスク13〜19、12/2〜12/3）

新しいチャットを開いたら、まず [README.md](README.md) の「最初に貼る」を貼る。

---

## タスク13：デモデータ

### 13-0. デモ用リポジトリを選ぶ（自分で）

選ぶ条件：
- ライセンスが MIT か Apache-2.0（コード断片を表示するため）
- 3年以上の歴史があり、TODO や FIXME がそれなりにある
- ファイル数が5,000以下（blame に時間がかかるため）
- package.json がある（化け草履も出したいので）

候補を見つけたら、条件に合うかを確認します（`OWNER/REPO` を書き換える）。

```bash
rm -rf /tmp/cand && git clone --quiet https://github.com/OWNER/REPO /tmp/cand
cd /tmp/cand
echo "files: $(git ls-files | wc -l)"
echo "markers: $(git grep -nE '(//|#|/\*|<!--) *(TODO|FIXME|HACK|XXX)' | wc -l)"
head -3 LICENSE*
git tag --sort=-creatordate | head -10   # previousRef 候補（3〜6か月前のタグ）
cd -
```

2〜3個選び、それぞれ3〜6か月前のタグを `previousRef` にします。

### 13-1. スクリプトを作る

`{ }` の中を書き換えてから貼る：

```text
tasks.md のタスク 13（13.1〜13.2）を実行してください。補足:
- scripts/demo-repos.json の中身は次の通り:
  [
    { "owner": "{OWNER1}", "repo": "{REPO1}", "previousRef": "{TAG1}" },
    { "owner": "{OWNER2}", "repo": "{REPO2}", "previousRef": "{TAG2}" }
  ]
- scripts/generate-demo-data.ts（tsx で実行）は、ビルド済みの CLI（node packages/cli/dist/index.js）を子プロセスで呼ぶ。core を直接 import しない
- 手順: os.tmpdir() に完全 clone → previousRef を checkout → scan（--anonymize, --now <previousRef のコミット日時>）→ デフォルトブランチを checkout → scan（--anonymize, --previous で前の結果）→ apps/web/public/demo/{owner}__{repo}.json に保存
- CLI に隠しオプション --now <ISO日時> を追加してよい（デモデータ生成専用、--help には出さない）。design.md の CLI の節にも1行追記する
- 最後に apps/web/public/demo/index.json を [{ owner, repo, curseLevel, hauntIndex, total, scannedAt }] で書き出す
- 全 JSON を core の HauntingReportSchema で検証し、失敗したら終了コード1
- ルートの demo:generate スクリプトを "pnpm --filter @tsukumogami/cli build && tsx scripts/generate-demo-data.ts" にする
確認コマンド: pnpm demo:generate
```

```bash
pnpm demo:generate
ls -la apps/web/public/demo/
```

```bash
git add -A && git commit -m "feat(demo): generate pre-scanned demo reports" && git push
```

➡ ここで [06-hooks.md](06-hooks.md) の **H5** を作る。

---

## タスク14：Next.js の土台

### 14-0. Next.js を作る（自分でターミナルで実行）

タスク1で作ったプレースホルダーを置き換えます。

```bash
rm -rf apps/web
pnpm create next-app@latest apps/web --ts --tailwind --eslint --app --no-src-dir --import-alias "@/*" --use-pnpm --skip-install --yes
pnpm install
```

フラグでエラーになったら、`pnpm create next-app@latest apps/web` を対話モードで実行し、TypeScript / ESLint / Tailwind / App Router は Yes、`src/` は No、import alias は `@/*` を選びます。

### 14-1. Kiroで統合する

```text
tasks.md のタスク 14（14.1〜14.2）を実行してください。apps/web は create-next-app で作成済みです。補足:
- apps/web/package.json の name を @tsukumogami/web にし、dependencies に "@tsukumogami/core": "workspace:*" を追加
- apps/web 内に pnpm-lock.yaml / pnpm-workspace.yaml / .git ができていたら削除して、ルートの workspace に統合
- next.config に transpilePackages: ["@tsukumogami/core"]
- web-design steering の色トークンを app/globals.css の Tailwind v4 @theme に定義（--color-night など）
- フォントは next/font/google で Shippori Mincho B1（見出し）, Zen Kaku Gothic New（本文）, JetBrains Mono（コード）。CSS変数で Tailwind から使えるようにする
- 背景は night 色＋SVG feTurbulence のノイズ（外部画像を使わない）。巻物パネル用に washi 色のテクスチャのユーティリティクラスも作る
- Header: 左に鳥居のSVGアイコン＋"Tsukumogami"、右に Bestiary リンクと calm mode トグル（ボタン、aria-pressed）
- CalmModeProvider: localStorage "tsukumogami:calm" → なければ prefers-reduced-motion。html に data-calm="true|false"。CSS で [data-calm="true"] のときアニメーションを止めるグローバル規則を書く
- ルートの dev スクリプトを pnpm --filter @tsukumogami/web dev に
- 今のトップページは「Tsukumogami」の見出しだけの仮ページでよい
確認コマンド: pnpm --filter @tsukumogami/web build && pnpm typecheck
```

```bash
pnpm --filter @tsukumogami/web build && pnpm typecheck
pnpm dev   # http://localhost:3000 を開いて確認。Ctrl+C で終了
```

```bash
git add -A && git commit -m "feat(web): set up Next.js app, design tokens, and calm mode" && git push
```

➡ ここで [06-hooks.md](06-hooks.md) の **H4** を作る。

---

## タスク15：妖怪の絵とスプライト

```text
tasks.md のタスク 15（15.1〜15.3）を実行してください。補足:
- SVG は apps/web/public/yokai/ に。全て viewBox="0 0 128 128"、stroke="currentColor"、stroke-width 3.5、stroke-linecap/linejoin round、塗りは fill="var(--yokai-fill, none)"。文字は入れない。1ファイル4KB以下。32px でも形が分かる太い線の墨絵風にする
- 各デザイン:
  - hitodama.svg: しずく形の人魂。尾がゆらめいて上に伸びる。小さな丸い目が2つ
  - chochin-obake.svg: 横に骨の入った提灯。上下に枠。胴が裂けて大きな口になり、舌がだらりと出ている。大きな片目
  - kasa-obake.svg: 閉じた和傘（唐傘）。一つ目、長い舌、柄の部分が一本足で下駄を履いている
  - nue.svg: 猿の顔・虎縞の胴・蛇の尾を持つキメラのシルエット
  - bake-zori.svg: 目と口のある草履。細い手足で歩いている
  - funayurei.svg: 小舟に乗った白装束の幽霊。額に三角の布、手に柄杓
- 段階のオーバーレイ（別SVG）: aura.svg（二重の円、外側は破線）、shimenawa.svg（ねじれた縄と紙垂）
- 大妖怪は「太線（stroke-width を CSS 変数で 5 に）＋ drop-shadow のグロー」で表現してよい（目を開いた別バージョンは作らない）
- apps/web/public/CREDITS.md に「全妖怪の絵はこのプロジェクトのオリジナル」と書く
- YokaiSprite: props { yokai, size?, onSelect }。ステージ → スケール（0.6/1/1.4/1.8）、tatarigami は aura と shimenawa を重ねる。wisp は種類に関係なく hitodama を種類ごとの色味で描く。アイドルアニメーションは CSS keyframes（calm mode で停止）。aria-label は web-design steering の形式
- lib/placement.ts の spritePosition は design.md どおり。Property 15 を apps/web 側の Vitest で実装（web に vitest と fast-check を追加）
- 確認用の一時ページ app/dev/sprites/page.tsx に 全種族 × 全ステージを並べる（タスク17.4で削除）
確認コマンド: pnpm --filter @tsukumogami/web test && pnpm --filter @tsukumogami/web build
```

```bash
pnpm --filter @tsukumogami/web test && pnpm --filter @tsukumogami/web build
pnpm dev   # http://localhost:3000/dev/sprites を開いて見た目を確認
```

見た目を直したいときの例：

```text
/dev/sprites を見ました。{kasa-obake の一本足が細すぎて 32px で見えない / 人魂が丸すぎて炎に見えない}。直してください。ほかの妖怪と線の太さを揃えてください。
```

```bash
git add -A && git commit -m "feat(web): add original yokai art and sprite component" && git push
```

---

## タスク16：レポート画面

### 16-1. ゲージとお化け屋敷マップ

```text
tasks.md のタスク 16.1 と 16.2 を実行してください。補足:
- ReportView は "use client"。props { report: HauntingReport }。描画前に HauntingReportSchema で検証し、失敗したらエラー表示
- 上部: CurseGauge（kanji を大きく、英語ラベル、"Haunt index 64 / 100"、curse level の line を小さく）と StageCounts（4段階を kanji＋英語＋件数、各ステージの小さなスプライト付き）
- ビュー切替（Mansion / List）を role="tablist" で。幅 640px 未満では List を初期表示
- MansionMap: ResizeObserver でサイズ取得、d3-hierarchy の treemap（treemapSquarify, paddingTop 28, paddingInner 6）。現在の部屋の子と孫を表示。部屋の暗さ = scoreSum / maxScoreSum（暗いほど危険。朱色の細い枠を危険度で太く）
- Room: ボタン。部屋名、ファイル数、妖怪数。中に上位12体の YokaiSprite と "+N" バッジ（押すと List ビューをその部屋で絞り込み）
- 部屋を押すとズーム（motion の layout アニメーション、calm mode では即時切替）、Breadcrumbs で戻れる
- まだ YokaiScroll はないので、スプライトを押したら console に id を出すだけでよい
- 確認用に app/dev/report/page.tsx を作り、public/demo/ の最初のレポートを表示
確認コマンド: pnpm --filter @tsukumogami/web build
```

```bash
pnpm --filter @tsukumogami/web build
pnpm dev   # http://localhost:3000/dev/report
git add -A && git commit -m "feat(web): add curse gauge and haunted mansion map" && git push
```

### 16-2. 巻物とお札

```text
tasks.md のタスク 16.3 を実行してください。補足:
- YokaiScroll: 右側のパネル（640px 未満は下からのシート）。role="dialog" aria-modal、開いたらパネル内にフォーカス、Esc で閉じてフォーカスを元のスプライトに戻す
- 開くときは巻物が横に広がるアニメーション（calm mode では 150ms のフェード）
- 表示内容: 大きなスプライト、species の romaji＋kanji、stage の kanji＋ラベル、"Haunting for 412 days (since 2025-10-13)"、場所（file:line）、コード context（等幅、marker 行をハイライト、行番号付き）、origin commit（repo.url が GitHub なら https://github.com/o/r/commit/sha へリンク、短縮SHA表示）、species の lore
- Ofuda: core の buildOfuda を使う。お札風のデザイン（縦長の和紙、上部に朱の印）。本文はスクロール可能。"Copy ofuda" ボタン → クリップボードにコピーし "Sealed. Copied to clipboard." を aria-live で表示
- repo.url が GitHub なら "Open as GitHub issue" リンク（issues/new?title=&body=、body は 6000 文字で切る）
- ReportView の選択状態を URL の ?yokai=<id> にも反映（共有できるように）
確認コマンド: pnpm --filter @tsukumogami/web build
```

```bash
pnpm --filter @tsukumogami/web build
git add -A && git commit -m "feat(web): add yokai scroll panel and ofuda" && git push
```

### 16-3. 一覧と成仏

```text
tasks.md のタスク 16.4 と 16.5 を実行してください。補足:
- YokaiList: table 要素。列は Stage（小スプライト＋kanji＋ラベル）, Species, Location, Age, Score, Text。th のボタンでソート（aria-sort）。行全体がボタンとして動き YokaiScroll を開く。部屋の絞り込みがあるときは上部にチップを表示して解除できる
- PurificationBanner: report.diff があるとき "{n} yokai purified since {previousScannedAt の日付}"（kanji で「成仏」も添える）。押すと purified の一覧を開く
- 成仏アニメーション: purified の妖怪がバナー付近から上に昇りながら消え、紙吹雪（白い小さな四角）が舞う。2.5秒。calm mode では「成仏」バッジの静止表示だけ
- 新しく現れた妖怪（summonedIds）は一覧とマップで "New" の小さなバッジ
確認コマンド: pnpm --filter @tsukumogami/web build
```

```bash
pnpm --filter @tsukumogami/web build
git add -A && git commit -m "feat(web): add yokai list and purification" && git push
```

---

## タスク17：ページ

### 17-1. ランディングページ

```text
tasks.md のタスク 17.1 を実行してください。文言は次をそのまま使ってください。
- Hero: 大きく "Tsukumogami"、その下に縦書き風の "付喪神"、タグライン "Your neglected code comes back to haunt you."
- リード文: "In Japanese folklore, objects left neglected long enough gain a spirit. Tsukumogami finds the TODOs, FIXMEs, hacks, and outdated dependencies rotting in your repository and shows them as yokai that grow stronger the longer you ignore them."
- How it works（3ステップ、各ステップに小さなスプライト）:
  1. "Detect — Every TODO, FIXME, HACK, and major-behind dependency is found and dated with git blame."
  2. "Evolve — The older it gets, the scarier it looks: wisp → yōkai → ō-yōkai → tatarigami."
  3. "Exorcise — Each yokai carries an ofuda: a ready-made fix prompt for you or your AI agent. Rescan, and watch it ascend."
- "Enter a haunted house": public/demo/index.json のリポジトリをカードで並べる（owner/repo、curse level の kanji＋英語、yokai 数）。カードは /r/[owner]/[repo] へのリンク
- "Bring your own scroll": FileDrop（haunting.json をドロップ or 選択）。説明 "Your report never leaves your browser."
- "Summon them in your terminal": 次のコマンドのコードブロック（コピー可能）
    git clone <このリポジトリのURL>
    cd tsukumogami && pnpm install && pnpm --filter @tsukumogami/cli build
    node packages/cli/dist/index.js scan /path/to/your/repo
- "Let Kiro do the exorcism": .kiro/settings/mcp.json の設定例（docs/runbook/03-cli-mcp.md と同じ JSON、args は絶対パスにするよう注記）と、Kiro に投げる質問の例 "Which yokai haunt this repo?"
- フッター: "Made for Kiroween 2026 · MIT License · All yokai art is original." と GitHub リンク
- 背景に鳥居と提灯のシルエット（SVG）。提灯はゆっくり揺れる（calm mode で停止）
確認コマンド: pnpm --filter @tsukumogami/web build
```

### 17-2〜17-5. 残りのページとテスト

```text
tasks.md のタスク 17.2〜17.5 を実行してください。補足:
- /r/[owner]/[repo]: generateStaticParams で demo/index.json から生成。ファイルはビルド時に fs で読む。存在しないリポジトリは notFound()（P1 でライブスキャンに置き換える）
- /report: sessionStorage "tsukumogami:report" から読み込み。なければ「巻物がありません」の空状態とトップへのリンク
- FileDrop: JSON.parse 失敗 → "This scroll is unreadable: not valid JSON."、スキーマ失敗 → "This scroll is unreadable: {最初の issue の path}: {message}"。成功したら sessionStorage に保存して /report へ
- /bestiary: taxonomy から生成。種族 × ステージのグリッド（スプライト、名前、lore）、閾値の説明、スコアの式を平易な英語で（"Score grows with the logarithm of age, multiplied by how dangerous the kind is: …"）、curse level の表
- app/dev/ 以下の一時ページは削除
- 17.5: FileDrop の3パターン（不正JSON、スキーマ違反、成功）と YokaiList のソートのテスト（@testing-library/react, jsdom）
- 各ページに metadata（title, description, OG 画像は app/opengraph-image.tsx で鳥居＋タイトルを生成）
確認コマンド: pnpm test && pnpm --filter @tsukumogami/web build
```

```bash
pnpm test && pnpm --filter @tsukumogami/web build
pnpm dev   # 全ページを触って確認
git add -A && git commit -m "feat(web): add landing, report routes, upload, and bestiary" && git push
```

---

## タスク18：デプロイと確認

### 18-1. Vercel にデプロイ（自分で）

1. https://vercel.com → **Add New… → Project** → GitHub のこのリポジトリを Import
2. **Root Directory** を `apps/web` に設定（Framework は Next.js が自動選択される）
3. Deploy
4. 失敗したらビルドログをコピーして、次を貼る：

```text
Vercel のビルドが失敗しました。ログは以下です。原因を特定して直してください。ローカルで pnpm --filter @tsukumogami/web build が通ることも確認してください。
<ここにログを貼る>
```

デプロイ後、シークレットウィンドウで以下を確認：
- [ ] トップ → デモリポジトリ → マップ → 妖怪 → 巻物 → お札コピー
- [ ] haunting.json のアップロード
- [ ] /bestiary
- [ ] スマホ幅（DevTools で 375px）

### 18-2. アクセシビリティ確認

```text
tasks.md のタスク 18.2 です。web-design steering の Accessibility の節に照らして、apps/web/components 以下を全部レビューしてください。キーボードだけでの操作手順（トップ→デモ→部屋→妖怪→お札コピー→閉じる）で詰まる箇所、aria の不足、色だけで区別している箇所、calm mode で止まらないアニメーション、コントラスト不足（トークンの組み合わせごとに比を計算）を列挙してから直してください。
```

自分でも、マウスを使わず Tab / Enter / Esc だけでデモの流れを最後まで操作してみる。

```bash
git add -A && git commit -m "fix(web): accessibility pass" && git push
```

---

## タスク19：通しチェックと README

```text
tasks.md のタスク 19 です。
1. product.md の Demo story の4ステップが、デプロイ版と Kiro の両方で最後まで動くか、手順を書き出してください（私が実際に操作して確認します）
2. README.md を書いてください。構成: 一行説明とスクリーンショットの置き場所 / What it is（付喪神の説明を2文）/ Live demo のURL（{デプロイURL}）/ Quick start（CLI）/ Use with Kiro（MCP 設定）/ The bestiary（taxonomy から表を生成）/ How the score works / Limitations（コメント記法ベースの検出、0.x の依存、ファイル移動で別の妖怪になる）/ Built with Kiro（.kiro/ の中身の案内）/ License
```

デモの山場（Kiroでお祓い → 成仏）を通しで実行する手順：

```bash
# 1. 現状のレポートを保存
node packages/cli/dist/index.js scan /path/to/demo-target --out /tmp/before.json
# 2. Kiro で /path/to/demo-target を開き、MCP 経由で1体お祓いしてもらう（03-cli-mcp.md の 12-2 のプロンプト）
#    ※ 別フォルダを開くとワークスペースの .kiro/settings/mcp.json は効かないので、
#      ユーザー設定 ~/.kiro/settings/mcp.json に同じ設定を「絶対パス」で追加しておく：
#      "args": ["/絶対パス/tsukumogami/packages/cli/dist/index.js", "mcp"]
#    ※ demo-target は自分の古いリポジトリか、デモ用に fork したリポジトリを使う
# 3. 再スキャンして差分付きのレポートを作る
node packages/cli/dist/index.js scan /path/to/demo-target --previous /tmp/before.json --out /tmp/after.json
# 4. デプロイ版のトップで /tmp/after.json をアップロード → 成仏アニメーション
```

```bash
git add -A && git commit -m "docs: write README" && git push
```

## devlogに書くこと

- H4 hook が見つけたアクセシビリティの問題
- spec で作った部分と vibe coding で作った部分の違い（例：SVG の微調整はチャットで反復した）
- デプロイ版のスクリーンショット

**12/3 の夜にカットライン判定**：タスク19まで終わっていれば [05-p1-stretch.md](05-p1-stretch.md)、終わっていなければ残りのP0を片付けてから [07-submission.md](07-submission.md) へ。
