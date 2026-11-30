# 困ったときに貼るプロンプト

## テストが落ちる

```text
次のテストが落ちています。修正する前に、(1) 何が期待されていて (2) 実際に何が起きていて (3) 仕様（requirements/design）と実装のどちらが間違っているか、を説明してください。仕様が間違っている場合は、仕様の修正案を先に見せてください。
<ここにエラー出力を貼る>
```

## プロパティテストの反例が出た

```text
fast-check が次の反例を出しました。この反例を最小化した入力と、それがなぜ性質を破るのかを説明してください。そのあとで、(a) 実装のバグ (b) 性質の書き方の誤り (c) ジェネレーターが仕様外の入力を作っている、のどれかを判断し、理由を添えて直してください。反例はユニットテストとしても追加してください。
<ここに反例を貼る>
```

※ この内容は devlog に必ず書く（審査で一番説得力がある）。

## 型エラーが大量に出る

```text
pnpm typecheck のエラーを、原因ごとにグループ分けして多い順に並べてください。根本原因が1つ（スキーマの型、tsconfig、パッケージの exports など）で連鎖しているものがあれば先に直してください。
<ここにエラー出力を貼る>
```

## Kiro が仕様から外れたことをし始めた

```text
いったん止めてください。今の変更は tasks.md のタスク {番号} の範囲を超えています。git diff を見て、タスク {番号} に必要な変更とそれ以外を分けて一覧にしてください。必要ない変更は元に戻してください。
```

同じ逸脱を繰り返すときは steering に追記させる：

```text
今後同じことが起きないように、今回の問題を防ぐルールを1〜2行で .kiro/steering/tech.md の適切な節に追記してください。追記した理由を devlog 用に一文で教えてください。
```

## 直らないまま3回以上やり取りしている

自分のターミナルで動いていた時点まで戻す：

```bash
git status
git diff --stat
git checkout -- .          # 最後のコミットまで戻す（未コミットの変更は消える）
```

新しいチャットを開き、README の「最初に貼る」を貼ってから：

```text
タスク {番号} を、前回は {何が} うまくいきませんでした。今回はより小さく進めます。まず {一番小さい部分} だけを実装して、確認コマンドが通るところまでで止めてください。
```

## MCP がつながらない

```bash
pnpm --filter @tsukumogami/cli build
node packages/cli/dist/index.js mcp < /dev/null; echo "exit=$?"   # すぐ終了しエラーがないこと
npx @modelcontextprotocol/inspector node packages/cli/dist/index.js mcp
```

- Inspector で動くのに Kiro で動かない → `.kiro/settings/mcp.json` の `args` を**絶対パス**にしてみる（その場合はユーザー設定 `~/.kiro/settings/mcp.json` に書き、リポジトリにはコミットしない）
- Kiro の MCP パネルのログを開き、エラーを貼る：

```text
Kiro の MCP サーバー tsukumogami が起動しません。ログは以下です。原因を調べて直してください。stdout に MCP 以外の出力（console.log など）が混ざっていないかも確認してください。
<ここにログを貼る>
```

## Vercel のビルドだけ失敗する

```text
ローカルの pnpm --filter @tsukumogami/web build は通るのに Vercel で失敗します。ログは以下です。monorepo の設定（Root Directory = apps/web、workspace の @tsukumogami/core の解決、transpilePackages、Node のバージョン、ビルド時に fs で読むファイルのパス）を中心に原因を調べてください。
<ここにログを貼る>
```

## デモデータの生成が遅い・終わらない

- 対象リポジトリのファイル数を減らす（もっと小さいリポジトリを選ぶ）
- `--no-deps` を付けて registry の問い合わせを外してみる

```text
pnpm demo:generate が {N} 分かかります。どの段階（clone / readFile / blame / registry）に時間がかかっているか計測するログを stderr に出すようにして、ボトルネックを教えてください。
```

## 時間が足りない

優先順位（上から残す）：

1. デプロイ版でデモの流れが動く（P0 の Web）
2. MCP で Kiro がお祓いできる（動画の山場）
3. `.kiro/` の充実（spec・steering・hooks）と devlog
4. 動画と提出文
5. それ以外（P1、細かい演出）

```text
残り時間は {N} 時間です。tasks.md の未完了タスクを、次の優先順位（上ほど大事）で「やる / 簡略化してやる / やらない」に分けてください。簡略化案は具体的に。
1. デプロイ版でデモの流れ（デモリポジトリ→マップ→巻物→お札）が動く
2. MCP で Kiro がお祓いでき、再スキャンで成仏が見える
3. .kiro/（spec・steering・hooks）と devlog の充実
4. 動画と提出文
5. それ以外（P1、細かい演出）
```
