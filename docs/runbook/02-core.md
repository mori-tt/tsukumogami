# 02. monorepo と core（タスク1〜8、12/1〜12/2）

タスク6（依存パッケージ）は **P0-late** なので、ここでは飛ばす（デプロイ後に [05-p1-stretch.md](05-p1-stretch.md) から実行）。

新しいチャットを開いたら、まず [README.md](README.md) の「最初に貼る」を貼る。

---

## タスク1：monorepo を作る

```text
tasks.md のタスク 1 を実行してください。補足:
- pnpm-workspace.yaml に apps/*, packages/* を登録
- apps/web はまだ package.json（name: @tsukumogami/web）だけのプレースホルダーにする。Next.js 本体はタスク14で作る
- packages/core: name @tsukumogami/core, "type": "module", "exports": { ".": "./src/index.ts" }（ビルドなし、design.md の Build & Packaging どおり）。src/index.ts は空の export でよい
- packages/cli: name @tsukumogami/cli, tsup でビルド（@tsukumogami/core を noExternal でバンドル、先頭に shebang）、bin は tsukumogami → dist/index.js、start スクリプトは tsx src/index.ts
- tsconfig.base.json: strict, module ESNext, moduleResolution Bundler, target ES2022, noUncheckedIndexedAccess
- Vitest と fast-check を core と cli に入れ、各パッケージにダミーテストを1つ置く
- ESLint は typescript-eslint の推奨設定で最小限
- ルートの package.json scripts: dev, build, test, typecheck, lint, demo:generate（demo:generate は後で作るスクリプトを指す。今はエラー終了でよい）
- LICENSE は MIT（著作者名は空欄にしておく。あとで自分で書く）、README.md は見出しだけ
- 既存の .gitignore は消さずに追記のみ。.kiro は絶対に ignore しない
確認コマンド: pnpm install && pnpm typecheck && pnpm test && pnpm lint
```

確認：

```bash
pnpm install && pnpm typecheck && pnpm test && pnpm lint
```

LICENSE の著作者名を自分の名前（またはハンドル名）に書き換えてからコミットします。

```bash
git add -A && git commit -m "chore: set up pnpm monorepo" && git push
```

➡ ここで [06-hooks.md](06-hooks.md) の **H1**・**H5**・**H6** を作る。

---

## タスク2：taxonomy・stage・score

```text
tasks.md のタスク 2（2.1〜2.6）を実行してください。補足:
- taxonomy.ts の文言（romaji, kanji, lore, label, 閾値, 重み, curse level）は design.md の「Taxonomy content」の表をそのまま使う
- 型（Kind, Stage, CurseLevel, SpeciesId）は taxonomy の as const 配列から導出する
- ステージの plain wording（"30–179 days old" など）は閾値から生成する関数にする
- ユニットテストに境界値を入れる: 年齢 0, 29, 30, 179, 180, 364, 365 日。スコアは todo の 0日→0、30日→20、hack の 365日を手計算した値
- 2.6: omen(age, thresholds) は「age より大きい最小の閾値 − age」、最終段階なら null。countEvolvingWithin(ages, thresholds, days) は omen が days 以下の件数。omen の境界値テスト: 29日→1、30日→150、364日→1、365日→null
- プロパティテストは Property 3, 4, 5, 6, 7, 16 をそれぞれ1テスト、テスト名は "property N: ..."、numRuns 200以上
- domain/ は純粋関数のみ（Date.now 禁止。now は引数で受け取る）
確認コマンド: pnpm --filter @tsukumogami/core test && pnpm typecheck
```

確認：

```bash
pnpm --filter @tsukumogami/core test && pnpm typecheck
```

```bash
git add -A && git commit -m "feat(core): add taxonomy, stage, score, and ranking" && git push
```

➡ ここで [06-hooks.md](06-hooks.md) の **H2** を作る。

---

## タスク3：マーカー検出とパスフィルター

