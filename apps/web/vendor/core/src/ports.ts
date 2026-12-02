// Port interfaces for I/O adapters.
// All I/O happens behind these ports; domain logic is kept pure.

export interface RepoInfo {
  name: string;         // "owner/repo" or directory name
  url: string | null;   // normalized https URL
  headSha: string;
  defaultBranch: string | null;
}

export interface Origin {
  commitSha: string;
  authoredAt: string; // ISO 8601
  author?: string;    // omitted when anonymized
}

export interface RepoSource {
  describe(): Promise<RepoInfo>;
  listFiles(): Promise<string[]>;                                // repo-relative POSIX paths
  readFile(path: string): Promise<string | null>;               // null = binary or > 1 MB
  blameLines(
    path: string,
    lines: number[],
  ): Promise<Map<number, Origin | null>>;                       // null = uncommitted
  listBranches?(): Promise<BranchInfo[]>;                       // P1
}

export interface BranchInfo {
  name: string;
  lastCommitAt: string;
  mergedIntoDefault: boolean;
}

export interface PackageTimeline {
  latest: string;                       // dist-tags.latest
  published: Record<string, string>;    // version -> ISO publish time
}

export interface PackageRegistry {
  getTimeline(name: string): Promise<PackageTimeline>; // throws on failure
}

export interface ScanOptions {
  now: Date;
  includeDependencies: boolean;
  anonymize: boolean;
  previous?: unknown;  // raw JSON, validated inside
  config?: unknown;    // raw .tsukumogami.json, validated inside
  maxYokai?: number;   // default 500
}
