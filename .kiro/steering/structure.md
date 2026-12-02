---
inclusion: always
---

# Project Structure

```
.
├── .kiro/                         # steering, specs, hooks, settings — always committed
├── apps/
│   └── web/                       # @tsukumogami/web — Next.js showcase + report viewer
│       ├── app/
│       │   ├── layout.tsx
│       │   ├── page.tsx                       # landing
│       │   ├── r/[owner]/[repo]/page.tsx      # demo report (P1: live scan fallback)
│       │   ├── report/page.tsx                # uploaded haunting.json viewer
│       │   ├── bestiary/page.tsx              # species × stage reference, scoring explained
│       │   └── api/scan/route.ts              # P1: live scan of a public GitHub repo
│       ├── components/
│       │   ├── mansion/           # MansionMap, Room, Breadcrumbs
│       │   ├── yokai/             # YokaiSprite, YokaiScroll, Ofuda
│       │   ├── report/            # ReportView, CurseGauge, StageCounts, YokaiList, PurificationBanner
│       │   ├── parade/            # P1: HyakkiYagyo
│       │   └── ui/                # CalmModeProvider, Header, Button, FileDrop
│       ├── lib/                   # demo index, report loading, placement, formatting
│       └── public/
│           ├── yokai/             # species SVGs
│           ├── demo/              # pre-scanned reports + index.json
│           └── CREDITS.md
├── packages/
│   ├── core/                      # @tsukumogami/core — pure logic + fetch adapters
│   │   └── src/
│   │       ├── domain/            # taxonomy, markers, paths, stage, score, rank, identity,
│   │       │                      # diff, rooms, dependencies, ofuda, hash
│   │       ├── report/            # zod schema + inferred types
│   │       ├── scan/              # scanRepository orchestrator
│   │       ├── adapters/          # npm-registry (P1: github)
│   │       ├── ports.ts           # RepoSource, PackageRegistry
│   │       ├── errors.ts          # TsukumogamiError
│   │       └── index.ts
│   └── cli/                       # tsukumogami-cli — bin: tsukumogami
│       └── src/
│           ├── index.ts           # commander entry
│           ├── commands/          # scan.ts, mcp.ts
│           ├── adapters/          # local-git.ts
│           ├── mcp/               # server.ts, tools.ts, cache.ts
│           └── format/            # text.ts (terminal summary)
├── scripts/
│   ├── demo-repos.json            # repos + previous refs for demo data
│   └── generate-demo-data.ts
├── power/                         # P0-late: Kiro power (Agent Plugins format)
│   ├── plugin.json
│   ├── mcp.json
│   └── skills/exorcise/SKILL.md
├── .github/workflows/curse-gate.yml  # CI: fail on tatarigami
├── docs/                          # human notes (Japanese): kiro-playbook.md, runbook/, devlog.md, devlog-images/
├── LICENSE
└── README.md
```

## Conventions

- Tests sit next to the code: `foo.ts` → `foo.test.ts`; property tests in `foo.property.test.ts`.
- Package names: `@tsukumogami/core`, `tsukumogami-cli`, `@tsukumogami/web` (the CLI ships unscoped on npm).
- The web app imports core through the workspace package (`@tsukumogami/core`), never via relative paths across packages.
- Repo-relative paths inside reports are POSIX style (`src/server/index.ts`); the root room path is `""`.
