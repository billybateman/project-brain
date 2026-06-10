import chalk from "chalk";
import path from "path";
import fs from "fs-extra";
import { ConfigLoader, SnapshotManager } from "@project-brain/shared";

export async function snapshotsCommand(options: { list?: boolean } = {}): Promise<void> {
  const projectRoot = process.cwd();
  const config = await new ConfigLoader(projectRoot).load();
  const snapshotManager = new SnapshotManager(projectRoot, config.brainDir);

  if (options.list) {
    const list = await snapshotManager.listSnapshots();
    console.log(chalk.cyan.bold("\n📸 Project Brain Snapshots\n"));
    if (list.length === 0) {
      console.log(chalk.gray("No snapshots found."));
    } else {
      list.forEach(s => console.log(`${chalk.green("•")} ${s}`));
    }
    console.log("");
    return;
  }

  const knowledgeDir = path.join(projectRoot, config.brainDir, config.knowledgeDir);
  const graphPath = path.join(knowledgeDir, "knowledge-graph.json");

  if (!(await fs.pathExists(graphPath))) {
    console.log(chalk.red("Knowledge graph not found. Run 'project-brain scan' first."));
    return;
  }

  const graph = await fs.readJson(graphPath);
  const filePath = await snapshotManager.takeSnapshot(graph);

  console.log(chalk.green.bold(`\n✓ Snapshot created: ${path.basename(filePath)}\n`));
}
