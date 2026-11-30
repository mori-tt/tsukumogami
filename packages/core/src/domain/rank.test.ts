import { describe, it, expect } from "vitest";
import { compareYokai, rankYokai } from "./rank.js";

const y = (id: string, score: number, ageDays: number) => ({ id, score, ageDays });

describe("compareYokai", () => {
  it("higher score comes first", () => {
    expect(compareYokai(y("a", 80, 100), y("b", 60, 200))).toBeLessThan(0);
  });

  it("equal score: higher age comes first", () => {
    expect(compareYokai(y("a", 60, 200), y("b", 60, 100))).toBeLessThan(0);
  });

  it("equal score and age: lexicographically smaller id first", () => {
    expect(compareYokai(y("abc", 60, 100), y("abd", 60, 100))).toBeLessThan(0);
  });

  it("equal in all dimensions: returns 0", () => {
    expect(compareYokai(y("a", 60, 100), y("a", 60, 100))).toBe(0);
  });
});

describe("rankYokai", () => {
  it("sorts by score desc", () => {
    const list = [y("a", 50, 10), y("b", 90, 5), y("c", 70, 20)];
    const ranked = rankYokai(list);
    expect(ranked.map((x) => x.id)).toEqual(["b", "c", "a"]);
  });

  it("does not mutate the input", () => {
    const list = [y("a", 50, 10), y("b", 90, 5)];
    const original = [...list];
    rankYokai(list);
    expect(list).toEqual(original);
  });

  it("empty list → empty list", () => {
    expect(rankYokai([])).toEqual([]);
  });

  it("single element is unchanged", () => {
    const list = [y("a", 42, 7)];
    expect(rankYokai(list)).toEqual(list);
  });

  it("tie-breaking by age then id", () => {
    const list = [y("b", 50, 100), y("a", 50, 100), y("c", 50, 200)];
    const ranked = rankYokai(list);
    expect(ranked[0]?.id).toBe("c"); // highest age
    expect(ranked[1]?.id).toBe("a"); // same age, id "a" < "b"
    expect(ranked[2]?.id).toBe("b");
  });
});
