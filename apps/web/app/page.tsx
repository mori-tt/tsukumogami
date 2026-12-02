import { readFile } from "node:fs/promises";
import { join } from "node:path";
import Link from "next/link";
import type { Metadata } from "next";
import { CURSE_LEVELS } from "@tsukumogami/core";
import type { CurseLevel } from "@tsukumogami/core";
import { CandleGauge } from "@/components/report/CandleGauge";
import { FileDrop } from "@/components/upload/FileDrop";

export const metadata: Metadata = {
  title: "Tsukumogami — Your neglected code comes back to haunt you",
};

interface DemoIndexEntry {
  owner: string;
  repo: string;
  curseLevel: CurseLevel;
  hauntIndex: number;
  total: number;
  scannedAt: string;
}

async function loadDemoIndex(): Promise<DemoIndexEntry[]> {
  try {
    const raw = await readFile(
      join(process.cwd(), "public/demo/index.json"),
      "utf8",
    );
    return JSON.parse(raw) as DemoIndexEntry[];
  } catch {
    return [];
  }
}

const REPO_URL = "https://github.com/mori-tt/tsukumogami";

function ToriiSilhouette() {
  return (
    <svg
      viewBox="0 0 320 240"
      className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 opacity-[0.07] text-shu"
      width="520"
      height="390"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="10"
      strokeLinecap="round"
    >
      <line x1="20" y1="55" x2="300" y2="55" />
      <line x1="20" y1="55" x2="40" y2="30" />
      <line x1="300" y1="55" x2="280" y2="30" />
      <line x1="50" y1="90" x2="270" y2="90" />
      <line x1="85" y1="90" x2="85" y2="230" />
      <line x1="235" y1="90" x2="235" y2="230" />
    </svg>
  );
}

