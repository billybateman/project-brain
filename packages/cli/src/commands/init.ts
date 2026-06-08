import fs from "fs-extra";
import path from "path";
import inquirer from "inquirer";
import chalk from "chalk";
import { Scanner, ScanResult } from "@project-brain/scanner";
import { KnowledgeGraphBuilder } from "@project-brain/graph";
import { GitIntelligence } from "@project-brain/git-intelligence";
import { InstructionGenerator } from "@project-brain/instructions";
import { HookInstaller } from "@project-brain/hooks";
import { ConfigLoader } from "@project-brain/shared";
import { logger } from "@project-brain/shared";

export interface InitOptions { force?: boolean; skipHooks?: boolean; skipInstructions?: boolean; interactive?: boolean; }

export async function initCommand(options: InitOptions = {}): Promise<void> {
  const projectRoot = process.cwd();
  console.log(chalk.cyan.bold("\n🧠 Project Brain Initialization\n"));

  const configLoader = new ConfigLoader(projectRoot);
  const brainDir = path.join(projectRoot, ".project-brain");

  if (await fs.pathExists(brainDir) && !options.force) {
    logger.warn("Project Brain already initialized. Use --force to reinitialize.");
    return;
  }

  let config = await configLoader.load();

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

  logger.info(chalk.blue("Creating directories..."));
  await fs.ensureDir(path.join(projectRoot, config.brainDir, config.knowledgeDir));
  await fs.ensureDir(path.join(projectRoot, config.brainDir, config.historyDir));
  await fs.ensureDir(path.join(projectRoot, config.brainDir, config.cacheDir));
  await fs.writeJson(path.join(projectRoot, "brain.config.json"), config, { spaces: 2 });

  logger.info(chalk.blue("Scanning repository..."));
  let scanResult: ScanResult | null = null;
  let graph: any = null;
  try {
    const scanner = new Scanner();
    scanResult = await scanner.scan(projectRoot);
    console.log(chalk.green(`✓ Scan complete. Found ${scanResult.routes.length} routes, ${scanResult.apis.length} APIs, ${scanResult.database.length} tables.`));
  } catch (err) {
    logger.warn(`Scan failed: ${err}`);
  }

  try {
    const builder = new KnowledgeGraphBuilder();
    const filesMap = new Map<string, any>();
    if (scanResult) {
      for (const file of Object.keys(scanResult.files)) {
        filesMap.set(file, { path: file, ...(scanResult.files as any)[file] });
      }
    }
    graph = await builder.build(filesMap, scanResult?.routes || [], scanResult?.apis || [], scanResult?.database || [], scanResult?.components || [], scanResult?.tests || [], scanResult?.services || [], config);
  } catch (err) {
    logger.warn(`Graph build failed: ${err}`);
  }

  try {
    await saveKnowledge(projectRoot, config, graph);
    logger.info(chalk.blue("Knowledge graph saved."));
  } catch (err) {
    logger.warn(`Save failed: ${err}`);
  }

  try {
    const git = new GitIntelligence(path.join(projectRoot, ".git"));
    const gitResult = await git.scan();
    await git.save(gitResult as any, path.join(projectRoot, config.brainDir, config.historyDir, "commits.json"));
  } catch { /* skip */ }

  if (!options.skipInstructions && graph) {
    try {
      const generator = new InstructionGenerator();
      await generator.generateAll(projectRoot, graph as any);
      logger.info(chalk.blue("Agent instructions generated."));
    } catch (err) {
      logger.warn(`Instructions generation failed: ${err}`);
    }
  }

  if (!options.skipHooks && config.installGitHooks) {
    try {
      const hooksInstaller = new HookInstaller(projectRoot);
      await hooksInstaller.install();
      logger.info(chalk.blue("Git hooks installed."));
    } catch (err) {
      logger.warn(`Hook installation failed: ${err}`);
    }
  }

  console.log(chalk.green.bold("\n✓ Project Brain initialized successfully!\n"));
}

async function saveKnowledge(projectRoot: string, config: any, graph: any): Promise<void> {
  const knowledgeDir = path.join(projectRoot, config.brainDir, config.knowledgeDir);
  await fs.ensureDir(knowledgeDir);
  await fs.writeJson(path.join(knowledgeDir, "knowledge-graph.json"), graph || {}, { spaces: 2 });
  if (graph) {
    await fs.writeJson(path.join(knowledgeDir, "routes.json"), graph.routes || [], { spaces: 2 });
    await fs.writeJson(path.join(knowledgeDir, "apis.json"), graph.apis || [], { spaces: 2 });
    await fs.writeJson(path.join(knowledgeDir, "database.json"), graph.database || [], { spaces: 2 });
    await fs.writeJson(path.join(knowledgeDir, "features.json"), graph.features || [], { spaces: 2 });
    await fs.writeJson(path.join(knowledgeDir, "relationships.json"), graph.relationships || [], { spaces: 2 });
  }
}
