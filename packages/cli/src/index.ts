#!/usr/bin/env node
import { Command, Option } from "commander";
import { initCommand } from "./commands/init";
import { scanCommand } from "./commands/scan";
import { statusCommand } from "./commands/status";
import { monitorStatusCommand, stopMonitorCommand, restartMonitorCommand } from "./commands/monitor";
import { watchCommand } from "./commands/watch";
import { doctorCommand } from "./commands/doctor";
import { findExisting, analyzeImpact } from "@project-brain/context-builder";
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
  .option("--daemon","Run monitoring in the background")
  .addOption(new Option("--worker <token>","Internal monitor worker token").hideHelp())
  .action(watchCommand);
program.command("stop").description("Stop background monitoring").action(stopMonitorCommand);
program.command("restart").description("Restart background monitoring").action(restartMonitorCommand);
program.command("monitor-status").description("Show background monitoring health").option("--json").action(monitorStatusCommand);

program
  .command("doctor")
  .description("Check project health and configuration")
  .option("--fix","Synchronize and repair derived intelligence projections")
  .action(doctorCommand);

program
  .command("context <query>")
  .description("Get AI context for a specific query")
  .option("--json", "Output context in JSON format")
  .option("--max-files <count>", "Maximum ranked files (0–100)", value=>{const n=Number(value);if(!Number.isInteger(n)||n<0||n>100)throw new Error("Expected integer between 0 and 100");return n;})
  .action(contextCommand);

program.command("find-existing <query>").description("Find existing indexed declarations with source locations").action(async(query:string)=>{const {graph}=await (await IntelligenceEngine.open()).synchronize();console.log(JSON.stringify(findExisting(graph,query),null,2));});
program.command("impact <target>").description("Trace indexed dependencies and dependents of a file, exact symbol or table:<name>").action(async(target:string)=>{const {graph}=await (await IntelligenceEngine.open()).synchronize();console.log(JSON.stringify(analyzeImpact(graph,target),null,2));});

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

program.command("revisions").description("List committed intelligence revisions").option("--json").action(async(options:{json?:boolean})=>{
  const revisions=await (await IntelligenceEngine.open()).revisions.list();
  if(options.json)console.log(JSON.stringify(revisions,null,2));
  else for(const revision of revisions)console.log(revision.revision+" "+revision.generatedAt+(revision.current?" (current)":""));
});
program.parseAsync().catch(error => { console.error(error); process.exitCode = 1; });
