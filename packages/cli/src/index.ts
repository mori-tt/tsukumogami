// @tsukumogami/cli entry point

import { program, Option } from "commander";
import { runScan } from "./commands/scan.js";
import { runMcp } from "./commands/mcp.js";

program
  .name("tsukumogami")
  .description("Turn neglected technical debt into yokai")
  .version("0.1.0");

program
  .command("scan [path]")
  .description("Scan a git repository and generate haunting.json")
  .option("-o, --out <file>", "output file path", "haunting.json")
  .option("--previous <file>", "embed diff vs. an earlier report")
  .option("--no-deps", "skip npm registry lookups")
  .option("--anonymize", "omit author names from the report")
  .option("--format <text|json>", "output format", "text")
  .option("--fail-on <stage>", "exit 3 if any yokai at or above this stage (wisp|yokai|oyokai|tatarigami)")
  .addOption(
    new Option(
      "--now <iso>",
      "override the reference time for age computation (demo data generation only)",
    ).hideHelp(),
  )
  .action(async (path: string | undefined, opts: Record<string, unknown>) => {
    try {
      await runScan({
        path,
        out: (opts["out"] as string) ?? "haunting.json",
        previous: opts["previous"] as string | undefined,
        noDeps: !(opts["deps"] as boolean ?? true),
        anonymize: (opts["anonymize"] as boolean) ?? false,
        format: (opts["format"] as "text" | "json") ?? "text",
        failOn: opts["failOn"] as string | undefined,
        now: opts["now"] as string | undefined,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`Error: ${msg}`);
      process.exit(1);
    }
  });

program
  .command("mcp")
  .description("Start the MCP server on stdio")
  .action(async () => {
    try {
      await runMcp();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`Error: ${msg}`);
      process.exit(1);
    }
  });

program.parse(process.argv);
