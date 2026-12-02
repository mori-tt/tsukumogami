# 07. 提出（12/4）

締切は **12/5(土) 07:00 JST**（PST 12/4 14:00）。**12/4 の夜には提出を終える**つもりで進めます。Devpost は下書き保存ができるので、午前中にフォームを一度埋めて保存しておくと安心です。

---

## 1. 最終チェック（コマンド）

```bash
git status                                             # 何も残っていないこと
git check-ignore -v .kiro && echo "NG" || echo "OK: .kiro is committed"
git ls-files .kiro                                     # steering / specs / hooks / settings が並ぶこと
gh repo view --json visibility,licenseInfo -q '.visibility + " / " + (.licenseInfo.name // "NO LICENSE")'
# → PUBLIC / MIT License になっていること
pnpm install --frozen-lockfile && pnpm test && pnpm build
```

シークレットウィンドウで確認：
- [ ] デプロイURLが開き、デモの流れが最後まで動く
- [ ] GitHub のリポジトリページ右側の About に「MIT license」が出ている
- [ ] README にデプロイURLとスクリーンショットがある
- [ ] YouTube の動画が「公開」で、3分未満

---

## 2. デモ動画（3分以内）

> **12/3 更新**: Kiro クレジット未着のため、収録用の現行台本は
> `docs/submission/video-script.md`（MCP Inspector でお祓い〜成仏を実演する no-Kiro 版）を使う。
> 下の表は Kiro が使える場合の原本。

### 撮影の準備
- 画面録画：macOS は `Cmd + Shift + 5`。解像度は 1920×1080
- ブラウザのブックマークバーや通知を隠す。Kiro のフォントを大きめにする
- **BGMなし**（著作権のある音楽は使用禁止）。効果音を使うなら自作のもの
- ナレーションは英語（または日本語の音声に英語字幕）

### 台本（ナレーション案。そのまま読んでもOK）

| 時間 | 画面 | ナレーション |
|---|---|---|
| 0:00–0:15 | 黒背景に「付喪神」→ 大量の grep 結果 → お化け屋敷にフェード | "In Japanese folklore, objects neglected long enough gain a spirit. They're called tsukumogami. Your codebase has them too." |
| 0:15–0:30 | grep の一覧をスクロール | "Every team has TODOs, hacks, and outdated dependencies that nobody owns. A grep list is easy to ignore. A curse god living in your API folder is not." |
| 0:30–1:10 | Web：デモリポジトリ → **蝋燭が消えていく** → 暗い部屋（灯りが追う）→ 祟り神 → 巻物 → 予兆 → お札コピーで**封の朱印** → calm mode | "This is a real open-source repository, scanned by Tsukumogami. In the Edo ghost-story game, a candle is blown out after every tale. Here, every candle that's out is one point of haunting. Each directory is a room; the darker the room, the more haunted it is. TODOs become paper lanterns, FIXMEs broken umbrellas, hacks a chimera. They evolve with age: a harmless wisp at first, a tatarigami — a curse god — after one year, and each scroll tells you how many days are left before the next evolution. Copy the ofuda — a ready-made fix prompt — and it's sealed. Calm mode removes the motion but keeps every stage readable." |
| 1:10–2:05 | Kiro：「Which yokai haunt this repo?」→ inspect → H7 の確認 → exorcise → 修正 → refresh で**会話に「1 yokai purified」** → Webで**成仏と蝋燭の再点灯** | "Tsukumogami also ships an MCP server, so Kiro can see the yokai too. Kiro finds the worst one, reads its ofuda, and fixes it. Rescan — Kiro reports the purification right in the conversation — and on the web, the yokai ascends and the candles light up again." |
| 2:05–2:45 | `.kiro/` の steering → spec → tasks → PBT の反例 → hook の発火 → Kiro が絵をスクショで直した前後 →（作れたら）power | "I built it with Kiro's spec-driven workflow. Steering docs hold the product, tech, and design rules. The spec has {N} requirements and 16 correctness properties, each one a property-based test — they caught {PBTで見つかったバグ}. Hooks run the right tests on save, write my devlog after every task, and, using our own MCP server, warn me whenever I add a TODO without an issue. Kiro even reviewed its own yokai drawings through browser screenshots. {power を作った場合: And it all ships as a Kiro power you can install in one click.}" |
| 2:45–3:00 | ロゴとURL | "Tsukumogami. Your neglected code comes back to haunt you. Try it at {URL}." |

`{ }` は実際の内容に置き換えます。事実でないことは言わないでください。

---

## 3. Kiro に提出文を下書きさせる

### How Kiro was used（審査で一番重要）

