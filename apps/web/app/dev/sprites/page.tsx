/**
 * /dev/sprites — development-only page to preview all species × stage combinations.
 * Deleted in task 17.
 */

import Image from "next/image";

const SPECIES = [
  { id: "hitodama", label: "Hitodama 人魂", note: "wisp (all kinds)" },
  { id: "chochin-obake", label: "Chōchin-obake 提灯お化け", note: "TODO" },
  { id: "kasa-obake", label: "Kasa-obake 唐傘お化け", note: "FIXME" },
  { id: "nue", label: "Nue 鵺", note: "HACK" },
  { id: "bake-zori", label: "Bake-zōri 化け草履", note: "Outdated dep" },
  { id: "funayurei", label: "Funayūrei 船幽霊", note: "Stale branch" },
] as const;

type SpriteId = (typeof SPECIES)[number]["id"];

const STAGES = [
  { id: "wisp",       kanji: "人魂", label: "Wisp",       scale: 0.6 },
  { id: "yokai",      kanji: "妖怪", label: "Yōkai",      scale: 1.0 },
  { id: "oyokai",     kanji: "大妖怪", label: "Ō-yōkai",  scale: 1.4 },
  { id: "tatarigami", kanji: "祟り神", label: "Tatarigami", scale: 1.8 },
] as const;

const BACKGROUNDS = [
  { id: "night", bg: "#0b1026", text: "#efe6d2", label: "night" },
  { id: "washi", bg: "#efe6d2", text: "#1b1b1b", label: "washi" },
] as const;

/** Stroke width by stage (tatarigami and oyokai get thicker ink) */
function strokeWidth(stageId: string): number {
  if (stageId === "tatarigami") return 5;
  if (stageId === "oyokai") return 4.5;
  return 3.5;
}

/** For tatarigami: add a glowing drop-shadow */
function filter(stageId: string, bgId: string): string {
  if (stageId === "tatarigami") {
    return bgId === "night"
      ? "drop-shadow(0 0 6px #b3122e) drop-shadow(0 0 12px #b3122e)"
      : "drop-shadow(0 0 6px #b3122e)";
  }
  if (stageId === "oyokai") {
    return "drop-shadow(0 0 4px currentColor)";
  }
  return "none";
}

/** aura overlay for tatarigami, shimenawa also for tatarigami */
function overlayClass(stageId: string): string {
  if (stageId === "tatarigami") return "absolute inset-0 pointer-events-none";
  return "hidden";
}

interface SpriteBoxProps {
  speciesId: SpriteId;
  stageId: string;
  bgId: string;
  size: 32 | 128;
  textColor: string;
}

function SpriteBox({ speciesId, stageId, bgId, size, textColor }: SpriteBoxProps) {
  const stage = STAGES.find((s) => s.id === stageId)!;
  const scaledSize = Math.round(size * stage.scale);
  // Wisp always uses hitodama silhouette regardless of species
  const imgId = stageId === "wisp" ? "hitodama" : speciesId;
  const sw = strokeWidth(stageId);

  return (
    <div
      className="relative flex items-center justify-center rounded"
      style={{
        width: size + 16,
        height: size + 16,
        color: textColor,
        "--yokai-fill": "none",
      } as React.CSSProperties}
      title={`${speciesId} · ${stageId} · ${size}px`}
    >
      {/* Main sprite */}
      <div
        className="relative"
        style={{
          width: scaledSize,
          height: scaledSize,
          filter: filter(stageId, bgId),
          // Apply sumi ink filter only at >=24px
          ...(scaledSize >= 24 ? { filter: `${filter(stageId, bgId)} url(#sumi)` } : {}),
        }}
      >
        <Image
          src={`/yokai/${imgId}.svg`}
          alt={`${speciesId} ${stageId}`}
          width={scaledSize}
          height={scaledSize}
          style={{ width: scaledSize, height: scaledSize, "--stroke-width": `${sw}` } as React.CSSProperties}
        />

        {/* Aura overlay for tatarigami */}
        {stageId === "tatarigami" && (
          <>
            <div className={overlayClass(stageId)} style={{ width: scaledSize, height: scaledSize }}>
              <Image
                src="/yokai/aura.svg"
                alt=""
                width={scaledSize}
                height={scaledSize}
                style={{ width: scaledSize, height: scaledSize, color: "#b3122e", opacity: 0.85 }}
              />
            </div>
            <div className={overlayClass(stageId)} style={{ width: scaledSize, height: scaledSize }}>
              <Image
                src="/yokai/shimenawa.svg"
                alt=""
                width={scaledSize}
                height={scaledSize}
                style={{ width: scaledSize, height: scaledSize, opacity: 0.9 }}
              />
            </div>
          </>
        )}
      </div>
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
            style={{ background: bg.bg, color: bg.text }}
          >
            Background: {bg.label}
          </h2>

          <div
            className="rounded-lg p-6 overflow-x-auto"
            style={{ background: bg.bg }}
          >
            {/* Header row */}
            <div className="flex gap-8 mb-4">
              <div className="w-48 shrink-0" />
              {STAGES.map((stage) => (
                <div
                  key={stage.id}
                  className="flex flex-col items-center gap-1 w-48 shrink-0"
                  style={{ color: bg.text }}
                >
                  <span className="text-xl">{stage.kanji}</span>
                  <span className="text-xs opacity-70">{stage.label} ×{stage.scale}</span>
                </div>
              ))}
            </div>

            {/* Species rows */}
            {SPECIES.map((species) => (
              <div key={species.id} className="flex gap-8 items-center mb-6">
                {/* Species label */}
                <div
                  className="w-48 shrink-0 text-sm"
                  style={{ color: bg.text, opacity: 0.9 }}
                >
                  <div className="font-medium">{species.label}</div>
                  <div style={{ opacity: 0.6, fontSize: "0.75rem" }}>{species.note}</div>
                </div>

                {/* Stage columns: 32px and 128px */}
                {STAGES.map((stage) => (
                  <div key={stage.id} className="flex gap-4 items-end w-48 shrink-0">
                    {/* 32px */}
                    <div className="flex flex-col items-center gap-1">
                      <SpriteBox
                        speciesId={species.id}
                        stageId={stage.id}
                        bgId={bg.id}
                        size={32}
                        textColor={bg.text}
                      />
                      <span
                        className="text-xs"
                        style={{ color: bg.text, opacity: 0.4 }}
                      >
                        32
                      </span>
                    </div>
                    {/* 128px */}
                    <div className="flex flex-col items-center gap-1">
                      <SpriteBox
                        speciesId={species.id}
                        stageId={stage.id}
                        bgId={bg.id}
                        size={128}
                        textColor={bg.text}
                      />
                      <span
                        className="text-xs"
                        style={{ color: bg.text, opacity: 0.4 }}
                      >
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
