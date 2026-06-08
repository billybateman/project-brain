import chalk from "chalk";
import path from "path";
import fs from "fs-extra";
import { ConfigLoader } from "@project-brain/shared";

export async function simulateCommand(query: string): Promise<void> {
  const projectRoot = process.cwd();
  const config = await new ConfigLoader(projectRoot).load();
  const knowledgeDir = path.join(projectRoot, config.brainDir, config.knowledgeDir);
  const graphPath = path.join(knowledgeDir, "knowledge-graph.json");

  if (!(await fs.pathExists(graphPath))) {
    console.log(chalk.red("Knowledge graph not found. Run 'project-brain scan' first."));
    return;
  }

  const graph = await fs.readJson(graphPath);
  let history: any = [];
  try {
     const historyPath = path.join(projectRoot, config.brainDir, config.historyDir, "commits.json");
     if (await fs.pathExists(historyPath)) {
        history = await fs.readJson(historyPath);
     }
  } catch { /* skip */ }

  const cbModule = await import("@project-brain/context-builder");
  const builder = new cbModule.ContextBuilder(graph, history.commits || history);
  const ctx = await builder.buildContext(query);

  console.log(chalk.cyan.bold("\n🧪 AI Context Simulation\n"));
  console.log(chalk.white.bold("Query: ") + chalk.yellow(query));
  console.log(chalk.white.bold("Detected Feature: ") + chalk.green(ctx.feature || "None"));

  console.log(chalk.cyan("\n--- GENERATED PROMPT CONTEXT ---"));
  console.log(chalk.gray(`Identified ${ctx.files.length} core files and ${ctx.relatedFiles.length} related files.`));

  console.log(chalk.white("\nImpacted Entities:"));
  ctx.routes.forEach((r: any) => console.log(chalk.blue(`• Route: ${r.route || r}`)));
  ctx.apis.forEach((a: any) => console.log(chalk.magenta(`• API:   ${a.endpoint || a}`)));
  ctx.database.forEach((t: any) => console.log(chalk.blue(`• Table: ${t.table || t}`)));

  console.log(chalk.white("\nFiles to provided to AI:"));
  ctx.files.slice(0, 10).forEach(f => console.log(chalk.gray(`• ${f}`)));
  if (ctx.files.length > 10) console.log(chalk.gray(`  ... and ${ctx.files.length - 10} more`));

  console.log(chalk.cyan("\n--------------------------------"));
  console.log(chalk.green("\nSimulation complete. This is the context your AI agent will see.\n"));
}
