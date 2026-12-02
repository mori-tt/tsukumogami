"use client";

/**
 * YokaiSprite — renders a single yokai as a button with stage-appropriate visuals.
 *
 * SVGs are imported via @svgr/webpack so currentColor flows from CSS into
 * SVG stroke/fill attributes. This fixes the issue where <img src="*.svg">
 * cannot inherit the CSS color property.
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

import HitodamaSvg    from "@/public/yokai/hitodama.svg";
import ChochinSvg     from "@/public/yokai/chochin-obake.svg";
import KasaSvg        from "@/public/yokai/kasa-obake.svg";
import NueSvg         from "@/public/yokai/nue.svg";
import BakeZoriSvg    from "@/public/yokai/bake-zori.svg";
import FunayureiSvg   from "@/public/yokai/funayurei.svg";
import AuraSvg        from "@/public/yokai/aura.svg";
import ShimenawasSvg  from "@/public/yokai/shimenawa.svg";

import { useCalmMode } from "@/components/ui/CalmModeProvider";
import { STAGE_INFO, SPECIES, speciesForKind } from "@tsukumogami/core";
import type { Yokai, SpeciesId } from "@tsukumogami/core";
import type { FC, SVGProps } from "react";

// Scale factors per stage (design.md)
const STAGE_SCALES: Record<string, number> = {
  wisp: 0.6,
  yokai: 1.0,
  oyokai: 1.4,
  tatarigami: 1.8,
};

// Map species id → SVG component
const SPECIES_SVG: Record<SpeciesId, FC<SVGProps<SVGSVGElement>>> = {
  "chochin-obake": ChochinSvg,
  "kasa-obake":    KasaSvg,
  "nue":           NueSvg,
  "bake-zori":     BakeZoriSvg,
  "funayurei":     FunayureiSvg,
};

interface YokaiSpriteProps {
  yokai: Yokai;
  size?: number;
  onSelect?: (yokai: Yokai) => void;
}

export function YokaiSprite({ yokai, size = 32, onSelect }: YokaiSpriteProps) {
  const { calm, mounted } = useCalmMode();

  const scale = STAGE_SCALES[yokai.stage] ?? 1.0;
  const scaledSize = Math.round(size * scale);
  const isTatarigami = yokai.stage === "tatarigami";
  const isOyokai     = yokai.stage === "oyokai";
  const isWisp       = yokai.stage === "wisp";
  const showOverlays = isTatarigami && scaledSize >= 64;

  // Pick SVG component: wisp always uses Hitodama
  const BodySvg: FC<SVGProps<SVGSVGElement>> =
    isWisp ? HitodamaSvg : (SPECIES_SVG[yokai.species as SpeciesId] ?? HitodamaSvg);

  // aria-label
  const sp = SPECIES.find((s) => s.id === yokai.species) ?? speciesForKind(yokai.kind);
  const stageInfo  = STAGE_INFO.find((s) => s.id === yokai.stage);
  const stageLabel = stageInfo ? `${stageInfo.kanji} ${stageInfo.label}` : yokai.stage;
  const loc = yokai.file !== null
    ? `in ${yokai.file}${yokai.line !== null ? ` line ${yokai.line}` : ""}`
    : "location unknown";
  const ariaLabel = `${stageLabel} ${sp.romaji}: ${yokai.kind.toUpperCase()} ${loc}, haunting for ${yokai.ageDays} days`;

  // Drop-shadow glow (decorative)
  const glowFilter = isTatarigami
    ? "drop-shadow(0 0 5px #b3122e) drop-shadow(0 0 10px #b3122e60)"
    : isOyokai
    ? "drop-shadow(0 0 3px currentColor)"
    : undefined;

  // Wisp gets a blue-spirit tint via CSS filter
  const wispFilter = "sepia(1) saturate(3) hue-rotate(170deg) brightness(1.4)";

  // Idle animation — only after mount to prevent hydration mismatch
  const animClass = mounted && !calm
    ? isTatarigami ? "animate-yokai-tremble"
    : isOyokai     ? "animate-yokai-float-slow"
    : "animate-yokai-float"
    : "";

  // Stroke width: oyokai and tatarigami get thicker lines
  const strokeWidth = isTatarigami || isOyokai ? 5 : 3.5;

  const svgProps: SVGProps<SVGSVGElement> = {
    width:       scaledSize,
    height:      scaledSize,
    "aria-hidden": true,
    style: {
      position:    "relative",
      zIndex:      1,
      filter:      isWisp ? wispFilter : glowFilter,
      strokeWidth: strokeWidth,
      flexShrink:  0,
    },
  };

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onClick={() => onSelect?.(yokai)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect?.(yokai); }
      }}
      className={[
        "relative inline-flex items-center justify-center",
        "rounded focus-visible:outline-2 focus-visible:outline-lantern focus-visible:outline-offset-2",
        "cursor-pointer select-none bg-transparent border-0 p-0",
        animClass,
      ].filter(Boolean).join(" ")}
      style={{ width: scaledSize, height: scaledSize }}
    >
      {/* Aura ring (behind) — large tatarigami only */}
      {showOverlays && (
        <AuraSvg
          width={scaledSize}
          height={scaledSize}
          aria-hidden
          style={{
            position: "absolute", inset: 0,
            color: "#b3122e", opacity: 0.9,
            pointerEvents: "none",
          }}
        />
      )}

      {/* Small tatarigami: thin red ring indicator instead of full aura */}
      {isTatarigami && !showOverlays && (
        <span
          aria-hidden="true"
          style={{
            position: "absolute", inset: -3,
            borderRadius: "50%",
            border: "2px solid #b3122e",
            pointerEvents: "none",
          }}
        />
      )}

      {/* Main body SVG */}
      <BodySvg {...svgProps} />

      {/* Shimenawa overlay (front) — large tatarigami only */}
      {showOverlays && (
        <ShimenawasSvg
          width={scaledSize}
          height={scaledSize}
          aria-hidden
          style={{
            position: "absolute", inset: 0, zIndex: 2,
            opacity: 0.85, pointerEvents: "none",
          }}
        />
      )}
    </button>
  );
}
