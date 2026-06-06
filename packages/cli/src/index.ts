#!/usr/bin/env node

import { Command } from "commander";
import { initCommand } from "./commands/init";
import { scanCommand } from "./commands/scan";
import { updateCommand } from "./commands/update";
import { watchCommand } from "./commands/watch";
import { doctorCommand } from "./commands/doctor";
import { statusCommand } from "./commands/status";
import { contextCommand } from "./commands/context";

export function createCLI(): Command {
  const program = new Command();

  program
    .name("project-brain")
    .description("Repository intelligence platform")
    .version("0.1.0");

  program
    .command("init")
    .description("Initialize Project Brain in the current directory")
    .option("-f, --force", "Force initialization even if already set up")
    .action(async (options) => {
      await initCommand(options);
    });

  program
    .command("scan")
    .description("Run a full project scan")
    .option("-o, --output <path>", "Output path for scan results")
    .action(async (options) => {
      await scanCommand(options);
    });

  program
    .command("update")
    .description("Update knowledge graph with latest changes")
    .action(async () => {
      await updateCommand();
    });

  program
    .command("watch")
    .description("Watch filesystem for changes")
    .action(async () => {
      await watchCommand();
    });

  program
    .command("doctor")
    .description("Check installation health")
    .action(async () => {
      await doctorCommand();
    });

  program
    .command("status")
    .description("Show scan status and statistics")
    .action(async () => {
      await statusCommand();
    });

  program
    .command("context <query>")
    .description("Build context for a query")
    .option("-f, --format <format>", "Output format (json|markdown)", "json")
    .option("-s, --scope <scope>", "Scope of context (feature|module|file|repository)", "repository")
    .action(async (query, options) => {
      await contextCommand(query, options);
    });

  return program;
}

export default { createCLI };
