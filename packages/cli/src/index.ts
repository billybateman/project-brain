#!/usr/bin/env node
import { Command } from "commander";
import { initCommand, InitOptions } from "./commands/init";
import { scanCommand, ScanOptions } from "./commands/scan";
import { updateCommand } from "./commands/update";
import { watchCommand } from "./commands/watch";
import { doctorCommand } from "./commands/doctor";
import { statusCommand } from "./commands/status";
import { contextCommand, ContextOptions } from "./commands/context";

const program = new Command();

program
  .name("project-brain")
  .description("Repository intelligence platform for AI coding agents")
  .version("0.1.0");

program
  .command("init")
  .description("Initialize Project Brain in current repository")
  .option("--force", "Force reinitialization")
  .option("--skip-hooks", "Skip git hooks installation")
  .option("--skip-instructions", "Skip agent instructions generation")
  .action((options: InitOptions) => {
    initCommand(options).catch(err => {
      console.error("Init failed:", err);
      process.exit(1);
    });
  });

program
  .command("scan")
  .description("Scan repository and update knowledge graph")
  .option("--json", "Output results as JSON")
  .action((options: ScanOptions) => {
    scanCommand(options).catch(err => {
      console.error("Scan failed:", err);
      process.exit(1);
    });
  });

program
  .command("update")
  .description("Update knowledge graph with recent changes")
  .action(() => {
    updateCommand().catch(err => {
      console.error("Update failed:", err);
      process.exit(1);
    });
  });

program
  .command("watch")
  .description("Watch for file changes and update knowledge graph")
  .action(() => {
    watchCommand().catch(err => {
      console.error("Watch failed:", err);
      process.exit(1);
    });
  });

program
  .command("doctor")
  .description("Check health of Project Brain installation")
  .action(() => {
    doctorCommand().catch(err => {
      console.error("Doctor failed:", err);
      process.exit(1);
    });
  });

program
  .command("status")
  .description("Show knowledge graph statistics")
  .action(() => {
    statusCommand().catch(err => {
      console.error("Status failed:", err);
      process.exit(1);
    });
  });

program
  .command("context <query>")
  .description("Build context for a query")
  .option("--json", "Output as JSON")
  .action((query: string, options: ContextOptions) => {
    contextCommand(query, options).catch(err => {
      console.error("Context failed:", err);
      process.exit(1);
    });
  });

program.parse();
