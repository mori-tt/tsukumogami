# 04. デモデータと Web（タスク13〜19、12/2〜12/4）

新しいチャットを開いたら、まず [README.md](README.md) の「最初に貼る」を貼る。

タスク14〜17 は**レーンB**（`apps/web/` だけを触る2つ目のチャット）で、レーンAと並列に進める。順番は 14 → 15.1 → 15.4 →（タスク5のコミット後）15.2・15.3 → 16 → 17。タスク13（デモデータ）はレーンAで、タスク12の後に行う。デモデータができるまでは、16 の確認に CLI でこのリポジトリか手元の古いリポジトリをスキャンした JSON を使う。

---

## タスク13：デモデータ

### 13-0. デモ用リポジトリを選ぶ（自分で）

選ぶ条件：
- ライセンスが MIT か Apache-2.0（コード断片を表示するため）
- 3年以上の歴史があり、TODO や FIXME がそれなりにある（1年以上前の TODO＝祟り神が数体いること）
- ファイル数が5,000以下（blame に時間がかかるため）
- `previousRef`（3〜6か月前のタグ）から HEAD までの間に**消えた TODO/FIXME が1つ以上ある**こと（成仏の演出に必要。下のコマンドで確認）
- package.json がある（任意。タスク6をやる場合に化け草履が出る）

候補を見つけたら、条件に合うかを確認します（`OWNER/REPO` を書き換える）。

