# Tsukumogami 付喪神

> Your neglected code comes back to haunt you.

Tsukumogami turns neglected technical debt — `TODO` / `FIXME` / `HACK` / `XXX`
comments — into **yokai** that evolve as they age. A marker left alone for a
week is a harmless 人魂 *wisp*; ignore it for a year and it becomes a 祟り神
*tatarigami*, a curse god. The web app renders your repository as a haunted
mansion: 100 candles (the haunt index), rooms darkened by the debt that
lingers in them, and a scroll for every spirit.

Built for [Kiroween 2026](https://kiro.dev/kiroween/) — the "Costume Contest"
frankenstein category: a code-health tool wearing a haunted-house costume where
every spooky detail is real data.

**Live demo → <https://tsukumogami.lolipop-now.app>**

![The haunted mansion map of mochajs/mocha — 14 tatarigami and a haunt index of 91](docs/screenshots/mansion-mocha.png)

## What it is

- **Scanner** — a CLI that reads your git history (`git blame`) to age every
  marker comment, names each one a species of yokai, and writes a
  `haunting.json` report.
- **Mansion** — a web app that turns the report into a haunted house: a
  treemap of rooms, a candle gauge, purification banners, and an ofuda
  (sealed fix-prompt) for every spirit.
- **Exorcist** — an MCP server + Kiro power so your AI agent can scan, inspect,
  and exorcise yokai without leaving the conversation.
- **Gate** — a CI workflow that fails the build when curse gods appear.

## Quick start

**See a haunted house first** — the deployed site ships pre-scanned reports
for real open-source repositories (mocha, jshint, jquery):

<https://tsukumogami.lolipop-now.app> — or run `pnpm dev` in this repo and open
<http://localhost:3000>.

**Haunt your own repository:**

```console
$ npx -y tsukumogami-cli scan /path/to/your/repo
⛩  Tsukumogami — your/repo @ a1b2c3d
Curse level: HAUNTED (haunt index 42)
  人魂 wisp 12   妖怪 yokai 5   大妖怪 ō-yōkai 2   祟り神 tatarigami 1
Report written to haunting.json
```

Drop `haunting.json` on the landing page to enter your own mansion
(the report never leaves your browser — it rides in `sessionStorage`).

## CLI

```
tsukumogami scan [path] [options]
  -o, --out <file>        output file path           (default "haunting.json")
      --previous <file>   embed diff vs. an earlier report → purification banner
      --no-deps           skip npm registry lookups
      --anonymize         omit author names from the report
      --format <text|json>                          (default "text")
      --fail-on <stage>   exit 3 if any yokai ≥ stage (wisp|yokai|oyokai|tatarigami)

tsukumogami mcp           start the MCP server on stdio
```

A scan works on any local git repository. Put a `.tsukumogami.json` at the
repo root to tune the evolution thresholds (in days):

```json
{ "thresholds": [30, 180, 365] }
```

## MCP setup

`tsukumogami mcp` serves four tools over stdio — `tsukumogami_scan`,
`tsukumogami_list`, `tsukumogami_inspect`, `tsukumogami_exorcise`. Results are
cached per repository and diffed between scans, so purification shows up in
the conversation itself.

For Kiro, add to `.kiro/settings/mcp.json` (same shape works for other MCP
hosts):

```json
{
  "mcpServers": {
    "tsukumogami": {
      "command": "npx",
      "args": ["-y", "tsukumogami-cli", "mcp"],
      "autoApprove": ["tsukumogami_scan", "tsukumogami_list", "tsukumogami_inspect"]
    }
  }
}
```

Then ask: *"Which yokai haunt this repo?"*

## Kiro power

`power/` is an [Agent Plugins](https://agent-plugins.org/) power: the MCP
server above plus an `exorcise` skill — a guided ritual that scans, picks a
spirit by score or omen, inspects it, produces the ofuda, makes the minimal
fix, and confirms purification on rescan.

Kiro → Powers panel → **Add Custom Power → Import power from a folder** →
select `power/`. Then: *"exorcise the tech debt"*.

## CI

`.github/workflows/curse-gate.yml` builds the CLI and fails when any yokai has
reached tatarigami stage:

```yaml
- uses: actions/checkout@v4
  with: { fetch-depth: 0 }          # blame needs full history
- uses: pnpm/action-setup@v4
- uses: actions/setup-node@v4
  with: { node-version: 22, cache: pnpm }
- run: pnpm install --frozen-lockfile
- run: pnpm --filter tsukumogami-cli build
- run: node packages/cli/dist/index.js scan . --no-deps --fail-on tatarigami
```

Use `--fail-on oyokai` for a stricter gate. Passing `--previous last.json`
embeds a diff in the report so newly summoned vs. long-standing spirits are
distinguishable in the output (the gate itself still checks stage).

## Limitations

- Scans **local git repositories only**; live GitHub scanning (no clone
  needed) is on the roadmap (`P1` in `tasks.md`).
- Detects `TODO` / `FIXME` / `HACK` / `XXX` marker comments. Dependency
  staleness and stale-branch spirits are designed but not yet enabled.
- Marker identity is content-based; editing a line *around* the marker does
  not resurrect a new spirit, but rewriting the marker text does.
- Web UI is English with Japanese accents; reports cap at 500 ranked yokai.

## Development

```console
$ pnpm install
$ pnpm dev          # web on :3000
$ pnpm test         # 171 core + 19 cli + 15 web tests
$ pnpm demo:generate # regenerate apps/web/public/demo/*.json
```

Monorepo: `packages/core` (pure domain + scanner), `packages/cli`
(`tsukumogami-cli`), `apps/web` (Next.js).

## License

MIT © T Mori
