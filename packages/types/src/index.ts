import { z } from "zod";

export const IndexedSymbolSchema = z.object({name:z.string(),kind:z.string(),line:z.number().int().positive(),endLine:z.number().int().positive(),exported:z.boolean()});
export type IndexedSymbol = z.infer<typeof IndexedSymbolSchema>;

export const ProjectFileSchema = z.object({
  id: z.string(),
  path: z.string(),
  type: z.enum(["page", "component", "service", "controller", "model", "migration", "test", "config", "middleware", "utility", "hook", "lib", "api", "schema", "route", "sql", "unknown"]),
  imports: z.array(z.string()).default([]),
  exports: z.array(z.string()).default([]),
  importSpecifiers: z.array(z.string()).default([]),
  symbols: z.array(IndexedSymbolSchema).default([]),
  databaseReferences: z.array(z.object({table:z.string(),line:z.number(),kind:z.string()})).default([]),
  relatedFiles: z.array(z.string()).default([]),
  lastModified: z.string().datetime().optional(),
  size: z.number().optional(),
  extension: z.string().optional(),
});

export type ProjectFile = z.infer<typeof ProjectFileSchema>;

export const RouteNodeSchema = z.object({
  id: z.string(),
  route: z.string(),
  path: z.string(),
  method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"]).optional(),
  page: z.string().optional(),
  component: z.string().optional(),
  controller: z.string().optional(),
  feature: z.string().optional(),
  apis: z.array(z.string()).default([]),
  middleware: z.array(z.string()).default([]),
  authRequired: z.boolean().optional(),
});

export type RouteNode = z.infer<typeof RouteNodeSchema>;

export const ApiNodeSchema = z.object({
  id: z.string(),
  method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"]),
  endpoint: z.string(),
  path: z.string(),
  controller: z.string().optional(),
  service: z.string().optional(),
  authRequired: z.boolean().optional(),
  feature: z.string().optional(),
  description: z.string().optional(),
});

export type ApiNode = z.infer<typeof ApiNodeSchema>;

export const DatabaseNodeSchema = z.object({
  id: z.string(),
  table: z.string(),
  sources: z.array(z.string()).default([]),
  changes: z.array(z.object({file:z.string(),operation:z.string()})).default([]),
  foreignKeys: z.array(z.object({name:z.string().optional(),columns:z.array(z.string()),targetTable:z.string(),targetColumns:z.array(z.string())})).default([]),
  referencedBy: z.array(z.object({file:z.string(),line:z.number(),kind:z.string()})).default([]),
  columns: z.array(z.object({
    name: z.string(),
    type: z.string(),
    nullable: z.boolean().default(false),
    primaryKey: z.boolean().default(false),
    unique: z.boolean().default(false),
    defaultValue: z.string().optional(),
    foreignKey: z.string().optional(),
    references: z.string().optional(),
  })).default([]),
  indexes: z.array(z.object({
    name: z.string(),
    columns: z.array(z.string()),
    unique: z.boolean().default(false),
  })).default([]),
  relationships: z.array(z.object({
    type: z.enum(["one-to-one", "one-to-many", "many-to-one", "many-to-many"]),
    targetTable: z.string(),
    sourceColumn: z.string(),
    targetColumn: z.string(),
  })).default([]),
  feature: z.string().optional(),
  orm: z.enum(["prisma", "drizzle", "typeorm", "knex", "eloquent", "raw-sql", "unknown"]).optional(),
});

export type DatabaseNode = z.infer<typeof DatabaseNodeSchema>;

export const FeatureNodeSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  routes: z.array(z.string()).default([]),
  pages: z.array(z.string()).default([]),
  apis: z.array(z.string()).default([]),
  services: z.array(z.string()).default([]),
  tables: z.array(z.string()).default([]),
  tests: z.array(z.string()).default([]),
  components: z.array(z.string()).default([]),
  controllers: z.array(z.string()).default([]),
  folder: z.string().optional(),
  status: z.enum(["active", "deprecated", "planned"]).default("active"),
});

export type FeatureNode = z.infer<typeof FeatureNodeSchema>;

export const CommitSchema = z.object({
  hash: z.string(),
  author: z.string(),
  email: z.string(),
  message: z.string(),
  date: z.string().datetime(),
  filesChanged: z.array(z.string()).default([]),
  insertions: z.number().optional(),
  deletions: z.number().optional(),
  branch: z.string().optional(),
  tags: z.array(z.string()).default([]),
});

export type Commit = z.infer<typeof CommitSchema>;

export const BranchSchema = z.object({
  name: z.string(),
  current: z.boolean(),
  remote: z.string().optional(),
  lastCommit: z.string().optional(),
  ahead: z.number().default(0),
  behind: z.number().default(0),
});

export type Branch = z.infer<typeof BranchSchema>;

export const DependencySchema = z.object({
  name: z.string(),
  version: z.string(),
  source: z.enum(["package.json", "bun.lock", "yarn.lock", "composer.json", "go.mod", "cargo.toml", "unknown"]).optional(),
  dependencies: z.array(z.string()).default([]),
  manifest: z.string().optional(),
});

