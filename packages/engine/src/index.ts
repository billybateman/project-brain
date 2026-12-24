import fs from "fs-extra";
import lockfile from "proper-lockfile";
import { RevisionStore, RevisionBundle } from "./revisions";
import path from "path";
import { execFileSync } from "child_process";
import { createHash, randomUUID } from "crypto";
import { IncrementalScanner, FileScanner, normalizePath, IndexCache, IndexStats, INDEX_VERSION, resolveLocalImports } from "@project-brain/scanner";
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
  get indexPath() { return path.join(this.brainDir,this.config.cacheDir,"file-index.json"); }

  async withLock<T>(fn: (assertLease:()=>void) => Promise<T>): Promise<T> {
    await fs.ensureDir(this.brainDir);
    const realRoot = await fs.realpath(this.root);
    const realBrain = await fs.realpath(this.brainDir);
    if (!realBrain.startsWith(realRoot + path.sep)) throw new Error("Intelligence directory must stay within the repository.");
    for (const directory of [this.knowledgeDir,path.join(this.brainDir,this.config.historyDir),path.join(this.brainDir,this.config.cacheDir)]) {
      if (await fs.pathExists(directory)) {
        const resolved = await fs.realpath(directory);
        if (!resolved.startsWith(realBrain + path.sep)) throw new Error("Intelligence subdirectory resolves outside its root.");
      }
    }
    const leasePath=path.join(this.brainDir,"sync.lock");
    let compromised:Error|undefined;
    const release=await lockfile.lock(this.brainDir,{
      lockfilePath:leasePath,realpath:true,stale:30000,update:5000,
      retries:{retries:65,minTimeout:1000,maxTimeout:1000,factor:1},
      onCompromised:error=>{compromised=error;}
    });
    try {
      const assertLease=()=>{if(compromised) throw compromised;};
      const result=await fn(assertLease);
      assertLease();
      return result;
    } finally { await release(); }
  }

  get revisions(){return new RevisionStore(this);}

  async readKnowledge(){
    const committed=await this.revisions.current();
    if(committed) return {graph:committed.graph,history:committed.history,state:committed.state};
    const graph=await fs.readJson(this.graphPath).catch(()=>null);
    const history=await fs.readJson(path.join(this.brainDir,this.config.historyDir,"commits.json")).catch(()=>({commits:[]}));
    const state=await fs.readJson(this.statePath).catch(()=>({status:"unknown"}));
    return {graph:state.status==="updating"||state.status==="failed"?null:graph,history,state};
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
    return this.withLock(async (assertLease) => {
      const fingerprint = await this.fingerprint();
      const previous = await this.readStatus();
      const existingRevision=await this.revisions.current();
      if(!existingRevision&&previous.consistent&&previous.graph?.revision&&previous.state.revision===previous.graph.revision) {
        // Older installations already have a consistent graph and history. Adopt them
        // as the initial committed revision before attempting to rewrite projections.
        const legacy=await this.readKnowledge();
        const bundle:RevisionBundle={version:1,revision:legacy.graph.revision,graph:legacy.graph,history:legacy.history,state:legacy.state};
        assertLease();
        await this.revisions.prepare(bundle);
        await this.revisions.commit(bundle.revision);
      }
      if (!options.force && !options.sqlite && previous.consistent && await this.revisions.current() && previous.state.indexVersion === INDEX_VERSION && previous.state.fingerprint === fingerprint) {
        const {history}=await this.readKnowledge();
        const total=Object.keys(previous.graph.files||{}).length;
        const stats:IndexStats={total,indexed:0,reused:total,added:0,modified:0,deleted:0,databaseRebuilt:false};
        return { graph: previous.graph as Awaited<ReturnType<KnowledgeGraphBuilder["build"]>>, history, stats };
      }
      const cache:IndexCache|undefined = options.force ? undefined : await fs.readJson(this.indexPath).catch(()=>undefined);
      const {scan,cache:nextCache,stats}=await new IncrementalScanner().scan(this.root,this.config,cache);
      const abs = (p:string) => normalizePath(path.relative(this.root,p));
      const files = new Map(Object.entries(scan.files).map(([file, info]) => [abs(file), { ...info, path:abs(file), id:abs(file) }]));
      const resolvedImports=await resolveLocalImports(this.root,files);
      for(const [file,info] of files) {
        Object.assign(info,{importSpecifiers:info.imports,imports:resolvedImports.get(file)||[]});
      }
      const normalize = (items: any[]) => items.map(item => ({ ...item, ...(typeof item.file === "string" ? { file:abs(item.file) } : {}), ...(typeof item.path === "string" && path.isAbsolute(item.path) ? { path:abs(item.path) } : {}) }));
      const routes = normalize(scan.routes).map(r=>({...r,id:"route:"+r.method+":"+r.route,path:r.file}));
      const apis = normalize(scan.apis).map(a=>({...a,id:"api:"+a.method+":"+a.endpoint,path:a.file}));
      const database = scan.database.map(t=>({...t,id:"table:"+t.table,
        relationships:t.foreignKeys.flatMap(f=>f.columns.map((sourceColumn,i)=>({
          type:(f.columns.length===1&&t.columns.some(c=>c.name===sourceColumn&&(c.unique||(c.primaryKey&&t.columns.filter(col=>col.primaryKey).length===1)))||t.indexes.some(index=>index.unique&&index.columns.length===f.columns.length&&index.columns.every(c=>f.columns.includes(c))))?"one-to-one":"many-to-one",
          targetTable:f.targetTable,sourceColumn,targetColumn:f.targetColumns[i]
        }))),
        referencedBy:[...files].flatMap(([file,info])=>info.databaseReferences.filter(r=>r.table===t.table).map(r=>({file,line:r.line,kind:r.kind})))
      }));
      const components = normalize(scan.components), tests = normalize(scan.tests), services = normalize(scan.services);
      if (fingerprint !== await this.fingerprint()) throw new Error("Repository changed during scan; retry synchronization.");
      const graph = await new KnowledgeGraphBuilder().build(
        files, routes, apis, database,
        components, tests, services, this.config
      );
      Object.assign(graph, {
        projectRoot: ".", framework: scan.framework, frameworks:scan.frameworks, language: scan.language,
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
      const state={status:"current",revision:(graph as any).revision,updatedAt:graph.generatedAt,fingerprint,indexVersion:INDEX_VERSION,indexStats:stats};
      const bundle:RevisionBundle={version:1,revision:state.revision,graph,history,state};
      assertLease();
      await this.revisions.prepare(bundle);
      await writeJsonAtomic(this.statePath, { status: "updating", startedAt: new Date().toISOString() });
      try {
        for (const [name, value] of Object.entries(artifacts)) {
          assertLease();
          await writeJsonAtomic(path.join(this.knowledgeDir, name), value);
        }
        await writeJsonAtomic(path.join(this.brainDir, this.config.historyDir, "commits.json"), history);
        if (options.instructions !== false && this.config.generateAgentInstructions) {
          await new InstructionGenerator().generateAll(this.root, graph, this.config.brainDir, this.config.knowledgeDir);
        }
        if (options.sqlite || await fs.pathExists(path.join(this.knowledgeDir, "brain.db"))) {
          const { SQLiteHelper } = await import("@project-brain/shared");
          const db = new SQLiteHelper(path.join(this.knowledgeDir, "brain.db"));
          try {
            await db.initSchema();
            await db.clearAll();
            for (const file of files.values()) await db.insertFile(file);
            for (const feature of graph.features) await db.insertFeature(feature);
          } finally { await db.close(); }
        }
        if (fingerprint !== await this.fingerprint()) throw new Error("Repository changed before synchronization completed; retry.");
        assertLease();
        await writeJsonAtomic(this.indexPath,nextCache);
        await writeJsonAtomic(this.graphPath, graph);
        assertLease();
        await this.revisions.commit(bundle.revision);
        await writeJsonAtomic(this.statePath,state);
        await this.revisions.prune().catch(()=>undefined);
        return { graph, history, stats };
      } catch (error) {
        assertLease();
        await writeJsonAtomic(this.statePath, { status: "failed", error: String(error) });
        throw error;
      }
    });
  }

  async diff():Promise<{added:string[];modified:string[];deleted:string[];unchanged:number}> {
    const {graph}=await this.readStatus();
    const prior=graph?.files||{};
    const added:string[]=[],modified:string[]=[],seen=new Set<string>();
    let unchanged=0;
    for(const file of await new FileScanner().inventory(this.root,this.config)) {
      const relative=normalizePath(path.relative(this.root,file));
      seen.add(relative);
      const hash=createHash("sha256").update(await fs.readFile(file)).digest("hex");
      if(!Object.prototype.hasOwnProperty.call(prior,relative)) added.push(relative);
      else if(prior[relative].contentHash!==hash) modified.push(relative);
      else unchanged++;
    }
    return {added,modified,deleted:Object.keys(prior).filter(file=>!seen.has(file)).sort(),unchanged};
  }

  async removeDerivedKnowledge(): Promise<void> {
    await this.withLock(async()=>{
      for (const name of ["knowledge-graph.json","files.json","features.json","routes.json","apis.json","database.json","relationships.json","dependencies.json","components.json","tests.json","services.json","utilities.json","hooks.json","generic.json","brain.db"]) {
        await fs.remove(path.join(this.knowledgeDir,name));
      }
      await fs.remove(this.statePath);
      await fs.remove(this.indexPath);
      await this.revisions.remove();
    });
  }

  async readStatus() {
    const knowledge=await this.readKnowledge();
    const {state,graph}=knowledge;
    const projectionState=await fs.readJson(this.statePath).catch(()=>({status:"unknown"}));
    const projectedGraph=await fs.readJson(this.graphPath).catch(()=>null);
    let consistent=Boolean(graph&&state.status==="current"&&state.indexVersion===INDEX_VERSION&&graph.revision===state.revision&&projectionState.status==="current"&&projectionState.revision===state.revision&&JSON.stringify(projectedGraph)===JSON.stringify(graph));
    if (consistent) {
      for (const [name,key] of Object.entries({"files.json":"files","features.json":"features","routes.json":"routes","apis.json":"apis","database.json":"database","relationships.json":"relationships","dependencies.json":"dependencies","components.json":"components","tests.json":"tests","services.json":"services","utilities.json":"utilities","hooks.json":"hooks","generic.json":"generic"})) {
        const artifact = await fs.readJson(path.join(this.knowledgeDir,name)).catch(()=>null);
        if (artifact === null || JSON.stringify(artifact) !== JSON.stringify(graph[key])) { consistent=false; break; }
      }
      const history = await fs.readJson(path.join(this.brainDir,this.config.historyDir,"commits.json")).catch(()=>null);
      if (!Array.isArray(history?.commits)||JSON.stringify(history)!==JSON.stringify(knowledge.history)) consistent=false;
    }
    return { state, graph, consistent, projectionState };
  }
}
export * from "./memory";

export * from "./revisions";
