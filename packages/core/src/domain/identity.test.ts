import { describe, it, expect } from "vitest";
import { normalizeText, assignIds } from "./identity.js";
import type { DebtDraft } from "./identity.js";

describe("normalizeText", () => {
  it("trims leading and trailing whitespace", () => {
    expect(normalizeText("  hello  ")).toBe("hello");
  });

  it("collapses internal whitespace", () => {
    expect(normalizeText("do  the   thing")).toBe("do the thing");
  });

  it("handles empty string", () => {
    expect(normalizeText("")).toBe("");
  });

  it("handles tabs and newlines", () => {
    expect(normalizeText("a\t\tb")).toBe("a b");
  });
});

describe("assignIds", () => {
  const draft = (kind: DebtDraft["kind"], file: string | null, text: string): DebtDraft => ({
    kind,
    file,
    text,
  });

  it("produces 12-hex IDs", () => {
    const ids = assignIds([draft("todo", "src/index.ts", "do something")]);
    expect(ids[0]).toMatch(/^[0-9a-f]{12}$/);
  });

  it("empty input → empty output", () => {
    expect(assignIds([])).toEqual([]);
  });

  it("same draft twice gets different IDs (occurrence index)", () => {
    const d = draft("todo", "src/index.ts", "same text");
    const ids = assignIds([d, d]);
    expect(ids[0]).not.toEqual(ids[1]);
  });

  it("different texts in same file get different IDs", () => {
    const d1 = draft("todo", "src/index.ts", "text A");
    const d2 = draft("todo", "src/index.ts", "text B");
    const ids = assignIds([d1, d2]);
    expect(ids[0]).not.toEqual(ids[1]);
  });

  it("same text in different files gets different IDs", () => {
    const d1 = draft("todo", "src/a.ts", "same text");
    const d2 = draft("todo", "src/b.ts", "same text");
    const ids = assignIds([d1, d2]);
    expect(ids[0]).not.toEqual(ids[1]);
  });

  it("all IDs are unique even with many duplicates", () => {
    const d = draft("hack", "src/x.ts", "dupe");
    const ids = assignIds([d, d, d, d, d]);
    expect(new Set(ids).size).toBe(5);
  });

  it("ID format matches /^[0-9a-f]{12}(-\\d+)?$/", () => {
    const drafts = Array.from({ length: 10 }, (_, i) =>
      draft("fixme", "f.ts", `text ${i}`),
    );
    const ids = assignIds(drafts);
    for (const id of ids) {
      expect(id).toMatch(/^[0-9a-f]{12}(-\d+)?$/);
    }
  });
});