```text
docs/devlog.md、.kiro/ の中身（steering, specs, hooks, settings）、git log --oneline を読んで、Devpost に提出する「How Kiro was used」を英語で下書きしてください。条件:
- 見出しは次の順: Kiro IDE / CLI, Spec-driven development, Steering docs, Agent hooks, MCP, Property-based testing, Parallel sessions, Custom agents, Kiro powers
- Agent hooks の節は .kiro/hooks/ の各ファイルについて、トリガー（File Save / Agent Stop / Post Task Execution / Pre Tool Use / Session Start）と効果を1行ずつ
- MCP の節には、自作MCPをKiroに接続してお祓い〜成仏を会話の中で完結させたことと、ブラウザ操作のMCPで妖怪の絵を自己レビューしたこと（docs/devlog-images/ のラウンド数）を入れる
- 各見出しで「何をしたか」「それで何が良くなったか」「具体例（ファイル名、hook 名、反例の内容）」を書く
- devlog と git log で確認できない事実は書かず、その箇所に [要確認] と書く
- 使っていない機能の見出しは "Not used — <理由を一文>" と書く
- Spec-driven development の節に、vibe coding と比べてどうだったかを入れる
- 最後に正直な制作経緯を一段落: 初期の steering/spec と計画のドラフトは外部のAIツールで作成し、Kiro でレビュー・改訂したうえで、実装は Kiro で行った（devlog の記録と食い違う場合は devlog を優先）
- 全体で 600〜900 words
出力は docs/submission/how-kiro-was-used.md に保存してください。
```

### プロジェクト説明

```text
README.md と docs/devlog.md を元に、Devpost の「About the project」を英語で下書きしてください。見出しは Inspiration / What it does / How I built it / Challenges I ran into / Accomplishments that I'm proud of / What I learned / What's next for Tsukumogami。事実でないことは書かず、不明点は [要確認]。400〜600 words。docs/submission/about.md に保存してください。
```

下書きは**必ず自分で読み直して**、[要確認] を全部埋めるか消してから使います。

---

## 4. Devpost フォームに貼るもの

| 欄 | 内容 |
|---|---|
| Project name | `Tsukumogami` |
| Elevator pitch | 下のコードブロック |
| About the project | `docs/submission/about.md` |
| Built with | `kiro, typescript, next.js, react, tailwindcss, node.js, mcp, vitest, fast-check, d3, vercel` |
| Try it out | デプロイURL、GitHub URL |
| Video | YouTube URL |
| Category | **Costume Contest** |
| How Kiro was used | `docs/submission/how-kiro-was-used.md` |
| Bonus | Blog Prize（ブログURL）、Social Blitz（投稿URL）。学生・スタートアップ・Kiroween 2025 参加者なら該当する賞も |

Elevator pitch（200文字以内）：

```text
Your neglected code comes back to haunt you. Tsukumogami turns old TODOs, hacks, and outdated dependencies into Japanese yokai that evolve with age — and lets your agent exorcise them through MCP.
```

---

## 5. ブログ（Blog Prize：上位100件が対象）

Zenn・Qiita・dev.to など第三者のブログサービスに公開します。**本文に「Kiroween 2026 ハッカソンの一環として書いた」と明記するのが条件**です。

Kiro に下書きを頼む場合：

```text
docs/devlog.md と docs/submission/how-kiro-was-used.md を元に、Zenn 向けの日本語ブログ記事を Markdown で下書きしてください。構成:
1. 冒頭に「この記事は Kiroween 2026 ハッカソンの一環として書いています。」と明記
2. 作ったもの（付喪神の説明、スクリーンショットの差し込み位置を [画像: 〜] で示す）
3. Kiro の spec 駆動開発でどう進めたか（requirements → design → tasks、正しさの性質と PBT）
4. hooks と steering で何を自動化したか
5. 自作 MCP サーバーを Kiro につないで、自分のリポジトリを監視させた話
6. 良かった点・困った点（devlog から正直に）
7. リンク（デモ、GitHub、動画）
事実でないことは書かず、不明点は [要確認]。docs/submission/blog-ja.md に保存してください。
```

---

## 6. SNS（Social Blitz：5件が選ばれる）

投稿の**先頭**を `#KiroweenHackathon26` にします。Kiro で一番気に入った点と、開発の仕方がどう変わったかを書くのが条件です。`{ }` は実際の体験に置き換えてください。

X 用（280字以内）：

```text
#KiroweenHackathon26 My favorite thing about Kiro: specs with correctness properties. I wrote 16 invariants before any code, and property-based tests caught {bug} on day one. I now design invariants first and let the agent build against them. 👻 {URL}
```

LinkedIn 用（長文）：

```text
#KiroweenHackathon26

I built Tsukumogami for Kiroween 2026: it turns neglected TODOs, hacks, and outdated dependencies into Japanese yokai that evolve the longer you ignore them.

My favorite thing about Kiro: spec-driven development with correctness properties. Before writing any code, the spec defined 16 properties (e.g. "a yokai's ID never changes when unrelated lines are edited"). Kiro turned each into a property-based test, and they caught {bug} that my example-based tests missed.

How it changed my approach: I used to start with code and add tests later. Now I start with invariants, and let the agent implement against them. Hooks keep the loop tight — and our own MCP server lets Kiro see the yokai in the repo it is building.

Demo: {URL}
Code: {GitHub URL}
```

---

## 7. 提出

- [ ] Devpost の全項目を埋めて **Submit**（下書き保存だけでは未提出）
- [ ] 提出後、プロジェクトページを開いて動画・リンクがすべて動くか確認
- [ ] 締切後に提出内容を直すことはできないので、リポジトリのデフォルトブランチもその状態のまま残す

お疲れさまでした 🎃
