import { stopMonitor, monitorStatus } from "./monitor";
import chalk from "chalk";
import path from "path";
import fs from "fs-extra";
import inquirer from "inquirer";
import { ConfigLoader } from "@project-brain/shared";
import { IntelligenceEngine } from "@project-brain/engine";
import { InstructionGenerator } from "@project-brain/instructions";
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
      message: chalk.red.bold("Remove derived Project Brain knowledge and managed hooks/instructions? Memory and history are preserved."),
      default: false
    }
  ]);

  if (!confirm) {
    console.log(chalk.blue("Uninstall cancelled."));
    return;
  }

  console.log(chalk.blue("Removing intelligence layer..."));
  const engine = await IntelligenceEngine.open(projectRoot);
  if((await monitorStatus(engine)).status!=="stopped") await stopMonitor(engine);
  await engine.removeDerivedKnowledge();

  console.log(chalk.blue("Removing Git hooks..."));
  const hooksInstaller = new HookInstaller(projectRoot);
  if (config.installGitHooks) await hooksInstaller.uninstall();

  console.log(chalk.blue("Removing agent instruction files..."));
  await new InstructionGenerator().removeManaged(projectRoot);

  console.log(chalk.green.bold("\n✓ Project Brain has been successfully uninstalled.\n"));
}
