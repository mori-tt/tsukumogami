import type { Metadata } from "next";
import {
  CURSE_LEVELS,
  DEFAULT_THRESHOLDS,
  KIND_LABELS,
  KIND_WEIGHTS,
  KINDS,
  SPECIES,
  STAGE_INFO,
  STAGES,
  stagePlainWording,
} from "@tsukumogami/core";
import type { Stage, Yokai } from "@tsukumogami/core";
import { YokaiSprite } from "@/components/yokai/YokaiSprite";

export const metadata: Metadata = {
  title: "The Bestiary — Tsukumogami",
  description:
    "Every species of code-debt yokai, how they evolve, and how the curse is scored.",
};

function bestiaryYokai(species: (typeof SPECIES)[number], stage: Stage): Yokai {
  return {
    id: `bestiary-${species.id}-${stage}`,
    kind: species.kind,
    species: species.id,
    stage,
    ageDays: 0,
    score: 0,
    room: "",
    file: null,
    line: null,
    text: "",
    origin: null,
  };
}

const [T1, T2, T3] = DEFAULT_THRESHOLDS;

export default function BestiaryPage() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10">
      <h1 className="font-heading text-3xl text-washi">The Bestiary</h1>
      <p className="mt-2 font-body text-sm text-washi/70">
        Five species of spirit grow from neglected code. Each kind of technical
        debt has its own yokai; how scary it looks depends on how long it has
        been ignored.
      </p>

      {/* Species × stage grid */}
      <section className="mt-10">
        <h2 className="font-heading text-xl text-lantern">Species</h2>
        <div className="mt-4 space-y-8">
          {SPECIES.map((sp) => (
            <article
              key={sp.id}
              className="rounded-lg border border-night-2 bg-night-2/40 p-5"
            >
              <div className="flex flex-wrap items-baseline gap-x-3">
                <h3 className="font-heading text-xl text-washi">{sp.romaji}</h3>
                <span className="font-heading text-xl text-shu-bright">{sp.kanji}</span>
                <span className="font-body text-xs uppercase tracking-wide text-washi/50">
                  {KIND_LABELS[sp.kind]}
                </span>
              </div>
              <p className="mt-1 font-body text-sm italic text-washi/70">
                {sp.lore}
              </p>
              <div className="mt-4 flex flex-wrap items-end gap-6">
                {STAGES.map((stage) => (
                  <div
                    key={stage}
                    className="flex flex-col items-center gap-1"
                  >
                    <YokaiSprite yokai={bestiaryYokai(sp, stage)} size={48} />
                    <span className="font-body text-[10px] text-washi/50">
                      {STAGE_INFO.find((s) => s.id === stage)?.label}
                    </span>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Stages & thresholds */}
      <section className="mt-12">
        <h2 className="font-heading text-xl text-lantern">
          How they evolve
        </h2>
        <p className="mt-2 font-body text-sm text-washi/70">
          Age is counted in days since the marker&rsquo;s commit (git blame). Each
          stage is purely about age:
        </p>
        <table className="mt-4 w-full border-collapse font-body text-sm">
          <thead>
            <tr className="border-b border-night-2 text-left text-washi/60">
              <th className="py-2 pr-4 font-medium">Stage</th>
              <th className="py-2 pr-4 font-medium">Age</th>
              <th className="py-2 font-medium">Reading</th>
            </tr>
          </thead>
          <tbody>
            {STAGE_INFO.map((s) => (
              <tr key={s.id} className="border-b border-night-2/60">
                <td className="py-2 pr-4">
                  <span className="text-base">{s.kanji}</span> {s.label}
                </td>
                <td className="py-2 pr-4 text-washi/80">
                  {stagePlainWording(s.id, DEFAULT_THRESHOLDS)}
                </td>
                <td className="py-2 italic text-washi/60">{s.lore}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 font-body text-xs text-washi/50">
          Default thresholds: {T1} / {T2} / {T3} days. Repositories can tune
          them in <code className="font-mono">.tsukumogami.json</code>.
        </p>
      </section>

      {/* Scoring */}
      <section className="mt-12">
        <h2 className="font-heading text-xl text-lantern">How the score works</h2>
        <p className="mt-2 font-body text-sm leading-relaxed text-washi/75">
          Score grows with the logarithm of age, multiplied by how dangerous the
          kind is: <code className="font-mono text-lantern">score = min(100, round(kindWeight × 20 × ln(1 + ageDays)))</code>.
          Weights per kind:
        </p>
        <ul className="mt-3 space-y-1 font-body text-sm text-washi/75">
          {KINDS.map((k) => (
            <li key={k}>
              <span className="text-washi">{KIND_LABELS[k]}</span>
              <span className="text-washi/50">
                {" "}
                — ×{k === "outdated-dependency" ? "majorsBehind (per major version behind)" : KIND_WEIGHTS[k]}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-4 font-body text-sm leading-relaxed text-washi/75">
          The <strong className="text-washi">haunt index</strong> is the single
          0–100 number for the whole repository — it is what the 100 candles
          show. The <strong className="text-washi">omen</strong> on each yokai
          is the number of days until it evolves into its next stage.
        </p>
      </section>

      {/* Curse levels */}
      <section className="mt-12">
        <h2 className="font-heading text-xl text-lantern">Curse levels</h2>
        <table className="mt-4 w-full border-collapse font-body text-sm">
          <thead>
            <tr className="border-b border-night-2 text-left text-washi/60">
              <th className="py-2 pr-4 font-medium">Level</th>
              <th className="py-2 pr-4 font-medium">Haunt index</th>
              <th className="py-2 font-medium">The house says</th>
            </tr>
          </thead>
          <tbody>
            {CURSE_LEVELS.map((l, i) => {
              const upper = CURSE_LEVELS[i + 1]?.lowerBound ?? 101;
              const range =
                upper > 100 ? `${l.lowerBound}–100` : `${l.lowerBound}–${upper - 1}`;
              return (
                <tr key={l.id} className="border-b border-night-2/60">
                  <td className="py-2 pr-4">
                    <span className="text-base">{l.kanji}</span> {l.label}
                  </td>
                  <td className="py-2 pr-4 font-mono text-washi/80">{range}</td>
                  <td className="py-2 italic text-washi/60">{l.line}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
