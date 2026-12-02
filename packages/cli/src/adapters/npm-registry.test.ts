import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { NpmRegistry } from "./npm-registry.js";

const reactDoc = JSON.parse(
  readFileSync(
    new URL("./__fixtures__/react-registry.json", import.meta.url),
    "utf8",
  ),
) as unknown;

function fakeFetch(body: unknown, ok = true, status = 200) {
  return async () => ({ ok, status, json: async () => body });
}

describe("NpmRegistry", () => {
  it("extracts latest and publish times, dropping created/modified", async () => {
    const reg = new NpmRegistry(fakeFetch(reactDoc));
    const tl = await reg.getTimeline("react");
    expect(tl.latest).toBe("19.1.0");
    expect(tl.published["19.0.0"]).toBe("2024-12-05T19:44:58.045Z");
    expect(tl.published["created"]).toBeUndefined();
    expect(tl.published["modified"]).toBeUndefined();
  });

  it("encodes scoped package names in the URL", async () => {
    let seen = "";
    const reg = new NpmRegistry(async (url) => {
      seen = url;
      return { ok: true, status: 200, json: async () => reactDoc };
    });
    await reg.getTimeline("@scope/pkg");
    expect(seen).toBe("https://registry.npmjs.org/@scope%2fpkg");
  });

  it("throws on non-2xx responses", async () => {
    const reg = new NpmRegistry(fakeFetch({}, false, 404));
    await expect(reg.getTimeline("nope")).rejects.toThrow("404");
  });

  it("throws on network failure", async () => {
    const reg = new NpmRegistry(async () => {
      throw new Error("DNS exploded");
    });
    await expect(reg.getTimeline("react")).rejects.toThrow("DNS exploded");
  });

  it("throws when dist-tags.latest is missing", async () => {
    const reg = new NpmRegistry(fakeFetch({ time: { "1.0.0": "2020-01-01" } }));
    await expect(reg.getTimeline("x")).rejects.toThrow("dist-tags.latest");
  });

  it("caches lookups so fetch is called once per package", async () => {
    let calls = 0;
    const reg = new NpmRegistry(async () => {
      calls++;
      return { ok: true, status: 200, json: async () => reactDoc };
    });
    await Promise.all([reg.getTimeline("react"), reg.getTimeline("react")]);
    await reg.getTimeline("react");
    expect(calls).toBe(1);
  });
});
