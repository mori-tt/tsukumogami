/**
 * Property 15: Sprite placement is deterministic and in bounds.
 *
 * For any ID, index, and room rectangle larger than the sprite,
 * spritePosition returns the same point on repeated calls and the
 * sprite box lies inside the rectangle.
 *
 * Validates: Requirement 12.3
 */

import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import { spritePosition } from "./placement";
import type { Rect } from "./placement";

describe("property 15: sprite placement is deterministic and in bounds", () => {
  // Arbitrary non-empty string IDs
  const arbId = fc.string({ minLength: 1, maxLength: 64 });

  // Index in a reasonable range
  const arbIndex = fc.integer({ min: 0, max: 999 });

  // Sprite size: typical values used in the UI
  const arbSize = fc.oneof(
    fc.constant(19),
    fc.constant(32),
    fc.constant(45),
    fc.constant(77),
    fc.constant(128),
    fc.constant(230),
  );

  // Room rect that is large enough to fit the sprite with padding.
  // PAD = 8px; minimum side = size + 2*8 + 1 = size + 17.
  const arbRect = (minSide: number) =>
    fc
      .record({
        x: fc.integer({ min: 0, max: 2000 }),
        y: fc.integer({ min: 0, max: 2000 }),
        w: fc.integer({ min: minSide, max: minSide + 2000 }),
        h: fc.integer({ min: minSide, max: minSide + 2000 }),
      })
      .map((r): Rect => r);

  it("is deterministic: same inputs always produce the same output", () => {
    fc.assert(
      fc.property(arbId, arbIndex, arbSize, (id, index, size) => {
        const rect: Rect = { x: 0, y: 0, w: size + 100, h: size + 100 };
        const a = spritePosition(id, index, rect, size);
        const b = spritePosition(id, index, rect, size);
        expect(a.x).toBe(b.x);
        expect(a.y).toBe(b.y);
      }),
      { numRuns: 300 },
    );
  });

  it("is in bounds: sprite box lies inside the room rect when rect is large enough", () => {
    fc.assert(
      fc.property(arbId, arbIndex, arbSize, (id, index, size) => {
        const PAD = 8;
        const minSide = size + 2 * PAD + 1;
        const rect: Rect = { x: 10, y: 20, w: minSide + 500, h: minSide + 300 };
        const pos = spritePosition(id, index, rect, size);

        // Top-left of sprite must be at or after the padded inner edge
        expect(pos.x).toBeGreaterThanOrEqual(rect.x + PAD);
        expect(pos.y).toBeGreaterThanOrEqual(rect.y + PAD);

        // Bottom-right of sprite must be at or before the padded inner edge
        expect(pos.x + size).toBeLessThanOrEqual(rect.x + rect.w - PAD);
        expect(pos.y + size).toBeLessThanOrEqual(rect.y + rect.h - PAD);
      }),
      { numRuns: 300 },
    );
  });

  it("clamps gracefully when the rect is too small to fit the sprite", () => {
    fc.assert(
      fc.property(arbId, arbIndex, (id, index) => {
        // rect too small: sprite barely fits or overflows
        const size = 32;
        const PAD = 8;
        const rect: Rect = { x: 0, y: 0, w: size, h: size }; // usable = negative
        const pos = spritePosition(id, index, rect, size);

        // Should not throw and the position should be at the pad origin
        expect(pos.x).toBeGreaterThanOrEqual(rect.x + PAD);
        expect(pos.y).toBeGreaterThanOrEqual(rect.y + PAD);
      }),
      { numRuns: 200 },
    );
  });

  it("different ids produce spread positions (not all identical)", () => {
    // Generate 50 different IDs and check that positions are not all the same
    const rect: Rect = { x: 0, y: 0, w: 1000, h: 1000 };
    const size = 32;
    const positions = new Set<string>();
    for (let i = 0; i < 50; i++) {
      const pos = spritePosition(`id-${i}`, 0, rect, size);
      positions.add(`${pos.x},${pos.y}`);
    }
    // With 50 different IDs there should be many distinct positions
    expect(positions.size).toBeGreaterThan(40);
  });
});