```bash
rm -rf /tmp/cand && git clone --quiet https://github.com/OWNER/REPO /tmp/cand
cd /tmp/cand
echo "files: $(git ls-files | wc -l)"
echo "markers: $(git grep -nE '(//|#|/\*|<!--) *(TODO|FIXME|HACK|XXX)' | wc -l)"
head -3 LICENSE*
git tag --sort=-creatordate | head -10   # previousRef 候補（3〜6か月前のタグ）
# 候補タグ TAG から HEAD までに消えたマーカーの数（1以上ならOK）
git diff TAG HEAD | grep -E '^-.*(//|#|/\*|<!--) *(TODO|FIXME|HACK|XXX)' | wc -l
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
- 各リポジトリについて「purified の件数」「tatarigami の件数」を stderr に出し、どちらかが0なら警告する（成仏と祟り神は動画に必須）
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
tasks.md のタスク 15（15.1〜15.3）を実行してください。15.2・15.3 はレーンAのタスク5（スキーマ）がコミットされてから。補足:
- SVG は apps/web/public/yokai/ に。全て viewBox="0 0 128 128"、stroke="currentColor"、stroke-width 3.5、stroke-linecap/linejoin round、塗りは fill="var(--yokai-fill, none)"。文字は入れない。1ファイル4KB以下。32px でも形が分かる太い線の墨絵風にする
- 墨のにじみ: layout に1回だけ inline SVG の filter id="sumi"（feTurbulence baseFrequency 0.04 numOctaves 2 → feDisplacementMap scale 2）を置き、スプライトに CSS filter: url(#sumi) を当てる。24px 未満では外す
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

### 15.4 絵の改善ループ（Kiro に自分の絵を見せる）

先に Kiro にブラウザ操作系の MCP サーバー（Playwright など）を追加しておく（Kiro の MCP パネル、または powers パネルにあればそこから）。`pnpm dev` を起動したまま：

```text
tasks.md のタスク 15.4 を実行してください。ブラウザ操作の MCP で http://localhost:3000/dev/sprites を開き、32px と 128px、背景 night と washi のスクリーンショットを撮ってください。各妖怪について「32px で何の妖怪か分かるか」「線の太さが揃っているか」「段階（人魂/妖怪/大妖怪/祟り神）が色なしでも区別できるか」を5段階で評価し、3点以下のものだけ SVG を直してください。直したらもう一度撮って比較し、最大3ラウンドで止めてください。各ラウンドのスクリーンショットを docs/devlog-images/sprites-round-{N}.png に保存し、何を直したかを箇条書きで教えてください。
```

```bash
git add -A && git commit -m "feat(web): refine yokai art through screenshot review" && git push
```

➡ ラウンドごとの改善点を devlog に書く（「Kiro が自分の描いた絵をスクリーンショットで見て直した」はブログと動画で使う）。

---

## タスク16：レポート画面

### 16-1. ゲージとお化け屋敷マップ

```text
tasks.md のタスク 16.1 と 16.2 を実行してください。補足:
- ReportView は "use client"。props { report: HauntingReport }。描画前に HauntingReportSchema で検証し、失敗したらエラー表示
- 上部: CandleGauge（百物語の蝋燭ゲージ）。10×10 の蝋燭を1枚の SVG で描き、hauntIndex 本を消えた状態（sumi 色の短い蝋燭＋細い煙）、残りを灯った状態（lantern 色の炎、calm mode 以外ではゆっくり揺れる）にする。横に curse level の kanji を大きく、英語ラベル、"Haunt index 64 / 100 — 64 of 100 candles are out"、curse level の line。外側の要素は role="meter" aria-valuemin=0 aria-valuemax=100 aria-valuenow={hauntIndex} aria-valuetext="Haunt index 64 of 100, Cursed"。SVG は aria-hidden
- 開いたときに、灯った100本から hauntIndex 本まで蝋燭が順に消えていく演出（合計1.2秒、点滅させない。calm mode では最初から最終状態）
- ランディングのカード用に1行の小さい版（variant="compact"）も作る
- StageCounts（4段階を kanji＋英語＋件数、各ステージの小さなスプライト付き）と、その下に予兆の行 "7 yokai will evolve within 30 days"（core の countEvolvingWithin、閾値は report.options.thresholds）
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
- 表示内容: 大きなスプライト、species の romaji＋kanji、stage の kanji＋ラベル、"Haunting for 412 days (since 2025-10-13)"、予兆（core の omen。祟り神以外は "Becomes a Tatarigami 12 days after this scan" のように次の段階名を入れる）、場所（file:line）、コード context（等幅、marker 行をハイライト、行番号付き）、origin commit（repo.url が GitHub なら https://github.com/o/r/commit/sha へリンク、短縮SHA表示）、species の lore
- Ofuda: core の buildOfuda を使う。お札風のデザイン（縦長の和紙、上部に朱の印）。本文はスクロール可能。"Copy ofuda" ボタン → クリップボードにコピーし、SealStamp（朱色 shu の四角い判子に「封」の字、SVG）がお札の上に押される（scale 1.3→1、180ms、calm mode では動きなしで表示）と同時に "Sealed. Copied to clipboard." を aria-live で表示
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
- PurificationBanner: report.diff があるとき "{n} yokai purified since {previousScannedAt の日付}"（kanji で「成仏」も添える）と "Haunt index {previousHauntIndex} → {hauntIndex}"。押すと purified の一覧を開く
- 成仏アニメーション: purified の妖怪がバナー付近から上に昇りながら消え、紙吹雪（白い小さな四角）が舞う。2.5秒。calm mode では「成仏」バッジの静止表示だけ
- 蝋燭の再点灯: 成仏アニメーションと同時に、CandleGauge を previousHauntIndex 本消えた状態から hauntIndex 本の状態へ、左から順に1本ずつ灯していく（合計1.5秒以内、点滅させない。calm mode では最初から最終状態）。diff があるときは 16.1 の「消えていく演出」の代わりにこちらを使う
- 新しく現れた妖怪（summonedIds）は一覧とマップで "New" の小さなバッジ
確認コマンド: pnpm --filter @tsukumogami/web build
```

```bash
pnpm --filter @tsukumogami/web build
git add -A && git commit -m "feat(web): add yokai list, purification, and candle relight" && git push
```

### 16-4. 灯り（削ってよい演出）

```text
tasks.md のタスク 16.6 を実行してください。補足:
- components/mansion/LanternGlow.tsx。MansionMap の上に pointer-events: none の絶対配置レイヤーを重ね、radial-gradient（lantern 色、中心の不透明度 0.18、半径 220px、mix-blend-mode: screen）で灯りを描く
- 位置は CSS 変数 --glow-x / --glow-y。pointermove を requestAnimationFrame で間引いて更新。キーボードで部屋にフォーカスしたときはその部屋の中心へ移動
- calm mode のとき、または matchMedia("(pointer: coarse)") のときは描画しない
- 灯りは飾り。内容を暗くしたり隠したりしない（部屋の暗さはタスク16.2のまま）
確認コマンド: pnpm --filter @tsukumogami/web build
```

```bash
pnpm --filter @tsukumogami/web build
git add -A && git commit -m "feat(web): add lantern glow over the mansion" && git push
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
- "Enter a haunted house": public/demo/index.json のリポジトリをカードで並べる（owner/repo、CandleGauge の compact 版、curse level の kanji＋英語、yokai 数）。カードは /r/[owner]/[repo] へのリンク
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

