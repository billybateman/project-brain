import path from "path";
import fs from "fs-extra";
import { HookInstaller } from "@project-brain/hooks";
import { ConfigLoader } from "@project-brain/shared";
import { logger } from "@project-brain/shared";

export async function doctorCommand(): Promise<void> {
  const projectRoot = process.cwd();
  logger.info("Running diagnostics...\n");
  const config = await new ConfigLoader(projectRoot).load();
  const brainDir = path.join(projectRoot, config.brainDir);
  if (await fs.pathExists(brainDir)) logger.info(" Project Brain initialized");
  else logger.error(" Project Brain not initialized");
  const knowledgeDir = path.join(brainDir, config.knowledgeDir);
  if (await fs.pathExists(knowledgeDir)) {
    const required = ["knowledge-graph.json", "routes.json", "apis.json", "database.json"];
    for (const file of required) {
      if (await fs.pathExists(path.join(knowledgeDir, file))) logger.info(`  ${file} exists`);
      else logger.warn(`  ${file} missing`);
    }
  }
  const hooksInstaller = new HookInstaller(projectRoot);
  const hooks = await hooksInstaller.list();
  for (const h of hooks) logger.info(h.installed ? `  Git hook: ${h.name} (installed)` : `  Git hook: ${h.name} (missing)`);
  const agents = ["CLAUDE.md", "AGENTS.md", "CODEX.md", ".clinerules", ".roorules"];
  for (const agent of agents) {
    if (await fs.pathExists(path.join(projectRoot, agent))) logger.info(`  ${agent} exists`);
    else logger.warn(`  ${agent} missing`);
  }
  if (await fs.pathExists(path.join(projectRoot, ".cursor", "rules"))) logger.info("  .cursor/rules exists");
  else logger.warn("  .cursor/rules missing");
}
