"use client";

/**
 * Ofuda — the paper talisman carrying the fix prompt for a yokai.
 * Copy stamps the vermilion 封 SealStamp and announces via aria-live.
 * Task 16.3 — Requirements: 10.3, 13.1, 13.5
 */

import { useRef, useState } from "react";
import { motion } from "motion/react";
import { buildOfuda } from "@tsukumogami/core";
import type { HauntingReport, Yokai } from "@tsukumogami/core";
import { useCalmMode } from "@/components/ui/CalmModeProvider";
import { useSound } from "@/components/ui/SoundProvider";
import { githubRepoUrl } from "@/lib/report";

/** Vermilion 封 hanko stamp. */
export function SealStamp({ size = 56 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      aria-hidden="true"
      className="drop-shadow-md"
    >
      <rect
        x="4"
        y="4"
        width="56"
        height="56"
        rx="6"
        fill="#d9411e"
        opacity="0.92"
      />
      <rect
        x="7"
        y="7"
        width="50"
        height="50"
        rx="4"
        fill="none"
        stroke="#efe6d2"
        strokeWidth="2"
        opacity="0.85"
      />
      <text
        x="32"
        y="44"
        textAnchor="middle"
        fontSize="34"
        fill="#efe6d2"
        fontFamily="var(--font-shippori), serif"
        fontWeight="700"
      >
        封
      </text>
    </svg>
  );
}

interface OfudaProps {
  report: HauntingReport;
  yokai: Yokai;
}

export function Ofuda({ report, yokai }: OfudaProps) {
  const ofuda = buildOfuda(yokai, report.repo);
  const { calm, mounted } = useCalmMode();
  const { playBell } = useSound();
  const [sealed, setSealed] = useState(false);
  const [announce, setAnnounce] = useState("");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const gh = githubRepoUrl(report.repo.url);
  const issueUrl = gh
    ? `${gh}/issues/new?title=${encodeURIComponent(ofuda.title)}&body=${encodeURIComponent(ofuda.body.slice(0, 6000))}`
    : null;

  const copy = async () => {
    const text = `${ofuda.title}\n\n${ofuda.body}`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard API unavailable (permissions, non-secure context):
      // fall back to a hidden textarea + execCommand.
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setSealed(true);
    setAnnounce("Sealed. Copied to clipboard.");
    playBell();
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setAnnounce(""), 3000);
  };

  const animateSeal = mounted && !calm;

  return (
    <div className="relative">
      {/* The ofuda: tall washi slip with a vermilion mark on top */}
      <div className="relative mx-auto w-full max-w-sm bg-washi-texture rounded-sm border border-sumi/30 shadow-lg pt-7 pb-3 px-4">
        <div
          aria-hidden="true"
          className="absolute top-1.5 left-1/2 -translate-x-1/2 h-4 w-14 rounded-sm bg-shu"
        />
        <h3 className="font-heading text-sumi text-base text-center">
          {ofuda.title}
        </h3>
        <pre className="mt-2 max-h-56 overflow-y-auto whitespace-pre-wrap font-body text-xs leading-relaxed text-sumi/90">
          {ofuda.body}
        </pre>
      </div>

      {/* Seal stamped over the ofuda */}
      {sealed && (
        <div className="pointer-events-none absolute right-6 top-2 rotate-6">
          {animateSeal ? (
            <motion.div
              initial={{ scale: 1.3, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
            >
              <SealStamp />
            </motion.div>
          ) : (
            <SealStamp />
          )}
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={copy}
          className="rounded-md bg-shu px-4 py-2 font-body text-sm font-medium text-washi hover:bg-shu/85"
        >
          Copy ofuda
        </button>
        {issueUrl && (
          <a
            href={issueUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-md border border-lantern/50 px-4 py-2 font-body text-sm text-lantern hover:bg-lantern/10"
          >
            Open as GitHub issue
          </a>
        )}
      </div>
      <p aria-live="polite" className="sr-only">
        {announce}
      </p>
      {announce && (
        <p aria-hidden="true" className="mt-2 text-center font-body text-xs text-lantern">
          {announce}
        </p>
      )}
    </div>
  );
}
