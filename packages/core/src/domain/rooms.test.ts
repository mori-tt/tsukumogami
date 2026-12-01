import { describe, it, expect } from "vitest";
import { roomOf, buildRoomTree } from "./rooms.js";

describe("roomOf", () => {
  it("root-level file → empty string", () => {
    expect(roomOf("index.ts")).toBe("");
  });

  it("one-level path", () => {
    expect(roomOf("src/index.ts")).toBe("src");
  });

  it("deep path", () => {
    expect(roomOf("src/server/api/users.ts")).toBe("src/server/api");
  });
});

describe("buildRoomTree", () => {
  it("empty repo → root with zero counts", () => {
    const tree = buildRoomTree([], [], "myrepo");
    expect(tree.path).toBe("");
    expect(tree.name).toBe("myrepo");
    expect(tree.fileCount).toBe(0);
    expect(tree.yokaiCount).toBe(0);
    expect(tree.scoreSum).toBe(0);
    expect(tree.children).toHaveLength(0);
  });

  it("root-level files appear in root", () => {
    const tree = buildRoomTree(["a.ts", "b.ts"], [], "repo");
    expect(tree.fileCount).toBe(2);
    expect(tree.children).toHaveLength(0);
  });

  it("builds child rooms", () => {
    const tree = buildRoomTree(["src/a.ts", "src/b.ts", "README.md"], [], "repo");
    expect(tree.fileCount).toBe(3);
    expect(tree.children).toHaveLength(1);
    const src = tree.children[0]!;
    expect(src.name).toBe("src");
    expect(src.fileCount).toBe(2);
  });

  it("yokai counts roll up to root", () => {
    const yokai = [
      { room: "src", score: 50 },
      { room: "", score: 20 },
    ];
    const tree = buildRoomTree(["src/a.ts", "b.ts"], yokai, "repo");
    expect(tree.yokaiCount).toBe(2);
    expect(tree.scoreSum).toBe(70);
    const src = tree.children[0]!;
    expect(src.yokaiCount).toBe(1);
    expect(src.scoreSum).toBe(50);
  });

  it("children are sorted by name", () => {
    const tree = buildRoomTree(["z/a.ts", "a/b.ts", "m/c.ts"], [], "repo");
    expect(tree.children.map((c) => c.name)).toEqual(["a", "m", "z"]);
  });
});
