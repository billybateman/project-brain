import chalk from "chalk";
import path from "path";
import fs from "fs-extra";
import { ConfigLoader } from "@project-brain/shared";
import { KnowledgeGraphBuilder } from "@project-brain/graph";

export async function graphCommand(options: { output?: string } = {}): Promise<void> {
  const projectRoot = process.cwd();
  const config = await new ConfigLoader(projectRoot).load();
  const knowledgeDir = path.join(projectRoot, config.brainDir, config.knowledgeDir);
  const graphPath = path.join(knowledgeDir, "knowledge-graph.json");

  if (!(await fs.pathExists(graphPath))) {
    console.log(chalk.red("Knowledge graph not found. Run 'project-brain scan' first."));
    return;
  }

  const graph = await fs.readJson(graphPath);
  const builder = new KnowledgeGraphBuilder();
  const mermaid = builder.generateMermaid(graph);

  if (options.output) {
    await fs.writeFile(options.output, mermaid);
    console.log(chalk.green(`\n✓ Mermaid graph saved to: ${options.output}\n`));
  } else {
    console.log(chalk.cyan.bold("\n📊 Project Brain - Relationship Graph (Mermaid)\n"));
    console.log(chalk.gray(mermaid));
    console.log(chalk.yellow("\nTip: Paste the above into https://mermaid.live to visualize.\n"));
  }
}
