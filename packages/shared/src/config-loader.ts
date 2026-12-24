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
  includePatterns: z.array(z.string()).default(["**/*.ts", "**/*.tsx", "**/*.js", "**/*.jsx", "**/*.py", "**/*.php", "**/*.rb", "**/*.go", "**/*.rs", "**/*.sql", "**/*.prisma", "**/*.graphql", "**/*.json", "**/*.css", "**/*.html", "**/*.yaml", "**/*.yml", "**/*.md", "**/*.vue", "**/*.svelte", "**/*.toml", "**/Gemfile", "**/go.mod", "**/go.sum", "**/*.lock", "**/*.mjs", "**/*.cjs", "**/*.mts", "**/*.cts"]),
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
  includePatterns: ["**/*.ts", "**/*.tsx", "**/*.js", "**/*.jsx", "**/*.py", "**/*.php", "**/*.rb", "**/*.go", "**/*.rs", "**/*.sql", "**/*.prisma", "**/*.graphql", "**/*.json", "**/*.css", "**/*.html", "**/*.yaml", "**/*.yml", "**/*.md", "**/*.vue", "**/*.svelte", "**/*.toml", "**/Gemfile", "**/go.mod", "**/go.sum", "**/*.lock", "**/*.mjs", "**/*.cjs", "**/*.mts", "**/*.cts"],
};

export function validatePaths(config: BrainConfig): BrainConfig {
  const path = require("path");
  for (const [key, value] of Object.entries({ brainDir: config.brainDir, knowledgeDir: config.knowledgeDir, historyDir: config.historyDir, cacheDir: config.cacheDir })) {
    if (!value || path.isAbsolute(value) || value.split(/[\\/]/).some((p: string) => p === ".." || p === "." || !p)) throw new Error("Unsafe configuration path: " + key);
  }
  const directories = [config.knowledgeDir, config.historyDir, config.cacheDir].map((p) => path.normalize(p));
  const reserved = [...directories, "memory", "revisions", "sync.lock"];
  for(let i=0;i<reserved.length;i++) for(let j=i+1;j<reserved.length;j++) {
    if(reserved[i]===reserved[j]||reserved[i].startsWith(reserved[j]+path.sep)||reserved[j].startsWith(reserved[i]+path.sep)) throw new Error("Knowledge, history, cache and memory directories must not overlap.");
  }
  return config;
}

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
        if (result.success) return validatePaths(result.data);
        throw new Error("Invalid brain.config.json: " + result.error.message);
      }
    } catch (error) { throw new Error("Unable to load Project Brain configuration: " + String(error)); }
    return validatePaths(DEFAULT_CONFIG);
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
