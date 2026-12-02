// npm registry adapter implementing the core PackageRegistry port.
// Requirements: 3.5 — 10s timeout, registry failures throw so the scanner
// can warn + skip; in-memory cache dedupes repeated lookups within a run.

import type { PackageRegistry, PackageTimeline } from "@tsukumogami/core";

const REGISTRY_BASE = "https://registry.npmjs.org";
const TIMEOUT_MS = 10_000;

interface RegistryDoc {
  "dist-tags"?: { latest?: string };
  time?: Record<string, string>;
}

type FetchLike = (
  url: string,
  init?: { signal?: AbortSignal },
) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

export class NpmRegistry implements PackageRegistry {
  private readonly cache = new Map<string, Promise<PackageTimeline>>();

  constructor(
    private readonly fetchFn: FetchLike = (url, init) =>
      fetch(url, init) as Promise<{
        ok: boolean;
        status: number;
        json(): Promise<unknown>;
      }>,
  ) {}

  async getTimeline(name: string): Promise<PackageTimeline> {
    const cached = this.cache.get(name);
    if (cached) return cached;
    const promise = this.fetchTimeline(name);
    // Cache failures too: a package that 404s will 404 again, and caching the
    // rejected promise keeps the dedupe honest for concurrent callers.
    this.cache.set(name, promise);
    promise.catch(() => {
      /* prevent unhandled rejection between set() and await */
    });
    return promise;
  }

  private async fetchTimeline(name: string): Promise<PackageTimeline> {
    // Scoped names encode as @scope%2fname.
    const url = `${REGISTRY_BASE}/${name.replace("/", "%2f")}`;
    let res: { ok: boolean; status: number; json(): Promise<unknown> };
    try {
      res = await this.fetchFn(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    } catch (err) {
      throw new Error(
        `${err instanceof Error ? err.message : String(err)}`,
      );
    }
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const doc = (await res.json()) as RegistryDoc;
    const latest = doc["dist-tags"]?.latest;
    if (typeof latest !== "string") {
      throw new Error(`no dist-tags.latest for ${name}`);
    }
    const published: Record<string, string> = {};
    for (const [v, t] of Object.entries(doc.time ?? {})) {
      // npm time map includes created/modified keys that are not versions.
      if (v === "created" || v === "modified") continue;
      published[v] = t;
    }
    return { latest, published };
  }
}
