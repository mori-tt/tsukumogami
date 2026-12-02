"use client";

/**
 * ReportView — the whole report experience: curse gauge + stage counts on top,
 * mansion / list views, purification banner, and the yokai scroll dialog.
 * Owns view state, room navigation, list filter, and the selected yokai
 * (mirrored to ?yokai=<id> so a scroll view can be shared by URL).
 * Task 16 — Requirements: 12.1–12.6, 13.x, 14.1
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { HauntingReportSchema } from "@tsukumogami/core";
import type { HauntingReport, Yokai } from "@tsukumogami/core";
import { CandleGauge } from "./CandleGauge";
import { StageCounts } from "./StageCounts";
import { YokaiScroll } from "./YokaiScroll";
import { YokaiList } from "./YokaiList";
import { PurificationBanner } from "./PurificationBanner";
import { MansionMap } from "@/components/mansion/MansionMap";
import { roomLabel } from "@/lib/report";

type View = "mansion" | "list";

interface ReportViewProps {
  report: HauntingReport;
}

export function ReportView({ report }: ReportViewProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [valid] = useState(() => HauntingReportSchema.safeParse(report));
  const [view, setView] = useState<View>("mansion");
  const [roomPath, setRoomPath] = useState("");
  const [roomFilter, setRoomFilter] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(
    () => searchParams.get("yokai"),
  );

  // Narrow screens start on the list view (web-design steering).
  useEffect(() => {
    queueMicrotask(() => {
      if (window.innerWidth < 640) setView("list");
    });
  }, []);

  const yokaiById = useMemo(() => {
    const m = new Map<string, Yokai>();
    for (const y of report.yokai) m.set(y.id, y);
    return m;
  }, [report.yokai]);

  const selected = selectedId ? (yokaiById.get(selectedId) ?? null) : null;

  const selectYokai = useCallback(
    (yokai: Yokai | null) => {
      setSelectedId(yokai?.id ?? null);
      const params = new URLSearchParams(searchParams.toString());
      if (yokai) params.set("yokai", yokai.id);
      else params.delete("yokai");
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const filterRoom = useCallback((path: string) => {
    setRoomFilter(path);
    setView("list");
  }, []);

  if (!valid.success) {
    return (
      <div className="mx-auto max-w-xl p-8 text-center">
        <p className="font-heading text-xl text-shu-bright">
          This scroll is unreadable.
        </p>
        <p className="mt-2 font-body text-sm text-washi/70">
          The report failed schema validation:{" "}
          {valid.error.issues[0]
            ? `${valid.error.issues[0].path.join(".")}: ${valid.error.issues[0].message}`
            : "unknown error"}
        </p>
      </div>
    );
  }

  const tabs: { id: View; label: string }[] = [
    { id: "mansion", label: "Mansion" },
    { id: "list", label: "List" },
  ];

  return (
    <div className="flex h-full min-h-0 flex-col gap-4 p-4">
      {/* Top strip: gauge + stage counts */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <CandleGauge
          hauntIndex={report.summary.hauntIndex}
          curseLevel={report.summary.curseLevel}
          previousHauntIndex={report.diff?.previousHauntIndex}
        />
        <StageCounts report={report} />
      </div>

      <PurificationBanner report={report} />

      {/* View switch */}
      <div
        role="tablist"
        aria-label="Report view"
        className="flex gap-1 border-b border-night-2"
      >
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={view === t.id}
            onClick={() => setView(t.id)}
            className={`-mb-px border-b-2 px-4 py-2 font-body text-sm ${
              view === t.id
                ? "border-lantern text-lantern"
                : "border-transparent text-washi/60 hover:text-washi"
            }`}
          >
            {t.label}
          </button>
        ))}
        {view === "list" && roomFilter !== null && (
          <span className="ml-auto self-center font-body text-xs text-washi/50">
            filtered to {roomLabel(roomFilter)}
          </span>
        )}
      </div>

      {/* Main view */}
      <div className="min-h-0 flex-1">
        {view === "mansion" ? (
          <MansionMap
            report={report}
            roomPath={roomPath}
            onNavigate={setRoomPath}
            onFilterRoom={filterRoom}
            onSelectYokai={(y) => selectYokai(y)}
          />
        ) : (
          <YokaiList
            report={report}
            roomFilter={roomFilter}
            onClearRoomFilter={() => setRoomFilter(null)}
            onSelectYokai={(y) => selectYokai(y)}
          />
        )}
      </div>

      {/* Scroll dialog */}
      {selected && (
        <YokaiScroll
          report={report}
          yokai={selected}
          onClose={() => selectYokai(null)}
        />
      )}
    </div>
  );
}
