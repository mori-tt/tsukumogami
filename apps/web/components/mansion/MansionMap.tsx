"use client";

/**
 * MansionMap — the haunted mansion: a squarified d3 treemap of rooms.
 * Room darkness = summed score (darker = more dangerous).
 * Click a room to zoom in (motion layout feel; instant in calm mode).
 * Shows the current room's children and grandchildren (depth 2).
 * Task 16.2 — Requirements: 12.1, 12.2, 12.3
 */

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { hierarchy, treemap, treemapSquarify } from "d3-hierarchy";
import { motion } from "motion/react";
import type { HauntingReport, RoomNode, Yokai } from "@tsukumogami/core";
import { Room, type RoomDatum } from "./Room";
import { Breadcrumbs } from "./Breadcrumbs";
import { LanternGlow } from "./LanternGlow";
import { useCalmMode } from "@/components/ui/CalmModeProvider";

const DEPTH = 2;

interface MansionMapProps {
  report: HauntingReport;
  roomPath: string;
  onNavigate: (roomPath: string) => void;
  onFilterRoom: (roomPath: string) => void;
  onSelectYokai: (yokai: Yokai) => void;
}

/** Find the RoomNode at `path` within the report's room tree. */
function findRoom(root: RoomNode, path: string): RoomNode {
  if (path === "") return root;
  const parts = path.split("/");
  let node = root;
  for (const part of parts) {
    const next = node.children.find((c) => c.name === part);
    if (!next) return root;
    node = next;
  }
  return node;
}

interface TreemapDatum {
  node: RoomNode;
  children?: TreemapDatum[];
}

/** Prune the subtree at `node` to `depth` levels (d3 needs leaf values). */
function prune(node: RoomNode, depth: number): TreemapDatum {
  if (depth === 0 || node.children.length === 0) {
    return { node };
  }
  return {
    node,
    children: node.children.map((c) => prune(c, depth - 1)),
  };
}

export function MansionMap({
  report,
  roomPath,
  onNavigate,
  onFilterRoom,
  onSelectYokai,
}: MansionMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const { calm, mounted } = useCalmMode();

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ w: width, h: height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Direct members per room path (report order = ranked).
  const membersByRoom = useMemo(() => {
    const m = new Map<string, Yokai[]>();
    for (const y of report.yokai) {
      const arr = m.get(y.room);
      if (arr) arr.push(y);
      else m.set(y.room, [y]);
    }
    return m;
  }, [report.yokai]);

  const summonedIds = useMemo(
    () => new Set(report.diff?.summonedIds ?? []),
    [report.diff],
  );

  const layout = useMemo(() => {
    if (!size || size.w < 10 || size.h < 10) return null;
    const current = findRoom(report.rooms, roomPath);
    const pruned = prune(current, DEPTH);
    const root = hierarchy(pruned, (d) => d.children)
      // Only leaves (pruned nodes) carry weight: fileCount is cumulative, so
      // letting internal nodes contribute would reserve dead space for them.
      .sum((d) => (d.children?.length ? 0 : Math.max(d.node.fileCount, 1)))
      .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));

    const laidOut = treemap<TreemapDatum>()
      .tile(treemapSquarify)
      .size([size.w, size.h])
      .paddingInner(6)
      .paddingOuter(2)
      // paddingOuter() also resets paddingTop, so set the label band last.
      .paddingTop((d) => (d.depth === 0 ? 0 : 28))(root);

    // Danger scale: scoreSum relative to the worst visible room.
    // A leaf room (no children) renders as itself filling the map.
    const nodes = laidOut.children?.length
      ? laidOut.descendants().filter((d) => d.depth > 0)
      : [laidOut];
    const maxScore = Math.max(1, ...nodes.map((d) => d.data.node.scoreSum));

    return nodes.map((d) => ({
      datum: {
        node: d.data.node,
        totalFileCount: d.data.node.fileCount,
        totalYokaiCount: d.data.node.yokaiCount,
        totalScoreSum: d.data.node.scoreSum,
        members: membersByRoom.get(d.data.node.path) ?? [],
      } satisfies RoomDatum,
      x: d.x0,
      y: d.y0,
      w: d.x1 - d.x0,
      h: d.y1 - d.y0,
      // Inner nodes (with children) render as lighter frames.
      hasChildren: (d.children?.length ?? 0) > 0,
      depth: d.depth,
      danger: d.data.node.scoreSum / maxScore,
    }));
  }, [report.rooms, roomPath, size, membersByRoom]);

  const rooms = layout?.map((r) =>
    r.hasChildren && r.depth < DEPTH ? (
      // Inner room: label band only; children sit inside it.
      <button
        key={r.datum.node.path}
        type="button"
        onClick={() => onNavigate(r.datum.node.path)}
        aria-label={`Room ${r.datum.node.name}: ${r.datum.totalYokaiCount} yokai. Enter this floor.`}
        className="absolute text-left"
        style={{
          left: r.x,
          top: r.y,
          width: r.w,
          height: 26,
        }}
      >
        <span className="font-body text-xs text-washi/85 px-1.5 truncate block leading-[26px]">
          <span className="font-medium">{r.datum.node.name}</span>
          <span className="text-washi/50">
            {" "}
            · {r.datum.totalYokaiCount} yokai
          </span>
        </span>
      </button>
    ) : (
      <Room
        key={r.datum.node.path}
        datum={r.datum}
        x={r.x}
        y={r.y}
        w={r.w}
        h={r.h}
        danger={r.danger}
        summonedIds={summonedIds}
        onEnter={onNavigate}
        onFilter={onFilterRoom}
        onSelectYokai={onSelectYokai}
      />
    ),
  );

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <Breadcrumbs roomPath={roomPath} onNavigate={onNavigate} />
      <div
        ref={containerRef}
        className="relative min-h-[320px] flex-1 rounded-md border border-night-2 bg-night overflow-hidden"
      >
        {rooms &&
          (mounted && !calm ? (
            <motion.div
              key={roomPath}
              className="absolute inset-0"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
            >
              {rooms}
            </motion.div>
          ) : (
            <div key={roomPath} className="absolute inset-0">
              {rooms}
            </div>
          ))}
        <LanternGlow />
      </div>
    </div>
  );
}
