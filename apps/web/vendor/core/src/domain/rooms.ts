// Pure room tree construction.
// Requirements: 7.1, 12.1

import type { RoomNode } from "../report/schema.js";

/** Returns the directory of a file path ("" for root). */
export function roomOf(filePath: string): string {
  const idx = filePath.lastIndexOf("/");
  return idx === -1 ? "" : filePath.slice(0, idx);
}

interface YokaiForRoom {
  room: string;
  score: number;
}

/**
 * Builds the room tree from a list of file paths and yokai.
 * Root has path "" and name = repoName.
 * Children are sorted by name.
 */
export function buildRoomTree(
  files: string[],
  yokai: YokaiForRoom[],
  repoName: string,
): RoomNode {
  // Build a map of all rooms that contain files
  const fileCountByRoom = new Map<string, number>();
  for (const file of files) {
    const room = roomOf(file);
    // Increment all ancestor rooms
    const parts = room === "" ? [] : room.split("/");
    for (let i = 0; i <= parts.length; i++) {
      const ancestorRoom = parts.slice(0, i).join("/");
      fileCountByRoom.set(ancestorRoom, (fileCountByRoom.get(ancestorRoom) ?? 0) + 1);
    }
  }

  // Build a map of yokai counts and score sums by room (direct, non-cumulative)
  const yokaiDirectByRoom = new Map<string, { count: number; scoreSum: number }>();
  for (const y of yokai) {
    const existing = yokaiDirectByRoom.get(y.room) ?? { count: 0, scoreSum: 0 };
    yokaiDirectByRoom.set(y.room, {
      count: existing.count + 1,
      scoreSum: existing.scoreSum + y.score,
    });
  }

  // Collect all unique room paths
  const roomPaths = new Set<string>();
  roomPaths.add("");
  for (const file of files) {
    const room = roomOf(file);
    const parts = room === "" ? [] : room.split("/");
    for (let i = 0; i <= parts.length; i++) {
      roomPaths.add(parts.slice(0, i).join("/"));
    }
  }
  for (const y of yokai) {
    if (y.room !== "") {
      const parts = y.room.split("/");
      for (let i = 1; i <= parts.length; i++) {
        roomPaths.add(parts.slice(0, i).join("/"));
      }
      roomPaths.add("");
    }
    roomPaths.add(y.room);
  }

  // Build the tree recursively
  function buildNode(path: string): RoomNode {
    const name = path === "" ? repoName : (path.split("/").pop() ?? path);
    const directFileCount = files.filter((f) => roomOf(f) === path).length;

    // Find direct children (rooms whose parent is this path)
    const childPaths = [...roomPaths].filter((p) => {
      if (p === path) return false;
      const parts = p.split("/");
      const parentParts = path === "" ? [] : path.split("/");
      return (
        parts.length === parentParts.length + 1 &&
        p.startsWith(path === "" ? "" : path + "/")
      );
    });

    const children = childPaths.sort().map(buildNode);

    // Cumulative counts: own + children
    const childYokaiCount = children.reduce((s, c) => s + c.yokaiCount, 0);
    const childScoreSum = children.reduce((s, c) => s + c.scoreSum, 0);
    const childFileCount = children.reduce((s, c) => s + c.fileCount, 0);

    const direct = yokaiDirectByRoom.get(path) ?? { count: 0, scoreSum: 0 };

    return {
      path,
      name,
      fileCount: directFileCount + childFileCount,
      yokaiCount: direct.count + childYokaiCount,
      scoreSum: direct.scoreSum + childScoreSum,
      children,
    };
  }

  return buildNode("");
}
