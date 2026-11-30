import { describe, it, expect } from "vitest";
import { kindWeight, hauntScore, hauntIndex, curseLevel } from "./score.js";

describe("kindWeight", () => {
  it("todo = 1.0", () => expect(kindWeight("todo")).toBe(1.0));
  it("fixme = 1.3", () => expect(kindWeight("fixme")).toBe(1.3));
  it("hack = 1.5", () => expect(kindWeight("hack")).toBe(1.5));
  it("stale-branch = 0.8", () => expect(kindWeight("stale-branch")).toBe(0.8));

  it("outdated-dependency 1 major behind = 1.5", () => {
    expect(kindWeight("outdated-dependency", 1)).toBe(1.5);
  });

  it("outdated-dependency 4 major behind = 3 (capped)", () => {
    expect(kindWeight("outdated-dependency", 4)).toBe(3);
  });

  it("outdated-dependency 0 major behind = 1.0", () => {
    expect(kindWeight("outdated-dependency", 0)).toBe(1.0);
  });
});

describe("hauntScore", () => {
  it("age 0 → score 0 for all kinds", () => {
    expect(hauntScore(0, "todo")).toBe(0);
    expect(hauntScore(0, "fixme")).toBe(0);
    expect(hauntScore(0, "hack")).toBe(0);
  });

  it("todo age 30 → 20 (20 × 1.0 × log2(2) = 20)", () => {
    expect(hauntScore(30, "todo")).toBe(20);
  });

  it("hack age 365 is bounded at 100", () => {
    expect(hauntScore(365, "hack")).toBeLessThanOrEqual(100);
    expect(hauntScore(365, "hack")).toBeGreaterThanOrEqual(0);
  });

  it("score is non-decreasing: todo age 100 >= age 50", () => {
    expect(hauntScore(100, "todo")).toBeGreaterThanOrEqual(hauntScore(50, "todo"));
  });

  // spot-check hack at 365 days
  it("hack 365 days = expected value", () => {
    const w = 1.5;
    const expected = Math.max(0, Math.min(100, Math.round(20 * w * Math.log2(1 + 365 / 30))));
    expect(hauntScore(365, "hack")).toBe(expected);
  });
});

describe("hauntIndex", () => {
  it("empty list → 0", () => {
    expect(hauntIndex([])).toBe(0);
  });

  it("single score is returned as-is", () => {
    expect(hauntIndex([42])).toBe(42);
  });

  it("exactly 20 scores: mean of all", () => {
    const scores = Array.from({ length: 20 }, (_, i) => i * 5); // 0,5,10,...,95
    const expected = Math.round(scores.reduce((a, b) => a + b, 0) / 20);
    expect(hauntIndex(scores)).toBe(expected);
  });

  it("more than 20 scores: mean of top 20", () => {
    // 25 scores: 0..24. Top 20 = 5..24
    const scores = Array.from({ length: 25 }, (_, i) => i);
    const top20 = scores.slice(5); // indices 5..24
    const expected = Math.round(top20.reduce((a, b) => a + b, 0) / 20);
    expect(hauntIndex(scores)).toBe(expected);
  });

  it("index never exceeds max score", () => {
    const scores = [10, 20, 30];
    expect(hauntIndex(scores)).toBeLessThanOrEqual(30);
  });

  it("index is in [0, 100]", () => {
    const scores = [100, 100, 50];
    const idx = hauntIndex(scores);
    expect(idx).toBeGreaterThanOrEqual(0);
    expect(idx).toBeLessThanOrEqual(100);
  });
});

describe("curseLevel", () => {
  it("0 → peaceful", () => expect(curseLevel(0)).toBe("peaceful"));
  it("14 → peaceful", () => expect(curseLevel(14)).toBe("peaceful"));
  it("15 → uneasy", () => expect(curseLevel(15)).toBe("uneasy"));
  it("34 → uneasy", () => expect(curseLevel(34)).toBe("uneasy"));
  it("35 → haunted", () => expect(curseLevel(35)).toBe("haunted"));
  it("59 → haunted", () => expect(curseLevel(59)).toBe("haunted"));
  it("60 → cursed", () => expect(curseLevel(60)).toBe("cursed"));
  it("100 → cursed", () => expect(curseLevel(100)).toBe("cursed"));
});
