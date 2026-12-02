// MCP server tests — InMemoryTransport client/server pair over temp git repos.
// Requirements: 9.1, 9.7, 9.9, 9.10

import { describe, it, expect, afterAll } from "vitest";
import { execFile as execFileCb } from "node:child_process";
import { promisify } from "node:util";
import { mkdtemp, writeFile, readFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { rmSync } from "node:fs";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createTsukumogamiServer } from "./server.js";

const execFile = promisify(execFileCb);
const tempDirs: string[] = [];

interface TempRepo {
  dir: string;
  run: (args: string[], env?: Record<string, string>) => Promise<void>;
}

async function makeTempRepo(): Promise<TempRepo> {
  const dir = await mkdtemp(join(tmpdir(), "tsukumogami-mcp-"));
  tempDirs.push(dir);

  async function run(args: string[], env?: Record<string, string>): Promise<void> {
    await execFile("git", args, {
      cwd: dir,
      env: { ...process.env, ...env },
    });
  }

  await run(["init", "-b", "main"]);
  await run(["config", "user.name", "Test User"]);
  await run(["config", "user.email", "test@example.com"]);

  await writeFile(
    join(dir, "old.ts"),
    "// FIXME: old bug\nconst x = 1;\n// TODO: also fix this\n",
  );
  await run(["add", "old.ts"]);
  await run(["commit", "-m", "first"], {
    GIT_AUTHOR_DATE: "2024-01-01T00:00:00Z",
    GIT_COMMITTER_DATE: "2024-01-01T00:00:00Z",
  });

  return { dir, run };
}

afterAll(() => {
  for (const dir of tempDirs) {
    rmSync(dir, { recursive: true, force: true });
  }
});

async function makeClientServer() {
  const server = createTsukumogamiServer("0.1.0-test");
  const client = new Client({ name: "test-client", version: "0.0.1" });
  const [clientT, serverT] = InMemoryTransport.createLinkedPair();
  await Promise.all([client.connect(clientT), server.connect(serverT)]);
  return {
    client,
    close: () => Promise.all([client.close(), server.close()]),
  };
}

interface ToolResultLike {
  content?: { type: string; text?: string }[];
  structuredContent?: Record<string, unknown>;
  isError?: boolean;
}

function textOf(result: unknown): string {
  const r = result as ToolResultLike;
  return (r.content ?? [])
    .map((c) => c.text ?? "")
    .join("\n");
}

