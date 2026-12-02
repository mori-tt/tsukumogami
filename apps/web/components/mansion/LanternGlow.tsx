"use client";

/**
 * LanternGlow — a soft warm radial gradient that follows the pointer (or the
 * focused room) over the mansion. Decorative only; never darkens content.
 * Off in calm mode and on coarse pointers.
 * Task 16.6 — Requirements: 12.6
 */

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useCalmMode } from "@/components/ui/CalmModeProvider";

function useCoarsePointer(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia("(pointer: coarse)");
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(pointer: coarse)").matches,
    () => false,
  );
}

export function LanternGlow() {
  const { calm, mounted } = useCalmMode();
  const ref = useRef<HTMLDivElement>(null);
  const coarse = useCoarsePointer();

  useEffect(() => {
    const el = ref.current;
    if (!el || calm || coarse) return;
    const parent = el.parentElement;
    if (!parent) return;

    let raf = 0;
    const update = (clientX: number, clientY: number) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const rect = parent.getBoundingClientRect();
        el.style.setProperty("--glow-x", `${clientX - rect.left}px`);
        el.style.setProperty("--glow-y", `${clientY - rect.top}px`);
      });
    };
    const onMove = (e: PointerEvent) => update(e.clientX, e.clientY);
    // Keyboard: glow moves to the focused room's center.
    const onFocus = (e: FocusEvent) => {
      const t = e.target as HTMLElement | null;
      if (!t) return;
      const r = t.getBoundingClientRect();
      update(r.left + r.width / 2, r.top + r.height / 2);
    };

    parent.addEventListener("pointermove", onMove);
    parent.addEventListener("focusin", onFocus);
    return () => {
      cancelAnimationFrame(raf);
      parent.removeEventListener("pointermove", onMove);
      parent.removeEventListener("focusin", onFocus);
    };
  }, [calm, coarse]);

  if (!mounted || calm || coarse) return null;

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0"
      style={{
        background:
          "radial-gradient(220px circle at var(--glow-x, 50%) var(--glow-y, 40%), rgba(242,163,58,0.18), transparent 70%)",
        mixBlendMode: "screen",
      }}
    />
  );
}
