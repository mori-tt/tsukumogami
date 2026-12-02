"use client";

/**
 * FileDrop — accepts a haunting.json (picker or drag-and-drop), validates it
 * against HauntingReportSchema, stores it in sessionStorage, and navigates to
 * /report. The report never leaves the browser.
 * Task 17.1 / 17.5 — Requirements: 11.3, 11.4
 */

import { useCallback, useRef, useState, type DragEvent } from "react";
import { useRouter } from "next/navigation";
import { HauntingReportSchema } from "@tsukumogami/core";

export const REPORT_STORAGE_KEY = "tsukumogami:report";

/** Exported for tests: validates raw text → stores → returns error or null. */
export function parseReportText(
  raw: string,
): { ok: true } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: "This scroll is unreadable: not valid JSON." };
  }
  const result = HauntingReportSchema.safeParse(parsed);
  if (!result.success) {
    const issue = result.error.issues[0];
    const where = issue ? issue.path.join(".") : "";
    const msg = issue ? issue.message : "unknown error";
    return {
      ok: false,
      error: `This scroll is unreadable: ${where ? `${where}: ` : ""}${msg}`,
    };
  }
  return { ok: true };
}

export function FileDrop() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const acceptText = useCallback(
    (raw: string) => {
      const r = parseReportText(raw);
      if (!r.ok) {
        setError(r.error);
        return;
      }
      setError(null);
      sessionStorage.setItem(REPORT_STORAGE_KEY, raw);
      router.push("/report");
    },
    [router],
  );

  const acceptFile = useCallback(
    async (file: File | undefined) => {
      if (!file) return;
      // FileReader: works everywhere, including jsdom where Blob.text() is absent.
      const raw = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsText(file);
      });
      acceptText(raw);
    },
    [acceptText],
  );

  const onDrop = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setDragging(false);
      void acceptFile(e.dataTransfer.files?.[0]);
    },
    [acceptFile],
  );

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        aria-label="Drop a haunting.json report here, or press Enter to choose a file"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-6 py-8 text-center transition-colors cursor-pointer ${
          dragging
            ? "border-lantern bg-lantern/10"
            : "border-washi/30 hover:border-lantern/60"
        }`}
      >
        <svg
          width="36"
          height="36"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
          className="text-lantern"
        >
          <rect x="4" y="6" width="16" height="12" rx="2" />
          <line x1="4" y1="10" x2="20" y2="10" />
          <circle cx="8" cy="6" r="1.5" fill="currentColor" />
          <circle cx="16" cy="6" r="1.5" fill="currentColor" />
        </svg>
        <p className="font-body text-sm text-washi/85">
          Drop your <code className="font-mono text-lantern">haunting.json</code>{" "}
          here, or click to choose
        </p>
        <p className="font-body text-xs text-washi/50">
          Your report never leaves your browser.
        </p>
        <input
          ref={inputRef}
          type="file"
          accept=".json,application/json"
          className="sr-only"
          aria-hidden="true"
          tabIndex={-1}
          onChange={(e) => void acceptFile(e.target.files?.[0])}
        />
      </div>
      {error && (
        <p role="alert" className="mt-2 font-body text-sm text-shu-bright">
          {error}
        </p>
      )}
    </div>
  );
}
