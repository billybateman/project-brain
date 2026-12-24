import path from "path";
import fs from "fs-extra";
import chalk from "chalk";
import { IntelligenceEngine } from "@project-brain/engine";
import { HookInstaller } from "@project-brain/hooks";
import { ConfigLoader } from "@project-brain/shared";

export async function doctorCommand(options:{fix?:boolean}={}): Promise<void> {
  const projectRoot = process.cwd();
  console.log(chalk.cyan.bold("\n🩺 Project Brain Diagnostics\n"));

  const config = await new ConfigLoader(projectRoot).load();
  const brainDir = path.join(projectRoot, config.brainDir);

  const check = (label: string, success: boolean, message?: string) => {
    const icon = success ? chalk.green("✔") : chalk.red("✖");
    const statusText = success ? chalk.green("Healthy") : chalk.red("Issue Found");
    if (!success) process.exitCode = 1;
    console.log(`${icon} ${chalk.white.bold(label.padEnd(25))} ${statusText}`);
    if (!success && message) {
       console.log(chalk.gray(`  └─ ${message}`));
    }
  };

  const brainExists = await fs.pathExists(brainDir);
  check("Initialization", brainExists, "Run 'project-brain init' to set up the project.");
  if(brainExists&&options.fix) await (await IntelligenceEngine.open(projectRoot)).synchronize();

  if (brainExists) {
    const knowledgeDir = path.join(brainDir, config.knowledgeDir);
    const required = ["knowledge-graph.json", "routes.json", "apis.json", "database.json"];
    let missingFiles = [];
    for (const file of required) {
      if (!(await fs.pathExists(path.join(knowledgeDir, file)))) missingFiles.push(file);
    }
    check("Knowledge Files", missingFiles.length === 0, missingFiles.length > 0 ? `Missing: ${missingFiles.join(", ")}` : undefined);
  }

  if (brainExists) {
    const engine = await IntelligenceEngine.open(projectRoot);
    const { state, consistent } = await engine.readStatus();
    const current = consistent && state.fingerprint === await engine.fingerprint();
    check("Intelligence freshness", current, "Run project-brain rebuild.");
  }
  const hooksInstaller = new HookInstaller(projectRoot);
  const hooks = await hooksInstaller.list();
  const allHooksInstalled = !config.installGitHooks || hooks.every(h => h.installed);
  check("Git Hooks", allHooksInstalled, !allHooksInstalled ? "Some Git hooks are missing. Re-run 'init' or 'install hooks'." : undefined);

  const agents = ["CLAUDE.md", "AGENTS.md", ".clinerules", ".roorules"];
  let missingAgents = [];
  for (const agent of agents) {
    if (!(await fs.pathExists(path.join(projectRoot, agent)))) missingAgents.push(agent);
  }
  check("Agent Instructions", !config.generateAgentInstructions || missingAgents.length === 0, missingAgents.length > 0 ? `Missing: ${missingAgents.join(", ")}` : undefined);

  console.log("");
}
