import path from "path";
import fs from "fs-extra";
import { ProjectConfig } from "@project-brain/types";
import { Logger } from "@project-brain/shared";
import { ProjectBrainInstaller } from "@project-brain/installer";

export async function initCommand(options: { force?: boolean }): Promise<void> {
  const logger = new Logger({ prefix: "init" });
  const projectRoot = process.cwd();
  
  try {
    const brainDir = path.join(projectRoot, ".project-brain");
    
    if (await fs.pathExists(brainDir) && !options.force) {
      logger.warn("Project Brain already initialized. Use --force to reinitialize.");
      return;
    }

    const config: ProjectConfig = {
      brainDir: ".project-brain",
      knowledgeDir: "knowledge",
      historyDir: "history",
      cacheDir: "cache",
      outputFormat: "json",
      generateAgentInstructions: true,
      installGitHooks: true,
      watchMode: false,
      scanInterval: 5000,
      excludePatterns: ["node_modules", "dist", "build", ".next", ".git", "vendor"],
      includePatterns: ["**/*.ts", "**/*.tsx", "**/*.js", "**/*.jsx", "**/*.sql", "**/*.prisma"],
    };

    const installer = new ProjectBrainInstaller(projectRoot, config);
    await installer.install();
    
    logger.info("Project Brain initialized successfully");
  } catch (error) {
    logger.error("Failed to initialize Project Brain", error);
  }
}
