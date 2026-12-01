/**
 * lib/placement.ts — deterministic sprite placement inside a room rectangle.
 * Pure: no I/O, no randomness. Deterministic given the same id/index/rect.
 */

import { hash64Hex } from "@tsukumogami/core";

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Point {
  x: number;
  y: number;
}

/**
 * Compute a deterministic position for a yokai sprite inside a room rectangle.
 *
 * Algorithm (matches design.md spec):
 * 1. Take hash64Hex(id) — a 16-char hex string.
 * 2. Split into two 32-bit numbers from the first 8 and next 8 hex chars.
 * 3. Normalize to [0, 1): u = lo32 / 2^32,  v = hi32 / 2^32
 * 4. x = rect.x + pad + u * (rect.w - 2*pad - size)
 *    y = rect.y + pad + v * (rect.h - 2*pad - size)
 *
 * `index` is accepted for API compatibility (e.g. when multiple yokai share the
 * same id prefix) but the current implementation folds it into the hash input.
 */
export function spritePosition(id: string, index: number, rect: Rect, size: number = 32): Point {
  const PAD = 8;

  // Include index in hash input so duplicates spread out
  const hashInput = index === 0 ? id : `${id}:${index}`;
  const hex = hash64Hex(hashInput);

  // Parse two 32-bit values from the 16-char hex string
  const lo = parseInt(hex.slice(0, 8), 16); // first 32 bits
  const hi = parseInt(hex.slice(8, 16), 16); // next 32 bits

  // Normalize to [0, 1) — divide by 2^32
  const u = lo / 0x1_0000_0000;
  const v = hi / 0x1_0000_0000;

  const usableW = rect.w - 2 * PAD - size;
  const usableH = rect.h - 2 * PAD - size;

  // Clamp to avoid negative usable space (rect too small for the sprite)
  const x = rect.x + PAD + u * Math.max(0, usableW);
  const y = rect.y + PAD + v * Math.max(0, usableH);

  return { x, y };
}
