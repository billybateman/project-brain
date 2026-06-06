import path from "path";
import fs from "fs-extra";
import { ConfigLoader } from "@project-brain/shared";
import { logger } from "@project-brain/shared";

export async function statusCommand(): Promise<void> {
  const projectRoot = process.cwd();
  const config = await new ConfigLoader(projectRoot).load();
  const brainDir = path.join(projectRoot, config.brainDir);
  const knowledgeDir = path.join(brainDir, config.knowledgeDir);
  if (!(await fs.pathExists(brainDir))) {
    logger.error("Project Brain not initialized. Run 'project-brain init' first.");
    return;
  }
  const stat = await fs.stat(knowledgeDir);
  logger.info("Project Brain Status\n");
  logger.info(`Brain directory:  ${brainDir}`);
  logger.info(`Last modified:    ${stat.mtime.toISOString()}`);
  const counts: Record<string, number> = {};
  for (const file of ["routes.json","apis.json","database.json","components.json","tests.json","features.json","dependencies.json","relationships.json"]) {
    const fp = path.join(knowledgeDir, file);
    if (await fs.pathExists(fp)) {
      const data = await fs.readJson(fp);
      counts[file.replace(".json","")] = Array.isArray(data) ? data.length : Object.keys(data).length;
    }
  }
  logger.info(`\nKnowledge Graph:`);
  logger.info(`  Features:       ${counts.features || 0}`);
  logger.info(`  Routes:         ${counts.routes || 0}`);
  logger.info(`  APIs:           ${counts.apis || 0}`);
  logger.info(`  Tables:         ${counts.database || 0}`);
  logger.info(`  Components:     ${counts.components || 0}`);
  logger.info(`  Tests:          ${counts.tests || 0}`);
  logger.info(`  Dependencies:   ${counts.dependencies || 0}`);
  logger.info(`  Relationships:  ${counts.relationships || 0}`);
}
