/**
 * /dev/sprites — development-only page to preview all species × stage combinations.
 * Deleted in task 17.
 *
 * Uses <img> tags (not Next/Image) so CSS currentColor works via SVG's stroke="currentColor".
 * Next.js Image optimization is bypassed intentionally for this dev-only page.
 */
/* eslint-disable @next/next/no-img-element */

const SPECIES = [
  { id: "hitodama",      label: "Hitodama 人魂",            note: "wisp (all kinds)" },
  { id: "chochin-obake", label: "Chōchin-obake 提灯お化け",  note: "TODO" },
  { id: "kasa-obake",    label: "Kasa-obake 唐傘お化け",     note: "FIXME" },
  { id: "nue",           label: "Nue 鵺",                   note: "HACK" },
  { id: "bake-zori",     label: "Bake-zōri 化け草履",        note: "Outdated dep" },
  { id: "funayurei",     label: "Funayūrei 船幽霊",          note: "Stale branch" },
] as const;

type SpeciesId = (typeof SPECIES)[number]["id"];

const STAGES = [
  { id: "wisp",        kanji: "人魂",   label: "Wisp",       scale: 0.6 },
  { id: "yokai",       kanji: "妖怪",   label: "Yōkai",      scale: 1.0 },
  { id: "oyokai",      kanji: "大妖怪", label: "Ō-yōkai",    scale: 1.4 },
  { id: "tatarigami",  kanji: "祟り神", label: "Tatarigami", scale: 1.8 },
] as const;

const BACKGROUNDS = [
  { id: "night", bg: "#0b1026", text: "#efe6d2", label: "night" },
  { id: "washi", bg: "#efe6d2", text: "#1b1b1b", label: "washi" },
] as const;

interface SpriteBoxProps {
  speciesId: SpeciesId;
  stageId: string;
  size: 32 | 128;
  textColor: string;
}

function SpriteBox({ speciesId, stageId, size, textColor }: SpriteBoxProps) {
  const stage = STAGES.find((s) => s.id === stageId)!;
  const scaledSize = Math.round(size * stage.scale);
  const imgId = stageId === "wisp" ? "hitodama" : speciesId;

  // Only show aura/shimenawa at >=64px to keep 32px readable
  const showOverlays = stageId === "tatarigami" && scaledSize >= 64;

  // Glow filter — only at >=24px
  const glowFilter =
    stageId === "tatarigami" && scaledSize >= 24
      ? "drop-shadow(0 0 4px #b3122e) drop-shadow(0 0 8px #b3122e60)"
      : stageId === "oyokai" && scaledSize >= 24
      ? `drop-shadow(0 0 3px ${textColor})`
      : "none";

  const boxSize = Math.max(scaledSize, 20);

  return (
    <div
      style={{
        position: "relative",
        width: boxSize,
        height: boxSize,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: textColor,
      }}
    >
      {/* Aura overlay (behind, only for large tatarigami) */}
      {showOverlays && (
        <img
          src="/yokai/aura.svg"
          alt=""
          width={scaledSize}
          height={scaledSize}
          style={{
            position: "absolute",
            inset: 0,
            width: scaledSize,
            height: scaledSize,
            color: "#b3122e",
            // SVG uses currentColor — force via filter hue-rotate trick at 0deg keeps red
            filter: "none",
            opacity: 0.9,
          }}
        />
      )}

      {/* Main sprite */}
      <img
        src={`/yokai/${imgId}.svg`}
        alt={`${speciesId} at ${stageId}`}
        width={scaledSize}
        height={scaledSize}
        style={{
          width: scaledSize,
          height: scaledSize,
          position: "relative",
          zIndex: 1,
          filter: glowFilter,
        }}
      />

      {/* Shimenawa overlay (front, only for large tatarigami) */}
      {showOverlays && (
        <img
          src="/yokai/shimenawa.svg"
          alt=""
          width={scaledSize}
          height={scaledSize}
          style={{
            position: "absolute",
            inset: 0,
            width: scaledSize,
            height: scaledSize,
            zIndex: 2,
            opacity: 0.85,
          }}
        />
      )}

      {/* Tatarigami 32px: show a thin red ring instead of full overlays */}
      {stageId === "tatarigami" && scaledSize < 64 && (
        <div
          style={{
            position: "absolute",
            inset: -3,
            borderRadius: "50%",
            border: "2px solid #b3122e",
            zIndex: 2,
            pointerEvents: "none",
          }}
        />
      )}
    </div>
  );
}

export default function SpritesPage() {
  return (
    <div className="p-6 font-body">
      <h1 className="font-heading text-2xl mb-2 text-washi">
        /dev/sprites — Species × Stage preview
      </h1>
      <p className="text-washi/50 text-sm mb-8">
        32 px and 128 px on night and washi backgrounds.
      </p>

      {BACKGROUNDS.map((bg) => (
        <section key={bg.id} className="mb-12">
          <h2
            className="text-lg font-heading mb-4 px-2 py-1 rounded inline-block"
            style={{ background: bg.bg, color: bg.text, border: `1px solid ${bg.text}40` }}
          >
            Background: {bg.label}
          </h2>

          <div
            className="rounded-lg p-6 overflow-x-auto"
            style={{ background: bg.bg }}
          >
            {/* Header row */}
            <div className="flex items-start mb-6" style={{ gap: "2rem" }}>
              <div style={{ width: 164, flexShrink: 0 }} />
              {STAGES.map((stage) => (
                <div
                  key={stage.id}
                  className="flex flex-col items-center gap-1"
                  style={{ width: 200, flexShrink: 0, color: bg.text }}
                >
                  <span className="font-heading text-xl">{stage.kanji}</span>
                  <span className="text-xs" style={{ opacity: 0.6 }}>
                    {stage.label} ×{stage.scale}
                  </span>
                </div>
              ))}
            </div>

            {/* Species rows */}
            {SPECIES.map((species) => (
              <div key={species.id} className="flex items-center mb-10" style={{ gap: "2rem" }}>
                {/* Species label */}
                <div
                  className="text-sm"
                  style={{ width: 164, flexShrink: 0, color: bg.text }}
                >
                  <div className="font-medium leading-tight">{species.label}</div>
                  <div style={{ opacity: 0.5, fontSize: "0.72rem", marginTop: 2 }}>
                    {species.note}
                  </div>
                </div>

                {/* Stage columns */}
                {STAGES.map((stage) => (
                  <div
                    key={stage.id}
                    className="flex items-end"
                    style={{ width: 200, flexShrink: 0, gap: "2rem" }}
                  >
                    {/* 32 px */}
                    <div className="flex flex-col items-center" style={{ gap: 6 }}>
                      <SpriteBox
                        speciesId={species.id}
                        stageId={stage.id}
                        size={32}
                        textColor={bg.text}
                      />
                      <span className="text-xs" style={{ color: bg.text, opacity: 0.35 }}>
                        32
                      </span>
                    </div>

                    {/* 128 px */}
                    <div className="flex flex-col items-center" style={{ gap: 6 }}>
                      <SpriteBox
                        speciesId={species.id}
                        stageId={stage.id}
                        size={128}
                        textColor={bg.text}
                      />
                      <span className="text-xs" style={{ color: bg.text, opacity: 0.35 }}>
                        128
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
