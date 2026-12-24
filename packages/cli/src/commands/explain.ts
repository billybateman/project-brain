import { IntelligenceEngine } from "@project-brain/engine";
import chalk from "chalk";
import path from "path";
import fs from "fs-extra";
import { ConfigLoader } from "@project-brain/shared";

export async function explainCommand(target?: string): Promise<void> {
  const projectRoot = process.cwd();
  const config = await new ConfigLoader(projectRoot).load();
  const knowledgeDir = path.join(projectRoot, config.brainDir, config.knowledgeDir);
  const {graph,history}=await (await IntelligenceEngine.open(projectRoot)).readKnowledge();
  if(!graph){console.error("Knowledge graph not found. Run project-brain scan.");process.exitCode=1;return;}

  if (!target) {
    console.log(chalk.cyan.bold("\n🚀 Project Overview\n"));
    console.log(`This project is a ${chalk.white(graph.framework || "web application")} with ${chalk.green(graph.features?.length || 0)} features.`);
    console.log(`It exposes ${chalk.yellow(graph.apis?.length || 0)} API endpoints and ${chalk.blue(graph.routes?.length || 0)} routes.`);
    console.log(`Data is stored in ${chalk.magenta(graph.database?.length || 0)} database tables.\n`);
    return;
  }

  const feature = graph.features?.find((f: any) => f.name.toLowerCase() === target.toLowerCase() || f.id === target.toLowerCase());
  if (feature) {
    console.log(chalk.cyan.bold(`\n📦 Feature: ${feature.name}`));
    console.log(chalk.gray("─────────────────────────────────"));
    if (feature.routes?.length) console.log(`${chalk.white("Routes:")}      ${feature.routes.join(", ")}`);
    if (feature.apis?.length) console.log(`${chalk.white("APIs:")}        ${feature.apis.join(", ")}`);
    if (feature.tables?.length) console.log(`${chalk.white("Tables:")}      ${feature.tables.join(", ")}`);
    if (feature.services?.length) console.log(`${chalk.white("Services:")}    ${feature.services.join(", ")}`);
    console.log("");
    return;
  }

  console.log(chalk.yellow(`Could not find feature or entity named '${target}'.`));
}
