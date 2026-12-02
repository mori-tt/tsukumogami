"use client";

/**
 * Breadcrumbs — navigate back up the mansion's room hierarchy.
 * Task 16.2 — Requirements: 12.3
 */

import { roomLabel } from "@/lib/report";

interface BreadcrumbsProps {
  /** Current room path, "" = mansion root. */
  roomPath: string;
  onNavigate: (roomPath: string) => void;
}

export function Breadcrumbs({ roomPath, onNavigate }: BreadcrumbsProps) {
  const parts = roomPath === "" ? [] : roomPath.split("/");
  const crumbs: { label: string; path: string }[] = [
    { label: "Mansion", path: "" },
    ...parts.map((name, i) => ({
      label: name,
      path: parts.slice(0, i + 1).join("/"),
    })),
  ];

  return (
    <nav aria-label="Mansion rooms" className="font-body text-sm">
      <ol className="flex flex-wrap items-center gap-1">
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1;
          return (
            <li key={c.path || "root"} className="flex items-center gap-1">
              {i > 0 && (
                <span aria-hidden="true" className="text-washi/40">
                  /
                </span>
              )}
              {last ? (
                <span aria-current="location" className="text-lantern">
                  {i === 0 ? c.label : c.label}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate(c.path)}
                  className="text-washi/70 hover:text-lantern underline-offset-2 hover:underline"
                >
                  {c.label}
                </button>
              )}
            </li>
          );
        })}
      </ol>
      <span className="sr-only">Current room: {roomLabel(roomPath)}</span>
    </nav>
  );
}
