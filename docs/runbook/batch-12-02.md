# 一括プロンプト（12/1〜12/2 分：レーンA タスク1〜10、レーンB タスク14〜15）

Kiro の autopilot に貼るだけで、12/2 のゲート（「実リポジトリで `tsukumogami scan` が動く」「`/dev/sprites` に全妖怪」）まで止まらずに進めるためのプロンプトです。各タスクの細かい指示は 02-core.md / 03-cli-mcp.md / 04-web.md の「補足」をそのまま使うので、ここにはまとめ役のプロンプトだけを置いています。

| 進め方 | 手順 |
|---|---|
| 速い（おすすめ） | チャット1にレーンA、レーンAのタスク1のコミット後にチャット2でレーンBを同時に動かす |
| 簡単 | チャット1つで、レーンA → 終わったら同じチャットか新しいチャットでレーンB |

---

## 0. 事前準備（自分で、10分）

1. Kiro IDE でこのフォルダを開き、**Autopilot を ON**
2. **コマンドの許可**：毎回の承認で止まらないように、Kiro の権限設定で `pnpm` `git` `node` `npx` `curl` `pgrep` `sleep` を信頼済みにする
3. **ブラウザ操作の MCP**（レーンBのタスク15.4で使う）：ユーザー設定 `~/.kiro/settings/mcp.json` に追加する（ファイルがあれば `mcpServers` に追記）。絶対パスを含まないのでワークスペース側でもよいが、個人の道具なのでユーザー設定に置く

```json
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["-y", "@playwright/mcp@0.0.86"],
      "disabled": false,
      "autoApprove": ["browser_navigate", "browser_resize", "browser_take_screenshot", "browser_snapshot", "browser_close"]
    }
  }
}
```

   Kiro の MCP パネルで `playwright` が緑になればOK。ブラウザが見つからないエラーが出たら、エラー文を Kiro に渡して直させる

4. **クレジット**：無料枠（50）では途中で止まる可能性が高い。止まったら、クレジットが届いた後（またはアップグレード後）に「3. 再開プロンプト」を貼る
5. 一括実行中は H4（保存のたびに動くレビュー hook）を**作らない**。作ると保存のたびにレビューが会話に割り込み、作業が止まる

---

## 1. レーンA（チャット1）— タスク1〜10

