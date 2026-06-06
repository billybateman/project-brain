import { KnowledgeGraph, FeatureNode, RouteNode, ApiNode, DatabaseNode } from "@project-brain/types";
import { JsonHelper } from "@project-brain/shared";

export class KnowledgeGraphBuilder {
  constructor(private routes: RouteNode[] = [], private apis: ApiNode[] = [], private database: DatabaseNode[] = []) {}

  async build(
    scannedFiles: Map<string, { path: string; type: string }>,
    routes: any[],
    apis: any[],
    database: any[],
    components: any[],
    tests: any[],
    config: any
  ): Promise<KnowledgeGraph> {
    const features = this.buildFeatureGraph(scannedFiles, routes, apis, database, components, tests);
    const relationships = this.buildRelationships(routes, apis, database, components, tests);
    const featureNodes: FeatureNode[] = Array.from(features.values()).map(f => ({
      id: f.name,
      name: f.name,
      description: `${f.routes.length} routes, ${f.apis.length} APIs, ${f.tables.length} tables`,
      routes: f.routes,
      pages: f.pages,
      apis: f.apis,
      services: f.services,
      tables: f.tables,
      tests: f.tests,
      components: f.components,
      controllers: f.controllers,
      folder: f.folder,
      status: "active" as const,
    }));

    return {
      generatedAt: new Date().toISOString(),
      projectRoot: "",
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
    tests: any[]
  ): Map<string, any> {
    const features = new Map<string, any>();

    const getFolder = (filepath: string): string => {
      const parts = filepath.split("/");
      const srcIdx = parts.findIndex(p => p === "src" || p === "app" || p === "packages");
      if (srcIdx >= 0 && srcIdx + 1 < parts.length) return parts[srcIdx + 1];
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

    for (const [filepath] of scannedFiles) {
      const feature = getFeatureName(filepath);
      if (!features.has(feature)) features.set(feature, { name: feature, folder: getFolder(filepath), routes: [], apis: [], pages: [], services: [], tables: [], tests: [], components: [], controllers: [] });
    }

    for (const r of routes) {
      const feature = getFeatureName(r.file);
      if (features.has(feature)) features.get(feature).routes.push(r.route);
    }

    for (const a of apis) {
      const feature = "API";
      if (!features.has(feature)) features.set(feature, { name: feature, folder: "api", routes: [], apis: [], pages: [], services: [], tables: [], tests: [], components: [], controllers: [] });
      features.get(feature).apis.push(a.endpoint);
      if (a.controller) features.get(feature).controllers.push(a.controller);
    }

    for (const t of database) {
      const feature = "Database";
      if (!features.has(feature)) features.set(feature, { name: feature, folder: "database", routes: [], apis: [], pages: [], services: [], tables: [], tests: [], components: [], controllers: [] });
      features.get(feature).tables.push(t.table);
    }

    for (const c of components) {
      const feature = getFeatureName(c.file);
      if (features.has(feature)) features.get(feature).components.push(c.name);
    }

    for (const t of tests) {
      const feature = getFeatureName(t.file);
      if (features.has(feature)) features.get(feature).tests.push(t.file);
    }

    return features;
  }

  buildRelationships(routes: any[], apis: any[], database: any[], components: any[], tests: any[]): any[] {
    const relationships: any[] = [];
    for (const r of routes) {
      if (r.controller) relationships.push({ from: `route:${r.route}`, to: `controller:${r.controller}`, type: "implements" as const });
    }
    for (const a of apis) {
      if (a.controller) relationships.push({ from: `api:${a.endpoint}`, to: `controller:${a.controller}`, type: "implements" as const });
      if (a.endpoint) {
        for (const t of database) {
          if (a.endpoint.toLowerCase().includes(t.table.toLowerCase())) relationships.push({ from: `api:${a.endpoint}`, to: `table:${t.table}`, type: "references" as const });
        }
      }
    }
    for (const c of components) {
      relationships.push({ from: `component:${c.name}`, to: `file:${c.file}`, type: "contains" as const });
    }
    return relationships;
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
