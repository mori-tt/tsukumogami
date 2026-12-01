"use client";

/**
 * YokaiSprite — renders a single yokai as a button with stage-appropriate visuals.
 *
 * Stage visual grammar (design.md):
 *   wisp       0.6× hitodama silhouette, spirit tint
 *   yokai      1.0× species silhouette
 *   oyokai     1.4× species + thick ink outline + glow
 *   tatarigami 1.8× species + shimenawa rope + red aura ring
 *
 * Props:
 *   yokai      — the Yokai object from the report
 *   size?      — base size in pixels (default 32)
 *   onSelect?  — callback when the button is activated
 */

import { useCalmMode } from "@/components/ui/CalmModeProvider";
import {
  STAGE_INFO,
  SPECIES,
  speciesForKind,
} from "@tsukumogami/core";
import type { Yokai } from "@tsukumogami/core";

// Scale factors per stage (design.md)
const STAGE_SCALES: Record<string, number> = {
  wisp: 0.6,
  yokai: 1.0,
  oyokai: 1.4,
  tatarigami: 1.8,
};

// Spirit tint for wisp stage (CSS filter)
const WISP_TINT_FILTER =
  "sepia(1) saturate(3) hue-rotate(170deg) brightness(1.4)";

interface YokaiSpriteProps {
  yokai: Yokai;
  size?: number;
  onSelect?: (yokai: Yokai) => void;
}

export function YokaiSprite({ yokai, size = 32, onSelect }: YokaiSpriteProps) {
  const { calm } = useCalmMode();

  const scale = STAGE_SCALES[yokai.stage] ?? 1.0;
  const scaledSize = Math.round(size * scale);
  const isTatarigami = yokai.stage === "tatarigami";
  const isOyokai = yokai.stage === "oyokai";
  const isWisp = yokai.stage === "wisp";
  const showOverlays = isTatarigami && scaledSize >= 64;
  const useSumi = scaledSize >= 24;

  // Wisp always shows hitodama; others show their species SVG
  const imgFile = isWisp ? "hitodama" : yokai.species;

  // aria-label: "Tatarigami Chōchin-obake: TODO in src/server.ts line 42, haunting for 412 days"
  const species = SPECIES.find((s) => s.id === yokai.species) ?? speciesForKind(yokai.kind);
  const stageInfo = STAGE_INFO.find((s) => s.id === yokai.stage);
  const stageLabel = stageInfo ? `${stageInfo.kanji} ${stageInfo.label}` : yokai.stage;
  const locationPart =
    yokai.file !== null
      ? `in ${yokai.file}${yokai.line !== null ? ` line ${yokai.line}` : ""}`
      : "location unknown";
  const ariaLabel = `${stageLabel} ${species.romaji}: ${yokai.kind.toUpperCase()} ${locationPart}, haunting for ${yokai.ageDays} days`;

  // Drop-shadow glow
  const glowFilter = isTatarigami
    ? "drop-shadow(0 0 5px #b3122e) drop-shadow(0 0 10px #b3122e60)"
    : isOyokai
    ? "drop-shadow(0 0 3px currentColor)"
    : "none";

  // Combined filter for main sprite
  const combinedFilter = [
    useSumi ? "url(#sumi)" : "",
    glowFilter !== "none" ? glowFilter : "",
  ]
    .filter(Boolean)
    .join(" ") || "none";

  // Wisp tint on top of base filter
  const spriteFilter = isWisp
    ? WISP_TINT_FILTER
    : combinedFilter;

  // Idle animation class (stopped in calm mode)
  const animClass =
    !calm
      ? isTatarigami
        ? "animate-yokai-tremble"
        : isOyokai
        ? "animate-yokai-float-slow"
        : "animate-yokai-float"
      : "";

  const handleClick = () => onSelect?.(yokai);
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect?.(yokai);
    }
  };

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className={[
        "relative inline-flex items-center justify-center",
        "rounded focus-visible:outline-2 focus-visible:outline-lantern focus-visible:outline-offset-2",
        "cursor-pointer select-none",
        animClass,
      ]
        .filter(Boolean)
        .join(" ")}
      style={{
        width: scaledSize,
        height: scaledSize,
        // Thick stroke for oyokai and tatarigami via CSS variable (SVGs read this)
        ["--stroke-width" as string]:
          isTatarigami || isOyokai ? "5" : "3.5",
      }}
    >
      {/* Aura ring (behind) — large tatarigami only */}
      {showOverlays && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="/yokai/aura.svg"
          alt=""
          aria-hidden="true"
          width={scaledSize}
          height={scaledSize}
          style={{
            position: "absolute",
            inset: 0,
            width: scaledSize,
            height: scaledSize,
            color: "#b3122e",
            opacity: 0.9,
            pointerEvents: "none",
          }}
        />
      )}

      {/* Small tatarigami: thin red ring indicator */}
      {isTatarigami && !showOverlays && (
        <span
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: -3,
            borderRadius: "50%",
            border: "2px solid #b3122e",
            pointerEvents: "none",
          }}
        />
      )}

      {/* Main sprite */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/yokai/${imgFile}.svg`}
        alt=""
        aria-hidden="true"
        width={scaledSize}
        height={scaledSize}
        style={{
          width: scaledSize,
          height: scaledSize,
          position: "relative",
          zIndex: 1,
          filter: spriteFilter,
        }}
      />

      {/* Shimenawa overlay (front) — large tatarigami only */}
      {showOverlays && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="/yokai/shimenawa.svg"
          alt=""
          aria-hidden="true"
          width={scaledSize}
          height={scaledSize}
          style={{
            position: "absolute",
            inset: 0,
            width: scaledSize,
            height: scaledSize,
            zIndex: 2,
            opacity: 0.85,
            pointerEvents: "none",
          }}
        />
      )}
    </button>
  );
}