```text
これから tasks.md の 12/1〜12/2 分（レーンA：タスク1〜10）を、止まらずに順番に実装します。私は途中で見ていない前提で、最後まで自走してください。

## 共通ルール
- requirements.md / design.md / steering に従う。各タスクの細かい指示は、docs/runbook/02-core.md（タスク1〜8）と docs/runbook/03-cli-mcp.md（タスク9〜10）にある、そのタスク用のプロンプト（text のコードブロック）の「補足」をそのまま適用する
- 仕様にない小さな判断は、spec に一番沿う案を自分で選んで続行し、docs/devlog.md の今日の「困ったこと・判断したこと」に1行で書く。requirements の受け入れ基準を変える必要がある判断のときだけ、作業を止めて選択肢を示して質問する
- タスクの範囲外に先回りしない。タスク6（依存パッケージ）と 11 以降はやらない
- 触ってよいのは packages/、scripts/、ルートの設定ファイル、.kiro/、docs/devlog.md だけ。apps/web/ は別のチャット（レーンB）が担当するので、タスク1で作るプレースホルダー以外は触らない
- 依存を追加するときは、公開から7日以上経ったバージョンを選ぶ。pnpm add / pnpm install の前に `pgrep -fl "pnpm"` で別の pnpm が動いていないか確認し、動いていれば終わるまで待つ
- コード・コメント・ファイルの中身は英語。チャットの返答は日本語
- プロパティテストで反例が出たら、直す前に devlog に「反例の入力 → 原因 → 修正方針」を書いてから直す。その反例はユニットテストにも追加する
- 同じ確認コマンドが3回続けて失敗したら、そのタスクで止まって状況を報告する

## タスクが1つ終わるたびに
1. そのタスクの確認コマンドを実行し、全部通ることを確かめる
2. tasks.md の該当チェックボックス（サブタスクを含む）を [x] にする
3. H5（Post Task Execution）が devlog に追記したか確認する。チャットからの実行で H5 が発火しなかった場合は、H5 の指示文（docs/runbook/06-hooks.md）と同じ形式で、自分で devlog に事実だけを追記する
4. 自分のレーンのパスだけを add してコミットする。git add -A は使わず、apps/web/ を含めない。例: git add packages scripts package.json pnpm-workspace.yaml pnpm-lock.yaml tsconfig.base.json .gitignore LICENSE README.md .kiro docs/devlog.md（存在するものだけ。ESLint の設定ファイルも）。コミットメッセージは runbook のそのタスクの git commit にあるものを使う。index.lock のエラーが出たら数秒待って再実行する。push はしない
5. 次の手順へ進む

## 手順
A0. spec の事前確認（短く）: requirements.md・design.md・tasks.md を読み、タスク1〜10を実装するうえで手が止まる原因になる矛盾・曖昧さだけを最大5個挙げる。要件番号・Property 番号・タスク番号を変えずに直せるものは直す。直した内容と理由を devlog の「spec（Kiroのレビューで指摘された点・改訂した点）」に書き、"docs(spec): resolve ambiguities found before implementation" でコミットする
A1. タスク1。LICENSE の著作者名は `git config user.name` の値を使う。終わったら docs/runbook/06-hooks.md の H1・H5・H6 を作る（H1 と H6 はコマンド型）。それぞれ1回ずつ発火することを確かめてから "chore: add core test, devlog, and quality gate hooks" でコミットする
A2. タスク2（2.1〜2.6）。終わったら H2 を作る
A3. タスク3
A4. タスク4
A5. タスク5（レーンBがこのコミットを待っているので、確認が通ったらすぐコミットする）
A6. タスク7（タスク6は飛ばす）
A7. タスク8（チェックポイント）: pnpm test / pnpm typecheck / pnpm lint を全部通す。core の公開APIの一覧と、design.md と実装の食い違い（直すべきなのは仕様か実装か、意見つき）を devlog に書く
A8. タスク9
A9. タスク10。10.3 では、このリポジトリと、9.2 のテスト用ヘルパーと同じ方法で作った「2年前の日付のコミットに TODO・FIXME・HACK がある一時リポジトリ（os.tmpdir() に作る）」の両方をスキャンし、祟り神がサマリーに出ることを確かめる。終わったら H8 を作る

## 最後に
- pnpm test && pnpm typecheck && pnpm lint && pnpm --filter @tsukumogami/cli build を実行する
- node packages/cli/dist/index.js scan . --no-deps と、一時リポジトリへの scan の出力を貼る
- 完了したタスク、devlog に書いた判断と反例、未解決の問題を日本語で要約する
```

---

## 2. レーンB（チャット2）— タスク14〜15

**レーンAのタスク1（monorepo）がコミットされてから**新しいチャットを開いて貼る。

