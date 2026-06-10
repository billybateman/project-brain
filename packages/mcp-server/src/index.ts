import fs from "fs-extra";
import path from "path";
import { KnowledgeGraph, Context, FeatureNode } from "@project-brain/types";
import { JsonHelper } from "@project-brain/shared";

export interface MCPToolRequest {
  tool: string;
  params: Record<string, unknown>;
}

export interface MCPToolResponse {
  tool: string;
  result: unknown;
  error?: string;
}

export class MCPServer {
  private knowledgeDir: string;
  private historyDir: string;
  private brainDir: string;
  private projectRoot: string;

  constructor(projectRoot: string = process.cwd(), brainDir: string = ".project-brain") {
    this.projectRoot = projectRoot;
    this.brainDir = brainDir;
    this.knowledgeDir = path.join(projectRoot, brainDir, "knowledge");
    this.historyDir = path.join(projectRoot, brainDir, "history");
  }

  private async loadKnowledge(): Promise<any> {
    try {
      const graphPath = path.join(this.knowledgeDir, "knowledge-graph.json");
      if (await fs.pathExists(graphPath)) return await fs.readJson(graphPath);
    } catch { /* skip */ }
    return null;
  }

  private async loadHistory(): Promise<any> {
    try {
      const commitsPath = path.join(this.historyDir, "commits.json");
      return await fs.readJson(commitsPath);
    } catch { return { commits: [] }; }
  }

  async handleRequest(request: MCPToolRequest): Promise<MCPToolResponse> {
    try {
      const graph = await this.loadKnowledge();
      const historyData = await this.loadHistory();
      const history = historyData.commits || historyData;

      switch (request.tool) {
        case "get_context": return { tool: "get_context", result: await this.getContext(request.params, graph, history) };
        case "get_feature": return { tool: "get_feature", result: await this.getFeature(request.params, graph) };
        case "get_route": return { tool: "get_route", result: await this.getRoute(request.params, graph) };
        case "get_api": return { tool: "get_api", result: await this.getApi(request.params, graph) };
        case "get_table": return { tool: "get_table", result: await this.getTable(request.params, graph) };
        case "get_history": return { tool: "get_history", result: this.getHistory(request.params, history) };
        case "get_related_files": return { tool: "get_related_files", result: await this.getRelatedFiles(request.params, graph) };
        case "search_code": return { tool: "search_code", result: await this.searchCode(request.params) };
        case "get_impact_analysis": return { tool: "get_impact_analysis", result: await this.getImpactAnalysis(request.params, graph) };
        case "get_history_summary": return { tool: "get_history_summary", result: await this.getHistorySummary(request.params, graph, history) };
        case "get_graph": return { tool: "get_graph", result: await this.getGraph(graph) };
        default: return { tool: request.tool, result: null, error: `Unknown tool: ${request.tool}` };
      }
    } catch (error) {
      return { tool: request.tool, result: null, error: error instanceof Error ? error.message : String(error) };
    }
  }

  private async getContext(params: Record<string, unknown>, graph: any, history: any[]): Promise<any> {
    if (!graph) return null;
    const query = (params.query as string) || "";
    const cbModule = await import("@project-brain/context-builder");
    const builder = new cbModule.ContextBuilder(graph, history);
    return await builder.buildContext(query);
  }

  private async getFeature(params: Record<string, unknown>, graph: any): Promise<FeatureNode | null> {
    if (!graph) return null;
    const name = params.name as string;
    return (graph.features || []).find((f: FeatureNode) => f.name.toLowerCase() === name.toLowerCase() || f.name.toLowerCase().includes(name.toLowerCase())) || null;
  }

  private async getRoute(params: Record<string, unknown>, graph: any): Promise<any | null> {
    if (!graph) return null;
    const route = (params.route as string) || "";
    return (graph.routes || []).find((r: any) => typeof r === "string" ? r === route : r.route === route) || null;
  }