```text
tasks.md のタスク 3（3.1〜3.2）を実行してください。補足:
- 正規表現と「行内のすべてのコメントトークン位置を試す」動作は design.md の Marker detection のとおり
- ユニットテストに必ず入れる例:
  - "// TODO: retry" → todo, text "retry"
  - "foo(); // FIXME(#42): leak" → fixme, tag "#42", issueRef 42, text "leak"
  - "/* HACK: temp */" → hack, text "temp"
  - "<!-- XXX: remove -->" → hack, text "remove"
  - "# TODO" → todo, text ""
  - " * TODO: doc comment" → todo
  - "const u = \"http://x\"; // TODO: y" → todo, text "y"
  - "i--; // FIXME" → fixme
  - "const todoList = []" → なし
  - "// TODOS are fun" → なし
  - "// see TODO.md" → なし（コメント直後の単語ではないため）
  - "TODO: no comment token" → なし
- isScannablePath は requirements 1.6 のパス規則（node_modules, dist, lockfile, *.min.* など）。サイズとバイナリ判定はアダプター側で行うので、ここでは扱わない
- Property 1, 2 を実装。ジェネレーターは design.md の Property 1 の文字制約に従う
確認コマンド: pnpm --filter @tsukumogami/core test
```

```bash
pnpm --filter @tsukumogami/core test
git add -A && git commit -m "feat(core): detect marker comments and filter paths" && git push
```

---

## タスク4：ID と diff

```text
tasks.md のタスク 4（4.1〜4.3）を実行してください。補足:
- hash.ts は FNV-1a 64bit を BigInt で実装（ブラウザでも動くこと。node:crypto は使わない）。16桁の16進を返す
- assignIds: ID = hash64Hex(kind + "\0" + path + "\0" + normalizedText + "\0" + occurrenceIndex) の先頭12桁。同じ (kind, path, normalizedText) が複数あるときは、出現順に occurrenceIndex 0,1,2...。万一ハッシュが衝突したら "-2", "-3" を付ける
- diffReports(prev: { yokai, scannedAt, hauntIndex }, currYokai) は design.md の diff 型（previousHauntIndex を含む）を返す
- Property 8, 9, 10 を実装。Property 8 は「マーカーを含まない行の挿入・削除」をジェネレーターで作り、findMarkers → assignIds の結果のIDの集合が変わらないことを確認する
確認コマンド: pnpm --filter @tsukumogami/core test
```

```bash
pnpm --filter @tsukumogami/core test
git add -A && git commit -m "feat(core): add stable yokai identity and report diff" && git push
```

---

## タスク5：レポートのスキーマ・部屋・サマリー

```text
tasks.md のタスク 5（5.1〜5.3）を実行してください。補足:
- report/schema.ts に design.md の Data Models を zod で定義し、型は z.infer で export する。schemaVersion は z.literal(1)。diff.previousHauntIndex（0..100の整数）を忘れない
- Yokai.id は /^[0-9a-f]{12}(-\d+)?$/、ageDays と score は整数、score は 0..100
- test/arbitraries.ts に fast-check の arbitraryYokai() と arbitraryReport() を作る（スキーマを満たす値だけを生成）
- buildRoomTree(files, yokai): ルートは path ""、name はリポジトリ名を引数で受け取る。children は name 順。fileCount はサブツリー内のファイル数
- summarize(allYokai) は total, byStage, byKind（全キーを0で初期化）, hauntIndex, curseLevel を返す
- Property 11, 12, 13 を実装
確認コマンド: pnpm --filter @tsukumogami/core test && pnpm typecheck
```

```bash
pnpm --filter @tsukumogami/core test && pnpm typecheck
git add -A && git commit -m "feat(core): add report schema, room tree, and summary" && git push
```

---

## タスク6：依存パッケージ（**今は飛ばす**。P0-late。デプロイ後に時間があれば実行）

