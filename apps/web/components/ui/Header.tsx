"use client";

import Link from "next/link";
import { useCalmMode } from "@/components/ui/CalmModeProvider";
import { useSound } from "@/components/ui/SoundProvider";

/** Torii gate SVG icon */
function ToriiIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      width="32"
      height="32"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="text-shu"
    >
      {/* Top horizontal beam */}
      <line x1="2" y1="7" x2="30" y2="7" />
      {/* Second horizontal beam */}
      <line x1="5" y1="12" x2="27" y2="12" />
      {/* Left pillar */}
      <line x1="8" y1="12" x2="8" y2="30" />
      {/* Right pillar */}
      <line x1="24" y1="12" x2="24" y2="30" />
      {/* Top beam slight upturn (left cap) */}
      <line x1="2" y1="7" x2="4" y2="4" />
      {/* Top beam slight upturn (right cap) */}
      <line x1="30" y1="7" x2="28" y2="4" />
    </svg>
  );
}

export function Header() {
  const { calm, toggle } = useCalmMode();
  const { enabled: soundOn, toggle: toggleSound } = useSound();

  return (
    <header className="sticky top-0 z-50 flex items-center justify-between px-4 py-3 border-b border-night-2 bg-night/90 backdrop-blur-sm">
      {/* Logo */}
      <Link
        href="/"
        className="flex items-center gap-2 font-heading text-xl text-washi hover:text-lantern transition-colors"
      >
        <ToriiIcon />
        <span>Tsukumogami</span>
        <span className="text-shu text-sm ml-1 hidden sm:inline" aria-hidden="true">付喪神</span>
      </Link>

      {/* Nav */}
      <nav className="flex items-center gap-2 sm:gap-4">
        <Link
          href="/bestiary"
          className="hidden sm:inline font-body text-sm text-washi/80 hover:text-lantern transition-colors"
        >
          Bestiary
        </Link>

        <button
          type="button"
          onClick={toggle}
          aria-pressed={calm}
          className="flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-body border border-washi/20 text-washi/70 hover:text-washi hover:border-lantern transition-colors"
        >
          {calm ? (
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M17.5 12a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0Z"/>
              <line x1="12" y1="2" x2="12" y2="4"/>
              <line x1="12" y1="20" x2="12" y2="22"/>
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
              <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
            </svg>
          )}
          Calm
        </button>

        <button
          type="button"
          onClick={toggleSound}
          aria-pressed={soundOn}
          className="flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-body border border-washi/20 text-washi/70 hover:text-washi hover:border-lantern transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            {soundOn ? (
              <>
                <path d="M11 5 6 9H2v6h4l5 4V5z" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
              </>
            ) : (
              <>
                <path d="M11 5 6 9H2v6h4l5 4V5z" />
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </>
            )}
          </svg>
          Sound
        </button>
      </nav>
    </header>
  );
}
