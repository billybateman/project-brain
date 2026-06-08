import fs from "fs-extra";
import path from "path";
import { Scanner, ScanResult } from "@project-brain/scanner";
import { KnowledgeGraphBuilder } from "@project-brain/graph";
import { GitIntelligence } from "@project-brain/git-intelligence";
import { InstructionGenerator } from "@project-brain/instructions";
import { HookInstaller } from "@project-brain/hooks";
import { ConfigLoader } from "@project-brain/shared";
import { logger } from "@project-brain/shared";

export interface InitOptions { force?: boolean; skipHooks?: boolean; skipInstructions?: boolean; }

export async function initCommand(options: InitOptions = {}): Promise<void> {
  const projectRoot = process.cwd();
  logger.info("Initializing Project Brain...");
  const configLoader = new ConfigLoader(projectRoot);

  const brainDir = path.join(projectRoot, ".project-brain");
  if (await fs.pathExists(brainDir) && !options.force) {
    logger.warn("Project Brain already initialized. Use --force to reinitialize.");
    return;
  }

  const config = await configLoader.load();
  await fs.ensureDir(path.join(brainDir, config.knowledgeDir));
  await fs.ensureDir(path.join(brainDir, config.historyDir));
  await fs.ensureDir(path.join(brainDir, config.cacheDir));
  await fs.writeJson(path.join(projectRoot, "brain.config.json"), config, { spaces: 2 });

  logger.info("Directories created successfully");

  let scanResult: ScanResult | null = null;
  let graph: any = null;
  try {
    const scanner = new Scanner();
    scanResult = await scanner.scan(projectRoot);
    logger.info(`Scan complete. Found ${scanResult.routes.length} routes, ${scanResult.apis.length} APIs, ${scanResult.database.length} tables.`);
  } catch (err) {
    logger.warn(`Scan failed: ${err}`);
  }

  try {
    const builder = new KnowledgeGraphBuilder();
    const filesMap = new Map<string, { path: string; type: string; extension: string; size: number }>();
    if (scanResult) {
      for (const route of scanResult.routes) filesMap.set(route.file, { path: route.file, type: "route", extension: "ts", size: 0 });
    }
    graph = await builder.build(filesMap, scanResult?.routes || [], scanResult?.apis || [], scanResult?.database || [], scanResult?.components || [], scanResult?.tests || [], scanResult?.services || [], config);
  } catch (err) {
    logger.warn(`Graph build failed: ${err}`);
  }

  try {
    await saveKnowledge(projectRoot, config, graph);
    logger.info("Knowledge graph saved");
  } catch (err) {
    logger.warn(`Save failed: ${err}`);
  }

  try {
    const git = new GitIntelligence(path.join(projectRoot, ".git"));
    const gitResult = await git.scan();
    await git.save(gitResult as any, path.join(projectRoot, ".project-brain", config.historyDir, "commits.json"));
    logger.info(`Git history saved: ${gitResult.commits.length} commits`);
  } catch { /* skip */ }

  if (!options.skipInstructions && graph) {
    try {
      const generator = new InstructionGenerator();
      await generator.generateAll(projectRoot, graph as any);
      logger.info("Agent instructions generated");
    } catch (err) {
      logger.warn(`Instructions generation failed: ${err}`);
    }
  }

  const hooksInstaller = new HookInstaller(projectRoot);
  if (!options.skipHooks && config.installGitHooks) {
    try {
      await hooksInstaller.install();
      logger.info("Git hooks installed");
    } catch (err) {
      logger.warn(`Hook installation failed: ${err}`);
    }
  }

  logger.info("✓ Project Brain initialized successfully");
}

async function saveKnowledge(projectRoot: string, config: any, graph: any): Promise<void> {
  const knowledgeDir = path.join(projectRoot, config.brainDir, config.knowledgeDir);
  await fs.ensureDir(knowledgeDir);
  await fs.writeJson(path.join(knowledgeDir, "knowledge-graph.json"), graph || {}, { spaces: 2 });
  if (graph) {
    await fs.writeJson(path.join(knowledgeDir, "routes.json"), graph.routes || [], { spaces: 2 });
    await fs.writeJson(path.join(knowledgeDir, "apis.json"), graph.apis || [], { spaces: 2 });
    await fs.writeJson(path.join(knowledgeDir, "database.json"), graph.database || [], { spaces: 2 });
    await fs.writeJson(path.join(knowledgeDir, "components.json"), [], { spaces: 2 });
    await fs.writeJson(path.join(knowledgeDir, "tests.json"), [], { spaces: 2 });
    await fs.writeJson(path.join(knowledgeDir, "features.json"), graph.features || [], { spaces: 2 });
    await fs.writeJson(path.join(knowledgeDir, "dependencies.json"), [], { spaces: 2 });
    await fs.writeJson(path.join(knowledgeDir, "relationships.json"), graph.relationships || [], { spaces: 2 });
  } else {
    for (const f of ["routes.json","apis.json","database.json","components.json","tests.json","features.json","dependencies.json","relationships.json"]) {
      await fs.writeJson(path.join(knowledgeDir, f), [], { spaces: 2 });
    }
  }
}
