import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { Metadata } from "next";
import { HauntingReportSchema } from "@tsukumogami/core";
import type { HauntingReport } from "@tsukumogami/core";
import { ReportView } from "@/components/report/ReportView";

interface DemoIndexEntry {
  owner: string;
  repo: string;
  curseLevel: string;
  hauntIndex: number;
  total: number;
  scannedAt: string;
}

async function loadIndex(): Promise<DemoIndexEntry[]> {
  try {
    const raw = await readFile(
      join(process.cwd(), "public/demo/index.json"),
      "utf8",
    );
    return JSON.parse(raw) as DemoIndexEntry[];
  } catch {
    return [];
  }
}

async function loadReport(
  owner: string,
  repo: string,
): Promise<HauntingReport | null> {
  try {
    const raw = await readFile(
      join(process.cwd(), `public/demo/${owner}__${repo}.json`),
      "utf8",
    );
    const parsed = HauntingReportSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function generateStaticParams() {
  const index = await loadIndex();
  return index.map((d) => ({ owner: d.owner, repo: d.repo }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ owner: string; repo: string }>;
}): Promise<Metadata> {
  const { owner, repo } = await params;
  return {
    title: `${owner}/${repo} — a haunted house · Tsukumogami`,
    description: `The yokai haunting ${owner}/${repo}: neglected TODOs, FIXMEs, and outdated dependencies shown as spirits.`,
  };
}

export default async function RepoPage({
  params,
}: {
  params: Promise<{ owner: string; repo: string }>;
}) {
  const { owner, repo } = await params;
  const index = await loadIndex();
  const known = index.some((d) => d.owner === owner && d.repo === repo);
  const report = known ? await loadReport(owner, repo) : null;
  if (!report) notFound();

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Suspense
        fallback={
          <p className="p-8 text-center font-body text-washi/60">
            Unrolling the scroll…
          </p>
        }
      >
        <ReportView report={report} />
      </Suspense>
    </div>
  );
}
