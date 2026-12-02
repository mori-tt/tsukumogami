import { describe, it, expect } from "vitest";
import { evaluateDependency } from "./dependencies.js";
import type { PackageTimeline } from "../ports.js";

const NOW = new Date("2026-06-01T00:00:00Z");

function timeline(
  latest: string,
  published: Record<string, string>,
): PackageTimeline {
  return { latest, published };
}

describe("evaluateDependency", () => {
  it("flags a dependency ≥1 major behind", () => {
    const f = evaluateDependency(
      "react",
      "^17.0.0",
      timeline("19.1.0", {
        "17.0.0": "2021-10-20T00:00:00Z",
        "18.0.0": "2022-03-29T00:00:00Z",
        "19.0.0": "2024-12-05T00:00:00Z",
        "19.1.0": "2025-03-28T00:00:00Z",
      }),
      NOW,
    );
    expect(f).toMatchObject({
      name: "react",
      current: "17.0.0",
      latest: "19.1.0",
      majorsBehind: 2,
      outdatedSince: "2022-03-29T00:00:00Z", // first stable above major 17
    });
  });

  it("returns null when the dependency is not behind a major", () => {
    for (const range of ["^19.0.0", "19.1.0", ">=19.0.0", "19.x"]) {
      expect(
        evaluateDependency("react", range, timeline("19.1.0", { "19.1.0": "2025-03-28T00:00:00Z" }), NOW),
      ).toBeNull();
    }
  });

  it("returns null when declared version is newer than latest", () => {
    expect(
      evaluateDependency(
        "x",
        "^20.0.0",
        timeline("19.1.0", { "19.1.0": "2025-01-01T00:00:00Z" }),
        NOW,
      ),
    ).toBeNull();
  });

  it("skips invalid ranges silently (workspace, git, file, tags, URLs)", () => {
    const tl = timeline("9.0.0", { "9.0.0": "2025-01-01T00:00:00Z" });
    for (const range of [
      "workspace:*",
      "workspace:^",
      "git+https://github.com/a/b.git",
      "file:../local",
      "npm:other@^1.0.0",
      "https://example.com/pkg.tgz",
      "latest",
      "not-a-range",
    ]) {
      expect(evaluateDependency("x", range, tl, NOW)).toBeNull();
    }
  });

  it("treats '*' and '' as valid ranges (minVersion 0.0.0)", () => {
    const tl = timeline("3.0.0", { "3.0.0": "2025-01-01T00:00:00Z" });
    for (const range of ["*", ""]) {
      expect(evaluateDependency("x", range, tl, NOW)).toMatchObject({
        current: "0.0.0",
        majorsBehind: 3,
      });
    }
  });

  it("does not count 0.x minor gaps as breaking", () => {
    expect(
      evaluateDependency(
        "x",
        "^0.5.0",
        timeline("0.9.0", { "0.9.0": "2025-01-01T00:00:00Z" }),
        NOW,
      ),
    ).toBeNull();
  });

  it("returns null when the only higher-major versions are prereleases", () => {
    expect(
      evaluateDependency(
        "x",
        "^2.0.0",
        timeline("3.0.0-beta.1", {
          "2.0.0": "2024-01-01T00:00:00Z",
          "3.0.0-beta.1": "2025-01-01T00:00:00Z",
        }),
        NOW,
      ),
    ).toBeNull();
  });

  it("returns null when latest is not valid semver", () => {
    expect(
      evaluateDependency(
        "x",
        "^1.0.0",
        timeline("next", { "2.0.0": "2025-01-01T00:00:00Z" }),
        NOW,
      ),
    ).toBeNull();
  });

  it("returns null when no stable version sits above the current major", () => {
    // latest claims major 2 but the published map has no 2.x entries
    expect(
      evaluateDependency(
        "x",
        "^1.0.0",
        timeline("2.0.0", { "1.0.0": "2024-01-01T00:00:00Z" }),
        NOW,
      ),
    ).toBeNull();
  });

  it("returns null when the next major was published after the scan clock", () => {
    expect(
      evaluateDependency(
        "x",
        "^1.0.0",
        timeline("2.0.0", {
          "1.0.0": "2024-01-01T00:00:00Z",
          "2.0.0": "2027-01-01T00:00:00Z", // future relative to NOW
        }),
        NOW,
      ),
    ).toBeNull();
  });

  it("returns null on unparseable publish times", () => {
    expect(
      evaluateDependency(
        "x",
        "^1.0.0",
        timeline("2.0.0", { "2.0.0": "not-a-date" }),
        NOW,
      ),
    ).toBeNull();
  });

  it("uses minVersion for complex ranges", () => {
    const f = evaluateDependency(
      "x",
      ">=1.2.3 <2.0.0",
      timeline("4.0.0", {
        "2.0.0": "2024-06-01T00:00:00Z",
        "3.0.0": "2025-01-01T00:00:00Z",
        "4.0.0": "2025-06-01T00:00:00Z",
      }),
      NOW,
    );
    expect(f).toMatchObject({
      current: "1.2.3",
      majorsBehind: 3,
      outdatedSince: "2024-06-01T00:00:00Z",
    });
  });
});
