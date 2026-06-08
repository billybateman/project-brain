import path from "path";
import fs from "fs-extra";
import { Scanner } from "@project-brain/scanner";
import { KnowledgeGraphBuilder } from "@project-brain/graph";
import { GitIntelligence } from "@project-brain/git-intelligence";
import { ConfigLoader } from "@project-brain/shared";
import { logger } from "@project-brain/shared";

export interface ScanOptions { output?: string; json?: boolean; }

export async function scanCommand(_options: ScanOptions = {}): Promise<void> {
  const projectRoot = process.cwd();
  logger.info("Scanning repository...");
  const config = await new ConfigLoader(projectRoot).load();

  let scanResult;
  try {
    const scanner = new Scanner();
    scanResult = await scanner.scan(projectRoot);
  } catch (err) {
    logger.error(`Scan failed: ${err}`);
    process.exit(1);
  }

  const builder = new KnowledgeGraphBuilder();
  const filesMap = new Map<string, { path: string; type: string; extension: string; size: number }>();
  for (const file of Object.keys(scanResult.files)) filesMap.set(file, { path: file, ...(scanResult.files as any)[file] });
  const graph = await builder.build(filesMap, scanResult.routes, scanResult.apis, scanResult.database, scanResult.components, scanResult.tests, scanResult.services, config);

  let gitResult;
  try {
    const git = new GitIntelligence(path.join(projectRoot, ".git"));
    gitResult = await git.scan();
  } catch { gitResult = { commits: [], branches: [], tags: [], currentBranch: "unknown" }; }

  const knowledgeDir = path.join(projectRoot, config.brainDir, config.knowledgeDir);
  await fs.ensureDir(knowledgeDir);
  await fs.writeJson(path.join(knowledgeDir, "knowledge-graph.json"), graph, { spaces: 2 });
  await fs.writeJson(path.join(knowledgeDir, "routes.json"), graph.routes, { spaces: 2 });
  await fs.writeJson(path.join(knowledgeDir, "apis.json"), graph.apis, { spaces: 2 });
  await fs.writeJson(path.join(knowledgeDir, "database.json"), graph.database, { spaces: 2 });
  await fs.writeJson(path.join(knowledgeDir, "components.json"), scanResult.components, { spaces: 2 });
  await fs.writeJson(path.join(knowledgeDir, "tests.json"), scanResult.tests, { spaces: 2 });
  await fs.writeJson(path.join(knowledgeDir, "features.json"), graph.features || [], { spaces: 2 });
  await fs.writeJson(path.join(knowledgeDir, "dependencies.json"), scanResult.dependencies, { spaces: 2 });
  await fs.writeJson(path.join(knowledgeDir, "relationships.json"), graph.relationships || [], { spaces: 2 });

  logger.info(`Scan Results:`);
  logger.info(`  Files:          ${Object.keys(scanResult.files).length}`);
  logger.info(`  Routes:         ${scanResult.routes.length}`);
  logger.info(`  APIs:           ${scanResult.apis.length}`);
  logger.info(`  Tables:         ${scanResult.database.length}`);
  logger.info(`  Components:     ${scanResult.components.length}`);
  logger.info(`  Tests:          ${scanResult.tests.length}`);
  logger.info(`  Features:       ${(graph as any).features?.length || 0}`);
  logger.info(`  Dependencies:   ${scanResult.dependencies.length}`);
  logger.info(`  Commits:        ${gitResult.commits.length}`);
  logger.info(`\nKnowledge saved to: ${knowledgeDir}`);
}
