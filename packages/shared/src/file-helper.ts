import fs from "fs-extra";
import path from "path";
import globModule from "glob";
import { BrainConfig } from "./config-loader";

export class FileHelper {
  private projectRoot: string;
  private config: BrainConfig;

  constructor(projectRoot: string, config: BrainConfig) {
    this.projectRoot = projectRoot;
    this.config = config;
  }

  async ensureBrainDirs(): Promise<void> {
    const brainDir = path.join(this.projectRoot, this.config.brainDir);
    await fs.ensureDir(path.join(brainDir, this.config.knowledgeDir));
    await fs.ensureDir(path.join(brainDir, this.config.historyDir));
    await fs.ensureDir(path.join(brainDir, this.config.cacheDir));
  }

  async findFiles(): Promise<string[]> {
    const files: string[] = [];
    for (const pattern of this.config.includePatterns) {
      const matches = await new Promise<string[]>((resolve, reject) => {
        globModule(pattern, { cwd: this.projectRoot, ignore: this.config.excludePatterns, follow: true, nodir: true }, (err: Error | null, results: string[]) => {
          if (err) reject(err);
          else resolve(results);
        });
      });
      files.push(...matches.map((f: string) => path.join(this.projectRoot, f)));
    }
    return Array.from(new Set(files));
  }

  async getFilesByExtension(extensions: string[]): Promise<string[]> {
    const all = await this.findFiles();
    return all.filter((f: string) => extensions.includes(path.extname(f).toLowerCase()));
  }

  async readFile(filepath: string): Promise<string> {
    try { return await fs.readFile(filepath, "utf-8"); } catch { return ""; }
  }

  fileExists(filepath: string): Promise<boolean> { return fs.pathExists(filepath); }
  getRelativePath(filepath: string): string { return path.relative(this.projectRoot, filepath); }
}
