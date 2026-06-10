import chalk from "chalk";
import path from "path";
import fs from "fs-extra";
import { ConfigLoader } from "@project-brain/shared";

export async function lintCommand(): Promise<void> {
  const projectRoot = process.cwd();
  const config = await new ConfigLoader(projectRoot).load();
  const graphPath = path.join(projectRoot, config.brainDir, config.knowledgeDir, "knowledge-graph.json");

  if (!(await fs.pathExists(graphPath))) {
    console.log(chalk.red("Knowledge graph not found. Run 'project-brain scan' first."));
    return;
  }

  const graph = await fs.readJson(graphPath);
  console.log(chalk.cyan.bold("\n🧐 Architectural Linting\n"));

  let issues = 0;

  // 1. Check for orphaned APIs
  graph.apis.forEach((api: any) => {
    if (!api.controller) {
      console.log(`${chalk.yellow("⚠")} Orphaned API: ${chalk.white(api.endpoint)} (No controller detected)`);
      issues++;
    }
  });

  // 2. Check for circular dependencies (Simplified)
  const rels = graph.relationships || [];
  const imports = rels.filter((r: any) => r.type === "imports");
  imports.forEach((r1: any) => {
    if (imports.find((r2: any) => r2.from === r1.to && r2.to === r1.from)) {
      console.log(`${chalk.red("✖")} Circular Dependency: ${chalk.white(r1.from)} <-> ${chalk.white(r1.to)}`);
      issues++;
    }
  });

  // 3. Check for Orphaned Files
  const files = Object.keys(graph.files || {});
  const features = graph.features || [];
  const featuredFiles = new Set();
  features.forEach((f: any) => {
    [...(f.routes || []), ...(f.apis || []), ...(f.pages || []), ...(f.services || []), ...(f.controllers || [])].forEach(file => featuredFiles.add(file));
  });

  files.forEach(f => {
     if (!featuredFiles.has(f) && !f.includes("config") && !f.includes("test")) {
        // This is a bit noisy, so maybe only show summary
     }
  });

  if (issues === 0) {
    console.log(chalk.green("✓ No architectural issues found!\n"));
  } else {
    console.log(chalk.yellow(`\nFound ${issues} issue(s).\n`));
  }
}
