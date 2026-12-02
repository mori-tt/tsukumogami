"use client";

/**
 * PurificationBanner — shown when report.diff exists.
 * "N yokai purified since {date}" + haunt index delta; purified sprites ascend
 * with paper petals (calm mode: static 成仏 badges). Expands to the list of
 * the departed. Triggers the bell via playBell() when the ascension starts.
 * Task 16.5 — Requirements: 13.3, 13.6
 */

import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import type { HauntingReport } from "@tsukumogami/core";
import { useCalmMode } from "@/components/ui/CalmModeProvider";
import { useSound } from "@/components/ui/SoundProvider";
import { YokaiSprite } from "@/components/yokai/YokaiSprite";
import { locationOf, speciesOf } from "@/lib/report";

interface PurificationBannerProps {
  report: HauntingReport;
}

export function PurificationBanner({ report }: PurificationBannerProps) {
  const diff = report.diff;
  const { calm, mounted } = useCalmMode();
  const { playBell } = useSound();
  const [expanded, setExpanded] = useState(false);
  const [ascending, setAscending] = useState(false);

  const animate = mounted && !calm;

  useEffect(() => {
    if (animate && diff && diff.purified.length > 0) {
      queueMicrotask(() => {
        setAscending(true);
        playBell();
      });
    }
  }, [animate, diff, playBell]);

  const petals = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        left: (i * 37) % 100,
        delay: (i % 7) * 0.22,
        size: 5 + (i % 3) * 2,
        drift: ((i * 53) % 40) - 20,
      })),
    [],
  );

  if (!diff) return null;
  const purified = diff.purified;
  if (purified.length === 0 && diff.summonedIds.length === 0) return null;

  const date = diff.previousScannedAt.slice(0, 10);
  const ascendingSprites = purified.slice(0, 6);

  return (
    <section
      aria-label="Purification report"
      className="relative overflow-hidden rounded-md border border-spirit/30 bg-night-2/50 px-4 py-3"
    >
      {/* Ascension animation */}
      {ascending && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          {ascendingSprites.map((y, i) => (
            <div
              key={y.id}
              className="animate-yokai-ascend absolute bottom-2"
              style={{ left: `${8 + i * 12}%`, animationDelay: `${i * 0.15}s` }}
            >
              <YokaiSprite yokai={y} size={26} />
            </div>
          ))}
          {petals.map((p, i) => (
            <div
              key={i}
              className="animate-petal-fall absolute top-0 bg-washi"
              style={{
                left: `${p.left}%`,
                width: p.size,
                height: p.size * 0.7,
                animationDelay: `${p.delay}s`,
                transform: `translateX(${p.drift}px)`,
              }}
            />
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-heading text-lg text-spirit">
            成仏 {purified.length} yokai purified{" "}
            <span className="font-body text-sm text-washi/80">
              since {date}
            </span>
          </p>
          <p className="font-body text-sm text-washi/85">
            Haunt index {diff.previousHauntIndex} →{" "}
            {report.summary.hauntIndex}
            {diff.summonedIds.length > 0 && (
              <span className="text-shu-bright">
                {" "}
                · {diff.summonedIds.length} new yokai summoned
              </span>
            )}
          </p>
        </div>
        {purified.length > 0 && (
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            aria-expanded={expanded}
            className="rounded border border-spirit/40 px-3 py-1.5 font-body text-sm text-spirit hover:bg-spirit/10"
          >
            {expanded ? "Hide the departed" : "See the departed"}
          </button>
        )}
      </div>

      {expanded && purified.length > 0 && (
        <ul className="mt-3 space-y-1.5 border-t border-night-2 pt-3">
          {purified.map((y) => {
            const sp = speciesOf(y);
            return (
              <li
                key={y.id}
                className="flex items-center gap-2 font-body text-sm text-washi/85"
              >
                {animate ? (
                  <motion.span
                    initial={{ opacity: 1 }}
                    animate={{ opacity: 0.45 }}
                    transition={{ duration: 0.4 }}
                  >
                    <YokaiSprite yokai={y} size={20} />
                  </motion.span>
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <YokaiSprite yokai={y} size={20} />
                    <span className="rounded-sm bg-spirit/20 px-1 text-[10px] text-spirit">
                      成仏
                    </span>
                  </span>
                )}
                <span>
                  {sp.romaji} {sp.kanji}
                </span>
                <span className="font-mono text-xs text-washi/50">
                  {locationOf(y)}
                </span>
                <span className="truncate text-washi/60">
                  “{y.text}” ({y.ageDays} days)
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
