"use client";

/**
 * YokaiScroll — the emaki scroll that unrolls to reveal one yokai's detail.
 * A dialog: focus moves in on open, Esc closes, focus returns to the trigger.
 * Task 16.3 — Requirements: 10.3, 13.1, 13.2, 13.4
 */

import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import { stagePlainWording } from "@tsukumogami/core";
import type { HauntingReport, Yokai } from "@tsukumogami/core";
import { useCalmMode } from "@/components/ui/CalmModeProvider";
import { YokaiSprite } from "@/components/yokai/YokaiSprite";
import { Ofuda } from "./Ofuda";
import {
  githubRepoUrl,
  locationOf,
  omenText,
  speciesOf,
  stageOf,
} from "@/lib/report";

interface YokaiScrollProps {
  report: HauntingReport;
  yokai: Yokai;
  onClose: () => void;
}

export function YokaiScroll({ report, yokai, onClose }: YokaiScrollProps) {
  const { calm, mounted } = useCalmMode();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  // Focus into the dialog on open; restore to the previously focused element.
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
      // Simple focus trap: keep Tab within the panel.
      if (e.key === "Tab" && panelRef.current) {
        const focusables = panelRef.current.querySelectorAll<HTMLElement>(
          'button, a[href], [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      prev?.focus();
    };
  }, [onClose]);

  const sp = speciesOf(yokai);
  const st = stageOf(yokai);
  const thresholds = report.options.thresholds;
  const gh = githubRepoUrl(report.repo.url);
  const commitUrl =
    gh && yokai.origin ? `${gh}/commit/${yokai.origin.commitSha}` : null;
  const omenPlain =
    yokai.stage === "tatarigami"
      ? "Already at the final stage — a Tatarigami."
      : omenText(yokai, thresholds);

  const animate = mounted && !calm;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-stretch sm:justify-end"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-night/70" aria-hidden="true" />

      {/* Panel: bottom sheet on mobile, right-side scroll on ≥sm */}
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={`${st.label} ${sp.romaji} details`}
        className="relative w-full sm:w-[26rem] max-h-[85vh] sm:max-h-none bg-washi-texture text-sumi overflow-y-auto shadow-2xl sm:border-l-4 border-shu"
        initial={animate ? { scaleX: 0.05, opacity: 0.6 } : false}
        animate={{ scaleX: 1, opacity: 1 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        style={{ transformOrigin: "left center" }}
      >
        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <YokaiSprite yokai={yokai} size={64} />
              <div>
                <h2 className="font-heading text-xl leading-tight">
                  {sp.romaji} <span className="text-curse">{sp.kanji}</span>
                </h2>
                <p className="font-body text-sm text-sumi/70">
                  {st.kanji} {st.label} · {yokai.kind.toUpperCase()}
                  {yokai.tag ? ` · ${yokai.tag}` : ""}
                </p>
              </div>
            </div>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Close scroll"
              className="rounded p-1.5 font-body text-sumi/60 hover:text-sumi border border-sumi/20 hover:border-sumi/50"
            >
              ✕
            </button>
          </div>

          <dl className="mt-4 space-y-2 font-body text-sm">
            <div>
              <dt className="inline font-medium">Haunting: </dt>
              <dd className="inline">
                {yokai.ageDays} days
                {yokai.origin
                  ? ` (since ${yokai.origin.authoredAt.slice(0, 10)})`
                  : " (uncommitted)"}
                {` — ${stagePlainWording(yokai.stage, thresholds)}`}
              </dd>
            </div>
            <div>
              <dt className="inline font-medium">Omen: </dt>
              <dd className="inline">{omenPlain}</dd>
            </div>
            <div>
              <dt className="inline font-medium">Location: </dt>
              <dd className="inline font-mono text-xs">{locationOf(yokai)}</dd>
            </div>
            <div>
              <dt className="inline font-medium">Score: </dt>
              <dd className="inline">{yokai.score} / 100</dd>
            </div>
            {yokai.issueRef !== undefined && (
              <div>
                <dt className="inline font-medium">Issue: </dt>
                <dd className="inline">#{yokai.issueRef}</dd>
              </div>
            )}
            {yokai.origin && (
              <div>
                <dt className="inline font-medium">Origin: </dt>
                <dd className="inline">
                  {commitUrl ? (
                    <a
                      href={commitUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-xs text-curse underline underline-offset-2"
                    >
                      {yokai.origin.commitSha.slice(0, 10)}
                    </a>
                  ) : (
                    <span className="font-mono text-xs">
                      {yokai.origin.commitSha.slice(0, 10)}
                    </span>
                  )}
                  {yokai.origin.author ? ` by ${yokai.origin.author}` : ""}
                </dd>
              </div>
            )}
            {yokai.dependency && (
              <div>
                <dt className="inline font-medium">Dependency: </dt>
                <dd className="inline font-mono text-xs">
                  {yokai.dependency.name} {yokai.dependency.current} →{" "}
                  {yokai.dependency.latest} ({yokai.dependency.majorsBehind}{" "}
                  major{yokai.dependency.majorsBehind === 1 ? "" : "s"} behind)
                </dd>
              </div>
            )}
          </dl>

          <p className="mt-3 font-body text-sm italic text-sumi/75">
            {sp.lore}
          </p>

          {/* Code context with the marker line highlighted */}
          {yokai.context && (
            <div className="mt-4">
              <h3 className="font-body text-xs font-medium uppercase tracking-wide text-sumi/60">
                Where it lingers
              </h3>
              <pre className="mt-1 overflow-x-auto rounded bg-sumi p-3 font-mono text-xs leading-relaxed text-washi/90">
                {yokai.context.lines.map((line, i) => {
                  const lineNo = yokai.context!.startLine + i;
                  const isMarker = lineNo === yokai.line;
                  return (
                    <div
                      key={i}
                      className={
                        isMarker
                          ? "bg-shu/30 -mx-3 px-3 text-washi"
                          : undefined
                      }
                    >
                      <span className="select-none text-washi/40">
                        {String(lineNo).padStart(4)}{" "}
                      </span>
                      {line}
                    </div>
                  );
                })}
              </pre>
            </div>
          )}

          {/* Marker text */}
          <blockquote className="mt-4 border-l-2 border-shu pl-3 font-body text-sm">
            {yokai.text}
          </blockquote>

          <div className="mt-5 border-t border-sumi/20 pt-4">
            <Ofuda report={report} yokai={yokai} />
          </div>
        </div>
      </motion.div>
    </div>
  );
}
