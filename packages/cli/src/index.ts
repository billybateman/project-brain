#!/usr/bin/env node
import { Command } from "commander";
import { initCommand } from "./commands/init";
import { scanCommand } from "./commands/scan";
import { statusCommand } from "./commands/status";
import { watchCommand } from "./commands/watch";
import { doctorCommand } from "./commands/doctor";
import { contextCommand } from "./commands/context";
import { updateCommand } from "./commands/update";
import { explainCommand } from "./commands/explain";
import { snapshotsCommand } from "./commands/snapshots";
import { simulateCommand } from "./commands/simulate";
import { graphCommand } from "./commands/graph";
import { driftCommand } from "./commands/drift";
import { uninstallCommand } from "./commands/uninstall";
import { lintCommand } from "./commands/lint";
import { IntelligenceEngine } from "@project-brain/engine";
import { rememberCommand, memoryListCommand, memoryArchiveCommand } from "./commands/memory";

const program = new Command();

program
  .name("project-brain")
  .description("Repository intelligence platform for AI coding agents")
  .version(require("../package.json").version);

program
  .command("init")
  .description("Initialize Project Brain in the current repository")
  .option("-f, --force", "Force reinitialization")
  .option("-i, --interactive", "Run interactive setup", false)
  .option("--skip-hooks", "Do not install Git hooks")
  .option("--skip-instructions", "Do not generate agent instructions")
  .action(initCommand);

program
  .command("scan")
  .description("Perform a full repository scan")
  .option("-o, --output <path>", "Output file path")
  .option("--json", "Output results in JSON format")
  .option("--sqlite", "Persist results to SQLite", false)
  .action(scanCommand);

program
  .command("status")
  .description("Show current repository intelligence status")
  .action(statusCommand);

program
  .command("watch")
  .description("Watch for file changes and update knowledge graph")
  .action(watchCommand);

program
  .command("doctor")
  .description("Check project health and configuration")
  .action(doctorCommand);

program
  .command("context <query>")
  .description("Get AI context for a specific query")
  .option("--json", "Output context in JSON format")
  .action(contextCommand);

program
  .command("update")
  .description("Manually update knowledge graph and history")
  .option("--force", "Force complete re-scan without deleting previous knowledge", false)
  .action(updateCommand);

program.command("sync").description("Synchronize repository intelligence").action(updateCommand);
program.command("rebuild").description("Safely rebuild derived repository intelligence").action(() => updateCommand({ force: true }));

program
  .command("explain [target]")
  .description("Explain project architecture or a specific feature")
  .action(explainCommand);

program
  .command("snapshots")
  .description("Manage architectural snapshots")
  .option("-l, --list", "List all snapshots")
  .action(snapshotsCommand);

program
  .command("simulate <query>")
  .description("Simulate the AI context for a given query")
  .action(simulateCommand);

program
  .command("graph")
  .description("Generate relationship graph in Mermaid format")
  .option("-o, --output <path>", "Save output to file")
  .action(graphCommand);

program
  .command("drift")
  .description("Detect schema drift between current state and latest snapshot")
  .action(driftCommand);

program
  .command("uninstall")
  .description("Remove Project Brain from the repository")
  .action(uninstallCommand);

program
  .command("lint")
  .description("Lint the repository architecture for issues")
  .action(lintCommand);

program.command("diff").description("Show source changes since the last saved intelligence graph").option("--json").action(async (options:{json?:boolean})=>{
  const changes=await (await IntelligenceEngine.open()).diff();
  if(options.json) console.log(JSON.stringify(changes,null,2));
  else {
    for(const kind of ["added","modified","deleted"] as const) for(const file of changes[kind]) console.log(kind+": "+file);
    console.log(changes.unchanged+" unchanged files");
  }
});

program.command("remember <text>").description("Record explicit durable project knowledge").option("--kind <kind>", "decision, rule, goal, issue, lesson or note", "note").action(rememberCommand);
const memory = program.command("memory").description("Manage durable project knowledge");
memory.command("list").description("List saved entries").option("--kind <kind>").option("--all","Include archived entries").option("--json").action(memoryListCommand);
memory.command("archive <id>").description("Archive a saved entry").action(memoryArchiveCommand);

program.parseAsync().catch(error => { console.error(error); process.exitCode = 1; });
