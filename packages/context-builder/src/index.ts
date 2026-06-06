import { Intent, KnowledgeGraph, Commit, ProjectFile, RouteNode, ApiNode, DatabaseNode } from "@project-brain/types";
import { JsonHelper } from "@project-brain/shared";
import { detectIntent as detectIntentRaw, resolveFeature, ParsedIntent } from "./intent";
import { resolveRelatedFiles } from "./related";

export interface BuiltContext {
  query: string;
  feature: string | undefined;
  featureNodes: any[];
  routes: any[];
  apis: any[];
  database: any[];
  files: string[];
  tests: any[];
  services: string[];
  history: Commit[];
  relatedFiles: string[];
  scope: string;
}

export class ContextBuilder {
  private graph: KnowledgeGraph;
  private history: Commit[];

  constructor(graph: KnowledgeGraph, history: Commit[] = []) {
    this.graph = graph;
    this.history = history;
  }

  detectIntent(query: string): any {
    return detectIntentRaw(query);
  }

  resolveFeature(intent: any): any[] { return resolveFeature(intent, this.graph as any); }

  resolveFiles(featureNodes: any[]): string[] {
    const files = new Set<string>();
    for (const f of featureNodes) {
      const fn = f as any;
      (fn.pages || []).forEach((p: string) => p && files.add(p));
      (fn.services || []).forEach((p: string) => p && files.add(p));
      (fn.controllers || []).forEach((p: string) => p && files.add(p));
      (fn.components || []).forEach((p: string) => p && files.add(p));
    }
    return Array.from(files);
  }

  resolveRoutes(featureNodes: any[]): any[] {
    const routeSet = new Set<string>();
    for (const f of featureNodes) {
      const fn = f as any;
      (fn.routes || []).forEach((r: any) => routeSet.add(typeof r === "string" ? r : JSON.stringify(r)));
    }
    return [...routeSet].map(s => { try { return JSON.parse(s); } catch { return { route: s }; } });
  }

  resolveApis(featureNodes: any[]): any[] {
    const apiSet = new Set<string>();
    for (const f of featureNodes) {
      const fn = f as any;
      (fn.apis || []).forEach((a: string) => apiSet.add(a));
    }
    return [...apiSet].map(s => { try { return JSON.parse(s); } catch { return { endpoint: s }; } });
  }

  resolveTables(featureNodes: any[]): any[] {
    const tableSet = new Set<string>();
    for (const f of featureNodes) {
      const fn = f as any;
      (fn.tables || []).forEach((t: string) => tableSet.add(t));
    }
    return [...tableSet].map(t => {
      const found = (this.graph as any).database?.find((d: any) => d.table === t);
      return found || { table: t, columns: [], indexes: [], relationships: [], orm: "unknown" };
    });
  }

  resolveTests(featureNodes: any[]): string[] {
    const tests = new Set<string>();
    for (const f of featureNodes) {
      const fn = f as any;
      (fn.tests || []).forEach((t: string) => tests.add(t));
    }
    return Array.from(tests);
  }

  resolveHistory(featureName: string): any[] {
    if (!featureName) return [];
    return this.history.filter((h: any) => h.message.toLowerCase().includes(featureName.toLowerCase())).slice(0, 10);
  }

  async buildContext(query: string, _options: { maxHistory?: number } = {}): Promise<BuiltContext> {
    const intent = this.detectIntent(query);
    const featureNodes = this.resolveFeature(intent);
    const files = this.resolveFiles(featureNodes);
    const routes = this.resolveRoutes(featureNodes);
    const apis = this.resolveApis(featureNodes);
    const tables = this.resolveTables(featureNodes);
    const tests = this.resolveTests(featureNodes);
    const history = featureNodes.length > 0 ? this.resolveHistory(featureNodes[0]?.name || "") : [];
    const relatedFiles = resolveRelatedFiles(files, this.graph as any);

    const context: BuiltContext = {
      query,
      feature: (intent as any).feature || featureNodes[0]?.name,
      featureNodes,
      routes,
      apis,
      database: tables,
      files,
      tests,
      services: [],
      history,
      relatedFiles,
      scope: (intent as any).scope || "repository",
    };

    const cacheDir = process.env.PROJECT_BRAIN_CACHE_DIR;
    if (cacheDir) await JsonHelper.writeJson(`${cacheDir}/last-context.json`, context);

    return context;
  }
}

export const contextBuilder = new ContextBuilder({} as KnowledgeGraph);
