# tsukumogami-cli

> Your neglected code comes back to haunt you.

`tsukumogami` scans a local git repository for aging `TODO` / `FIXME` / `HACK`
/ `XXX` comments and turns them into **yokai** that evolve as they age — a
week-old marker is a harmless 人魂 *wisp*; ignore it for a year and it becomes
a 祟り神 *tatarigami*, a curse god. It also serves an MCP server so AI agents
can scan, inspect, and exorcise yokai for you.

## Usage

```console
$ npx -y tsukumogami-cli scan /path/to/your/repo
⛩  Tsukumogami — your/repo @ a1b2c3d
Curse level: HAUNTED (haunt index 42)
  人魂 wisp 12   妖怪 yokai 5   大妖怪 ō-yōkai 2   祟り神 tatarigami 1
Report written to haunting.json
```

Drop the generated `haunting.json` on
[tsukumogami.lolipop-now.app](https://tsukumogami.lolipop-now.app) to see your
repository rendered as a haunted mansion — a treemap of rooms darkened by the
debt that lingers in them, a candle gauge for the haunt index, and an ofuda
(sealed fix-prompt) for every spirit. The report never leaves your browser.

## Commands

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

Works on any local git repository (uses `git blame`, so a full history is
needed). Put `.tsukumogami.json` at the repo root to tune the evolution
thresholds in days:

```json
{ "thresholds": [30, 180, 365] }
```

## MCP

`tsukumogami mcp` serves `tsukumogami_scan`, `tsukumogami_list`,
`tsukumogami_inspect`, and `tsukumogami_exorcise` over stdio. For Kiro (or any
MCP host):

```json
{
  "mcpServers": {
    "tsukumogami": {
      "command": "npx",
      "args": ["-y", "tsukumogami-cli", "mcp"]
    }
  }
}
```

## CI gate

Fail the build when curse gods appear:

```yaml
- run: npx -y tsukumogami-cli scan . --no-deps --fail-on tatarigami
```

## Requirements

Node.js >= 22.

## Links

- Repository & docs: <https://github.com/mori-tt/tsukumogami>
- Web demo: <https://tsukumogami.lolipop-now.app>

## License

MIT © T Mori. Bundled third-party notices: see `THIRD_PARTY_LICENSES.txt`.
