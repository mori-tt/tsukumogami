import { describe, it, expect } from "vitest";
import { buildOfuda } from "./ofuda.js";
import type { Yokai, RepoInfo } from "../report/schema.js";

const repo: RepoInfo = {
  name: "owner/repo",
  url: "https://github.com/owner/repo",
  headSha: "abc1234",
  defaultBranch: "main",
};

const baseYokai: Yokai = {
  id: "abc123456789",
  kind: "todo",
  species: "chochin-obake",
  stage: "tatarigami",
  ageDays: 412,
  score: 85,
  room: "src/server",
  file: "src/server/queue.ts",
  line: 88,
  text: "paginate the results",
  origin: { commitSha: "deadbeef", authoredAt: "2025-01-01T00:00:00Z" },
  context: {
    startLine: 86,
    lines: [
      "function fetchResults() {",
      "  // TODO: paginate the results",
      "  return db.query('SELECT * FROM items');",
    ],
  },
};

describe("buildOfuda — marker yokai", () => {
  it("produces title with species romaji and location", () => {
    const { title } = buildOfuda(baseYokai, repo);
    expect(title).toContain("Chōchin-obake");
    expect(title).toContain("src/server/queue.ts:88");
  });

  it("body contains age and stage", () => {
    const { body } = buildOfuda(baseYokai, repo);
    expect(body).toContain("412 days");
    expect(body).toContain("Tatarigami");
  });

  it("body contains original text", () => {
    const { body } = buildOfuda(baseYokai, repo);
    expect(body).toContain("paginate the results");
  });

  it("body contains context lines", () => {
    const { body } = buildOfuda(baseYokai, repo);
    expect(body).toContain("fetchResults");
    expect(body).toContain("src/server/queue.ts, lines 86-88");
  });

  it("body contains ritual instructions", () => {
    const { body } = buildOfuda(baseYokai, repo);
    expect(body).toContain("Ritual:");
    expect(body).toContain("implement it with tests");
  });
});

describe("buildOfuda — snapshot tests", () => {
  it("marker yokai snapshot", () => {
    const { title, body } = buildOfuda(baseYokai, repo);
    expect(title).toMatchInlineSnapshot(
      `"Exorcise Chōchin-obake: TODO in src/server/queue.ts:88"`,
    );
    // Check key sections are present
    expect(body).toContain("412 days");
    expect(body).toContain("Tatarigami");
    expect(body).toContain("> paginate the results");
  });

  it("dependency yokai snapshot", () => {
    const depYokai: Yokai = {
      id: "def456789012",
      kind: "outdated-dependency",
      species: "bake-zori",
      stage: "oyokai",
      ageDays: 300,
      score: 70,
      room: "",
      file: "package.json",
      line: 15,
      text: "react 17.0.2 → 19.1.0",
      origin: null,
      dependency: {
        name: "react",
        current: "17.0.2",
        latest: "19.1.0",
        majorsBehind: 2,
      },
    };

    const { title, body } = buildOfuda(depYokai, repo);
    expect(title).toContain("Bake-zōri");
    expect(title).toContain("package.json");
    expect(title).toContain("react");
    expect(body).toContain("300 days");
    expect(body).toContain("migration guide from 17.0.2 to 19.1.0");
  });
});
