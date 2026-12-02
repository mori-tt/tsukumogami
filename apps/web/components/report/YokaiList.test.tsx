// YokaiList sorting tests — task 17.5
// Requirements: 14.1

import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { YokaiList } from "./YokaiList";
import type { HauntingReport, Yokai } from "@tsukumogami/core";

function yokai(over: Partial<Yokai>): Yokai {
  return {
    id: over.id ?? "aaaaaaaaaaaa",
    kind: "todo",
    species: "chochin-obake",
    stage: "yokai",
    ageDays: 100,
    score: 10,
    room: "src",
    file: "src/a.ts",
    line: 1,
    text: "TODO: x",
    origin: null,
    ...over,
  };
}

function reportWith(items: Yokai[]): HauntingReport {
  return {
    schemaVersion: 1,
    tool: { name: "tsukumogami", version: "0.1.0" },
    repo: {
      name: "o/r",
      url: null,
      headSha: "abc",
      defaultBranch: "main",
    },
    scannedAt: "2026-12-03T00:00:00Z",
    options: {
      includeDependencies: false,
      anonymized: false,
      thresholds: [30, 180, 365],
    },
    summary: {
      total: items.length,
      byStage: { wisp: 0, yokai: items.length, oyokai: 0, tatarigami: 0 },
      byKind: {
        todo: items.length,
        fixme: 0,
        hack: 0,
        "outdated-dependency": 0,
        "stale-branch": 0,
      },
      hauntIndex: 10,
      curseLevel: "peaceful",
    },
    rooms: {
      path: "",
      name: "r",
      fileCount: 2,
      yokaiCount: items.length,
      scoreSum: 10,
      children: [],
    },
    yokai: items,
    truncated: false,
    diff: null,
    warnings: [],
  };
}

const ITEMS = [
  yokai({ id: "aaaa11111111", text: "todo alpha", score: 5, ageDays: 400 }),
  yokai({ id: "bbbb22222222", text: "todo beta", score: 50, ageDays: 60 }),
  yokai({ id: "cccc33333333", text: "todo gamma", score: 20, ageDays: 200 }),
];

function rowTexts(container: HTMLElement): string[] {
  return [...container.querySelectorAll("tbody tr")].map(
    (tr) => tr.querySelectorAll("td")[5]?.textContent ?? "",
  );
}

describe("YokaiList", () => {
  it("sorts by score descending by default", () => {
    const { container } = render(
      <YokaiList
        report={reportWith(ITEMS)}
        roomFilter={null}
        onClearRoomFilter={() => {}}
        onSelectYokai={() => {}}
      />,
    );
    expect(rowTexts(container)).toEqual([
      "todo beta",
      "todo gamma",
      "todo alpha",
    ]);
  });

  it("toggles direction when the same column is clicked twice", () => {
    const { container } = render(
      <YokaiList
        report={reportWith(ITEMS)}
        roomFilter={null}
        onClearRoomFilter={() => {}}
        onSelectYokai={() => {}}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /^Score/ }));
    expect(rowTexts(container)).toEqual([
      "todo alpha",
      "todo gamma",
      "todo beta",
    ]);
  });

  it("sorts by age when the Age header is clicked", () => {
    const { container } = render(
      <YokaiList
        report={reportWith(ITEMS)}
        roomFilter={null}
        onClearRoomFilter={() => {}}
        onSelectYokai={() => {}}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /^Age/ }));
    expect(rowTexts(container)).toEqual([
      "todo alpha", // 400d
      "todo gamma", // 200d
      "todo beta", // 60d
    ]);
  });

  it("sorts by text ascending", () => {
    const { container } = render(
      <YokaiList
        report={reportWith(ITEMS)}
        roomFilter={null}
        onClearRoomFilter={() => {}}
        onSelectYokai={() => {}}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /^Text/ }));
    expect(rowTexts(container)).toEqual([
      "todo alpha",
      "todo beta",
      "todo gamma",
    ]);
  });

  it("opens the scroll when a row is activated", () => {
    const onSelect = vi.fn();
    const { container } = render(
      <YokaiList
        report={reportWith(ITEMS)}
        roomFilter={null}
        onClearRoomFilter={() => {}}
        onSelectYokai={onSelect}
      />,
    );
    const firstRow = container.querySelector("tbody tr")!;
    fireEvent.click(firstRow);
    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({ id: "bbbb22222222" }),
    );
  });

  it("filters to a room and shows the chip", () => {
    const items = [
      yokai({ id: "aaaa11111111", text: "in src", room: "src", file: "src/a.ts" }),
      yokai({ id: "bbbb22222222", text: "deep in src", room: "src/lib", file: "src/lib/b.ts" }),
      yokai({ id: "cccc33333333", text: "in docs", room: "docs", file: "docs/c.md" }),
    ];
    const { container } = render(
      <YokaiList
        report={reportWith(items)}
        roomFilter="src"
        onClearRoomFilter={() => {}}
        onSelectYokai={() => {}}
      />,
    );
    expect(screen.getByText("src")).toBeTruthy();
    const texts = rowTexts(container);
    expect(texts).toContain("in src");
    expect(texts).toContain("deep in src");
    expect(texts).not.toContain("in docs");
  });
});
