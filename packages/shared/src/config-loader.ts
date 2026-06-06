import { z } from "zod";

export const BrainConfigSchema = z.object({
  brainDir: z.string().default(".project-brain"),
  knowledgeDir: z.string().default("knowledge"),
  historyDir: z.string().default("history"),
  cacheDir: z.string().default("cache"),
  outputFormat: z.enum(["json", "markdown", "both"]).default("json"),
  generateAgentInstructions: z.boolean().default(true),
  installGitHooks: z.boolean().default(true),
  watchMode: z.boolean().default(false),
  scanInterval: z.coerce.number().default(5000),
  excludePatterns: z.array(z.string()).default(["node_modules", "dist", "build", ".next", ".git", "vendor", "__pycache__", ".venv", "target"]),
  includePatterns: z.array(z.string()).default(["**/*.ts", "**/*.tsx", "**/*.js", "**/*.jsx", "**/*.py", "**/*.php", "**/*.rb", "**/*.go", "**/*.rs", "**/*.sql", "**/*.prisma", "**/*.graphql"]),
});

export type BrainConfig = z.infer<typeof BrainConfigSchema>;

const DEFAULT_CONFIG: BrainConfig = {
  brainDir: ".project-brain",
  knowledgeDir: "knowledge",
  historyDir: "history",
  cacheDir: "cache",
  outputFormat: "json",
  generateAgentInstructions: true,
  installGitHooks: true,
  watchMode: false,
  scanInterval: 5000,
  excludePatterns: ["node_modules", "dist", "build", ".next", ".git", "vendor", "__pycache__", ".venv", "target"],
  includePatterns: ["**/*.ts", "**/*.tsx", "**/*.js", "**/*.jsx", "**/*.py", "**/*.php", "**/*.rb", "**/*.go", "**/*.rs", "**/*.sql", "**/*.prisma", "**/*.graphql"],
};

export class ConfigLoader {
  private projectRoot: string;
  private configPath: string;

  constructor(projectRoot: string) {
    this.projectRoot = projectRoot;
    this.configPath = require("path").join(projectRoot, "brain.config.json");
  }

  async load(): Promise<BrainConfig> {
    try {
      const fs = require("fs-extra");
      if (await fs.pathExists(this.configPath)) {
        const raw = await fs.readJson(this.configPath);
        const result = BrainConfigSchema.safeParse(raw);
        if (result.success) return result.data;
      }
    } catch { /* skip */ }
    return DEFAULT_CONFIG;
  }

  async save(config: BrainConfig): Promise<void> {
    const fs = require("fs-extra");
    await fs.ensureDir(this.projectRoot);
    await fs.writeJson(this.configPath, config, { spaces: 2 });
  }

  getConfigPath(): string {
    return this.configPath;
  }
}

export function getBrainDir(projectRoot: string, config: BrainConfig): string {
  return require("path").join(projectRoot, config.brainDir);
}

export function getKnowledgeDir(projectRoot: string, config: BrainConfig): string {
  return require("path").join(projectRoot, config.brainDir, config.knowledgeDir);
}

export function getHistoryDir(projectRoot: string, config: BrainConfig): string {
  return require("path").join(projectRoot, config.brainDir, config.historyDir);
}

export function getCacheDir(projectRoot: string, config: BrainConfig): string {
  return require("path").join(projectRoot, config.brainDir, config.cacheDir);
}

export function getKnowledgePath(projectRoot: string, config: BrainConfig, filename: string): string {
  return require("path").join(getKnowledgeDir(projectRoot, config), filename);
}

export function getHistoryPath(projectRoot: string, config: BrainConfig, filename: string): string {
  return require("path").join(getHistoryDir(projectRoot, config), filename);
}

export function getCachePath(projectRoot: string, config: BrainConfig, filename: string): string {
  return require("path").join(getCacheDir(projectRoot, config), filename);
}
