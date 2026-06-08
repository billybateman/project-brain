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

  detectIntent(query: string): ParsedIntent {
    return detectIntentRaw(query);
  }

  resolveFeature(intent: ParsedIntent): any[] {
    const matched = resolveFeature(intent, this.graph as any);

    // Fallback: search for keywords in graph if intent resolver misses
    if (matched.length === 0) {
      const keywords = intent.keywords;
      const found = (this.graph.features || []).filter(f =>
        keywords.some(k => f.name.toLowerCase().includes(k))
      );
      return found.slice(0, 3);
    }

    return matched;
  }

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
    return [...routeSet].map(s => {
      try {
        const parsed = JSON.parse(s);
        return parsed;
      } catch {
        return (this.graph as any).routes?.find((r: any) => r.route === s) || { route: s };
      }
    });
  }

  resolveApis(featureNodes: any[]): any[] {
    const apiSet = new Set<string>();
    for (const f of featureNodes) {
      const fn = f as any;
      (fn.apis || []).forEach((a: string) => apiSet.add(a));
    }
    return [...apiSet].map(s => {
      return (this.graph as any).apis?.find((a: any) => a.endpoint === s) || { endpoint: s };
    });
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

  async buildContext(query: string, options: { maxFiles?: number } = { maxFiles: 20 }): Promise<BuiltContext> {
    const intent = this.detectIntent(query);
    const featureNodes = this.resolveFeature(intent);

    let files = this.resolveFiles(featureNodes);
    const routes = this.resolveRoutes(featureNodes);
    const apis = this.resolveApis(featureNodes);
    const tables = this.resolveTables(featureNodes);
    const tests = this.resolveTests(featureNodes);
    const history = featureNodes.length > 0 ? this.resolveHistory(featureNodes[0]?.name || "") : [];

    // Pruning logic: keep file list manageable
    if (files.length > (options.maxFiles || 20)) {
        files = files.slice(0, options.maxFiles);
    }

    const relatedFiles = resolveRelatedFiles(files, this.graph as any);

    const context: BuiltContext = {
      query,
      feature: intent.feature || featureNodes[0]?.name,
      featureNodes,
      routes,
      apis,
      database: tables,
      files,
      tests,
      services: [],
      history,
      relatedFiles: relatedFiles.slice(0, 10), // Prune related files too
      scope: intent.scope || "repository",
    };

    return context;
  }
}

export const contextBuilder = new ContextBuilder({} as KnowledgeGraph);
