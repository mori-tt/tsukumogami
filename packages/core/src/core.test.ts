import { describe, it, expect } from "vitest";

describe("@tsukumogami/core", () => {
  it("exports without error", async () => {
    const mod = await import("./index.js");
    expect(mod).toBeDefined();
  });
});
