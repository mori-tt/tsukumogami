# 03. CLI と MCP サーバー（タスク9〜12、12/2〜12/3）

新しいチャットを開いたら、まず [README.md](README.md) の「最初に貼る」を貼る。

---

## タスク9：ローカル git アダプター

```text
tasks.md のタスク 9（9.1〜9.2）を実行してください。補足:
- packages/cli/src/adapters/local-git.ts に LocalGitSource（RepoSource の実装）
- git は必ず execFile("git", [...args], { cwd, maxBuffer: 64MB }) で呼ぶ。パスは "--" の後ろに置く
- コマンドは design.md の LocalGitSource の表どおり
- remote URL の正規化: git@github.com:o/r.git, https://github.com/o/r.git, ssh://git@github.com/o/r → https://github.com/o/r。GitHub 以外は .git を外した https URL、変換できなければ null
- readFile: 1MB超 → null、先頭8000バイトにNULを含む → null
- blameLines: "git blame --porcelain -L n,n -L m,m -- path" を1回で呼ぶ。porcelain の author / author-time（UNIX秒）から ISO 日時を作る。SHA が全部0なら null（未コミット）
- 9.2 の結合テスト: os.tmpdir() に一時リポジトリを作り、GIT_AUTHOR_DATE と GIT_COMMITTER_DATE を固定して2回コミット（2024-01-01 と 2025-06-01）。その後に未コミットの TODO を追記して、blame の日付・未コミット判定・ls-files（ignore されたファイルが出ないこと）を確認。テスト用に git config user.name / user.email をそのリポジトリ内で設定する
確認コマンド: pnpm --filter @tsukumogami/cli test
```

```bash
pnpm --filter @tsukumogami/cli test
git add -A && git commit -m "feat(cli): add local git repo source" && git push
```

---

## タスク10：scan コマンド

```text
tasks.md のタスク 10（10.1〜10.3）を実行してください。補足:
- commander で "tsukumogami scan [path]" と "tsukumogami mcp"（mcp はタスク11で実装。今は未実装メッセージでよい）
- オプションと終了コードは requirements 8 と design.md の CLI の節どおり。--fail-on の値は wisp|yokai|oyokai|tatarigami を zod で検証
- registry はまだ無い（タスク6は後回し）ので常に null を渡す。--no-deps オプション自体は今作っておく
- now は new Date() をコマンド層で1回だけ作って渡す
- --previous のファイルが読めないときは警告を出して続行
- .tsukumogami.json があれば読み込んで options.config に渡す
- format/text.ts は design.md のサマリー例の見た目に合わせる。curse level の行の下に予兆の行 "N yokai will evolve within 30 days"（core の countEvolvingWithin）を出す。色は使ってもよいが、NO_COLOR 環境変数があれば無色にする
- tool.version は package.json の version
確認コマンド:
  pnpm --filter @tsukumogami/cli build
  node packages/cli/dist/index.js scan . --no-deps
```

確認（このリポジトリにはTODOが少ないので、手元にある古めの別リポジトリでも試す）：

```bash
pnpm --filter @tsukumogami/cli build
node packages/cli/dist/index.js scan . --no-deps
node packages/cli/dist/index.js scan ../どこかの古いリポジトリ
node packages/cli/dist/index.js scan . --format json --no-deps | head -40
node packages/cli/dist/index.js scan /tmp --no-deps; echo "exit=$?"      # 2 になること
node packages/cli/dist/index.js scan . --no-deps --fail-on wisp; echo "exit=$?"  # 妖怪がいれば 3
```

```bash
git add -A && git commit -m "feat(cli): add scan command and terminal summary" && git push
```

➡ ここで [06-hooks.md](06-hooks.md) の **H8**（セッション開始時の予兆）を作る。

---

## タスク11：MCP サーバー

