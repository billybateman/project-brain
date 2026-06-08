import path from "path";
import fs from "fs-extra";
import chalk from "chalk";
import { Scanner } from "@project-brain/scanner";
import { KnowledgeGraphBuilder } from "@project-brain/graph";
import { GitIntelligence } from "@project-brain/git-intelligence";
import { ConfigLoader, SQLiteHelper } from "@project-brain/shared";
import { logger } from "@project-brain/shared";

export interface ScanOptions { output?: string; json?: boolean; sqlite?: boolean; }

export async function scanCommand(options: ScanOptions = {}): Promise<void> {
  const projectRoot = process.cwd();
  console.log(chalk.cyan.bold("\n🚀 Scanning repository...\n"));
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
  const filesMap = new Map<string, any>();
  for (const file of Object.keys(scanResult.files)) {
    filesMap.set(file, { path: file, ...(scanResult.files as any)[file] });
  }

  const graph = await builder.build(
    filesMap,
    scanResult.routes,
    scanResult.apis,
    scanResult.database,
    scanResult.components,
    scanResult.tests,
    scanResult.services,
    config
  );

  let gitResult;
  try {
    const git = new GitIntelligence(path.join(projectRoot, ".git"));
    gitResult = await git.scan();
  } catch { gitResult = { commits: [], branches: [], tags: [], currentBranch: "unknown" }; }

  const knowledgeDir = path.join(projectRoot, config.brainDir, config.knowledgeDir);
  await fs.ensureDir(knowledgeDir);

  // Persistence: JSON (default)
  await fs.writeJson(path.join(knowledgeDir, "knowledge-graph.json"), graph, { spaces: 2 });
  await fs.writeJson(path.join(knowledgeDir, "features.json"), graph.features || [], { spaces: 2 });

  // Persistence: SQLite (if enabled)
  if (options.sqlite) {
     logger.info(chalk.blue("Persisting to SQLite..."));
     const dbHelper = new SQLiteHelper(path.join(knowledgeDir, "brain.db"));
     await dbHelper.initSchema();
     await dbHelper.clearAll();
     for (const file of Array.from(filesMap.values())) await dbHelper.insertFile(file);
     for (const feat of graph.features) await dbHelper.insertFeature(feat);
     await dbHelper.close();
  }

  console.log(chalk.green.bold("✓ Scan Results:"));
  console.log(`  Files:          ${chalk.white(Object.keys(scanResult.files).length)}`);
  console.log(`  Features:       ${chalk.green(graph.features?.length || 0)}`);
  console.log(`  Relationships:  ${chalk.cyan(graph.relationships?.length || 0)}`);
  console.log(`\nKnowledge saved to: ${chalk.blue(knowledgeDir)}\n`);
}
