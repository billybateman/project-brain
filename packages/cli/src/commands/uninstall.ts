import chalk from "chalk";
import path from "path";
import fs from "fs-extra";
import inquirer from "inquirer";
import { ConfigLoader } from "@project-brain/shared";
import { HookInstaller } from "@project-brain/hooks";

export async function uninstallCommand(): Promise<void> {
  const projectRoot = process.cwd();
  const config = await new ConfigLoader(projectRoot).load();
  const brainDir = path.join(projectRoot, config.brainDir);

  if (!(await fs.pathExists(brainDir))) {
    console.log(chalk.yellow("Project Brain is not installed in this repository."));
    return;
  }

  const { confirm } = await inquirer.prompt([
    {
      type: "confirm",
      name: "confirm",
      message: chalk.red.bold("Are you sure you want to remove all Project Brain data and hooks?"),
      default: false
    }
  ]);

  if (!confirm) {
    console.log(chalk.blue("Uninstall cancelled."));
    return;
  }

  console.log(chalk.blue("Removing intelligence layer..."));
  await fs.remove(brainDir);
  await fs.remove(path.join(projectRoot, "brain.config.json"));

  console.log(chalk.blue("Removing Git hooks..."));
  const hooksInstaller = new HookInstaller(projectRoot);
  await hooksInstaller.uninstall();

  console.log(chalk.blue("Removing agent instruction files..."));
  const agents = ["CLAUDE.md", "AGENTS.md", "CODEX.md", ".clinerules", ".roorules"];
  for (const agent of agents) {
     await fs.remove(path.join(projectRoot, agent));
  }
  await fs.remove(path.join(projectRoot, ".cursor", "rules", "project-brain.mdc"));

  console.log(chalk.green.bold("\n✓ Project Brain has been successfully uninstalled.\n"));
}
