"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.IntentSchema = exports.FeatureHistorySchema = exports.GitHistorySchema = exports.ScanResultSchema = exports.ProjectConfigSchema = exports.ContextSchema = exports.KnowledgeGraphSchema = exports.DependencySchema = exports.BranchSchema = exports.CommitSchema = exports.FeatureNodeSchema = exports.DatabaseNodeSchema = exports.ApiNodeSchema = exports.RouteNodeSchema = exports.ProjectFileSchema = void 0;
const zod_1 = require("zod");
exports.ProjectFileSchema = zod_1.z.object({
    id: zod_1.z.string(),
    path: zod_1.z.string(),
    type: zod_1.z.enum(["page", "component", "service", "controller", "model", "migration", "test", "config", "middleware", "utility", "hook", "lib", "api", "schema", "unknown"]),
    imports: zod_1.z.array(zod_1.z.string()).default([]),
    exports: zod_1.z.array(zod_1.z.string()).default([]),
    relatedFiles: zod_1.z.array(zod_1.z.string()).default([]),
    lastModified: zod_1.z.string().datetime().optional(),
    size: zod_1.z.number().optional(),
    extension: zod_1.z.string().optional(),
});
exports.RouteNodeSchema = zod_1.z.object({
    id: zod_1.z.string(),
    route: zod_1.z.string(),
    path: zod_1.z.string(),
    method: zod_1.z.enum(["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"]).optional(),
    page: zod_1.z.string().optional(),
    component: zod_1.z.string().optional(),
    controller: zod_1.z.string().optional(),
    feature: zod_1.z.string().optional(),
    apis: zod_1.z.array(zod_1.z.string()).default([]),
    middleware: zod_1.z.array(zod_1.z.string()).default([]),
    authRequired: zod_1.z.boolean().optional(),
});
exports.ApiNodeSchema = zod_1.z.object({
    id: zod_1.z.string(),
    method: zod_1.z.enum(["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"]),
    endpoint: zod_1.z.string(),
    path: zod_1.z.string(),
    controller: zod_1.z.string().optional(),
    service: zod_1.z.string().optional(),
    authRequired: zod_1.z.boolean().optional(),
    feature: zod_1.z.string().optional(),
    description: zod_1.z.string().optional(),
});
exports.DatabaseNodeSchema = zod_1.z.object({
    id: zod_1.z.string(),
    table: zod_1.z.string(),
    columns: zod_1.z.array(zod_1.z.object({
        name: zod_1.z.string(),
        type: zod_1.z.string(),
        nullable: zod_1.z.boolean().default(false),
        primaryKey: zod_1.z.boolean().default(false),
        unique: zod_1.z.boolean().default(false),
        defaultValue: zod_1.z.string().optional(),
        foreignKey: zod_1.z.string().optional(),
        references: zod_1.z.string().optional(),
    })).default([]),
    indexes: zod_1.z.array(zod_1.z.object({
        name: zod_1.z.string(),
        columns: zod_1.z.array(zod_1.z.string()),
        unique: zod_1.z.boolean().default(false),
    })).default([]),
    relationships: zod_1.z.array(zod_1.z.object({
        type: zod_1.z.enum(["one-to-one", "one-to-many", "many-to-many"]),
        targetTable: zod_1.z.string(),
        sourceColumn: zod_1.z.string(),
        targetColumn: zod_1.z.string(),
    })).default([]),
    feature: zod_1.z.string().optional(),
    orm: zod_1.z.enum(["prisma", "drizzle", "typeorm", "knex", "eloquent", "raw-sql", "unknown"]).optional(),
});
exports.FeatureNodeSchema = zod_1.z.object({
    id: zod_1.z.string(),
    name: zod_1.z.string(),
    description: zod_1.z.string().optional(),
    routes: zod_1.z.array(zod_1.z.string()).default([]),
    pages: zod_1.z.array(zod_1.z.string()).default([]),
    apis: zod_1.z.array(zod_1.z.string()).default([]),
    services: zod_1.z.array(zod_1.z.string()).default([]),
    tables: zod_1.z.array(zod_1.z.string()).default([]),
    tests: zod_1.z.array(zod_1.z.string()).default([]),
    components: zod_1.z.array(zod_1.z.string()).default([]),
    controllers: zod_1.z.array(zod_1.z.string()).default([]),
    folder: zod_1.z.string().optional(),
    status: zod_1.z.enum(["active", "deprecated", "planned"]).default("active"),
});
exports.CommitSchema = zod_1.z.object({
    hash: zod_1.z.string(),
    author: zod_1.z.string(),
    email: zod_1.z.string(),
    message: zod_1.z.string(),
    date: zod_1.z.string().datetime(),
    filesChanged: zod_1.z.array(zod_1.z.string()).default([]),
    insertions: zod_1.z.number().optional(),
    deletions: zod_1.z.number().optional(),
    branch: zod_1.z.string().optional(),
    tags: zod_1.z.array(zod_1.z.string()).default([]),
});
exports.BranchSchema = zod_1.z.object({
    name: zod_1.z.string(),
    current: zod_1.z.boolean(),
    remote: zod_1.z.string().optional(),
    lastCommit: zod_1.z.string().optional(),
    ahead: zod_1.z.number().default(0),
    behind: zod_1.z.number().default(0),
});
exports.DependencySchema = zod_1.z.object({
    name: zod_1.z.string(),
    version: zod_1.z.string(),
    source: zod_1.z.enum(["package.json", "bun.lock", "yarn.lock", "composer.json", "go.mod", "cargo.toml", "unknown"]).optional(),
    dependencies: zod_1.z.array(zod_1.z.string()).default([]),
});
exports.KnowledgeGraphSchema = zod_1.z.object({
    generatedAt: zod_1.z.string().datetime(),
    projectRoot: zod_1.z.string(),
    framework: zod_1.z.string().optional(),
    language: zod_1.z.string().optional(),
    features: zod_1.z.array(exports.FeatureNodeSchema).default([]),
    routes: zod_1.z.array(exports.RouteNodeSchema).default([]),
    apis: zod_1.z.array(exports.ApiNodeSchema).default([]),
    database: zod_1.z.array(exports.DatabaseNodeSchema).default([]),
    files: zod_1.z.record(exports.ProjectFileSchema).default({}),
    dependencies: zod_1.z.array(exports.DependencySchema).default([]),
    relationships: zod_1.z.array(zod_1.z.object({
        from: zod_1.z.string(),
        to: zod_1.z.string(),
        type: zod_1.z.enum(["imports", "references", "contains", "implements", "extends", "depends-on"]),
    })).default([]),
});
exports.ContextSchema = zod_1.z.object({
    query: zod_1.z.string(),
    feature: zod_1.z.string().optional(),
    featureNodes: zod_1.z.array(exports.FeatureNodeSchema).default([]),
    routes: zod_1.z.array(exports.RouteNodeSchema).default([]),
    apis: zod_1.z.array(exports.ApiNodeSchema).default([]),
    database: zod_1.z.array(exports.DatabaseNodeSchema).default([]),
    files: zod_1.z.array(zod_1.z.string()).default([]),
    tests: zod_1.z.array(zod_1.z.string()).default([]),
    services: zod_1.z.array(zod_1.z.string()).default([]),
    history: zod_1.z.array(exports.CommitSchema).default([]),
    relatedFiles: zod_1.z.array(zod_1.z.string()).default([]),
    scope: zod_1.z.enum(["feature", "module", "file", "repository"]).default("repository"),
});
exports.ProjectConfigSchema = zod_1.z.object({
    brainDir: zod_1.z.string().default(".project-brain"),
    knowledgeDir: zod_1.z.string().default("knowledge"),
    historyDir: zod_1.z.string().default("history"),
    cacheDir: zod_1.z.string().default("cache"),
    outputFormat: zod_1.z.enum(["json", "markdown", "both"]).default("json"),
    generateAgentInstructions: zod_1.z.boolean().default(true),
    installGitHooks: zod_1.z.boolean().default(true),
    watchMode: zod_1.z.boolean().default(false),
    scanInterval: zod_1.z.number().default(5000),
    excludePatterns: zod_1.z.array(zod_1.z.string()).default(["node_modules", "dist", "build", ".next", ".git", "vendor", "__pycache__", ".venv", "target"]),
    includePatterns: zod_1.z.array(zod_1.z.string()).default(["**/*.ts", "**/*.tsx", "**/*.js", "**/*.jsx", "**/*.py", "**/*.php", "**/*.rb", "**/*.go", "**/*.rs", "**/*.sql", "**/*.prisma", "**/*.graphql"]),
});
exports.ScanResultSchema = zod_1.z.object({
    files: zod_1.z.record(exports.ProjectFileSchema),
    routes: zod_1.z.array(exports.RouteNodeSchema),
    apis: zod_1.z.array(exports.ApiNodeSchema),
    database: zod_1.z.array(exports.DatabaseNodeSchema),
    components: zod_1.z.array(zod_1.z.object({
        name: zod_1.z.string(),
        file: zod_1.z.string(),
        type: zod_1.z.string(),
        props: zod_1.z.array(zod_1.z.string()).default([]),
        usedIn: zod_1.z.array(zod_1.z.string()).default([]),
    })),
    tests: zod_1.z.array(zod_1.z.object({
        name: zod_1.z.string(),
        file: zod_1.z.string(),
        type: zod_1.z.string(),
        framework: zod_1.z.string(),
        targets: zod_1.z.array(zod_1.z.string()).default([]),
    })),
    services: zod_1.z.array(zod_1.z.object({
        name: zod_1.z.string(),
        file: zod_1.z.string(),
        methods: zod_1.z.array(zod_1.z.string()).default([]),
        dependencies: zod_1.z.array(zod_1.z.string()).default([]),
        databases: zod_1.z.array(zod_1.z.string()).default([]),
    })),
    framework: zod_1.z.string().optional(),
    language: zod_1.z.string().optional(),
});
exports.GitHistorySchema = zod_1.z.object({
    commits: zod_1.z.array(exports.CommitSchema),
    branches: zod_1.z.array(exports.BranchSchema),
    tags: zod_1.z.array(zod_1.z.string()).default([]),
    lastScan: zod_1.z.string().datetime().optional(),
});
exports.FeatureHistorySchema = zod_1.z.object({
    feature: zod_1.z.string(),
    commits: zod_1.z.array(exports.CommitSchema),
    timeline: zod_1.z.array(zod_1.z.object({
        date: zod_1.z.string().datetime(),
        action: zod_1.z.enum(["added", "modified", "removed", "refactored"]),
        files: zod_1.z.array(zod_1.z.string()),
        message: zod_1.z.string(),
    })),
});
exports.IntentSchema = zod_1.z.object({
    query: zod_1.z.string(),
    action: zod_1.z.enum(["create", "modify", "delete", "read", "fix", "refactor", "add", "update"]).optional(),
    feature: zod_1.z.string().optional(),
    scope: zod_1.z.enum(["feature", "module", "file", "repository"]).default("repository"),
    keywords: zod_1.z.array(zod_1.z.string()).default([]),
    technologies: zod_1.z.array(zod_1.z.string()).default([]),
});
