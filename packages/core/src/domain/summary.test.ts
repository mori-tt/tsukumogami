import { describe, it, expect } from "vitest";
import { summarize } from "./summary.js";

describe("summarize", () => {
  it("empty list → all zeros, peaceful", () => {
    const result = summarize([]);
    expect(result.total).toBe(0);
    expect(result.hauntIndex).toBe(0);
    expect(result.curseLevel).toBe("peaceful");
    expect(result.byStage.wisp).toBe(0);
    expect(result.byKind.todo).toBe(0);
  });

  it("counts by stage and kind correctly", () => {
    const yokai = [
      { kind: "todo" as const, stage: "wisp" as const, score: 10 },
      { kind: "todo" as const, stage: "yokai" as const, score: 20 },
      { kind: "fixme" as const, stage: "wisp" as const, score: 30 },
    ];
    const result = summarize(yokai);
    expect(result.total).toBe(3);
    expect(result.byStage.wisp).toBe(2);
    expect(result.byStage.yokai).toBe(1);
    expect(result.byKind.todo).toBe(2);
    expect(result.byKind.fixme).toBe(1);
    expect(result.byKind.hack).toBe(0);
  });

  it("all kind keys are present even when zero", () => {
    const result = summarize([{ kind: "todo" as const, stage: "wisp" as const, score: 5 }]);
    expect(result.byKind["outdated-dependency"]).toBe(0);
    expect(result.byKind["stale-branch"]).toBe(0);
  });
});
