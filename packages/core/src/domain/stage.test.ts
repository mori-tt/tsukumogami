import { describe, it, expect } from "vitest";
import { ageInDays, stageForAge, stageIndex, parseThresholds, omen, countEvolvingWithin } from "./stage.js";
import type { Thresholds } from "./taxonomy.js";
import { DEFAULT_THRESHOLDS } from "./taxonomy.js";

const NOW = new Date("2026-12-02T00:00:00Z");

describe("ageInDays", () => {
  it("returns 0 for null origin (uncommitted)", () => {
    expect(ageInDays(null, NOW)).toBe(0);
  });

  it("returns 0 for a future origin", () => {
    expect(ageInDays("2027-01-01T00:00:00Z", NOW)).toBe(0);
  });

  it("returns 0 for same-day origin", () => {
    expect(ageInDays("2026-12-02T00:00:00Z", NOW)).toBe(0);
  });

  it("returns 1 for yesterday", () => {
    expect(ageInDays("2026-12-01T00:00:00Z", NOW)).toBe(1);
  });

  it("returns 29 for 29 days ago", () => {
    const d = new Date("2026-11-03T00:00:00Z");
    expect(ageInDays(d.toISOString(), NOW)).toBe(29);
  });

  it("returns 30 for 30 days ago", () => {
    const d = new Date("2026-11-02T00:00:00Z");
    expect(ageInDays(d.toISOString(), NOW)).toBe(30);
  });

  it("returns 0 for invalid ISO string", () => {
    expect(ageInDays("not-a-date", NOW)).toBe(0);
  });

  it("computes 365 days", () => {
    const d = new Date(NOW.getTime() - 365 * 24 * 60 * 60 * 1000);
    expect(ageInDays(d.toISOString(), NOW)).toBe(365);
  });
});

describe("stageForAge", () => {
  const t = DEFAULT_THRESHOLDS;

  it("wisp below threshold 1", () => {
    expect(stageForAge(0, t)).toBe("wisp");
    expect(stageForAge(29, t)).toBe("wisp");
  });

  it("yokai at threshold 1", () => {
    expect(stageForAge(30, t)).toBe("yokai");
    expect(stageForAge(179, t)).toBe("yokai");
  });

  it("oyokai at threshold 2", () => {
    expect(stageForAge(180, t)).toBe("oyokai");
    expect(stageForAge(364, t)).toBe("oyokai");
  });

  it("tatarigami at threshold 3", () => {
    expect(stageForAge(365, t)).toBe("tatarigami");
    expect(stageForAge(1000, t)).toBe("tatarigami");
  });
});

describe("parseThresholds", () => {
  it("returns valid thresholds", () => {
    expect(parseThresholds([30, 180, 365])).toEqual([30, 180, 365]);
  });

  it("returns null for wrong length", () => {
    expect(parseThresholds([30, 180])).toBeNull();
  });

  it("returns null for non-strictly-increasing", () => {
    expect(parseThresholds([30, 30, 365])).toBeNull();
    expect(parseThresholds([180, 30, 365])).toBeNull();
  });

  it("returns null for zero or negative", () => {
    expect(parseThresholds([0, 180, 365])).toBeNull();
    expect(parseThresholds([-1, 180, 365])).toBeNull();
  });

  it("returns null for non-integers", () => {
    expect(parseThresholds([30.5, 180, 365])).toBeNull();
  });

  it("returns null for non-array", () => {
    expect(parseThresholds("30,180,365")).toBeNull();
    expect(parseThresholds(null)).toBeNull();
  });
});

describe("omen", () => {
  const t: Thresholds = [30, 180, 365];

  it("29 days → 1 (evolves tomorrow)", () => {
    expect(omen(29, t)).toBe(1);
  });

  it("30 days → 150 (next is 180)", () => {
    expect(omen(30, t)).toBe(150);
  });

  it("179 days → 1", () => {
    expect(omen(179, t)).toBe(1);
  });

  it("180 days → 185", () => {
    expect(omen(180, t)).toBe(185);
  });

  it("364 days → 1", () => {
    expect(omen(364, t)).toBe(1);
  });

  it("365 days → null (tatarigami, no next stage)", () => {
    expect(omen(365, t)).toBeNull();
  });

  it("0 days → 30", () => {
    expect(omen(0, t)).toBe(30);
  });
});

describe("countEvolvingWithin", () => {
  const t: Thresholds = [30, 180, 365];

  it("counts only ages with omen ≤ days", () => {
    // ages: 29 (omen=1), 365 (omen=null), 150 (omen=30), 100 (omen=80)
    expect(countEvolvingWithin([29, 365, 150, 100], t, 30)).toBe(2); // 29 and 150
  });

  it("returns 0 when no one evolves", () => {
    expect(countEvolvingWithin([0, 365, 200], t, 1)).toBe(0);
  });

  it("returns 0 for empty list", () => {
    expect(countEvolvingWithin([], t, 30)).toBe(0);
  });
});
