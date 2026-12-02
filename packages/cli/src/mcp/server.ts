// MCP server factory — registers the four tsukumogami tools.
// Requirement: 9.1

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { ReportCache } from "./cache.js";
import { registerTools } from "./tools.js";

export function createTsukumogamiServer(version: string): McpServer {
  const server = new McpServer(
    { name: "tsukumogami", version },
    {
      instructions:
        "Tsukumogami finds neglected technical debt (TODO/FIXME/HACK/XXX comments " +
        "and outdated dependencies) in a git repository and shows each item as a " +
        "yokai that evolves the longer it is ignored. " +
        "Workflow: tsukumogami_scan to see the worst offenders, " +
        "tsukumogami_list to filter by stage/kind/room, " +
        "tsukumogami_inspect for details and current code context, " +
        "tsukumogami_exorcise for the ofuda (a ready-made fix prompt). " +
        "After fixing, run tsukumogami_scan with refresh: true to report purification.",
    },
  );
  registerTools(server, new ReportCache());
  return server;
}
