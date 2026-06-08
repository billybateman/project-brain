import fs from "fs-extra";
import path from "path";
import { Scanner } from "@project-brain/scanner";
import { KnowledgeGraphBuilder } from "@project-brain/graph";
import { GitIntelligence, gitIntelligence } from "@project-brain/git-intelligence";
import { ContextBuilder } from "@project-brain/context-builder";
import { InstructionGenerator, instructionGenerator } from "@project-brain/instructions";
import { HookInstaller, hookInstaller } from "@project-brain/hooks";
import { ConfigLoader } from "@project-brain/shared";

export interface InstallResult {
  success: boolean;
  knowledgeDir: string;
  historyDir: string;
  cacheDir: string;
  files: string[];
  features: number;
  routes: number;
  apis: number;
  tables: number;
  graphGenerated: boolean;
  instructionsGenerated: boolean;
  hooksInstalled: boolean;
  duration: number;
  errors: string[];
}

export class ProjectBrainInstaller {
  private projectRoot: string;
  private config: any;
  private configLoader: ConfigLoader;
  private errors: string[] = [];

  constructor(projectRoot: string) {
    this.projectRoot = path.resolve(projectRoot);
    this.configLoader = new ConfigLoader(this.projectRoot);
  }

  async install(force = false): Promise<InstallResult> {
    const startTime = Date.now();
    this.errors = [];

    try {
      this.config = await this.configLoader.load();
      await this.createDirectories();
      await this.writeConfig();
      const scanResult = await this.runInitialScan();
      await this.generateInstructions(scanResult.graph);
      if (this.config.installGitHooks) await this.installHooks();

      return {
        success: true,
        knowledgeDir: path.join(this.projectRoot, this.config.brainDir, this.config.knowledgeDir),
        historyDir: path.join(this.projectRoot, this.config.brainDir, this.config.historyDir),
        cacheDir: path.join(this.projectRoot, this.config.brainDir, this.config.cacheDir),
        files: [],
        features: scanResult.graph?.features?.length || 0,
        routes: scanResult.graph?.routes?.length || 0,
        apis: scanResult.graph?.apis?.length || 0,
        tables: scanResult.graph?.database?.length || 0,
        graphGenerated: true,
        instructionsGenerated: true,
        hooksInstalled: this.config.installGitHooks,
        duration: Date.now() - startTime,
        errors: this.errors,
      };
    } catch (error) {
      return {
        success: false,
        knowledgeDir: path.join(this.projectRoot, this.config.brainDir, this.config.knowledgeDir),
        historyDir: path.join(this.projectRoot, this.config.brainDir, this.config.historyDir),
        cacheDir: path.join(this.projectRoot, this.config.brainDir, this.config.cacheDir),
        files: [],
        features: 0,
        routes: 0,
        apis: 0,
        tables: 0,
        graphGenerated: false,
        instructionsGenerated: false,
        hooksInstalled: false,
        duration: Date.now() - startTime,
        errors: [error instanceof Error ? error.message : String(error)],
      };
    }
  }

  async createDirectories(): Promise<void> {
    const brainDir = path.join(this.projectRoot, this.config.brainDir);
    await fs.ensureDir(path.join(brainDir, this.config.knowledgeDir));
    await fs.ensureDir(path.join(brainDir, this.config.historyDir));
    await fs.ensureDir(path.join(brainDir, this.config.cacheDir));
  }

  async writeConfig(): Promise<void> {
    const configPath = path.join(this.projectRoot, "brain.config.json");
    await fs.writeJson(configPath, this.config, { spaces: 2 });
  }

  async runInitialScan(): Promise<any> {
    const scanner = new Scanner();
    const graphBuilder = new KnowledgeGraphBuilder();
    const fileScanner = new (await import("@project-brain/scanner").then(m => m.FileScanner || m));

    const scanResult = await scanner.scan(this.projectRoot);
    const { paths: filePaths } = await (await import("@project-brain/scanner")).fileScanner.scan(this.projectRoot);
    const graph = await graphBuilder.build(new Map(Object.entries(scanResult.files)), scanResult.routes, scanResult.apis, scanResult.database, scanResult.components, scanResult.tests, scanResult.services, this.config);

    const history: any = {};
    try {
      const git = new GitIntelligence(path.join(this.projectRoot, ".git"));
      const gitResult = await git.scan();
      history.commits = gitResult.commits;
      history.branches = gitResult.branches;
      history.tags = gitResult.tags;
      history.currentBranch = gitResult.currentBranch;
    } catch { history.commits = []; history.branches = []; history.tags = []; history.currentBranch = "unknown"; }

    await this.saveKnowledge(graph);
    await this.saveHistory(history);

    return { scan: scanResult, graph, history };
  }

