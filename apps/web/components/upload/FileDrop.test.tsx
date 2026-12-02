// FileDrop validation tests — task 17.5
// Requirements: 11.4

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { FileDrop, parseReportText, REPORT_STORAGE_KEY } from "./FileDrop";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

function minimalReport(): unknown {
  return {
    schemaVersion: 1,
    tool: { name: "tsukumogami", version: "0.1.0" },
    repo: {
      name: "o/r",
      url: "https://github.com/o/r",
      headSha: "abc123",
      defaultBranch: "main",
    },
    scannedAt: "2026-12-03T00:00:00Z",
    options: {
      includeDependencies: false,
      anonymized: false,
      thresholds: [30, 180, 365],
    },
    summary: {
      total: 0,
      byStage: { wisp: 0, yokai: 0, oyokai: 0, tatarigami: 0 },
      byKind: {
        todo: 0,
        fixme: 0,
        hack: 0,
        "outdated-dependency": 0,
        "stale-branch": 0,
      },
      hauntIndex: 0,
      curseLevel: "peaceful",
    },
    rooms: { path: "", name: "r", fileCount: 0, yokaiCount: 0, scoreSum: 0, children: [] },
    yokai: [],
    truncated: false,
    diff: null,
    warnings: [],
  };
}

describe("parseReportText", () => {
  it("rejects invalid JSON", () => {
    const r = parseReportText("not json {{{");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain("not valid JSON");
  });

  it("rejects a report that fails the schema", () => {
    const r = parseReportText(JSON.stringify({ hello: "world" }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain("This scroll is unreadable:");
  });

  it("accepts a valid report", () => {
    const r = parseReportText(JSON.stringify(minimalReport()));
    expect(r.ok).toBe(true);
  });
});

describe("FileDrop", () => {
  beforeEach(() => {
    pushMock.mockReset();
    sessionStorage.clear();
  });

  it("stores a valid report and navigates to /report", async () => {
    render(<FileDrop />);
    const input = document.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    const file = new File([JSON.stringify(minimalReport())], "haunting.json", {
      type: "application/json",
    });
    fireEvent.change(input, { target: { files: [file] } });

    await vi.waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith("/report");
    });
    expect(sessionStorage.getItem(REPORT_STORAGE_KEY)).not.toBeNull();
  });

  it("shows an error for invalid JSON and does not navigate", async () => {
    render(<FileDrop />);
    const input = document.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    const file = new File(["{{{{"], "bad.json", { type: "application/json" });
    fireEvent.change(input, { target: { files: [file] } });

    await vi.waitFor(() => {
      expect(screen.getByRole("alert").textContent).toContain("not valid JSON");
    });
    expect(pushMock).not.toHaveBeenCalled();
    expect(sessionStorage.getItem(REPORT_STORAGE_KEY)).toBeNull();
  });
});
