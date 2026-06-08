import path from "path";
import fs from "fs-extra";
import { Scanner } from "@project-brain/scanner";
import { KnowledgeGraphBuilder } from "@project-brain/graph";
import { GitIntelligence } from "@project-brain/git-intelligence";
import { ConfigLoader } from "@project-brain/shared";
import { logger } from "@project-brain/shared";

export async function updateCommand(): Promise<void> {
  const projectRoot = process.cwd();
  logger.info("Updating Project Brain...");
  const config = await new ConfigLoader(projectRoot).load();
  const scanner = new Scanner();
  const scanResult = await scanner.scan(projectRoot);
  const builder = new KnowledgeGraphBuilder();
  const filesMap = new Map<string, { path: string; type: string; extension: string; size: number }>();
  for (const file of Object.keys(scanResult.files)) filesMap.set(file, { path: file, ...(scanResult.files as any)[file] });
  const graph = await builder.build(filesMap, scanResult.routes, scanResult.apis, scanResult.database, scanResult.components, scanResult.tests, scanResult.services, config);
  const knowledgeDir = path.join(projectRoot, config.brainDir, config.knowledgeDir);
  await fs.ensureDir(knowledgeDir);
  await fs.writeJson(path.join(knowledgeDir, "knowledge-graph.json"), graph, { spaces: 2 });
  const git = new GitIntelligence(path.join(projectRoot, ".git"));
  const gitResult = await git.scan();
  await git.save(gitResult as any, path.join(projectRoot, config.brainDir, config.historyDir, "commits.json"));
  logger.info("Update complete");
}
