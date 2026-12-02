"use client";

/**
 * Room — one chamber of the mansion: name, file/yokai counts, sprites inside.
 * Darkness encodes summed score; the whole room is a button that zooms in.
 * Task 16.2 — Requirements: 12.1, 12.2
 */

import { useMemo } from "react";
import type { RoomNode, Yokai } from "@tsukumogami/core";
import { spritePosition } from "@/lib/placement";
import { YokaiSprite } from "@/components/yokai/YokaiSprite";

const LABEL_H = 20;
const MAX_SPRITES = 12;
const SPRITE_SIZE = 32;

export interface RoomDatum {
  node: RoomNode;
  /** Aggregates including pruned descendants (for labels + darkness). */
  totalFileCount: number;
  totalYokaiCount: number;
  totalScoreSum: number;
  /** Direct-member yokai to draw (ranked order from the report). */
  members: Yokai[];
}

interface RoomProps {
  datum: RoomDatum;
  x: number;
  y: number;
  w: number;
  h: number;
  /** 0..1 danger for darkness + border thickness. */
  danger: number;
  summonedIds: ReadonlySet<string>;
  onEnter: (path: string) => void;
  onFilter: (path: string) => void;
  onSelectYokai: (yokai: Yokai) => void;
}

/** night-2 → near-black, darker = more dangerous. */
function roomFill(danger: number): string {
  const lerp = (a: number, b: number) => Math.round(a + (b - a) * danger);
  return `rgb(${lerp(0x14, 0x04)}, ${lerp(0x1a, 0x05)}, ${lerp(0x3a, 0x14)})`;
}

export function Room({
  datum,
  x,
  y,
  w,
  h,
  danger,
  summonedIds,
  onEnter,
  onFilter,
  onSelectYokai,
}: RoomProps) {
  const { node, members, totalFileCount, totalYokaiCount } = datum;

  const sprites = useMemo(() => {
    if (w < 56 || h - LABEL_H < 48) return [];
    const rect = { x: 0, y: LABEL_H, w, h: h - LABEL_H };
    return members.slice(0, MAX_SPRITES).map((yokai, i) => ({
      yokai,
      pos: spritePosition(yokai.id, i, rect, SPRITE_SIZE),
    }));
  }, [members, w, h]);

  const overflow = members.length - sprites.length;
  const name = node.name === "" ? "(root)" : node.name;

  return (
    <button
      type="button"
      onClick={() => onEnter(node.path)}
      aria-label={`Room ${name}: ${totalYokaiCount} yokai in ${totalFileCount} files. Press Enter to enter this room.`}
      className="absolute text-left overflow-hidden rounded-sm border-solid focus-visible:z-10"
      style={{
        left: x,
        top: y,
        width: Math.max(0, w),
        height: Math.max(0, h),
        backgroundColor: roomFill(danger),
        borderColor: "#d9411e",
        borderWidth: 1 + danger * 3,
      }}
    >
      {/* Room label strip */}
      <span
        className="absolute left-0 right-0 top-0 flex items-baseline gap-1.5 truncate px-1.5 font-body text-washi/90"
        style={{ height: LABEL_H, fontSize: 11, lineHeight: `${LABEL_H}px` }}
      >
        <span className="truncate font-medium">{name}</span>
        <span className="shrink-0 text-washi/50" style={{ fontSize: 10 }}>
          {totalYokaiCount} yokai · {totalFileCount} files
        </span>
      </span>

      {/* Sprites */}
      {sprites.map(({ yokai, pos }) => (
        <span
          key={yokai.id}
          className="absolute"
          style={{ left: pos.x, top: pos.y }}
          onClick={(e) => e.stopPropagation()}
        >
          <span className="relative block">
            <YokaiSprite
              yokai={yokai}
              size={SPRITE_SIZE}
              onSelect={onSelectYokai}
            />
            {summonedIds.has(yokai.id) && (
              <span
                className="absolute -top-1 -right-2 rounded-sm bg-shu px-0.5 font-body text-night"
                style={{ fontSize: 8, lineHeight: "12px" }}
                aria-hidden="true"
              >
                New
              </span>
            )}
          </span>
        </span>
      ))}

      {/* +N badge: opens the list view filtered to this room */}
      {overflow > 0 && (
        <span
          role="button"
          tabIndex={0}
          onClick={(e) => {
            e.stopPropagation();
            onFilter(node.path);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              e.stopPropagation();
              onFilter(node.path);
            }
          }}
          aria-label={`${overflow} more yokai in ${name}. Show them in the list.`}
          className="absolute bottom-1 right-1 rounded bg-night px-1.5 py-0.5 font-body text-xs text-lantern border border-lantern/40 hover:bg-night-2"
        >
          +{overflow}
        </span>
      )}
    </button>
  );
}
