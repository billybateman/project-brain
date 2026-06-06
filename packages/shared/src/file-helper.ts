import fs from "fs-extra";
import path from "path";
import { glob } from "glob";
import { ProjectConfig } from "@project-brain/types";
import { logger } from "./logger";

export class FileHelper {
  private projectRoot: string;
  private config: ProjectConfig;

  constructor(projectRoot: string, config: ProjectConfig) {
    this.projectRoot = projectRoot;
    this.config = config;
  }

  async ensureBrainDirs(): Promise<void> {
    const brainDir = path.join(this.projectRoot, this.config.brainDir);
    await fs.ensureDir(path.join(brainDir, this.config.knowledgeDir));
    await fs.ensureDir(path.join(brainDir, this.config.historyDir));
    await fs.ensureDir(path.join(brainDir, this.config.cacheDir));
    logger.info("Ensured .project-brain directories exist");
  }

  async findFiles(): Promise<string[]> {
    const patterns = this.config.includePatterns;
    const root = this.projectRoot;
    const ignore = this.config.excludePatterns;

    const files: string[] = [];
    for (const pattern of patterns) {
      const matches = await glob(pattern, {
        cwd: root,
        ignore,
        follow: true,
        nodir: true,
        absolute: false,
      });
      files.push(...matches.map((f) => path.join(root, f)));
    }

    return Array.from(new Set(files));
  }

  async getFilesByExtension(extensions: string[]): Promise<string[]> {
    const all = await this.findFiles();
    return all.filter((f) => {
      const ext = path.extname(f).toLowerCase();
      return extensions.includes(ext);
    });
  }

  async readFile(filepath: string): Promise<string> {
    try {
      return await fs.readFile(filepath, "utf-8");
    } catch {
      return "";
    }
  }

  fileExists(filepath: string): Promise<boolean> {
    return fs.pathExists(filepath);
  }

  getRelativePath(filepath: string): string {
    return path.relative(this.projectRoot, filepath);
  }

  getFilePath(relativePath: string): string {
    return path.join(this.projectRoot, relativePath);
  }
}

export { logger };
