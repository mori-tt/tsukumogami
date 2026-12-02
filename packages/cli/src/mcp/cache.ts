// Scan cache for the MCP server.
// Keeps the latest report per repository, keyed by head SHA + a hash of the
// working-tree status, so unchanged repos are not rescanned.
// Requirements: 9.6, 9.9

import { hash64Hex, scanRepository, diffReports } from "@tsukumogami/core";
import type { DiffResult, HauntingReport, Yokai } from "@tsukumogami/core";
import { LocalGitSource } from "../adapters/local-git.js";
import { NpmRegistry } from "../adapters/npm-registry.js";

export interface ScanOutcome {
  source: LocalGitSource;
  report: HauntingReport;
  /** Present when this scan replaced a cached report whose key differed. */
  sinceLastScan: DiffResult<Yokai> | null;
}

export class ReportCache {
  private readonly entries = new Map<
    string,
    { key: string; report: HauntingReport }
  >();
  private readonly registry = new NpmRegistry();

  /**
   * Returns the cached report, or scans when the cache is empty, the repo key
   * changed, or `refresh` is set. When a stored report is replaced by a scan
   * under a different key, the outcome carries the purification diff.
   */
  async scan(options: {
    path?: string;
    includeDependencies?: boolean;
    refresh?: boolean;
  }): Promise<ScanOutcome> {
    const source = await LocalGitSource.create(options.path ?? process.cwd());
    const info = await source.describe();
    const status = await source.statusPorcelain();
    const key = `${info.headSha}:${hash64Hex(status)}`;

    const cached = this.entries.get(source.root);
    if (cached && cached.key === key && !options.refresh) {
      return { source, report: cached.report, sinceLastScan: null };
    }

    const includeDependencies = options.includeDependencies ?? true;
    const report = await scanRepository(
      source,
      includeDependencies ? this.registry : null,
      {
        now: new Date(),
        includeDependencies,
        anonymize: false,
      },
    );

    const sinceLastScan =
      cached && cached.key !== key
        ? diffReports(
            {
              yokai: cached.report.yokai,
              scannedAt: cached.report.scannedAt,
              hauntIndex: cached.report.summary.hauntIndex,
            },
            report.yokai,
          )
        : null;

    this.entries.set(source.root, { key, report });
    return { source, report, sinceLastScan };
  }

  /**
   * Like {@link scan} but never forces a refresh — used by list/inspect/
   * exorcise, which scan lazily when the repository is unknown.
   */
  async current(options: {
    path?: string;
    includeDependencies?: boolean;
  }): Promise<ScanOutcome> {
    return this.scan({ ...options, refresh: false });
  }
}