### 17-6. 鈴の音（削ってよい演出）

```text
tasks.md のタスク 17.6 を実行してください。補足:
- components/ui/SoundProvider.tsx に context と useSound()。localStorage "tsukumogami:sound"、初期値はオフ
- Header に calm mode トグルの隣に音のトグル（button, aria-pressed, ラベル "Sound"）
- AudioContext は最初のユーザー操作のときに1つだけ作る。playBell(): 周波数 880 / 2400 / 4000 Hz 付近の正弦波を3つ重ね、gain を 0.2 から 1.8 秒かけて指数的に減衰させる
- 鳴らすのは「お札をコピーして封が押されたとき」と「成仏アニメーションの開始時」だけ。ページを開いたときには鳴らさない
- 音声ファイルは使わない
確認コマンド: pnpm --filter @tsukumogami/web build
```

```bash
pnpm --filter @tsukumogami/web build
git add -A && git commit -m "feat(web): add optional synthesized bell" && git push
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

### 18-3. CI の祟りゲート（レーンA）

```text
tasks.md のタスク 18.3 を実行してください。補足:
- .github/workflows/curse-gate.yml: push と pull_request で実行。actions/checkout（fetch-depth: 0。blame に履歴が必要）→ pnpm と Node 22 のセットアップ → pnpm install --frozen-lockfile → pnpm --filter @tsukumogami/cli build → node packages/cli/dist/index.js scan . --no-deps --fail-on tatarigami
- 同じ workflow で pnpm test も実行する
- README に「Add a curse gate to your CI」の節を作り、他のリポジトリにコピーして使える版（npm 公開後は npx を使う版）を載せる
確認コマンド: なし（push して GitHub Actions の結果を確認する）
```

```bash
git add -A && git commit -m "ci: add curse gate workflow" && git push
gh run watch   # GitHub Actions の結果を確認
```

---

## タスク19：通しチェックと README

```text
tasks.md のタスク 19 です。
1. product.md の Demo story の4ステップが、デプロイ版と Kiro の両方で最後まで動くか、手順を書き出してください（私が実際に操作して確認します）
2. README.md を書いてください。構成: 一行説明とスクリーンショットの置き場所 / What it is（付喪神の説明を2文）/ Live demo のURL（{デプロイURL}）/ Quick start（CLI）/ Use with Kiro（MCP 設定。power を作った場合はその導入方法も）/ Add a curse gate to your CI / The bestiary（taxonomy から表を生成）/ How the score and omens work / Limitations（コメント記法ベースの検出、依存パッケージ検出の有無、ファイル移動で別の妖怪になる）/ Built with Kiro（.kiro/ の中身の案内）/ License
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

**12/4 15:00 にデプロイ判定**：デプロイ済みで時間があれば [05-p1-stretch.md](05-p1-stretch.md) の P0-late（25 → 24 → 6）。**18:00 になったら途中でも機能凍結**して [07-submission.md](07-submission.md) へ。
