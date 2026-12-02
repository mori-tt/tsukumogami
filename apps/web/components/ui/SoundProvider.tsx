"use client";

/**
 * SoundProvider — optional *rin* bell, synthesized with Web Audio only.
 * Off by default, persisted in localStorage, AudioContext created lazily on
 * the first user gesture. Task 17.6 — Requirements: 14.5
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

const STORAGE_KEY = "tsukumogami:sound";

interface SoundContextValue {
  enabled: boolean;
  toggle: () => void;
  /** Synthesized rin bell. No-op when sound is off or AudioContext fails. */
  playBell: () => void;
}

const SoundContext = createContext<SoundContextValue>({
  enabled: false,
  toggle: () => {},
  playBell: () => {},
});

export function SoundProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    queueMicrotask(() => {
      setEnabled(localStorage.getItem(STORAGE_KEY) === "true");
    });
  }, []);

  const toggle = useCallback(() => {
    setEnabled((prev) => {
      const next = !prev;
      localStorage.setItem(STORAGE_KEY, String(next));
      return next;
    });
  }, []);

  const playBell = useCallback(() => {
    if (!enabled) return;
    try {
      ctxRef.current ??= new AudioContext();
      const ctx = ctxRef.current;
      if (ctx.state === "suspended") void ctx.resume();
      const t0 = ctx.currentTime;
      // A rin bell: three close-ish partials decaying exponentially.
      for (const freq of [880, 2400, 4000]) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.2 / (freq / 880), t0);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.8);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 1.9);
      }
    } catch {
      // AudioContext unavailable — stay silent.
    }
  }, [enabled]);

  return (
    <SoundContext.Provider value={{ enabled, toggle, playBell }}>
      {children}
    </SoundContext.Provider>
  );
}

export function useSound(): SoundContextValue {
  return useContext(SoundContext);
}
