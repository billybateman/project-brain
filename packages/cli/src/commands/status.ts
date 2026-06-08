import path from "path";
import fs from "fs-extra";
import chalk from "chalk";
import { ConfigLoader } from "@project-brain/shared";

export async function statusCommand(): Promise<void> {
  const projectRoot = process.cwd();
  const config = await new ConfigLoader(projectRoot).load();
  const brainDir = path.join(projectRoot, config.brainDir);
  const knowledgeDir = path.join(brainDir, config.knowledgeDir);

  if (!(await fs.pathExists(brainDir))) {
    console.log(chalk.red.bold("\n✖ Project Brain not initialized."));
    console.log(chalk.yellow("Run 'project-brain init' first.\n"));
    return;
  }

  const stat = await fs.stat(knowledgeDir);
  console.log(chalk.cyan.bold("\n🧠 Project Brain Status"));
  console.log(chalk.gray("─────────────────────────────────"));
  console.log(`${chalk.white("Location:")}      ${chalk.blue(brainDir)}`);
  console.log(`${chalk.white("Last Updated:")}  ${chalk.blue(stat.mtime.toLocaleString())}`);

  const counts: Record<string, number> = {};
  const entityFiles = ["features.json", "routes.json", "apis.json", "database.json", "relationships.json"];

  for (const file of entityFiles) {
    const fp = path.join(knowledgeDir, file);
    if (await fs.pathExists(fp)) {
      const data = await fs.readJson(fp);
      counts[file.replace(".json", "")] = Array.isArray(data) ? data.length : Object.keys(data).length;
    }
  }

  console.log(chalk.cyan.bold("\n📊 Knowledge Graph Summary"));
  console.log(chalk.gray("─────────────────────────────────"));

  const printStat = (label: string, count: number, color: any) => {
    console.log(` ${color(count.toString().padEnd(4))} ${chalk.white(label)}`);
  };

  printStat("Features", counts.features || 0, chalk.green);
  printStat("Routes", counts.routes || 0, chalk.yellow);
  printStat("APIs", counts.apis || 0, chalk.magenta);
  printStat("Tables", counts.database || 0, chalk.blue);
  printStat("Relationships", counts.relationships || 0, chalk.cyan);

  console.log("");
}
