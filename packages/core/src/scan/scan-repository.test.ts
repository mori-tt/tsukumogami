import { describe, it, expect } from "vitest";
import { scanRepository } from "./scan-repository.js";
import type { RepoSource, Origin } from "../ports.js";
import type { RepoInfo } from "../report/schema.js";

// --- FakeRepoSource ---

interface FakeFile {
  content: string;
  blame: Map<number, Origin | null>; // line number (1-based) → origin
}

class FakeRepoSource implements RepoSource {
  constructor(
    private readonly info: RepoInfo,
    private readonly files: Map<string, FakeFile>,
  ) {}

  async describe(): Promise<RepoInfo> {
    return this.info;
  }

  async listFiles(): Promise<string[]> {
    return [...this.files.keys()];
  }

  async readFile(path: string): Promise<string | null> {
    return this.files.get(path)?.content ?? null;
  }

  async blameLines(path: string, lines: number[]): Promise<Map<number, Origin | null>> {
    const file = this.files.get(path);
    const result = new Map<number, Origin | null>();
    for (const line of lines) {
      result.set(line, file?.blame.get(line) ?? null);
    }
    return result;
  }
}

const NOW = new Date("2026-12-02T00:00:00Z");

const ORIGIN_OLD: Origin = {
  commitSha: "deadbeef",
  authoredAt: "2025-01-01T00:00:00Z", // ~335 days ago from NOW
  author: "Alice",
};

const ORIGIN_ANCIENT: Origin = {
  commitSha: "cafecafe",
  authoredAt: "2024-01-01T00:00:00Z", // ~700 days ago
  author: "Bob",
};

function makeSource(files: Record<string, { content: string; blame?: Map<number, Origin | null> }>): FakeRepoSource {
  const fileMap = new Map<string, FakeFile>();
  for (const [path, { content, blame = new Map() }] of Object.entries(files)) {
    fileMap.set(path, { content, blame });
  }
  return new FakeRepoSource(
    { name: "owner/repo", url: "https://github.com/owner/repo", headSha: "abc123", defaultBranch: "main" },
    fileMap,
  );
}

describe("scanRepository — basic marker detection", () => {
  it("detects markers and produces a valid report", async () => {
    const source = makeSource({
      "src/index.ts": {
        content: "// TODO: do something\n// FIXME: broken\n",
        blame: new Map([
          [1, ORIGIN_OLD],
          [2, ORIGIN_ANCIENT],
        ]),
      },
    });

    const report = await scanRepository(source, null, {
      now: NOW,
      includeDependencies: false,
      anonymize: false,
    });

    expect(report.yokai).toHaveLength(2);
    expect(report.summary.total).toBe(2);
    expect(report.summary.byKind.todo).toBe(1);
    expect(report.summary.byKind.fixme).toBe(1);
    expect(report.truncated).toBe(false);
    expect(report.warnings).toHaveLength(0);
  });

  it("uncommitted lines get age 0", async () => {
    const source = makeSource({
      "src/x.ts": {
        content: "// TODO: uncommitted\n",
        blame: new Map([[1, null]]), // null = uncommitted
      },
    });

    const report = await scanRepository(source, null, {
      now: NOW,
      includeDependencies: false,
      anonymize: false,
    });

    expect(report.yokai[0]?.ageDays).toBe(0);
    expect(report.yokai[0]?.stage).toBe("wisp");
  });
});