```text
tasks.md のタスク 11（11.1〜11.4）を実行してください。補足:
- @modelcontextprotocol/sdk の McpServer と StdioServerTransport を使う。SDK の現行バージョンの API（registerTool など）を node_modules 内の型定義で確認してから書くこと
- 4つのツールの入力は design.md の MCP server の表どおり（zod）。path は省略時 process.cwd()、git の toplevel に解決する
- 各ツールの返り値: content に短い Markdown（人間が読む要約）＋ structuredContent に JSON
- tsukumogami_scan の Markdown 例:
  "Curse level: 祟り Cursed (64). 4 tatarigami, 9 ō-yōkai, 30 yōkai, 12 wisps." のあとに上位10件の表（id, stage, species, location, age, score, text）
- tsukumogami_inspect は現在のファイル内容の ±10 行を行番号付きで返す（レポートの context ではなく今のファイルを読む）
- 未知の id は isError: true で "No yokai with id X. Run tsukumogami_scan with refresh: true — it may already be purified." を返す
- console.log 禁止（stdout は MCP 専用）。ログは console.error
- 11.3: SDK の InMemoryTransport（または同等のもの）でクライアントとサーバーをつないで、4ツールと異常系をテスト。テスト用リポジトリはタスク9のヘルパーを再利用
- 11.4: キャッシュのキーが変わって再スキャンしたとき、前のレポートと diffReports して、tsukumogami_scan の Markdown の先頭に design.md の例どおりの成仏ブロック（"✨ N yokai purified since the last scan (haunt index A → B):" と一覧、"N new yokai summoned."）を出す。structuredContent.sinceLastScan にも入れる。list と inspect の各妖怪に omen を付ける。テスト: 一時リポジトリで scan → マーカーを1つ消してコミット → scan(refresh) → 成仏ブロックにその妖怪が出る
確認コマンド: pnpm --filter @tsukumogami/cli test && pnpm --filter @tsukumogami/cli build
```

```bash
pnpm --filter @tsukumogami/cli test && pnpm --filter @tsukumogami/cli build
```

MCP Inspector で手動確認（ブラウザが開くので、Tools タブで4つのツールを実行してみる）：

```bash
npx @modelcontextprotocol/inspector node packages/cli/dist/index.js mcp
```

```bash
git add -A && git commit -m "feat(cli): add MCP server with scan/list/inspect/exorcise tools" && git push
```

---

## タスク12：Kiro に自作 MCP をつなぐ（デモの山場）

### 12-1. MCP 設定

`.kiro/settings/mcp.json` を作って以下を貼ります（ファイルがあれば `mcpServers` に追記）。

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

- Kiroの MCP パネルで `tsukumogami` が接続済み（緑）になり、ツールが4つ見えればOK
- つながらない場合は [troubleshooting.md](troubleshooting.md) の「MCPがつながらない」へ

➡ つながったら、12-2 の前に [06-hooks.md](06-hooks.md) の **H7**（お祓い前の確認）を作る。お祓いの直前に hook が発火する様子も録画に入れるため。

### 12-2. Kiro で使ってみる

1つずつ貼って、結果を確認します。

```text
tsukumogami の MCP ツールで、このリポジトリにどんな妖怪がいるか調べて、日本語で要約して。
```

```text
一番スコアが高い妖怪を tsukumogami_inspect で調べて、何が問題か説明して。
```

```text
その妖怪を tsukumogami_exorcise で取得したお札（ofuda）に従ってお祓いして。変更は最小限にして、終わったら tsukumogami_scan を refresh: true で実行して消えたか確認して。
```

refresh 後の返答に **「✨ 1 yokai purified since the last scan」** が出れば成功。**この会話は動画の山場なので、うまくいった時点で画面録画を撮っておく**（12/4 にまとめて撮ると時間が足りない）。録画は `Cmd + Shift + 5`。

**録画用の注意**：このリポジトリは作ったばかりなので、自分自身をスキャンすると妖怪はすべて「人魂（30日未満）」になり、祟り神が出ない。動作確認はこのリポジトリでよいが、**録画は古い TODO があるリポジトリ**（タスク13で選ぶデモ用リポジトリを自分のアカウントに fork したもの、または自分の古いリポジトリ）を Kiro で開いて撮る。その場合は MCP 設定をユーザー設定 `~/.kiro/settings/mcp.json` に絶対パスで登録する（[04-web.md](04-web.md) のタスク19の手順を参照）。

### 12-3. ツールの使い勝手を Kiro に改善させる（タスク12の本題）

```text
tasks.md のタスク 12 のチェックポイントです。今の会話で MCP ツールを使ってみて、エージェントの立場で分かりにくかった点（出力の量、説明文、引数名、エラーメッセージ）を3つ挙げて、改善してください。改善後に pnpm --filter @tsukumogami/cli test を実行してください。
```

```bash
pnpm --filter @tsukumogami/cli build
git add -A && git commit -m "feat(cli): polish MCP tool output for agents; register in Kiro" && git push
```

➡ ここで [06-hooks.md](06-hooks.md) の **H3**（自分のツールで自分を監視する hook）を作る。

## devlogに書くこと

- MCP をつないで初めてできたこと（Kiro が自分のリポジトリの技術的負債を調べて直す、という流れ）
- 12-2 の会話のスクリーンショット（**動画とブログで使う**）
- 12-3 で直した点（「エージェント向けにツールを設計した」という話は審査で強い）

次は [04-web.md](04-web.md)。
