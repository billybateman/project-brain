import fs from "fs-extra";
import path from "path";
import { execFileSync } from "child_process";
import { createHash, randomUUID } from "crypto";
import { Scanner, FileScanner, normalizePath } from "@project-brain/scanner";
import { KnowledgeGraphBuilder } from "@project-brain/graph";
import { GitIntelligence } from "@project-brain/git-intelligence";
import { ConfigLoader, BrainConfig, validatePaths } from "@project-brain/shared";
import { InstructionGenerator } from "@project-brain/instructions";

export async function writeJsonAtomic(file: string, value: unknown): Promise<void> {
  await fs.ensureDir(path.dirname(file));
  const temporary = file + "." + randomUUID() + ".tmp";
  try {
    await fs.writeJson(temporary, value, { spaces: 2 });
    await fs.rename(temporary, file);
  } finally {
    await fs.remove(temporary);
  }
}

export class IntelligenceEngine {
  constructor(readonly root: string, readonly config: BrainConfig) { validatePaths(config); }
  static async open(root = process.cwd()) {
    return new IntelligenceEngine(root, await new ConfigLoader(root).load());
  }

  get brainDir() { return path.join(this.root, this.config.brainDir); }
  get knowledgeDir() { return path.join(this.brainDir, this.config.knowledgeDir); }
  get graphPath() { return path.join(this.knowledgeDir, "knowledge-graph.json"); }
  get statePath() { return path.join(this.brainDir, "state.json"); }

  async withLock<T>(fn: () => Promise<T>): Promise<T> {
    await fs.ensureDir(this.brainDir);
    const lock = path.join(this.brainDir, "sync.lock");
    const deadline = Date.now() + 60_000;
    for (;;) {
      try {
        await fs.mkdir(lock);
        break;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
        if (Date.now() >= deadline) throw new Error("Intelligence update locked. Check for an active process before removing sync.lock.");
        await new Promise(resolve => setTimeout(resolve, 250));
      }
    }
    try {
      await fs.writeJson(path.join(lock, "owner.json"), { pid: process.pid, startedAt: new Date().toISOString() });
      return await fn();
    } finally { await fs.remove(lock); }
  }

  async fingerprint(): Promise<string> {
    const hash = createHash("sha256").update(JSON.stringify(this.config));
    const files = await new FileScanner().inventory(this.root, this.config);
    for (const file of files) {
      const content = await fs.readFile(file);
      hash.update(JSON.stringify([normalizePath(path.relative(this.root,file)), createHash("sha256").update(content).digest("hex")]));
    }
    try {
      for (const args of [["rev-parse", "HEAD"], ["rev-parse", "--abbrev-ref", "HEAD"]]) {
        hash.update(execFileSync("git", args, { cwd: this.root, encoding:"utf8", stdio:["ignore","pipe","ignore"] }));
      }
    } catch { /* no Git history yet */ }
    return hash.digest("hex");
  }

  async synchronize(options: { instructions?: boolean; sqlite?: boolean; force?: boolean } = {}) {
    return this.withLock(async () => {
      const fingerprint = await this.fingerprint();
      const previous = await this.readStatus();
      if (!options.force && !options.sqlite && previous.consistent && previous.state.fingerprint === fingerprint) {
        const history = await fs.readJson(path.join(this.brainDir, this.config.historyDir, "commits.json"));
        return { graph: previous.graph as Awaited<ReturnType<KnowledgeGraphBuilder["build"]>>, history };
      }
      const scan = await new Scanner().scan(this.root,this.config);
      const abs = (p:string) => normalizePath(path.relative(this.root,p));
      const files = new Map(Object.entries(scan.files).map(([file, info]) => [abs(file), { ...info, path:abs(file), id:abs(file) }]));
      const ids = new Set(files.keys());
      for (const [file, info] of files) {
        const imports: string[] = (info as any).imports || [];
        (info as any).imports = imports.map(specifier => {
          if (!specifier.startsWith(".") && !specifier.startsWith("@/")) return specifier;
          const base = specifier.startsWith("@/") ? "src/" + specifier.slice(2) : path.posix.normalize(path.posix.join(path.posix.dirname(file),specifier));
          return [base, ...[".ts",".tsx",".js",".jsx",".mts",".cts","/index.ts","/index.tsx","/index.js"].map(ext=>base+ext)].find(p=>ids.has(p)) || specifier;
        });
      }
      const normalize = (items: any[]) => items.map(item => ({ ...item, ...(typeof item.file === "string" ? { file:abs(item.file) } : {}), ...(typeof item.path === "string" && path.isAbsolute(item.path) ? { path:abs(item.path) } : {}) }));
      const routes = normalize(scan.routes), apis = normalize(scan.apis), components = normalize(scan.components), tests = normalize(scan.tests), services = normalize(scan.services);
      if (fingerprint !== await this.fingerprint()) throw new Error("Repository changed during scan; retry synchronization.");
      const graph = await new KnowledgeGraphBuilder().build(
        files, routes, apis, scan.database,
        components, tests, services, this.config
      );
      Object.assign(graph, {
        projectRoot: ".", framework: scan.framework, language: scan.language,
        dependencies: scan.dependencies, components, tests,
        services, utilities: normalize(scan.utilities), hooks: normalize(scan.hooks),
        generic: normalize(scan.generic), revision: randomUUID()
      });
      const history = await new GitIntelligence(path.join(this.root, ".git")).scan();
      const artifacts: Record<string, unknown> = {
        "files.json": graph.files, "features.json": graph.features, "routes.json": graph.routes,
        "apis.json": graph.apis, "database.json": graph.database, "relationships.json": graph.relationships,
        "dependencies.json": scan.dependencies, "components.json": components, "tests.json": tests,
        "services.json": services, "utilities.json": normalize(scan.utilities), "hooks.json": normalize(scan.hooks),
        "generic.json": normalize(scan.generic)
      };
      await writeJsonAtomic(this.statePath, { status: "updating", startedAt: new Date().toISOString() });
      try {
        for (const [name, value] of Object.entries(artifacts)) {
          await writeJsonAtomic(path.join(this.knowledgeDir, name), value);
        }
        await writeJsonAtomic(path.join(this.brainDir, this.config.historyDir, "commits.json"), history);
        if (options.instructions !== false && this.config.generateAgentInstructions) {
          await new InstructionGenerator().generateAll(this.root, graph, this.config.brainDir, this.config.knowledgeDir);
        }
        if (options.sqlite) {
          const { SQLiteHelper } = await import("@project-brain/shared");
          const db = new SQLiteHelper(path.join(this.knowledgeDir, "brain.db"));
          try {
            await db.initSchema();
            await db.clearAll();
            for (const file of files.values()) await db.insertFile(file);
            for (const feature of graph.features) await db.insertFeature(feature);
          } finally { await db.close(); }
        }
        await writeJsonAtomic(this.graphPath, graph);
        await writeJsonAtomic(this.statePath, { status: "current", revision: (graph as any).revision, updatedAt: graph.generatedAt, fingerprint });
        return { graph, history };
      } catch (error) {
        await writeJsonAtomic(this.statePath, { status: "failed", error: String(error) });
        throw error;
      }
    });
  }

  async readStatus() {
    const state = await fs.readJson(this.statePath).catch(() => ({ status: "unknown" }));
    const graph = await fs.readJson(this.graphPath).catch(() => null);
    const consistent = Boolean(graph && state.status === "current" && graph.revision === state.revision);
    return { state, graph, consistent };
  }
}
