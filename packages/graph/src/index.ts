import { KnowledgeGraph, FeatureNode, RouteNode, ApiNode, DatabaseNode } from "@project-brain/types";
import { JsonHelper } from "@project-brain/shared";

export class KnowledgeGraphBuilder {
  constructor(private routes: RouteNode[] = [], private apis: ApiNode[] = [], private database: DatabaseNode[] = []) {}

  async build(
    scannedFiles: Map<string, { path: string; type: string; imports?: string[] }>,
    routes: any[],
    apis: any[],
    database: any[],
    components: any[],
    tests: any[],
    services: any[],
    config: any
  ): Promise<KnowledgeGraph> {
    const features = this.buildFeatureGraph(scannedFiles, routes, apis, database, components, tests, services);
    const relationships = this.buildRelationships(routes, apis, database, components, tests, services, scannedFiles);

    const featureNodes: FeatureNode[] = Array.from(features.values()).map(f => ({
      id: f.name.toLowerCase().replace(/\s+/g, "-"),
      name: f.name,
      description: f.description || `${f.routes.length} routes, ${f.apis.length} APIs, ${f.tables.length} tables`,
      routes: Array.from(new Set(f.routes)),
      pages: Array.from(new Set(f.pages)),
      apis: Array.from(new Set(f.apis)),
      services: Array.from(new Set(f.services)),
      tables: Array.from(new Set(f.tables)),
      tests: Array.from(new Set(f.tests)),
      components: Array.from(new Set(f.components)),
      controllers: Array.from(new Set(f.controllers)),
      folder: f.folder,
      status: "active" as const,
    }));

    return {
      generatedAt: new Date().toISOString(),
      projectRoot: "",
      frameworks: [],
      features: featureNodes,
      routes: routes as any,
      apis: apis as any,
      database: database as any,
      files: Object.fromEntries(scannedFiles) as any,
      dependencies: [],
      relationships,
    };
  }

  buildFeatureGraph(
    scannedFiles: Map<string, { path: string; type: string }>,
    routes: any[],
    apis: any[],
    database: any[],
    components: any[],
    tests: any[],
    services: any[]
  ): Map<string, any> {
    const features = new Map<string, any>();

    const getFolder = (filepath: string): string => {
      const parts = filepath.replace(/\\/g, "/").split("/");
      const srcIdx = parts.findIndex(p => p === "src" || p === "app" || p === "packages");
      if (srcIdx >= 0 && srcIdx + 1 < parts.length) {
        const next = parts[srcIdx + 1];
        if (["features","modules","domains"].includes(next) && srcIdx + 2 < parts.length) return parts[srcIdx + 2];
        return next;
      }
      return "root";
    };

    const getFeatureName = (filepath: string): string => {
      const folder = getFolder(filepath);
      const nameMap: Record<string, string> = {
        auth: "Authentication",
        login: "Authentication",
        register: "Authentication",
        user: "User Management",
        users: "User Management",
        profile: "User Management",
        billing: "Billing",
        payment: "Billing",
        dashboard: "Dashboard",
        admin: "Admin",
        api: "API",
        component: "Components",
        layout: "Layout",
        settings: "Settings",
        config: "Configuration",
      };
      return nameMap[folder.toLowerCase()] || folder.charAt(0).toUpperCase() + folder.slice(1);
    };

    for (const [filepath, info] of scannedFiles) {
      const feature = getFeatureName(filepath);
      if (!features.has(feature)) {
        features.set(feature, {
          name: feature,
          folder: getFolder(filepath),
          routes: [], apis: [], pages: [], services: [], tables: [], tests: [], components: [], controllers: []
        });
      }
      const f = features.get(feature);
      if (info.type === "page" || filepath.includes("/pages/")) f.pages.push(filepath);
      if (info.type === "controller") f.controllers.push(filepath);
      if (info.type === "service") f.services.push(filepath);
      if (info.type === "component") f.components.push(filepath);
    }

    routes.forEach(r => {
      const f = getFeatureName(r.file);
      if (features.has(f)) { features.get(f).routes.push(r.route); features.get(f).pages.push(r.file); }
    });

    apis.forEach(a => {
      const f = getFeatureName(a.file);
      if (features.has(f)) {
        features.get(f).apis.push(a.endpoint);
        if (a.controller) features.get(f).controllers.push(a.file);
      }
    });

    database.forEach(t => {
      const f = "Database";
      if (!features.has(f)) {
         features.set(f, { name: f, folder: "database", routes: [], apis: [], pages: [], services: [], tables: [], tests: [], components: [], controllers: [] });
      }
      features.get(f).tables.push(t.table);
    });

    services.forEach(s => {
      const f = getFeatureName(s.file);
      if (features.has(f)) features.get(f).services.push(s.file);
    });

    components.forEach(c => {
      const f = getFeatureName(c.file);
      if (features.has(f)) features.get(f).components.push(c.file);
    });

    tests.forEach(t => {
      const f = getFeatureName(t.file);
      if (features.has(f)) features.get(f).tests.push(t.file);
    });

    return features;
  }

