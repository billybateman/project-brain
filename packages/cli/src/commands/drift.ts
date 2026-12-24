import chalk from "chalk";
import path from "path";
import fs from "fs-extra";
import { ConfigLoader, SnapshotManager } from "@project-brain/shared";
import { KnowledgeGraphBuilder } from "@project-brain/graph";

export async function driftCommand(): Promise<void> {
  const projectRoot = process.cwd();
  const config = await new ConfigLoader(projectRoot).load();
  const knowledgeDir = path.join(projectRoot, config.brainDir, config.knowledgeDir);
  const currentGraphPath = path.join(knowledgeDir, "knowledge-graph.json");

  if (!(await fs.pathExists(currentGraphPath))) {
    console.log(chalk.red("Current knowledge graph not found. Run 'project-brain scan' first."));
    return;
  }

  const snapshotManager = new SnapshotManager(projectRoot, config.brainDir);
  const latestSnapshot = await snapshotManager.getLatestSnapshot();

  if (!latestSnapshot) {
    console.log(chalk.yellow("No snapshots found to compare against. Run 'project-brain snapshots' to create one."));
    return;
  }

  const currentGraph = await fs.readJson(currentGraphPath);
  const builder = new KnowledgeGraphBuilder();
  const drift = builder.detectSchemaDrift(currentGraph, latestSnapshot);

  console.log(chalk.cyan.bold("\n🕵️ Schema Drift Detection\n"));
  console.log(chalk.gray(`Comparing current graph with latest snapshot: ${latestSnapshot.generatedAt}`));

  if (drift.length === 0) {
    console.log(chalk.green("\n✓ No schema drift detected. Database matches latest snapshot.\n"));
  } else {
    console.log(chalk.yellow(`\n⚠️ Detected ${drift.length} change(s):\n`));
    drift.forEach(change => {
      const typeStr = change.type.toUpperCase().padEnd(15);
      if (change.type.includes("added")) {
        console.log(chalk.green(`  + ${typeStr} ${change.table}${change.column ? `.${change.column}` : ""}`));
      } else {
        console.log(chalk.red(`  - ${typeStr} ${change.table}${change.column ? "." + change.column : ""}`));
      }
    });
    console.log("");
  }
}
