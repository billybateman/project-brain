import fs from "fs-extra";
import path from "path";
import inquirer from "inquirer";
import chalk from "chalk";
import { IntelligenceEngine } from "@project-brain/engine";
import { HookInstaller } from "@project-brain/hooks";
import { ConfigLoader, validatePaths } from "@project-brain/shared";
import { logger } from "@project-brain/shared";

export interface InitOptions { force?: boolean; skipHooks?: boolean; skipInstructions?: boolean; interactive?: boolean; }

export async function initCommand(options: InitOptions = {}): Promise<void> {
  const projectRoot = process.cwd();
  console.log(chalk.cyan.bold("\n🧠 Project Brain Initialization\n"));

  const configLoader = new ConfigLoader(projectRoot);
  let config = await configLoader.load();
  const brainDir = path.join(projectRoot, config.brainDir);

  if (await fs.pathExists(brainDir) && !options.force) {
    logger.warn("Project Brain already initialized. Use --force to reinitialize.");
    return;
  }

  if (options.interactive) {
    const answers = await inquirer.prompt([
      {
        type: "input",
        name: "brainDir",
        message: "Where should Project Brain store its data?",
        default: ".project-brain"
      },
      {
        type: "confirm",
        name: "installGitHooks",
        message: "Should Project Brain install Git hooks for automatic updates?",
        default: true
      }
    ]);
    config = { ...config, ...answers };
  }

  config = validatePaths(config);
  if (options.skipInstructions) config.generateAgentInstructions = false;
  if (options.skipHooks) config.installGitHooks = false;
  logger.info(chalk.blue("Creating directories..."));
  await fs.ensureDir(path.join(projectRoot, config.brainDir, config.knowledgeDir));
  await fs.ensureDir(path.join(projectRoot, config.brainDir, config.historyDir));
  await fs.ensureDir(path.join(projectRoot, config.brainDir, config.cacheDir));
  await fs.writeJson(path.join(projectRoot, "brain.config.json"), config, { spaces: 2 });

  await new IntelligenceEngine(projectRoot, config).synchronize({ instructions: !options.skipInstructions, force: true });

  if (!options.skipHooks && config.installGitHooks) {
    try {
      const hooksInstaller = new HookInstaller(projectRoot);
      await hooksInstaller.install();
      logger.info(chalk.blue("Git hooks installed."));
    } catch (err) {
      throw new Error(`Hook installation failed: ${err}`);
    }
  }

  console.log(chalk.green.bold("\n✓ Project Brain initialized successfully!\n"));
}

