# 05. P0-late（タスク25・24・6、12/4）と P1（今回はやらない）

**デプロイ（タスク18）が終わっている場合だけ**進めます。順番は 25 → 24 → 6。**12/4 18:00 になったら途中でも止めて** [07-submission.md](07-submission.md) へ。

---

## タスク25：npm に公開する（レーンA）

### 25-0. 名前を決める（自分で）

`tsukumogami` は他人が使用済み。次のどちらかにする。

```bash
npm whoami                     # ログインしていなければ npm login
npm view tsukumogami-cli name  # 404 なら空いている
```

- npm の org `tsukumogami` を作れるなら `@tsukumogami/cli` のまま公開（npmjs.com → Add Organization、public は無料）
- 作れなければ `tsukumogami-cli`

### 25-1. 公開の準備（Kiro）

`{ }` を書き換えてから貼る：

```text
tasks.md のタスク 25 の準備をしてください。公開するパッケージ名は {@tsukumogami/cli または tsukumogami-cli} です。補足:
- packages/cli/package.json: name（tsukumogami-cli にする場合は、ルートや runbook の --filter @tsukumogami/cli が壊れないよう、filter を使っている scripts を確認して直す）, version 0.1.0, description, license MIT, repository, homepage, keywords, bin { "tsukumogami": "dist/index.js" }, files ["dist"], engines { node: ">=22" }, publishConfig { access: "public" }
- @tsukumogami/core は tsup でバンドル済みなので dependencies から外し devDependencies に移す。バンドルできない実行時依存だけ dependencies に残す
- npm pack --dry-run を実行して、含まれるファイルが dist と package.json と README だけであることを確認
- packages/cli/README.md に npx での使い方を短く書く
- npm publish は実行しない（私が実行します）
確認コマンド: pnpm --filter <パッケージ名> build && cd packages/cli && npm pack --dry-run
```

### 25-2. 公開（自分で）

```bash
cd packages/cli && npm publish && cd -
npx -y <パッケージ名> scan . --no-deps   # 別のディレクトリでも試す
```

```text
npm に <パッケージ名> を公開しました。README、ランディングページの "Summon them in your terminal" と "Let Kiro do the exorcism"、.github/workflows/curse-gate.yml の README 用サンプルを npx を使う形に更新してください。
```

```bash
git add -A && git commit -m "feat(cli): publish to npm" && git push
```

---

## タスク24：Kiro power を作る（レーンA）

```text
tasks.md のタスク 24.1 を実行してください。補足:
- ルートに power/ を作る。Agent Plugins 形式: plugin.json（$schema は https://agent-plugins.org/schemas/1.0.0/plugin.schema.json、name "tsukumogami"、version、description、author、keywords: ["tech debt", "technical debt", "todo", "fixme", "hack", "yokai", "exorcise", "haunted", "tsukumogami"]、repository、license MIT）
- mcp.json（$schema は https://agent-plugins.org/schemas/1.0.0/mcp.schema.json）: mcpServers.tsukumogami = { type: "stdio", command: "npx", args: ["-y", "<公開したパッケージ名>", "mcp"] }
- skills/exorcise/SKILL.md（front matter: name exorcise, description）: お祓いの手順を英語で。1) tsukumogami_scan 2) スコアと omen で1体選ぶ（次の段階へ進化しそうなものを優先）3) tsukumogami_inspect 4) tsukumogami_exorcise でお札を取得 5) 仕事が必要なら最小限の修正とテスト、不要ならマーカーを消して理由をコミットメッセージに 6) tsukumogami_scan refresh: true で成仏を確認 7) 結果を1段落で報告。1回に1体だけ、と明記
- 作る前に Kiro の power の現行ドキュメント（plugin.json と mcp.json の必須項目）を確認し、違いがあればドキュメントを優先する
確認コマンド: なし（次の 24.2 で Kiro に読み込ませる）
```

### 24.2 動作確認（自分で）

1. Kiro の Powers パネル → **Add Custom Power** → **Import power from a folder** → `power/` を選ぶ
2. 別のリポジトリを Kiro で開き、チャットに貼る：

```text
Exorcise the oldest tech debt in this repository.
```

3. power が有効になり、MCP ツールと exorcise スキルでお祓いが進めば成功。スクリーンショットを devlog に

```bash
git add -A && git commit -m "feat: add Tsukumogami Kiro power" && git push
```

---

## タスク6：依存パッケージ（時間が残っていれば）

[02-core.md](02-core.md) の「タスク6」のプロンプトをそのまま使う。終わったら `pnpm demo:generate` でデモデータを作り直し、化け草履が出ることを確認する。

---

# P1（今回はやらない。提出文の "What's next" に書く材料として残す）

以下は 12/4 の時点で P0 と P0-late がすべて終わり、さらに時間が余った場合だけ。おすすめの順番は、効果に対する手間の小ささで並べて次のとおりです。

1. **タスク21 百鬼夜行**（半日以内。動画で一番映える）
2. **タスク23 Playwright**（1時間。品質の証拠になる）
3. **タスク20 ライブスキャン**（1日かかることもある。時間が足りなければやらない）
4. タスク22 放置ブランチ（効果が小さい）

P1 は専用ブランチで作業します。動いたものだけ main に取り込み、途中で時間切れになったら main に戻るだけで P0 の状態で提出できます。

```bash
git switch -c p1-stretch
```

時間切れのとき：

