# 00. 準備（11/29）

## 1. Kiroクレジットを申請する（最優先）

- Devpost の Kiroween ページ → **Resources** タブ → Credit Request Form
- 必要なもの：Kiro のユーザーID（または AWS アカウントID）、プロジェクト概要
- 締切は **12/2(水) 05:00 JST**、審査に最大48営業時間かかる
- フォームのプロジェクト概要欄に貼る文（英語）：

```text
Tsukumogami turns neglected technical debt (TODO/FIXME/HACK comments and outdated npm dependencies) into Japanese yokai that evolve as they age, shown in a haunted-mansion UI. It ships a CLI, an MCP server for Kiro, and a Next.js web app. Category: Costume Contest.
```

## 2. Kiroをインストールする

1. https://kiro.dev からKiro IDEをダウンロードしてサインインする
2. 可能ならKiro CLIも入れる（IDEとCLIの違いを書くと審査で加点されやすい）
3. Kiroの設定
   - **Autopilot**（自律モード）をON：速度優先。チェックポイントで自分が確認する
   - モデルは既定のままでよい

## 3. ツールを確認する

```bash
node -v        # v22 以上
pnpm -v
git --version
gh auth status # ログインしていなければ: gh auth login
```

## 4. Git と GitHub

このフォルダ（`.kiro/` と `docs/` があるフォルダ）で実行します。

```bash
git init -b main

cat > .gitignore <<'EOF'
node_modules/
dist/
.next/
.vercel/
coverage/
.turbo/
.env*
!.env.example
haunting.json
.DS_Store
EOF

git add .
git commit -m "docs: add Kiro steering, spec drafts, and runbook"
```

GitHubにpublicリポジトリを作ってpushします（リポジトリ名は好みで変えてOK）。

```bash
gh repo create tsukumogami --public --source=. --remote=origin --push
```

`.kiro` が無視されていないことを確認します。

```bash
git check-ignore -v .kiro && echo "NG: .kiro が ignore されている" || echo "OK: .kiro はコミット対象"
git ls-files .kiro
```

## 5. Kiroでフォルダを開く

Kiro IDEの「Open Folder」でこのフォルダを開くか、ターミナルから開きます。

```bash
kiro .
```

開いたら以下を確認します。
- Kiroパネルの **Steering** に `product` / `tech` / `structure` / `web-design` の4つが表示される
- **Specs** に `tsukumogami` が表示される

## 6. devlog を始める

`docs/devlog.md` を開き、今日の日付の欄に次を書きます。
- Kiroのバージョン、使ったアプリ（IDE / CLI）
- 「spec と steering の初期ドラフトは Claude Code で作成し、Kiro でレビュー・改訂する」

次は [01-spec-review.md](01-spec-review.md)。