  private async getApi(params: Record<string, unknown>, graph: any): Promise<any | null> {
    if (!graph) return null;
    const endpoint = (params.endpoint as string) || "";
    return (graph.apis || []).find((a: any) => a.endpoint === endpoint) || null;
  }

  private async getTable(params: Record<string, unknown>, graph: any): Promise<any | null> {
    if (!graph) return null;
    const table = (params.table as string) || "";
    return (graph.database || []).find((t: any) => t.table === table) || null;
  }

  private getHistory(params: Record<string, unknown>, history: any[]): any {
    const limit = (params.limit as number) || 20;
    const feature = (params.feature as string) || "";
    let commits = history || [];
    if (feature) commits = commits.filter((c: any) => c.message.toLowerCase().includes(feature.toLowerCase()));
    return commits.slice(0, limit);
  }

  private async getRelatedFiles(params: Record<string, unknown>, graph: any): Promise<string[]> {
    if (!graph) return [];
    const file = (params.file as string) || "";
    const files = graph.files || {};
    const importGraph = new Map<string, Set<string>>();
    for (const f of Object.keys(files)) importGraph.set(f, new Set([...(files[f] as any)?.imports || []]));
    const visited = new Set<string>();
    function dfs(f: string, depth: number): void {
      if (depth > 3 || visited.has(f)) return;
      visited.add(f);
      for (const dep of importGraph.get(f) || []) dfs(dep, depth + 1);
    }
    dfs(file, 0);
    return Array.from(visited);
  }

  private async searchCode(params: Record<string, unknown>): Promise<any[]> {
    const query = params.query as string;
    const results: any[] = [];
    const walk = async (dir: string) => {
       const entries = await fs.readdir(dir, { withFileTypes: true });
       for (const entry of entries) {
          const fullPath = path.join(dir, entry.name);
          if (entry.isDirectory()) {
             if (["node_modules", ".git", "dist", "build"].includes(entry.name)) continue;
             await walk(fullPath);
          } else if (entry.isFile()) {
             const content = await fs.readFile(fullPath, "utf-8");
             if (content.includes(query)) {
                results.push({ file: fullPath, matches: 1 });
             }
          }
       }
    };
    await walk(this.projectRoot);
    return results.slice(0, 50);
  }

  private async getImpactAnalysis(params: Record<string, unknown>, graph: any): Promise<any> {
     if (!graph) return null;
     const target = params.target as string;
     const impacts = (graph.relationships || []).filter((r: any) => r.to === target || r.from === target);
     return { target, impacts };
  }

  private async getHistorySummary(params: Record<string, unknown>, graph: any, history: any[]): Promise<any> {
     if (!graph || !history) return null;
     const giModule = await import("@project-brain/git-intelligence");
     const engine = new giModule.ChangeAttributionEngine();
     const summary = engine.attributeCommitsToFeatures(history, graph.features || []);
     return summary;
  }

  private async getGraph(graph: any): Promise<string | null> {
     if (!graph) return null;
     const graphModule = await import("@project-brain/graph");
     const builder = new graphModule.KnowledgeGraphBuilder();
     return builder.generateMermaid(graph);
  }

  async serve(config?: { brainDir?: string }): Promise<void> {
    const brainDir = config?.brainDir || ".project-brain";
    const server = new MCPServer(process.cwd(), brainDir);

    console.log("Project Brain MCP Server running on stdio...");

    process.stdin.setEncoding("utf-8");
    process.stdin.on("data", async (chunk: Buffer) => {
      const lines = chunk.toString().split("\n").filter(l => l.trim());
      for (const line of lines) {
        try {
          const req = JSON.parse(line) as MCPToolRequest;
          const res = await server.handleRequest(req);
          process.stdout.write(JSON.stringify(res) + "\n");
        } catch {
          process.stdout.write(JSON.stringify({ tool: "unknown", result: null, error: "Invalid request" }) + "\n");
        }
      }
    });
  }
}

export const mcpServer = new MCPServer();