function Lantern({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 36"
      width="28"
      height="42"
      aria-hidden="true"
      className={`text-lantern ${className ?? ""}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <line x1="12" y1="0" x2="12" y2="5" />
      <ellipse cx="12" cy="18" rx="9" ry="13" />
      <line x1="3" y1="18" x2="21" y2="18" />
      <line x1="5" y1="10" x2="19" y2="10" />
      <line x1="5" y1="26" x2="19" y2="26" />
      <line x1="9" y1="31" x2="15" y2="31" />
    </svg>
  );
}

const STEPS = [
  {
    title: "Detect",
    body: "Every TODO, FIXME, HACK, and major-behind dependency is found and dated with git blame.",
  },
  {
    title: "Evolve",
    body: "The older it gets, the scarier it looks: wisp → yōkai → ō-yōkai → tatarigami.",
  },
  {
    title: "Exorcise",
    body: "Each yokai carries an ofuda: a ready-made fix prompt for you or your AI agent. Rescan, and watch it ascend.",
  },
];

const CLI_SNIPPET = `git clone ${REPO_URL}.git
cd tsukumogami && pnpm install && pnpm --filter @tsukumogami/cli build
node packages/cli/dist/index.js scan /path/to/your/repo`;

const MCP_SNIPPET = `{
  "mcpServers": {
    "tsukumogami": {
      "command": "node",
      "args": ["/absolute/path/to/tsukumogami/packages/cli/dist/index.js", "mcp"],
      "autoApprove": [
        "tsukumogami_scan",
        "tsukumogami_list",
        "tsukumogami_inspect"
      ]
    }
  }
}`;

function CodeBlock({ code, label }: { code: string; label: string }) {
  return (
    <div>
      <p className="sr-only">{label}</p>
      <pre className="overflow-x-auto rounded-md border border-night-2 bg-night-2/50 p-4 font-mono text-xs leading-relaxed text-washi/90">
        {code}
      </pre>
    </div>
  );
}

export default async function Home() {
  const demos = await loadDemoIndex();

  return (
    <div className="relative flex-1">
      <ToriiSilhouette />

      {/* Hero */}
      <section className="relative mx-auto max-w-3xl px-4 pt-16 pb-10 text-center">
        <div className="flex items-end justify-center gap-6">
          <Lantern className="animate-lantern-sway opacity-70" />
          <div>
            <h1 className="font-heading text-6xl text-washi">Tsukumogami</h1>
            <p className="mt-1 font-heading text-2xl text-shu" aria-hidden="true">
              付喪神
            </p>
          </div>
          <Lantern className="animate-lantern-sway opacity-70 [animation-delay:1.2s]" />
        </div>
        <p className="mt-4 font-heading text-xl text-lantern">
          Your neglected code comes back to haunt you.
        </p>
        <p className="mx-auto mt-4 max-w-xl font-body text-sm leading-relaxed text-washi/75">
          In Japanese folklore, objects left neglected long enough gain a
          spirit. Tsukumogami finds the TODOs, FIXMEs, hacks, and outdated
          dependencies rotting in your repository and shows them as yokai that
          grow stronger the longer you ignore them.
        </p>
      </section>

      {/* How it works */}
      <section className="relative mx-auto max-w-4xl px-4 py-10">
        <h2 className="text-center font-heading text-2xl text-washi">
          How it works
        </h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-3">
          {STEPS.map((s, i) => (
            <li
              key={s.title}
              className="rounded-lg border border-night-2 bg-night-2/40 p-5"
            >
              <p className="font-heading text-lg text-lantern">
                <span className="text-shu">{i + 1}.</span> {s.title}
              </p>
              <p className="mt-2 font-body text-sm text-washi/75">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Demo mansions */}
      <section className="relative mx-auto max-w-4xl px-4 py-10">
        <h2 className="text-center font-heading text-2xl text-washi">
          Enter a haunted house
        </h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {demos.map((d) => {
            const level = CURSE_LEVELS.find((l) => l.id === d.curseLevel);
            return (
              <Link
                key={`${d.owner}/${d.repo}`}
                href={`/r/${d.owner}/${d.repo}`}
                className="rounded-lg border border-night-2 bg-night-2/40 p-5 transition-colors hover:border-lantern/50 hover:bg-night-2/60"
              >
                <p className="font-heading text-lg text-washi">
                  {d.owner}/{d.repo}
                </p>
                <p className="mt-1 font-body text-sm">
                  <span className="text-shu text-base font-heading">
                    {level?.kanji}
                  </span>{" "}
                  <span className="text-washi/80">{level?.label}</span>
                  <span className="text-washi/50"> · {d.total} yokai</span>
                </p>
                <div className="mt-3">
                  <CandleGauge
                    hauntIndex={d.hauntIndex}
                    curseLevel={d.curseLevel}
                    variant="compact"
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Upload */}
      <section className="relative mx-auto max-w-2xl px-4 py-10">
        <h2 className="text-center font-heading text-2xl text-washi">
          Bring your own scroll
        </h2>
        <div className="mt-6">
          <FileDrop />
        </div>
      </section>

      {/* CLI */}
      <section className="relative mx-auto max-w-2xl px-4 py-10">
        <h2 className="text-center font-heading text-2xl text-washi">
          Summon them in your terminal
        </h2>
        <div className="mt-6">
          <CodeBlock code={CLI_SNIPPET} label="Clone, build, and scan" />
        </div>
      </section>

      {/* MCP / Kiro */}
      <section className="relative mx-auto max-w-2xl px-4 py-10">
        <h2 className="text-center font-heading text-2xl text-washi">
          Let Kiro do the exorcism
        </h2>
        <p className="mt-3 text-center font-body text-sm text-washi/70">
          Add this to <code className="font-mono text-lantern">.kiro/settings/mcp.json</code>{" "}
          (use an absolute path), then ask Kiro:{" "}
          <em className="text-spirit">“Which yokai haunt this repo?”</em>
        </p>
        <div className="mt-4">
          <CodeBlock code={MCP_SNIPPET} label="Kiro MCP configuration" />
        </div>
      </section>

      {/* Footer */}
      <footer className="relative border-t border-night-2 px-4 py-8 text-center font-body text-xs text-washi/50">
        <p>
          Made for Kiroween 2026 · MIT License · All yokai art is original. ·{" "}
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-lantern hover:underline"
          >
            GitHub
          </a>
        </p>
      </footer>
    </div>
  );
}
