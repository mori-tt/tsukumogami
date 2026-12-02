"use client";

/**
 * /report — renders the report the visitor uploaded through FileDrop.
 * Read from sessionStorage; nothing was ever sent to a server.
 * Task 17.3 — Requirements: 11.3, 11.4
 */

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { HauntingReportSchema } from "@tsukumogami/core";
import type { HauntingReport } from "@tsukumogami/core";
import { ReportView } from "@/components/report/ReportView";
import { REPORT_STORAGE_KEY } from "@/components/upload/FileDrop";

function ReportInner() {
  const [state, setState] = useState<
    { status: "loading" } | { status: "empty" } | { status: "ok"; report: HauntingReport }
  >({ status: "loading" });

  useEffect(() => {
    queueMicrotask(() => {
      const raw = sessionStorage.getItem(REPORT_STORAGE_KEY);
      if (!raw) {
        setState({ status: "empty" });
        return;
      }
      try {
        const parsed = HauntingReportSchema.safeParse(JSON.parse(raw));
        if (parsed.success) {
          setState({ status: "ok", report: parsed.data });
        } else {
          setState({ status: "empty" });
        }
      } catch {
        setState({ status: "empty" });
      }
    });
  }, []);

  if (state.status === "loading") {
    return (
      <p className="p-8 text-center font-body text-washi/60">
        Unrolling the scroll…
      </p>
    );
  }

  if (state.status === "empty") {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
        <p className="font-heading text-2xl text-washi">巻物がありません</p>
        <p className="font-body text-sm text-washi/70">
          No scroll here. Scan a repository and drop the resulting{" "}
          <code className="font-mono text-lantern">haunting.json</code> on the
          landing page.
        </p>
        <Link
          href="/"
          className="rounded-md bg-shu px-4 py-2 font-body text-sm text-washi hover:bg-shu/85"
        >
          Back to the gate
        </Link>
      </div>
    );
  }

  return <ReportView report={state.report} />;
}

export default function ReportPage() {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Suspense
        fallback={
          <p className="p-8 text-center font-body text-washi/60">
            Unrolling the scroll…
          </p>
        }
      >
        <ReportInner />
      </Suspense>
    </div>
  );
}