describe("tsukumogami MCP server", () => {
  it("lists the four tools", async () => {
    const { client, close } = await makeClientServer();
    const tools = await client.listTools();
    const names = tools.tools.map((t) => t.name).sort();
    expect(names).toEqual([
      "tsukumogami_exorcise",
      "tsukumogami_inspect",
      "tsukumogami_list",
      "tsukumogami_scan",
    ]);
    await close();
  });

  it("scan returns the summary and top yokai", async () => {
    const repo = await makeTempRepo();
    const { client, close } = await makeClientServer();

    const result = await client.callTool({
      name: "tsukumogami_scan",
      arguments: { path: repo.dir },
    });

    const text = textOf(result);
    expect(text).toContain("Curse level:");
    expect(text).toContain("tatarigami");
    const structured = (result as ToolResultLike).structuredContent;
    expect(structured).toBeDefined();
    const top = structured?.["top"] as { id: string }[];
    expect(top.length).toBeGreaterThanOrEqual(2);
    await close();
  });

  it("scan is cached: second call without refresh reuses the report", async () => {
    const repo = await makeTempRepo();
    const { client, close } = await makeClientServer();

    const first = await client.callTool({
      name: "tsukumogami_scan",
      arguments: { path: repo.dir },
    });
    const second = await client.callTool({
      name: "tsukumogami_scan",
      arguments: { path: repo.dir },
    });

    const a = (first as ToolResultLike).structuredContent?.["scannedAt"];
    const b = (second as ToolResultLike).structuredContent?.["scannedAt"];
    expect(a).toBe(b);
    // No diff when nothing changed.
    expect(
      (second as ToolResultLike).structuredContent?.["sinceLastScan"],
    ).toBeNull();
    await close();
  });

  it("list filters by minStage and includes omen", async () => {
    const repo = await makeTempRepo();
    const { client, close } = await makeClientServer();

    const result = await client.callTool({
      name: "tsukumogami_list",
      arguments: { path: repo.dir, minStage: "tatarigami" },
    });

    const structured = (result as ToolResultLike).structuredContent;
    const yokai = structured?.["yokai"] as { stage: string; omen: unknown }[];
    expect(yokai.length).toBeGreaterThan(0);
    for (const y of yokai) {
      expect(y.stage).toBe("tatarigami");
      expect("omen" in y).toBe(true);
    }
    await close();
  });

  it("list returns an error-free empty result for a non-matching room", async () => {
    const repo = await makeTempRepo();
    const { client, close } = await makeClientServer();

    const result = (await client.callTool({
      name: "tsukumogami_list",
      arguments: { path: repo.dir, room: "no/such/dir" },
    })) as ToolResultLike;

    expect(result.isError).not.toBe(true);
    expect((result.structuredContent?.["total"] as number) ?? -1).toBe(0);
    await close();
  });

  it("inspect returns current file content around the marker", async () => {
    const repo = await makeTempRepo();
    const { client, close } = await makeClientServer();

    const scan = await client.callTool({
      name: "tsukumogami_scan",
      arguments: { path: repo.dir },
    });
    const top = (scan as ToolResultLike).structuredContent?.["top"] as {
      id: string;
    }[];
    const id = top[0]!.id;

    const result = (await client.callTool({
      name: "tsukumogami_inspect",
      arguments: { path: repo.dir, id },
    })) as ToolResultLike;

    const text = textOf(result);
    expect(text).toContain("omen");
    expect(text).toContain("lines 1–");
    expect(text).toContain("FIXME");
    expect(result.isError).not.toBe(true);
    await close();
  });

  it("inspect returns a tool error for an unknown id", async () => {
    const repo = await makeTempRepo();
    const { client, close } = await makeClientServer();

    const result = (await client.callTool({
      name: "tsukumogami_inspect",
      arguments: { path: repo.dir, id: "deadbeefdead" },
    })) as ToolResultLike;

    expect(result.isError).toBe(true);
    expect(textOf(result)).toContain("No yokai with id deadbeefdead");
    await close();
  });

  it("exorcise returns the ofuda title and body", async () => {
    const repo = await makeTempRepo();
    const { client, close } = await makeClientServer();

    const scan = await client.callTool({
      name: "tsukumogami_scan",
      arguments: { path: repo.dir },
    });
    const top = (scan as ToolResultLike).structuredContent?.["top"] as {
      id: string;
    }[];

    const result = (await client.callTool({
      name: "tsukumogami_exorcise",
      arguments: { path: repo.dir, id: top[0]!.id },
    })) as ToolResultLike;

    const structured = result.structuredContent;
    expect(structured?.["title"]).toContain("Exorcise");
    expect(structured?.["body"]).toContain("Ritual");
    await close();
  });

  it("reports purification after a marker is removed and rescanned (task 11.4)", async () => {
    const repo = await makeTempRepo();
    const { client, close } = await makeClientServer();

    const scan = await client.callTool({
      name: "tsukumogami_scan",
      arguments: { path: repo.dir },
    });
    const top = (scan as ToolResultLike).structuredContent?.["top"] as {
      id: string;
      text: string;
    }[];
    const victim = top.find((y) => y.text.includes("also fix this"))!;

    // Exorcise: remove the TODO line and commit.
    const content = await readFile(join(repo.dir, "old.ts"), "utf8");
    const fixed = content
      .split("\n")
      .filter((l) => !l.includes("TODO: also fix this"))
      .join("\n");
    await writeFile(join(repo.dir, "old.ts"), fixed);
    await repo.run(["add", "old.ts"]);
    await repo.run(["commit", "-m", "exorcise the todo"]);

    const rescan = await client.callTool({
      name: "tsukumogami_scan",
      arguments: { path: repo.dir, refresh: true },
    });

    const text = textOf(rescan);
    expect(text).toContain("purified");
    expect(text).toContain("1 yokai purified");
    const since = (rescan as ToolResultLike).structuredContent?.[
      "sinceLastScan"
    ] as { purified: { id: string }[]; summonedIds: string[] } | null;
    expect(since?.purified.map((p) => p.id)).toContain(victim.id);
    await close();
  });

  it("rejects invalid arguments without crashing", async () => {
    const { client, close } = await makeClientServer();
    const result = (await client.callTool({
      name: "tsukumogami_list",
      arguments: { path: "/tmp", limit: 500 },
    })) as ToolResultLike;
    expect(result.isError).toBe(true);
    // Server is still alive.
    const tools = await client.listTools();
    expect(tools.tools.length).toBe(4);
    await close();
  });
});
