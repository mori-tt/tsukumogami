/**
 * /dev/sprites — development-only page to preview all species × stage combinations.
 * Uses YokaiSprite and taxonomy names. Deleted in task 17.
 */

import { SPECIES, STAGE_INFO, STAGES } from "@tsukumogami/core";
import type { Yokai, Stage, SpeciesId } from "@tsukumogami/core";
// YokaiSprite is a Client Component; wrapping in a Server Component page is fine.
import { YokaiSprite } from "@/components/yokai/YokaiSprite";

/** Build a minimal Yokai object for display purposes */
function makeYokai(species: SpeciesId, stage: Stage): Yokai {
  const sp = SPECIES.find((s) => s.id === species)!;
  const stageIndex = STAGES.indexOf(stage as (typeof STAGES)[number]);
  const ageDays = [10, 90, 270, 500][stageIndex] ?? 10;
  return {
    id: `${species}-${stage}`,
    kind: sp.kind,
    species,
    stage,
    ageDays,
    score: 20,
    room: "",
    file: `src/example/${species}.ts`,
    line: 42,
    text: `TODO: placeholder for ${species} at ${stage}`,
    origin: { commitSha: "abc123def456", authoredAt: new Date().toISOString() },
    context: { startLine: 41, lines: ["// context line", `// TODO: ${species}`, "// end"] },
  };
}

const BACKGROUNDS = [
  { id: "night", bg: "#0b1026", text: "#efe6d2", label: "night" },
  { id: "washi", bg: "#efe6d2", text: "#1b1b1b", label: "washi" },
] as const;

const SIZES: Array<32 | 128> = [32, 128];

/** Column widths */
const LABEL_W = 170;
const STAGE_COL_W = 200; // holds two sizes (32+128) with gap
const NUM_STAGES = 4;
const GRID_MIN_W = LABEL_W + NUM_STAGES * STAGE_COL_W + (NUM_STAGES + 1) * 24;

export default function SpritesPage() {
  return (
    <div style={{ padding: "1.5rem", fontFamily: "var(--font-zen-kaku, sans-serif)" }}>
      <h1 style={{ fontFamily: "var(--font-shippori, serif)", fontSize: "1.5rem", marginBottom: "0.5rem", color: "#efe6d2" }}>
        /dev/sprites — Species × Stage preview
      </h1>
      <p style={{ color: "#efe6d280", fontSize: "0.875rem", marginBottom: "2rem" }}>
        32 px and 128 px on night and washi backgrounds. Uses YokaiSprite and taxonomy names.
      </p>

      {BACKGROUNDS.map((bg) => (
        <section key={bg.id} style={{ marginBottom: "3rem" }}>
          <h2
            style={{
              fontFamily: "var(--font-shippori, serif)",
              fontSize: "1rem",
              marginBottom: "1rem",
              padding: "0.25rem 0.5rem",
              display: "inline-block",
              borderRadius: "0.25rem",
              background: bg.bg,
              color: bg.text,
              border: `1px solid ${bg.text}40`,
            }}
          >
            Background: {bg.label}
          </h2>

          {/* Outer scroll wrapper */}
          <div style={{ overflowX: "auto", borderRadius: "0.5rem" }}>
            {/* Fixed-width grid so it doesn't collapse on narrow viewports */}
            <div
              style={{
                background: bg.bg,
                padding: "1.5rem",
                minWidth: GRID_MIN_W,
              }}
            >
              {/* Stage header row */}
              <div style={{ display: "flex", alignItems: "flex-end", marginBottom: "1.5rem", gap: "1.5rem" }}>
                <div style={{ width: LABEL_W, flexShrink: 0 }} />
                {STAGE_INFO.map((stageInfo) => (
                  <div
                    key={stageInfo.id}
                    style={{
                      width: STAGE_COL_W,
                      flexShrink: 0,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: "0.25rem",
                      color: bg.text,
                    }}
                  >
                    <span style={{ fontFamily: "var(--font-shippori, serif)", fontSize: "1.25rem" }}>
                      {stageInfo.kanji}
                    </span>
                    <span style={{ fontSize: "0.75rem", opacity: 0.6 }}>{stageInfo.label}</span>
                  </div>
                ))}
              </div>

              {/* Species rows */}
              {SPECIES.map((sp) => (
                <div
                  key={sp.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    marginBottom: "2.5rem",
                    gap: "1.5rem",
                  }}
                >
                  {/* Species label */}
                  <div style={{ width: LABEL_W, flexShrink: 0, color: bg.text }}>
                    <div style={{ fontWeight: 500, fontSize: "0.875rem", lineHeight: 1.3 }}>
                      {sp.romaji}
                    </div>
                    <div style={{ fontSize: "0.8rem", lineHeight: 1.4 }}>{sp.kanji}</div>
                    <div style={{ fontSize: "0.7rem", opacity: 0.5, marginTop: 2 }}>{sp.kind}</div>
                  </div>

                  {/* Stage columns */}
                  {STAGE_INFO.map((stageInfo) => {
                    const yokai = makeYokai(sp.id, stageInfo.id as Stage);
                    return (
                      <div
                        key={stageInfo.id}
                        style={{
                          width: STAGE_COL_W,
                          flexShrink: 0,
                          display: "flex",
                          alignItems: "flex-end",
                          gap: "1.5rem",
                        }}
                      >
                        {SIZES.map((sz) => (
                          <div
                            key={sz}
                            style={{
                              display: "flex",
                              flexDirection: "column",
                              alignItems: "center",
                              gap: "0.375rem",
                              color: bg.text,
                            }}
                          >
                            <YokaiSprite yokai={yokai} size={sz} />
                            <span style={{ fontSize: "0.65rem", opacity: 0.35, color: bg.text }}>
                              {sz}
                            </span>
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}
