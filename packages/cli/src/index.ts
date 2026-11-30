// @tsukumogami/cli entry point
// (commands implemented in subsequent tasks)
import { program } from "commander";

program
  .name("tsukumogami")
  .description("Turn neglected technical debt into yokai")
  .version("0.1.0");

program.parse(process.argv);