  buildRelationships(
    routes: any[],
    apis: any[],
    database: any[],
    components: any[],
    tests: any[],
    services: any[],
    scannedFiles: Map<string, any>
  ): any[] {
    const relationships: any[] = [];

    // File imports
    scannedFiles.forEach((info, filePath) => {
        (info.imports || []).forEach((imp: string) => {
            relationships.push({ from: filePath, to: imp, type: "imports" });
        });
    });

    routes.forEach(r => {
      relationships.push({ from: `route:${r.route}`, to: r.file, type: "contains" });
      if (r.controller) relationships.push({ from: `route:${r.route}`, to: `controller:${r.controller}`, type: "implements" });
    });

    apis.forEach(a => {
      relationships.push({ from: `api:${a.method}:${a.endpoint}`, to: a.file, type: "contains" });
      if (a.controller) relationships.push({ from: `api:${a.endpoint}`, to: `controller:${a.controller}`, type: "implements" });


      services.forEach(s => {
        if (a.controller && s.name.toLowerCase().includes(a.controller.toLowerCase().replace("controller", ""))) {
          relationships.push({ from: `api:${a.endpoint}`, to: `service:${s.name}`, type: "calls" });
        }
      });
    });

    services.forEach(s => {
      s.dependencies?.forEach((dep: string) => {
        if (dep.toLowerCase().includes("service")) {
          relationships.push({ from: `service:${s.name}`, to: `service:${dep}`, type: "calls" });
        }

      });
    });

    for(const t of database) {
      for(const file of t.sources||[]) relationships.push({from:"table:"+t.table,to:file,type:"contains"});
      for(const fk of t.foreignKeys||[]) relationships.push({from:"table:"+t.table,to:"table:"+fk.targetTable,type:"references"});
      for(const ref of t.referencedBy||[]) relationships.push({from:ref.file,to:"table:"+t.table,type:"references"});
    }
    components.forEach(c => relationships.push({ from: `component:${c.name}`, to: c.file, type: "contains" }));
    services.forEach(s => relationships.push({ from: `service:${s.name}`, to: s.file, type: "contains" }));

    return relationships;
  }

  detectSchemaDrift(current: KnowledgeGraph, previous: KnowledgeGraph): any[] {
    const drift: any[] = [];
    const prevTables = new Map(previous.database.map(t => [t.table, t]));

    current.database.forEach(currTable => {
      const prevTable = prevTables.get(currTable.table);
      if (!prevTable) {
        drift.push({ type: "table-added", table: currTable.table });
      } else {
        const prevCols = new Set((prevTable.columns || []).map(c => c.name));
        (currTable.columns || []).forEach(currCol => {
          if (!prevCols.has(currCol.name)) {
            drift.push({ type: "column-added", table: currTable.table, column: currCol.name });
          } else {
            const prior = prevTable.columns.find(c=>c.name===currCol.name);
            if(prior&&(prior.type!==currCol.type||prior.nullable!==currCol.nullable||prior.primaryKey!==currCol.primaryKey||Boolean(prior.unique)!==Boolean(currCol.unique))) drift.push({type:"column-changed",table:currTable.table,column:currCol.name});
          }
        });
        const compare=(kind:string,before:any[],after:any[])=>{
          const canonical=(items:any[])=>items.map(item=>JSON.stringify(item)).sort();
          if(JSON.stringify(canonical(before))!==JSON.stringify(canonical(after)))drift.push({type:kind+"-changed",table:currTable.table});
        };
        compare("indexes",prevTable.indexes||[],currTable.indexes||[]);
        compare("foreign-keys",prevTable.foreignKeys||[],currTable.foreignKeys||[]);
        for(const prior of prevTable.columns||[]) if(!(currTable.columns||[]).some(c=>c.name===prior.name)) drift.push({type:"column-removed",table:currTable.table,column:prior.name});
      }
    });

    prevTables.forEach((prevTable, tableName) => {
      if (!current.database.find(t => t.table === tableName)) {
        drift.push({ type: "table-removed", table: tableName });
      }
    });

    return drift;
  }

  generateMermaid(graph: KnowledgeGraph): string {
    let mermaid = "graph TD\n";
    graph.relationships.forEach(rel => {
      mermaid += `  ${rel.from.replace(/[:/\\.-]/g, "_")} -->|${rel.type}| ${rel.to.replace(/[:/\\.-]/g, "_")}\n`;
    });
    return mermaid;
  }

  merge(existing: any, updated: any): any {
    return { ...existing, ...updated, generatedAt: new Date().toISOString() };
  }

  serialize(graph: KnowledgeGraph): string {
    return JSON.stringify(graph, null, 2);
  }

  deserialize(data: string): KnowledgeGraph {
    return JSON.parse(data);
  }

  async save(graph: KnowledgeGraph, filepath: string): Promise<void> {
    await JsonHelper.writeJson(filepath, graph);
  }

  async load(filepath: string): Promise<KnowledgeGraph | null> {
    try {
      const data = await JsonHelper.readJson<KnowledgeGraph>(filepath);
      return data;
    } catch { return null; }
  }
}
