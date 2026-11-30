# 05. P1（タスク20〜23、12/3夜〜）

**タスク19まで終わっている場合だけ**進めます。おすすめの順番は、効果に対する手間の小ささで並べて次のとおりです。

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