describe("scanRepository — previous report (diff)", () => {
  it("computes diff when valid previous report is supplied", async () => {
    const source = makeSource({
      "src/x.ts": {
        content: "// FIXME: still here\n",
        blame: new Map([[1, ORIGIN_OLD]]),
      },
    });

    // First scan to get a valid report
    const first = await scanRepository(source, null, {
      now: new Date("2026-11-01T00:00:00Z"),
      includeDependencies: false,
      anonymize: false,
    });

    // Second scan with previous report — FIXME is still there, so persisted = 1
    const second = await scanRepository(source, null, {
      now: NOW,
      includeDependencies: false,
      anonymize: false,
      previous: first,
    });

    expect(second.diff).not.toBeNull();
    expect(second.diff?.persistedCount).toBe(1);
    expect(second.diff?.purified).toHaveLength(0);
    expect(second.diff?.previousHauntIndex).toBe(first.summary.hauntIndex);
  });

  it("ignores invalid previous report and adds warning", async () => {
    const source = makeSource({
      "src/x.ts": {
        content: "// TODO: test\n",
        blame: new Map([[1, ORIGIN_OLD]]),
      },
    });

    const report = await scanRepository(source, null, {
      now: NOW,
      includeDependencies: false,
      anonymize: false,
      previous: { invalid: "not a report" },
    });

    expect(report.diff).toBeNull();
    expect(report.warnings.some((w) => w.code === "PREVIOUS_IGNORED")).toBe(true);
  });
});

describe("scanRepository — truncation", () => {
  it("truncates to maxYokai and sets truncated=true when exceeded", async () => {
    // Create 10 markers in one file
    const content = Array.from({ length: 10 }, (_, i) => `// TODO: item ${i}`).join("\n") + "\n";
    const blame = new Map(
      Array.from({ length: 10 }, (_, i) => [i + 1, ORIGIN_OLD] as [number, Origin]),
    );

    const source = makeSource({ "src/x.ts": { content, blame } });

    const report = await scanRepository(source, null, {
      now: NOW,
      includeDependencies: false,
      anonymize: false,
      maxYokai: 5,
    });

    expect(report.yokai).toHaveLength(5);
    expect(report.truncated).toBe(true);
    expect(report.summary.total).toBe(10);
  });
});

describe("scanRepository — invalid config", () => {
  it("adds CONFIG_INVALID warning for bad thresholds", async () => {
    const source = makeSource({
      "src/x.ts": {
        content: "// TODO: test\n",
        blame: new Map([[1, ORIGIN_OLD]]),
      },
    });

    const report = await scanRepository(source, null, {
      now: NOW,
      includeDependencies: false,
      anonymize: false,
      config: { thresholds: [100, 50, 200] }, // not strictly increasing
    });

    expect(report.warnings.some((w) => w.code === "CONFIG_INVALID")).toBe(true);
  });
});

describe("scanRepository — anonymization", () => {
  it("omits author names when anonymize is true", async () => {
    const source = makeSource({
      "src/x.ts": {
        content: "// TODO: test\n",
        blame: new Map([[1, ORIGIN_OLD]]),
      },
    });

    const report = await scanRepository(source, null, {
      now: NOW,
      includeDependencies: false,
      anonymize: true,
    });

    expect(report.yokai[0]?.origin?.author).toBeUndefined();
  });
});

describe("scanRepository — path filtering", () => {
  it("skips node_modules and dist", async () => {
    const source = makeSource({
      "node_modules/x/index.ts": {
        content: "// TODO: skip me\n",
        blame: new Map([[1, ORIGIN_OLD]]),
      },
      "dist/bundle.js": {
        content: "// FIXME: also skip\n",
        blame: new Map([[1, ORIGIN_OLD]]),
      },
      "src/real.ts": {
        content: "// HACK: keep this\n",
        blame: new Map([[1, ORIGIN_OLD]]),
      },
    });

    const report = await scanRepository(source, null, {
      now: NOW,
      includeDependencies: false,
      anonymize: false,
    });

    expect(report.yokai).toHaveLength(1);
    expect(report.yokai[0]?.kind).toBe("hack");
  });
});

// --- FakeRegistry ---

import type { PackageRegistry, PackageTimeline } from "../ports.js";

class FakeRegistry implements PackageRegistry {
  constructor(
    private readonly timelines: Record<string, PackageTimeline | Error>,
  ) {}

