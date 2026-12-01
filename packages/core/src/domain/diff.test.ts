import { describe, it, expect } from "vitest";
import { diffReports } from "./diff.js";

const y = (id: string) => ({ id });

describe("diffReports", () => {
  it("all in prev, none in curr → all purified", () => {
    const result = diffReports(
      { yokai: [y("a"), y("b")], scannedAt: "2026-01-01T00:00:00Z", hauntIndex: 42 },
      [],
    );
    expect(result.purified.map((x) => x.id)).toEqual(["a", "b"]);
    expect(result.summonedIds).toEqual([]);
    expect(result.persistedCount).toBe(0);
    expect(result.previousHauntIndex).toBe(42);
    expect(result.previousScannedAt).toBe("2026-01-01T00:00:00Z");
  });

  it("none in prev, all in curr → all summoned", () => {
    const result = diffReports(
      { yokai: [], scannedAt: "2026-01-01T00:00:00Z", hauntIndex: 0 },
      [y("x"), y("y")],
    );
    expect(result.purified).toEqual([]);
    expect(result.summonedIds).toEqual(["x", "y"]);
    expect(result.persistedCount).toBe(0);
  });

  it("overlap: persisted + purified + summoned are disjoint", () => {
    const prev = [y("a"), y("b"), y("c")];
    const curr = [y("b"), y("c"), y("d")];
    const result = diffReports(
      { yokai: prev, scannedAt: "t", hauntIndex: 10 },
      curr,
    );
    expect(result.purified.map((x) => x.id)).toEqual(["a"]); // in prev, not in curr
    expect(result.summonedIds).toEqual(["d"]); // in curr, not in prev
    expect(result.persistedCount).toBe(2); // b, c
  });

  it("completely identical → no purified, no summoned", () => {
    const prev = [y("a"), y("b")];
    const curr = [y("a"), y("b")];
    const result = diffReports({ yokai: prev, scannedAt: "t", hauntIndex: 5 }, curr);
    expect(result.purified).toHaveLength(0);
    expect(result.summonedIds).toHaveLength(0);
    expect(result.persistedCount).toBe(2);
  });
});
