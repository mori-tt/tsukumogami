// `tsukumogami mcp` command — starts the MCP server on stdio.
// stdout is reserved for the MCP protocol; logs go to stderr.
// Requirements: 9.1, 9.8

import { readFile } from "node:fs/promises";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createTsukumogamiServer } from "../mcp/server.js";

async function getVersion(): Promise<string> {
  try {
    const pkgPath = new URL("../../package.json", import.meta.url);
    const pkg = JSON.parse(await readFile(pkgPath, "utf8")) as { version: string };
    return pkg.version ?? "0.1.0";
  } catch {
    return "0.1.0";
  }
}

export async function runMcp(): Promise<void> {
  const server = createTsukumogamiServer(await getVersion());
  await server.connect(new StdioServerTransport());
  console.error("tsukumogami MCP server running on stdio");
}