```bash
git add -A && git commit -m "wip: unfinished P1" ; git switch main
```

---

## タスク21：百鬼夜行タイムライン

```text
tasks.md のタスク 21 を実行してください。補足:
- ReportView のビュー切替に "Parade" を追加（components/parade/HyakkiYagyo.tsx）
- 横に長い絵巻: 左が古く右が新しい。origin.authoredAt の順に妖怪を並べ、年の境目に縦の墨線と年号（"2021"）を入れる。origin が null の妖怪は右端に "Uncommitted" としてまとめる
- 妖怪は列を作って歩いているように少し上下にずらす（id から決まる決定的なオフセット）。ゆっくり右から左へ自動スクロールし、ホバーかフォーカスで止まる
- calm mode では自動スクロールしない（requirements 16.2）。キーボードの左右キーでスクロールできる
- 妖怪を押すと YokaiScroll が開く
- 上に "Hyakki Yagyō — Night Parade of One Hundred Demons" の見出し
確認コマンド: pnpm --filter @tsukumogami/web build
```

```bash
pnpm --filter @tsukumogami/web build
git add -A && git commit -m "feat(web): add Hyakki Yagyo parade timeline"
```

---

## タスク23：Playwright のスモークテスト

```text
tasks.md のタスク 23 を実行してください。補足:
- apps/web に @playwright/test を追加し、chromium だけ
- テスト: トップを開く → 最初のデモカードを押す → Mansion が表示される → List タブ → 1行目を押す → ダイアログが開き species 名が見える → "Copy ofuda" を押す → "Sealed" が表示される → Esc で閉じる
- calm mode をONにしたときに .animate-* の要素の animation-name が none になることも1つ確認
- webServer 設定で next build && next start を起動
- ルートに "test:e2e" スクリプト
確認コマンド: pnpm --filter @tsukumogami/web exec playwright install chromium && pnpm test:e2e
```

```bash
pnpm --filter @tsukumogami/web exec playwright install chromium && pnpm test:e2e
git add -A && git commit -m "test(web): add Playwright smoke test"
```

---

## タスク20：公開 GitHub リポジトリのライブスキャン

### 20-0. トークンを用意する（自分で）

1. GitHub → Settings → Developer settings → **Fine-grained personal access tokens** → Generate
2. Repository access：**Public repositories (read-only)**。権限の追加は不要
3. ローカル：`apps/web/.env.local` に `GITHUB_TOKEN=...`（`.gitignore` 済み）
4. Vercel：Project → Settings → Environment Variables に `GITHUB_TOKEN`

### 20-1. 実装

```text
tasks.md のタスク 20（20.1〜20.3）を実行してください。補足:
- design.md の「Live scan (P1)」の手順どおり。GitHubSource は packages/core/src/adapters/github.ts（fetch のみ使用）
- tarball の展開は tar-stream と node:zlib の gunzip（route handler は runtime = "nodejs"）。ディスクには書かない。".." や絶対パスのエントリは無視
- GraphQL の blame は1クエリに5ファイルまで alias でまとめる
- route handler: app/api/scan/route.ts。GET ?repo=owner/name。入力検証 → 制限 → GitHubSource で scanRepository（anonymize: true, includeDependencies: true, 依存は最大50件）→ JSON。export const maxDuration = 60
- エラーの対応は design.md の Error Handling 表（400/404/413/429/504）。メッセージは妖怪風の一文＋平易な説明
- 簡易レート制限: IPごとに1分3回（メモリ上の Map。ベストエフォートでよい）
- ランディングに "Summon from GitHub" の入力欄（owner/repo か URL）。スキャン中は段階的な文言を順に表示: "Lighting the lanterns…" → "Reading the old scrolls…" → "Counting the restless…" → "Opening the gates…"
- /r/[owner]/[repo] でデモにないリポジトリは、クライアント側で /api/scan を呼んで表示（結果は sessionStorage に head SHA 付きでキャッシュ）
- テストは fixtures（小さな tar.gz を test/fixtures に作る、GraphQL の応答 JSON）でネットワークなし
確認コマンド: pnpm test && pnpm --filter @tsukumogami/web build
```

```bash
pnpm test && pnpm --filter @tsukumogami/web build
pnpm dev   # http://localhost:3000 で小さめの公開リポジトリを入れて試す
git add -A && git commit -m "feat: live scan of public GitHub repositories"
```

---

## タスク22：放置ブランチ（船幽霊）

```text
tasks.md のタスク 22 を実行してください。補足:
- LocalGitSource.listBranches を design.md の表どおりに実装
- デフォルトブランチ自身と、HEAD を指すだけの origin/HEAD は除外。同じ名前のローカルとリモートは新しい方の1件にまとめる
- scanRepository で、マージされておらず最終コミットが30日より古いブランチを stale-branch の妖怪にする（room は ""、file と line は null、text はブランチ名）
- ofuda の ritual: "Decide whether this voyage is worth finishing. Merge or rebase it if so; otherwise delete the branch and note why."
- タスク9の一時リポジトリのヘルパーで、古い日付のブランチを作ってテスト
確認コマンド: pnpm test
```

```bash
pnpm test
git add -A && git commit -m "feat: detect stale branches as Funayurei"
```

---

## main に取り込む

```bash
pnpm test && pnpm build
git switch main && git merge --no-ff p1-stretch -m "merge: P1 stretch features" && git push
```

次は [07-submission.md](07-submission.md)。
