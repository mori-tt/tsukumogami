"use client";

/**
 * CandleGauge — the Hyakumonogatari gauge.
 * Haunt index = candles extinguished (of 100). Extinguished candles are sumi
 * stubs with a thin smoke curl; lit candles flicker gently.
 * Wrapper is role="meter"; the SVG itself is aria-hidden.
 * Tasks 16.1 / 16.5 — Requirements: 12.4, 13.6
 */

import { useEffect, useState } from "react";
import { CURSE_LEVELS } from "@tsukumogami/core";
import type { CurseLevel } from "@tsukumogami/core";
import { useCalmMode } from "@/components/ui/CalmModeProvider";

const N = 100;

interface CandleGaugeProps {
  hauntIndex: number;
  curseLevel: CurseLevel;
  /** When set, candles relight from previousHauntIndex → hauntIndex instead of
   *  playing the initial extinguish animation. */
  previousHauntIndex?: number;
  variant?: "full" | "compact";
}

/** One candle cell: both lit and extinguished shapes, crossfaded. */
function Candle({
  x,
  y,
  cell,
  lit,
  delayMs,
  animate,
}: {
  x: number;
  y: number;
  cell: number;
  lit: boolean;
  delayMs: number;
  animate: boolean;
}) {
  const cx = x + cell / 2;
  const baseY = y + cell - 4;
  const bodyH = cell * 0.5;
  const bodyW = Math.max(2, cell * 0.18);
  const transition = animate
    ? `opacity 300ms ease ${delayMs}ms`
    : undefined;

  return (
    <g>
      {/* Lit candle */}
      <g style={{ opacity: lit ? 1 : 0, transition }}>
        <rect
          x={cx - bodyW / 2}
          y={baseY - bodyH}
          width={bodyW}
          height={bodyH}
          rx={bodyW * 0.3}
          fill="#efe6d2"
        />
        <g className={animate ? "animate-candle-flicker" : undefined}>
          <path
            d={`M ${cx} ${baseY - bodyH - cell * 0.32}
               Q ${cx + cell * 0.14} ${baseY - bodyH - cell * 0.12} ${cx} ${baseY - bodyH}
               Q ${cx - cell * 0.14} ${baseY - bodyH - cell * 0.12} ${cx} ${baseY - bodyH - cell * 0.32} Z`}
            fill="#f2a33a"
          />
        </g>
      </g>
      {/* Extinguished stub + smoke */}
      <g style={{ opacity: lit ? 0 : 1, transition }}>
        <rect
          x={cx - bodyW / 2}
          y={baseY - bodyH * 0.5}
          width={bodyW}
          height={bodyH * 0.5}
          rx={bodyW * 0.3}
          fill="#4a4a55"
        />
        <path
          className={animate ? "animate-smoke-rise" : undefined}
          d={`M ${cx} ${baseY - bodyH * 0.5}
             q ${cell * 0.12} -${cell * 0.18} 0 -${cell * 0.3}
             q -${cell * 0.12} -${cell * 0.18} 0 -${cell * 0.32}`}
          fill="none"
          stroke="#8a8a96"
          strokeWidth={Math.max(0.8, cell * 0.05)}
          strokeLinecap="round"
        />
      </g>
    </g>
  );
}

function CandleField({
  hauntIndex,
  fromIndex,
  cols,
  cell,
  animate,
  durationMs,
}: {
  hauntIndex: number;
  /** Number of candles initially extinguished (for relight animation). */
  fromIndex: number;
  cols: number;
  cell: number;
  animate: boolean;
  durationMs: number;
}) {
  // phase 0 = initial (fromIndex out), phase 1 = final (hauntIndex out)
  const [final, setFinal] = useState(!animate);

  useEffect(() => {
    if (!animate) return;
    const raf = requestAnimationFrame(() => setFinal(true));
    return () => cancelAnimationFrame(raf);
  }, [animate]);

  const candles = [];
  for (let i = 0; i < N; i++) {
    const litNow = i >= hauntIndex;
    const litInitial = i >= fromIndex;
    const flips = litNow !== litInitial;
    // Stagger the flips across the animation window, in relight/extinguish order.
    const order = Math.abs(i - Math.min(hauntIndex, fromIndex));
    const flipCount = Math.abs(hauntIndex - fromIndex) || 1;
    const delayMs = flips && animate ? (order / flipCount) * durationMs : 0;
    candles.push(
      <Candle
        key={i}
        x={(i % cols) * cell}
        y={Math.floor(i / cols) * cell}
        cell={cell}
        lit={final ? litNow : litInitial}
        delayMs={delayMs}
        animate={animate}
      />,
    );
  }
  return <>{candles}</>;
}

export function CandleGauge({
  hauntIndex,
  curseLevel,
  previousHauntIndex,
  variant = "full",
}: CandleGaugeProps) {
  const { calm, mounted } = useCalmMode();
  const animate = mounted && !calm;
  const level = CURSE_LEVELS.find((l) => l.id === curseLevel);
  const hasRelight =
    previousHauntIndex !== undefined && previousHauntIndex !== hauntIndex;
  const fromIndex = hasRelight ? previousHauntIndex : 0;
  const durationMs = hasRelight ? 1400 : 1200;

  const ariaText = `Haunt index ${hauntIndex} of 100, ${level?.label ?? curseLevel}`;

  if (variant === "compact") {
    return (
      <div
        role="meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={hauntIndex}
        aria-valuetext={ariaText}
        className="flex items-center gap-2"
      >
        <svg
          viewBox={`0 0 ${N * 4} 20`}
          width={N * 2}
          height={10}
          aria-hidden="true"
          className="shrink-0"
        >
          {Array.from({ length: N }, (_, i) => (
            <rect
              key={i}
              x={i * 4 + 1}
              y={i < hauntIndex ? 10 : 4}
              width={2}
              height={i < hauntIndex ? 6 : 12}
              rx={1}
              fill={i < hauntIndex ? "#4a4a55" : "#f2a33a"}
            />
          ))}
        </svg>
        <span className="text-xs font-body text-washi/80 whitespace-nowrap">
          {hauntIndex}
          <span aria-hidden="true"> / 100</span>
          <span className="sr-only"> of 100 candles out</span>
        </span>
      </div>
    );
  }

  const cell = 20;
  return (
    <div
      role="meter"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={hauntIndex}
      aria-valuetext={ariaText}
      className="flex flex-wrap items-center gap-x-5 gap-y-3"
    >
      <svg
        viewBox={`0 0 ${10 * cell} ${10 * cell}`}
        width={10 * cell}
        height={10 * cell}
        aria-hidden="true"
        className="shrink-0"
      >
        <CandleField
          hauntIndex={hauntIndex}
          fromIndex={fromIndex}
          cols={10}
          cell={cell}
          animate={animate}
          durationMs={durationMs}
        />
      </svg>
      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <span className="font-heading text-4xl sm:text-5xl text-shu" aria-hidden="true">
            {level?.kanji}
          </span>
          <span className="font-heading text-xl sm:text-2xl text-washi">
            {level?.label ?? curseLevel}
          </span>
        </div>
        <p className="font-body text-sm text-washi/85 mt-1">
          Haunt index {hauntIndex} / 100 — {hauntIndex} of 100 candles are out
        </p>
        <p className="font-body text-sm text-lantern/90 mt-0.5 italic">
          {level?.line}
        </p>
      </div>
    </div>
  );
}