  private async saveKnowledge(graph: any): Promise<void> {
    const knowledgeDir = path.join(this.projectRoot, this.config.brainDir, this.config.knowledgeDir);
    await fs.ensureDir(knowledgeDir);
    await fs.writeJson(path.join(knowledgeDir, "knowledge-graph.json"), graph, { spaces: 2 });
    await fs.writeJson(path.join(knowledgeDir, "routes.json"), graph.routes || [], { spaces: 2 });
    await fs.writeJson(path.join(knowledgeDir, "apis.json"), graph.apis || [], { spaces: 2 });
    await fs.writeJson(path.join(knowledgeDir, "database.json"), graph.database || [], { spaces: 2 });
    await fs.writeJson(path.join(knowledgeDir, "components.json"), [], { spaces: 2 });
    await fs.writeJson(path.join(knowledgeDir, "tests.json"), [], { spaces: 2 });
    await fs.writeJson(path.join(knowledgeDir, "features.json"), graph.features || [], { spaces: 2 });
    await fs.writeJson(path.join(knowledgeDir, "dependencies.json"), [], { spaces: 2 });
    await fs.writeJson(path.join(knowledgeDir, "relationships.json"), graph.relationships || [], { spaces: 2 });
  }

  private async saveHistory(history: any): Promise<void> {
    const historyDir = path.join(this.projectRoot, this.config.brainDir, this.config.historyDir);
    await fs.ensureDir(historyDir);
    await fs.writeJson(path.join(historyDir, "commits.json"), (history.commits || []).slice(0, 100), { spaces: 2 });
    await fs.writeJson(path.join(historyDir, "branches.json"), history.branches || [], { spaces: 2 });
    await fs.writeJson(path.join(historyDir, "tags.json"), history.tags || [], { spaces: 2 });
    await fs.writeJson(path.join(historyDir, "feature-history.json"), [], { spaces: 2 });
  }

  private async generateInstructions(graph: any): Promise<void> {
    try {
      await instructionGenerator.generateAll(this.projectRoot, graph);
    } catch (e) { this.errors.push(`Instructions generation failed: ${e}`); }
  }

  private async installHooks(): Promise<void> {
    try { await hookInstaller(this.projectRoot).install(); } catch (e) { this.errors.push(`Hook installation failed: ${e}`); }
  }

  async uninstall(): Promise<void> {
    const brainDir = path.join(this.projectRoot, this.config.brainDir);
    if (await fs.pathExists(brainDir)) await fs.remove(brainDir);
    await hookInstaller(this.projectRoot).uninstall();
    const agentsFile = path.join(this.projectRoot, "AGENTS.md");
    if (await fs.pathExists(agentsFile)) await fs.remove(agentsFile);
  }

  async diagnose(): Promise<{ healthy: boolean; issues: string[] }> {
    const issues: string[] = [];
    const brainDir = path.join(this.projectRoot, this.config.brainDir);

    if (!(await fs.pathExists(brainDir))) issues.push("Project Brain not initialized");

    if (await fs.pathExists(brainDir)) {
      const required = ["knowledge-graph.json", "routes.json", "apis.json", "database.json"];
      for (const file of required) {
        if (!(await fs.pathExists(path.join(brainDir, this.config.knowledgeDir, file)))) issues.push(`Missing: ${file}`);
      }
    }

    if (this.config.installGitHooks) {
      const hooks = await hookInstaller(this.projectRoot).list();
      for (const h of hooks) if (!h.installed) issues.push(`Hook not installed: ${h.name}`);
    }

    return { healthy: issues.length === 0, issues };
  }
}

export const installer = (projectRoot: string) => new ProjectBrainInstaller(projectRoot);
