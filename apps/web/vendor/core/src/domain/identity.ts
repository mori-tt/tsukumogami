// Stable identity assignment for yokai.
// IDs are derived from content, never from line numbers.

import { hash64Hex } from "./hash.js";
import type { Kind } from "./taxonomy.js";

export interface DebtDraft {
  kind: Kind;
  file: string | null; // repo-relative POSIX path; null for stale-branch
  text: string;        // raw text from marker or dependency/branch name
}

/** Collapses internal whitespace and trims the text. */
export function normalizeText(s: string): string {
  return s.trim().replace(/\s+/g, " ");
}

/**
 * Assigns stable IDs to a list of debt drafts.
 *
 * ID = first 12 hex chars of hash64Hex(kind + "\0" + path + "\0" + normalizedText + "\0" + occurrenceIndex).
 * Occurrence index counts duplicates within the same (kind, file, normalizedText) group.
 * On hash collision, appends "-2", "-3", etc.
 *
 * Requirements: 6.1, 6.2
 */
export function assignIds(drafts: DebtDraft[]): string[] {
  // Count occurrences of each (kind, file, normalizedText) tuple
  const occurrenceCount = new Map<string, number>();

  const result: string[] = [];
  const usedIds = new Set<string>();

  for (const draft of drafts) {
    const path = draft.file ?? "";
    const normalized = normalizeText(draft.text);
    const groupKey = `${draft.kind}\0${path}\0${normalized}`;

    const occurrence = occurrenceCount.get(groupKey) ?? 0;
    occurrenceCount.set(groupKey, occurrence + 1);

    const hashInput = `${draft.kind}\0${path}\0${normalized}\0${occurrence}`;
    const base = hash64Hex(hashInput).slice(0, 12);

    // Handle hash collisions
    let id = base;
    let suffix = 2;
    while (usedIds.has(id)) {
      id = `${base}-${suffix}`;
      suffix++;
    }

    usedIds.add(id);
    result.push(id);
  }

  return result;
}