  async getTimeline(name: string): Promise<PackageTimeline> {
    const t = this.timelines[name];
    if (t === undefined) throw new Error(`404 for ${name}`);
    if (t instanceof Error) throw t;
    return t;
  }
}

const SCAN_OPTS = { now: NOW, includeDependencies: true, anonymize: false };

describe("scanRepository — outdated dependencies", () => {
  const registry = new FakeRegistry({
    react: {
      latest: "19.1.0",
      published: {
        "17.0.0": "2021-10-20T00:00:00Z",
        "18.0.0": "2022-03-29T00:00:00Z",
        "19.0.0": "2024-12-05T00:00:00Z",
        "19.1.0": "2025-03-28T00:00:00Z",
      },
    },
    lodash: {
      latest: "4.17.21",
      published: { "4.17.21": "2021-02-20T00:00:00Z" },
    },
  });

  it("flags a dependency ≥1 major behind with its location and info", async () => {
    const source = makeSource({
      "package.json": {
        content: JSON.stringify(
          { dependencies: { react: "^17.0.0", lodash: "^4.17.0" } },
          null,
          2,
        ),
      },
    });

    const report = await scanRepository(source, registry, SCAN_OPTS);

    expect(report.yokai).toHaveLength(1);
    const y = report.yokai[0]!;
    expect(y.kind).toBe("outdated-dependency");
    expect(y.species).toBe("bake-zori");
    expect(y.file).toBe("package.json");
    expect(y.dependency).toEqual({
      name: "react",
      current: "17.0.0",
      latest: "19.1.0",
      majorsBehind: 2,
    });
    // age derives from the 18.0.0 publish date (2022-03-29 → ~1344 days)
    expect(y.ageDays).toBeGreaterThan(1000);
    expect(y.line).toBeGreaterThan(0);
  });

  it("skips invalid ranges silently and dedupes names across package.jsons", async () => {
    const source = makeSource({
      "package.json": {
        content: JSON.stringify({
          dependencies: { react: "^17.0.0", internal: "workspace:*" },
        }),
      },
      "packages/app/package.json": {
        content: JSON.stringify({ dependencies: { react: "^18.0.0" } }),
      },
    });

    const report = await scanRepository(source, registry, SCAN_OPTS);

    // One react yokai (first declaration wins), none for workspace:*
    expect(report.yokai).toHaveLength(1);
    expect(report.yokai[0]?.dependency?.name).toBe("react");
    expect(report.yokai[0]?.file).toBe("package.json");
    expect(report.warnings).toHaveLength(0);
  });

  it("warns and continues when a registry lookup fails", async () => {
    const failing = new FakeRegistry({
      react: new Error("network unreachable"),
    });
    const source = makeSource({
      "package.json": {
        content: JSON.stringify({ dependencies: { react: "^17.0.0" } }),
      },
    });

    const report = await scanRepository(source, failing, SCAN_OPTS);

    expect(report.yokai).toHaveLength(0);
    expect(report.warnings.map((w) => w.code)).toContain("REGISTRY_FAILED");
  });

  it("emits no dependency yokai when includeDependencies is false", async () => {
    const source = makeSource({
      "package.json": {
        content: JSON.stringify({ dependencies: { react: "^17.0.0" } }),
      },
    });

    const report = await scanRepository(source, registry, {
      ...SCAN_OPTS,
      includeDependencies: false,
    });
    expect(report.yokai).toHaveLength(0);
  });

  it("caps distinct packages at 150 with a warning", async () => {
    const deps: Record<string, string> = {};
    for (let i = 0; i < 155; i++) deps[`pkg-${i}`] = "^1.0.0";
    const source = makeSource({
      "package.json": { content: JSON.stringify({ dependencies: deps }) },
    });

    const report = await scanRepository(
      source,
      new FakeRegistry({}),
      SCAN_OPTS,
    );

    expect(report.warnings.map((w) => w.code)).toContain("DEPS_CAPPED");
  });
});
