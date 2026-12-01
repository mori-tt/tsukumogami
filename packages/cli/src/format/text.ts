// Terminal summary formatter.
// Design.md § CLI: text summary example.

import type { HauntingReport } from "@tsukumogami/core";
import { countEvolvingWithin } from "@tsukumogami/core";

const NO_COLOR = process.env["NO_COLOR"] !== undefined;

function c(text: string, code: string): string {
  if (NO_COLOR) return text;
  return `\x1b[${code}m${text}\x1b[0m`;
}

const bold = (s: string) => c(s, "1");
const dim = (s: string) => c(s, "2");
const red = (s: string) => c(s, "31");
const yellow = (s: string) => c(s, "33");
const cyan = (s: string) => c(s, "36");

function curseLevelColor(level: string): (s: string) => string {
  switch (level) {
    case "cursed": return red;
    case "haunted": return yellow;
    case "uneasy": return cyan;
    default: return (s) => s;
  }
}

export function formatSummary(report: HauntingReport): string {
  const lines: string[] = [];
  const { summary, repo, yokai, options } = report;

  // Header
  const shortSha = report.repo.headSha.slice(0, 7);
  lines.push(bold(`⛩  Tsukumogami — ${repo.name} @ ${shortSha}`));

  // Curse level
  const colorFn = curseLevelColor(summary.curseLevel);
  const curseLine = colorFn(
    `Curse level: ${summary.curseLevel.toUpperCase()} (haunt index ${summary.hauntIndex})`,
  );
  lines.push(curseLine);
  lines.push("");

  // Stage counts
  const stageStr = [
    dim("人魂") + ` wisp ${summary.byStage.wisp}`,
    dim("妖怪") + ` yokai ${summary.byStage.yokai}`,
    dim("大妖怪") + ` ō-yōkai ${summary.byStage.oyokai}`,
    dim("祟り神") + ` tatarigami ${summary.byStage.tatarigami}`,
  ].join("   ");
  lines.push("  " + stageStr);

  // Omen line: N yokai will evolve within 30 days
  const ages = yokai.map((y) => y.ageDays);
  const thresholds = options.thresholds;
  const evolvingSoon = countEvolvingWithin(ages, thresholds, 30);
  if (evolvingSoon > 0) {
    lines.push(dim(`  ${evolvingSoon} yokai will evolve within 30 days`));
  }
  lines.push("");

  // Worst yokai (top 5)
  if (yokai.length > 0) {
    lines.push(bold("Worst yokai:"));
    const top5 = yokai.slice(0, 5);
    for (let i = 0; i < top5.length; i++) {
      const y = top5[i]!;
      const stageKanji =
        y.stage === "wisp" ? "人魂" :
        y.stage === "yokai" ? "妖怪" :
        y.stage === "oyokai" ? "大妖怪" : "祟り神";

      const location = y.file
        ? (y.line ? `${y.file}:${y.line}` : y.file)
        : y.text;
      const textPreview = y.text.length > 40 ? y.text.slice(0, 37) + "..." : y.text;
      const speciesName = y.species
        .split("-")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ");

      lines.push(
        `  ${i + 1}. ${dim(stageKanji)} ${bold(speciesName.padEnd(18))} ${location.padEnd(35)} ${textPreview}   (${y.ageDays} days, ${y.score})`,
      );
    }
  }
  lines.push("");

  // Truncation notice
  if (report.truncated) {
    lines.push(dim(`  (showing top ${report.yokai.length} of ${summary.total} yokai)`));
  }

  // Diff summary
  if (report.diff) {
    const { purified, summonedIds, persistedCount, previousHauntIndex } = report.diff;
    if (purified.length > 0) {
      lines.push(
        `✨ ${purified.length} yokai purified since the last scan (haunt index ${previousHauntIndex} → ${summary.hauntIndex})`,
      );
    }
    if (summonedIds.length > 0) {
      lines.push(`👻 ${summonedIds.length} new yokai summoned`);
    }
    if (persistedCount > 0) {
      lines.push(dim(`   ${persistedCount} persisting`));
    }
    lines.push("");
  }

  return lines.join("\n");
}