export type Dependency = z.infer<typeof DependencySchema>;

export const KnowledgeGraphSchema = z.object({
  generatedAt: z.string().datetime(),
  projectRoot: z.string(),
  framework: z.string().optional(),
  frameworks: z.array(z.string()).default([]),
  language: z.string().optional(),
  features: z.array(FeatureNodeSchema).default([]),
  routes: z.array(RouteNodeSchema).default([]),
  apis: z.array(ApiNodeSchema).default([]),
  database: z.array(DatabaseNodeSchema).default([]),
  files: z.record(z.string(), ProjectFileSchema).default({}),
  dependencies: z.array(DependencySchema).default([]),
  relationships: z.array(z.object({
    from: z.string(),
    to: z.string(),
    type: z.enum(["imports", "references", "contains", "implements", "extends", "depends-on", "calls", "uses"]),
  })).default([]),
});

export type KnowledgeGraph = z.infer<typeof KnowledgeGraphSchema>;

export const ContextSchema = z.object({
  query: z.string(),
  evidence: z.array(z.object({file:z.string(),score:z.number(),reasons:z.array(z.string())})).default([]),
  existingImplementations: z.array(IndexedSymbolSchema.extend({file:z.string(),score:z.number(),matchedTerms:z.array(z.string())})).default([]),
  feature: z.string().optional(),
  featureNodes: z.array(FeatureNodeSchema).default([]),
  routes: z.array(RouteNodeSchema).default([]),
  apis: z.array(ApiNodeSchema).default([]),
  database: z.array(DatabaseNodeSchema).default([]),
  files: z.array(z.string()).default([]),
  tests: z.array(z.string()).default([]),
  services: z.array(z.string()).default([]),
  history: z.array(CommitSchema).default([]),
  relatedFiles: z.array(z.string()).default([]),
  scope: z.enum(["feature", "module", "file", "repository"]).default("repository"),
});

export type Context = z.infer<typeof ContextSchema>;

export const ProjectConfigSchema = z.object({
  brainDir: z.string().default(".project-brain"),
  knowledgeDir: z.string().default("knowledge"),
  historyDir: z.string().default("history"),
  cacheDir: z.string().default("cache"),
  outputFormat: z.enum(["json", "markdown", "both"]).default("json"),
  generateAgentInstructions: z.boolean().default(true),
  installGitHooks: z.boolean().default(true),
  watchMode: z.boolean().default(false),
  scanInterval: z.number().default(5000),
  excludePatterns: z.array(z.string()).default(["node_modules", "dist", "build", ".next", ".git", "vendor", "__pycache__", ".venv", "target"]),
  includePatterns: z.array(z.string()).default(["**/*.ts", "**/*.tsx", "**/*.js", "**/*.jsx", "**/*.py", "**/*.php", "**/*.rb", "**/*.go", "**/*.rs", "**/*.sql", "**/*.prisma", "**/*.graphql"]),
});

export type ProjectConfig = z.infer<typeof ProjectConfigSchema>;

export const ScanResultSchema = z.object({
  files: z.record(z.string(), ProjectFileSchema),
  routes: z.array(RouteNodeSchema),
  apis: z.array(ApiNodeSchema),
  database: z.array(DatabaseNodeSchema),
  components: z.array(z.object({
    name: z.string(),
    file: z.string(),
    type: z.string(),
    props: z.array(z.string()).default([]),
    usedIn: z.array(z.string()).default([]),
  })),
  tests: z.array(z.object({
    name: z.string(),
    file: z.string(),
    type: z.string(),
    framework: z.string(),
    targets: z.array(z.string()).default([]),
  })),
  services: z.array(z.object({
    name: z.string(),
    file: z.string(),
    methods: z.array(z.string()).default([]),
    dependencies: z.array(z.string()).default([]),
    databases: z.array(z.string()).default([]),
  })),
  framework: z.string().optional(),
  language: z.string().optional(),
});

export type ScanResult = z.infer<typeof ScanResultSchema>;

export const GitHistorySchema = z.object({
  commits: z.array(CommitSchema),
  branches: z.array(BranchSchema),
  tags: z.array(z.string()).default([]),
  lastScan: z.string().datetime().optional(),
});

export type GitHistory = z.infer<typeof GitHistorySchema>;

export const FeatureHistorySchema = z.object({
  feature: z.string(),
  commits: z.array(CommitSchema),
  timeline: z.array(z.object({
    date: z.string().datetime(),
    action: z.enum(["added", "modified", "removed", "refactored"]),
    files: z.array(z.string()),
    message: z.string(),
  })),
});

export type FeatureHistory = z.infer<typeof FeatureHistorySchema>;

export const IntentSchema = z.object({
  query: z.string(),
  action: z.enum(["create", "modify", "delete", "read", "fix", "refactor", "add", "update"]).optional(),
  feature: z.string().optional(),
  scope: z.enum(["feature", "module", "file", "repository"]).default("repository"),
  keywords: z.array(z.string()).default([]),
  technologies: z.array(z.string()).default([]),
});

export type Intent = z.infer<typeof IntentSchema>;