```text
tasks.md のタスク 6（6.1〜6.3）を実行してください。補足:
- evaluateDependency(name, range, timeline, now) は design.md の Dependency evaluation の擬似コードどおり。semver パッケージを使う
- 安定版 = prerelease を持たないバージョン
- Property 14 のジェネレーター: ランダムなメジャー/マイナー/パッチのバージョン一覧と公開日時（昇順）を作り、latest はその中の最大の安定版にする。範囲は "^x.y.z", "~x.y.z", "x.y.z", ">=x.y.z" と、不正な範囲 "workspace:*", "file:../a", "github:o/r" を混ぜる
- adapters/npm-registry.ts: GET https://registry.npmjs.org/<encodeURIComponent(name)>（スコープ付きは "@scope%2Fname"）。dist-tags.latest と time を PackageTimeline に変換。AbortSignal.timeout(10000)。同じ名前は Map でキャッシュ
- テストではネットワークに出ない。test/fixtures/ に小さな手書きの JSON（2パッケージ分）を置き、fetch を差し替えてテストする
- scanRepository に依存の走査を追加（registry が null でなければ実行）。package.json の依存の行番号は、ファイル中で最初に "<name>": が現れる行
- 7.3 の結合テストに FakeRegistry のケース（古い依存、registry 失敗で警告 REGISTRY_FAILED）を追加
- CLI の scan で --no-deps がなければ npm-registry アダプターを渡すようにする
確認コマンド: pnpm test && pnpm typecheck
```

```bash
pnpm --filter @tsukumogami/core test
git add -A && git commit -m "feat(core): evaluate outdated npm dependencies" && git push
```

---

## タスク7：お札とスキャン本体

```text
tasks.md のタスク 7（7.1〜7.3）を実行してください。補足:
- buildOfuda は design.md の Ofuda template どおり。lang は拡張子から決める（ts, tsx, js, jsx, py, rb, go, rs, java, kt, swift, css, html, md, yaml, json、それ以外は空）。依存パッケージ用の ritual は別テンプレート
- ofuda のスナップショットテストを marker 用と dependency 用に1つずつ
- scanRepository は design.md の Scan pipeline の順序と並列数（読み込み16、blame 8、registry 8）。p-limit は core の依存に入れてよい
- タスク6はまだ実装しない。registry が null のときは依存の走査を丸ごと飛ばす（後でタスク6を足してもパイプラインを変えなくて済む形にする）
- context は marker 行の前後3行（ファイル端では短くなる）
- .tsukumogami.json は options.config として生の値を受け取り、zod で検証。不正なら警告 CONFIG_INVALID
- 警告コードは design.md の Error Handling 表の名前を使う
- 7.3 の結合テスト: FakeRepoSource（ファイル内容と blame 結果をメモリで持つ）を作り、マーカー・未コミット行・壊れた previous report・正しい previous report（diff.previousHauntIndex が入ること）・501件以上で truncated、を1つのテストファイルで確認。FakeRegistry のケースはタスク6で追加する
確認コマンド: pnpm --filter @tsukumogami/core test && pnpm typecheck
```

```bash
pnpm --filter @tsukumogami/core test && pnpm typecheck
git add -A && git commit -m "feat(core): add ofuda builder and scan orchestrator" && git push
```

---

## タスク8：チェックポイント

```text
tasks.md のタスク 8 のチェックポイントです。
1. pnpm test, pnpm typecheck, pnpm lint を実行し、失敗があれば原因と修正方針を説明してから直してください
2. packages/core/src/index.ts の公開APIを一覧にしてください（CLI と Web から使うもの）
3. design.md と実装が食い違っている箇所があれば挙げてください。仕様を直すべきか実装を直すべきか、意見も添えてください
```

```bash
pnpm test && pnpm typecheck && pnpm lint
git add -A && git commit -m "test(core): checkpoint — all core tests passing" && git push
```

## devlogに書くこと

- PBTが見つけた反例（入力・原因・修正）。**これが一番の審査材料**
- H1 hook が役に立った場面
- spec にない判断を Kiro に質問された場面と、どう決めたか

次は [03-cli-mcp.md](03-cli-mcp.md)。