```text
これから tasks.md の 12/2 分のレーンB（apps/web/：タスク14〜15）を、止まらずに順番に実装します。別のチャットでレーンA（packages/）が同時に動いています。私は途中で見ていない前提で、最後まで自走してください。

## 共通ルール
- requirements.md / design.md / steering（.kiro/steering/web-design.md を含む）に従う。各タスクの細かい指示は docs/runbook/04-web.md にある、そのタスクの「補足」をそのまま適用する
- 触ってよいのは apps/web/ と docs/devlog-images/ だけ。例外として、ルートの package.json の dev スクリプト1行だけは変えてよい。packages/ は読むだけで変更しない
- tasks.md と docs/devlog.md は編集しない（レーンAと同時に編集して壊れるのを防ぐため）。判断したこと・反例・終わったタスクは、最後の報告にまとめる
- 仕様にない小さな判断は、spec に一番沿う案を自分で選んで続行し、最後の報告に書く。requirements の受け入れ基準を変える必要がある判断のときだけ止まって質問する
- 依存を追加するときは、公開から7日以上経ったバージョンを選ぶ。pnpm add / pnpm install の前に `pgrep -fl "pnpm"` で別の pnpm が動いていないか確認し、動いていれば終わるまで待つ
- コード・コメント・ファイルの中身は英語。チャットの返答は日本語
- 同じ確認コマンドが3回続けて失敗したら、そのタスクで止まって状況を報告する

## タスクが1つ終わるたびに
1. そのタスクの確認コマンドを実行し、全部通ることを確かめる
2. 自分のレーンのパスだけを add してコミットする。git add -A は使わない。例: git add apps/web docs/devlog-images pnpm-lock.yaml package.json（存在して自分が変えたものだけ）。コミットメッセージは runbook のそのタスクの git commit にあるものを使う。index.lock のエラーが出たら数秒待って再実行する。push はしない
3. 次の手順へ進む

## 手順
B0. 開始条件: `git log --oneline -- pnpm-workspace.yaml packages/core/package.json` にコミットがあることを確認する。なければ止まって私に知らせる
B1. タスク14。14-0 は自分で実行する: apps/web のプレースホルダーを消してから `pnpm dlx create-next-app@16.4.6 apps/web --ts --tailwind --eslint --app --no-src-dir --import-alias "@/*" --use-pnpm --skip-install --yes`。フラグでエラーになったら `--help` を見て非対話で通るフラグに直す。そのあと 14-1 の補足どおりに統合する
B2. タスク15.1。15.2 はまだ作れない（core のスキーマ待ち）ので、確認用の /dev/sprites は SVG ファイルとステージのオーバーレイ（scale・太線・aura・しめ縄）を CSS で直接並べるだけでよい。32px と 128px、背景 night と washi の4通りを並べる
B3. タスク15.4（絵の改善ループ）: 開発サーバーをバックグラウンドで起動し（起動できなければ止まって私に頼む）、curl で http://localhost:3000/dev/sprites が 200 を返すことを確認してから、04-web.md の 15.4 のプロンプトどおりにブラウザ操作の MCP（playwright）でスクリーンショットを撮って評価・修正する。最大3ラウンド
B4. タスク15.2〜15.3: `git log --oneline -- packages/core/src/report/schema.ts` にコミットがあり、packages/core/src/domain/taxonomy.ts があることを確認する。なければ `sleep 120` を挟んで最大30分待ち、それでもなければ止まって報告する。揃ったら YokaiSprite と lib/placement.ts と Property 15 を実装し、/dev/sprites を YokaiSprite と taxonomy の名前を使う形に置き換える。最後にもう一度だけスクリーンショットを撮って崩れていないか確かめる

## 最後に
- pnpm --filter @tsukumogami/web test && pnpm --filter @tsukumogami/web build を実行する
- 次の形式で日本語の報告を書く（あとで devlog に統合するため）:
  - 完了したタスク番号
  - 判断したこと（1行ずつ）
  - プロパティテストの反例（入力 → 原因 → 修正）
  - 15.4 の各ラウンドで直した点と、保存したスクリーンショットのファイル名
  - 未解決の問題
```

---

## 3. 再開プロンプト（止まったとき・新しいチャットで続けるとき）

チャットが長くなって精度が落ちた、クレジット切れで止まった、などのときは新しいチャットを開いて貼る（`{A|B}` を書き換える）。

```text
前のチャットで docs/runbook/batch-12-02.md のレーン{A|B}を実行していましたが、途中で止まりました。同じファイルのレーン{A|B}のプロンプトの「共通ルール」「タスクが1つ終わるたびに」「手順」に従って再開してください。最初に git log --oneline -20、git status、tasks.md のチェック状態を確認し、どの手順まで終わっているかを1行で報告してから、最初の未完了の手順から続けてください。コミットされていない変更があれば、そのタスクの確認コマンドを実行し、通ればコミットして完了扱いにし、通らなければ原因を直してから進めてください。
```

---

## 4. 両方終わったら（自分で）

レーンAのチャットに、レーンBの最後の報告を貼って統合させる：

```text
レーンB（apps/web/）の報告を以下に貼ります。docs/devlog.md の今日の欄に統合し（判断は「困ったこと・判断したこと」、反例と15.4の改善は「Kiroの使い方」、スクリーンショットは「スクリーンショット」へ）、tasks.md のタスク14と15のチェックボックスを報告どおりに更新して、"docs: record lane B progress" でコミットしてください。
<ここにレーンBの報告を貼る>
```

ゲートを自分の目で確認してから push する：

```bash
pnpm install && pnpm test && pnpm typecheck && pnpm lint
pnpm --filter @tsukumogami/cli build
node packages/cli/dist/index.js scan . --no-deps
pnpm dev   # http://localhost:3000/dev/sprites を開いて全妖怪を見る。Ctrl+C で終了
git log --oneline | head -20
git push
```

- devlog を読み直し、事実と違う記述があれば直す
- 次は 12/3 分（[03-cli-mcp.md](03-cli-mcp.md) のタスク11〜12、[04-web.md](04-web.md) のタスク16）。H4 はこのタイミングで作る
