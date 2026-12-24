import { Intent, KnowledgeGraph, Commit, ProjectFile, RouteNode, ApiNode, DatabaseNode } from "@project-brain/types";
import { JsonHelper } from "@project-brain/shared";
import { detectIntent as detectIntentRaw, resolveFeature, ParsedIntent } from "./intent";
import { resolveRelatedFiles } from "./related";
import { terms, rankFiles, findExisting, matchTables, FileEvidence, SymbolMatch } from "./architecture";
export * from "./architecture";
export { resolveRelatedFiles } from "./related";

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
  evidence: FileEvidence[];
  existingImplementations: SymbolMatch[];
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
    const tokens = terms(intent.query);
    return (this.graph.features || []).map(feature => {
      const text = new Set(terms([feature.name, feature.folder, ...(feature.pages||[]), ...(feature.services||[]), ...(feature.components||[]), ...(feature.routes||[]), ...(feature.apis||[])].join(" ")));
      const score = tokens.reduce((sum,k) => sum + (text.has(k) ? 1 : 0), 0);
      return {feature,score};
    }).filter(item=>item.score>0).sort((a,b)=>b.score-a.score||a.feature.name.localeCompare(b.feature.name)).slice(0,3).map(item=>item.feature);
  }

  resolveFiles(featureNodes: any[]): string[] {
    const files = new Set<string>();
    const index = this.graph.files || {};
    for (const f of featureNodes) {
      for (const value of [...(f.pages||[]),...(f.services||[]),...(f.controllers||[]),...(f.components||[]),...(f.tests||[])]) {
        if (Object.prototype.hasOwnProperty.call(index,value)) files.add(value);
      }
      for (const route of this.graph.routes || []) if (f.routes?.includes(route.route) && (route as any).file) files.add((route as any).file);
      for (const api of this.graph.apis || []) if (f.apis?.includes(api.endpoint) && (api as any).file) files.add((api as any).file);
    }
    return Array.from(files).filter(f=>Object.prototype.hasOwnProperty.call(index,f));
  }

  resolveRoutes(featureNodes: any[]): any[] {
    const routeSet = new Set<string>();
    for (const f of featureNodes) {
      const fn = f as any;
      (fn.routes || []).forEach((r: any) => routeSet.add(typeof r === "string" ? r : JSON.stringify(r)));
    }
    return [...routeSet].map(s => {
      try {
        return JSON.parse(s);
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

    const limit=Number.isFinite(options.maxFiles)?Math.max(0,Math.min(100,Math.floor(options.maxFiles!))):20;
    const evidence=rankFiles(this.graph,query,this.resolveFiles(featureNodes)).slice(0,limit);
    const files=evidence.map(item=>item.file);
    const routes = this.resolveRoutes(featureNodes);
    const apis = this.resolveApis(featureNodes);
    const tables = [...new Map([...matchTables(this.graph,query),...this.resolveTables(featureNodes)].map(t=>[t.table,t])).values()];
    const tests = this.resolveTests(featureNodes);
    const history = featureNodes.length > 0 ? this.resolveHistory(featureNodes[0]?.name || "") : [];

    const relatedFiles = resolveRelatedFiles(files, this.graph as any);

    return {
      query,
      evidence,
      existingImplementations:findExisting(this.graph,query),
      feature: featureNodes[0]?.name,
      featureNodes,
      routes,
      apis,
      database: tables,
      files,
      tests,
      services: [...new Set(featureNodes.flatMap(f=>f.services||[]))],
      history,
      relatedFiles: relatedFiles.slice(0, 10),
      scope: intent.scope || "repository",
    };
  }
}

export const contextBuilder = new ContextBuilder({} as KnowledgeGraph);
