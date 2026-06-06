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

  constructor(brainDir: string = ".project-brain") {
    this.brainDir = brainDir;
    this.knowledgeDir = path.join(brainDir, "knowledge");
    this.historyDir = path.join(brainDir, "history");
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
      const history = await this.loadHistory();
      switch (request.tool) {
        case "get_context": return { tool: "get_context", result: await this.getContext(request.params, graph) };
        case "get_feature": return { tool: "get_feature", result: await this.getFeature(request.params, graph) };
        case "get_route": return { tool: "get_route", result: await this.getRoute(request.params, graph) };
        case "get_api": return { tool: "get_api", result: await this.getApi(request.params, graph) };
        case "get_table": return { tool: "get_table", result: await this.getTable(request.params, graph) };
        case "get_history": return { tool: "get_history", result: this.getHistory(request.params, history) };
        case "get_related_files": return { tool: "get_related_files", result: await this.getRelatedFiles(request.params, graph) };
        default: return { tool: request.tool, result: null, error: `Unknown tool: ${request.tool}` };
      }
    } catch (error) {
      return { tool: request.tool, result: null, error: error instanceof Error ? error.message : String(error) };
    }
  }

  private async getContext(params: Record<string, unknown>, graph: any): Promise<Context | null> {
    if (!graph) return null;
    const query = (params.query as string) || "";
    const features = graph.features || [];
    const matchedFeatures = features.filter((f: FeatureNode) => f.routes.length > 0 || f.apis.length > 0).slice(0, 5);
    return {
      query,
      feature: matchedFeatures[0]?.name,
      featureNodes: matchedFeatures,
      routes: graph.routes || [],
      apis: graph.apis || [],
      database: graph.database || [],
      files: [],
      tests: [],
      services: [],
      history: [],
      relatedFiles: [],
      scope: "repository",
    };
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

  private getHistory(params: Record<string, unknown>, history: any): any {
    const limit = (params.limit as number) || 20;
    const feature = (params.feature as string) || "";
    let commits = history?.commits || [];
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

  async serve(config?: { brainDir?: string }): Promise<void> {
    const brainDir = config?.brainDir || ".project-brain";
    const server = new MCPServer(brainDir);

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
