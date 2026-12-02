"use client";

/**
 * YokaiList — sortable table view of all yokai (the accessible equivalent of
 * the mansion). Columns sort via header buttons with aria-sort; rows are
 * buttons that open the scroll; optional room filter shown as a chip.
 * Task 16.4 — Requirements: 14.1
 */

import { useMemo, useState } from "react";
import { KIND_LABELS, stageIndex } from "@tsukumogami/core";
import type { HauntingReport, Yokai } from "@tsukumogami/core";
import { YokaiSprite } from "@/components/yokai/YokaiSprite";
import { locationOf, roomContains, roomLabel, speciesOf, stageOf } from "@/lib/report";

type SortKey = "stage" | "species" | "location" | "age" | "score" | "text";
type SortDir = "asc" | "desc";

interface YokaiListProps {
  report: HauntingReport;
  roomFilter: string | null;
  onClearRoomFilter: () => void;
  onSelectYokai: (yokai: Yokai) => void;
}

function compare(a: Yokai, b: Yokai, key: SortKey): number {
  switch (key) {
    case "stage":
      return stageIndex(b.stage) - stageIndex(a.stage); // tatarigami first
    case "species":
      return speciesOf(a).romaji.localeCompare(speciesOf(b).romaji);
    case "location":
      return locationOf(a).localeCompare(locationOf(b));
    case "age":
      return b.ageDays - a.ageDays;
    case "score":
      return b.score - a.score;
    case "text":
      return a.text.localeCompare(b.text);
  }
}

const COLUMNS: { key: SortKey; label: string }[] = [
  { key: "stage", label: "Stage" },
  { key: "species", label: "Species" },
  { key: "location", label: "Location" },
  { key: "age", label: "Age" },
  { key: "score", label: "Score" },
  { key: "text", label: "Text" },
];

export function YokaiList({
  report,
  roomFilter,
  onClearRoomFilter,
  onSelectYokai,
}: YokaiListProps) {
  const [sortKey, setSortKey] = useState<SortKey>("score");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const filtered = useMemo(
    () =>
      roomFilter === null
        ? report.yokai
        : report.yokai.filter((y) => roomContains(roomFilter, y.room)),
    [report.yokai, roomFilter],
  );

  const sorted = useMemo(() => {
    const arr = [...filtered];
    arr.sort((a, b) => {
      const c = compare(a, b, sortKey);
      return sortDir === "asc" ? -c : c;
    });
    return arr;
  }, [filtered, sortKey, sortDir]);

  const summonedIds = useMemo(
    () => new Set(report.diff?.summonedIds ?? []),
    [report.diff],
  );

  const toggleSort = (key: SortKey) => {
    if (key === sortKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      {roomFilter !== null && (
        <div className="mb-2 flex items-center gap-2 font-body text-sm">
          <span className="text-washi/70">Room:</span>
          <button
            type="button"
            onClick={onClearRoomFilter}
            className="inline-flex items-center gap-1 rounded-full border border-lantern/50 bg-night-2 px-3 py-1 text-lantern hover:bg-night-2/60"
            aria-label={`Clear room filter ${roomLabel(roomFilter)}`}
          >
            {roomLabel(roomFilter)}
            <span aria-hidden="true"> ✕</span>
          </button>
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-auto rounded-md border border-night-2">
        <table className="w-full border-collapse font-body text-sm">
          <thead className="sticky top-0 z-10 bg-night-2">
            <tr>
              {COLUMNS.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  aria-sort={
                    sortKey === col.key
                      ? sortDir === "asc"
                        ? "ascending"
                        : "descending"
                      : undefined
                  }
                  className="px-3 py-2 text-left font-medium text-washi/80"
                >
                  <button
                    type="button"
                    onClick={() => toggleSort(col.key)}
                    className="inline-flex items-center gap-1 hover:text-lantern"
                  >
                    {col.label}
                    <span aria-hidden="true" className="text-xs">
                      {sortKey === col.key
                        ? sortDir === "asc"
                          ? "▲"
                          : "▼"
                        : ""}
                    </span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((y) => {
              const sp = speciesOf(y);
              const st = stageOf(y);
              return (
                <tr
                  key={y.id}
                  onClick={() => onSelectYokai(y)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectYokai(y);
                    }
                  }}
                  tabIndex={0}
                  role="button"
                  aria-label={`Open scroll for ${st.label} ${sp.romaji} at ${locationOf(y)}`}
                  className="cursor-pointer border-t border-night-2 hover:bg-night-2/50 focus-visible:bg-night-2/60"
                >
                  <td className="px-3 py-2 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5">
                      <YokaiSprite yokai={y} size={18} />
                      <span>
                        {st.kanji} {st.label}
                      </span>
                    </span>
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    {sp.romaji} <span className="text-washi/60">{sp.kanji}</span>
                    <span className="block text-xs text-washi/50">
                      {KIND_LABELS[y.kind]}
                    </span>
                  </td>
                  <td className="px-3 py-2 font-mono text-xs">
                    {locationOf(y)}
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    {y.ageDays}d
                  </td>
                  <td className="px-3 py-2">{y.score}</td>
                  <td className="px-3 py-2 max-w-xs truncate">
                    {summonedIds.has(y.id) && (
                      <span className="mr-1 rounded-sm bg-shu px-1 py-0.5 text-[10px] text-night align-middle">
                        New
                      </span>
                    )}
                    {y.text}
                  </td>
                </tr>
              );
            })}
            {sorted.length === 0 && (
              <tr>
                <td
                  colSpan={COLUMNS.length}
                  className="px-3 py-8 text-center text-washi/60"
                >
                  No yokai in this room. Peaceful.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-2 font-body text-xs text-washi/50">
        {sorted.length} yokai{roomFilter !== null ? " in this room" : ""}
        {report.truncated
          ? ` (report truncated to the top ${report.yokai.length})`
          : ""}
      </p>
    </div>
  );
}
