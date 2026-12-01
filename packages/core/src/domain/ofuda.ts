// Pure ofuda (fix prompt) generator.
// Requirements: 10.1, 10.2

import type { Yokai, RepoInfo } from "../report/schema.js";
import { STAGE_INFO, KIND_LABELS, SPECIES } from "./taxonomy.js";

/** Map file extension to code fence language. */
function langFromExtension(file: string): string {
  const ext = file.split(".").pop()?.toLowerCase() ?? "";
  const map: Record<string, string> = {
    ts: "ts",
    tsx: "tsx",
    js: "js",
    jsx: "jsx",
    py: "python",
    rb: "ruby",
    go: "go",
    rs: "rust",
    java: "java",
    kt: "kotlin",
    swift: "swift",
    css: "css",
    html: "html",
    md: "markdown",
    yaml: "yaml",
    yml: "yaml",
    json: "json",
  };
  return map[ext] ?? "";
}

function locationString(yokai: Yokai): string {
  if (yokai.kind === "outdated-dependency" && yokai.dependency) {
    const file = yokai.file ?? "package.json";
    const line = yokai.line ? `:${yokai.line}` : "";
    return `${file}${line} (${yokai.dependency.name})`;
  }
  if (yokai.file) {
    return yokai.line ? `${yokai.file}:${yokai.line}` : yokai.file;
  }
  return yokai.text; // stale-branch: branch name
}

function formatContext(yokai: Yokai): string {
  if (!yokai.context || yokai.context.lines.length === 0) return "";
  const { startLine, lines } = yokai.context;
  const file = yokai.file ?? "unknown";
  const endLine = startLine + lines.length - 1;
  const lang = langFromExtension(file);
  const fence = "```";
  return `Context (${file}, lines ${startLine}-${endLine}):
${fence}${lang}
${lines.join("\n")}
${fence}

`;
}

function markerRitual(_yokai: Yokai): string {
  return `Ritual:
1. Read the surrounding code and decide whether this work is still needed.
2. If it is needed, implement it with tests. If it is obsolete, delete the marker and explain why in the commit message.
3. Keep the change focused on this yokai only.`;
}

function dependencyRitual(yokai: Yokai): string {
  if (!yokai.dependency) return markerRitual(yokai);
  const { current, latest } = yokai.dependency;
  return `Ritual:
1. Read the release notes / migration guide from ${current} to ${latest}.
2. Upgrade the dependency and fix any breaking changes.
3. Run the full test suite to confirm nothing is broken.`;
}

export interface Ofuda {
  title: string;
  body: string;
}

/**
 * Builds the ofuda (fix prompt) for a yokai.
 * Pure function; shared by MCP server and web app.
 */
export function buildOfuda(yokai: Yokai, _repo: RepoInfo): Ofuda {
  const species = SPECIES.find((s) => s.id === yokai.species);
  const speciesRomaji = species?.romaji ?? yokai.species;
  const kindLabel = KIND_LABELS[yokai.kind];
  const stageInfo = STAGE_INFO.find((s) => s.id === yokai.stage);
  const stageLabel = stageInfo?.label ?? yokai.stage;
  const location = locationString(yokai);

  const title = `Exorcise ${speciesRomaji}: ${kindLabel} in ${location}`;

  const contextSection = formatContext(yokai);
  const ritual =
    yokai.kind === "outdated-dependency" ? dependencyRitual(yokai) : markerRitual(yokai);

  const body = `This ${kindLabel} has haunted the codebase for ${yokai.ageDays} days (stage: ${stageLabel}).

Original marker:
> ${yokai.text}

${contextSection}${ritual}`;

  return { title, body };
}
