import fs from "fs-extra";
import path from "path";
import { KnowledgeGraph, Context, FeatureNode } from "@project-brain/types";
import { IntelligenceEngine, ProjectMemory } from "@project-brain/engine";
import { FileScanner } from "@project-brain/scanner";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";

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
      const engine = await IntelligenceEngine.open(this.projectRoot);
      if(request.tool==="get_memory") return {tool:request.tool,result:await new ProjectMemory(engine).list()};
      const { graph, history: historyData } = await engine.synchronize();
      const history = historyData.commits || historyData;

      switch (request.tool) {
        case "get_context": return { tool: "get_context", result: { ...await this.getContext(request.params, graph, history), memory:await new ProjectMemory(engine).forContext(String(request.params.query||"")) } };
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
    const query = String(params.query || "");
    if (!query.trim()) return [];
    const engine = await IntelligenceEngine.open(this.projectRoot);
    const results: any[] = [];
    for (const fullPath of await new FileScanner().inventory(this.projectRoot,engine.config)) {
      if (!/\.(?:ts|tsx|js|jsx|mjs|cjs|py|php|rb|go|rs|sql|prisma|graphql|json|yaml|yml|html|css|md|toml)$/i.test(fullPath)) continue;
      const content = await fs.readFile(fullPath,"utf8");
      if (content.includes(query)) results.push({ file:path.relative(this.projectRoot,fullPath),matches:1 });
      if (results.length >= 50) break;
    }
    return results;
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

  async serve(): Promise<void> {
    const server = new Server({name:"project-brain",version:require("../package.json").version},{capabilities:{tools:{}}});
    const definitions: Record<string,{description:string;properties:Record<string,unknown>;required:string[]}> = {};
    const add = (name:string, description:string, parameter?:string) => {
      definitions[name]={description,properties:parameter?{[parameter]:{type:"string"}}:{},required:parameter?[parameter]:[]};
    };
    add("get_context","Generate fresh repository context","query");
    add("get_memory","Read active user-recorded project knowledge");
    add("get_feature","Find an indexed feature","name");
    add("get_route","Find a route","route");
    add("get_api","Find an API endpoint","endpoint");
    add("get_table","Find a database table","table");
    add("get_history","Retrieve recent Git commits");
    add("get_related_files","Find indexed related files","file");
    add("search_code","Search eligible source files","query");
    add("get_impact_analysis","Find graph relationships","target");
    add("get_history_summary","Summarize feature history");
    add("get_graph","Return Mermaid relationship graph");
    server.setRequestHandler(ListToolsRequestSchema,async()=>({tools:Object.entries(definitions).map(([name,d])=>({name,description:d.description,inputSchema:{type:"object" as const,properties:d.properties,required:d.required,additionalProperties:false}}))}));
    server.setRequestHandler(CallToolRequestSchema,async({params})=>{
      const d=definitions[params.name];
      const supplied=params.arguments||{};
      if(!d||d.required.some(k=>typeof supplied[k]!=="string"||!String(supplied[k]).trim())) return {content:[{type:"text" as const,text:"Invalid tool or parameters"}],isError:true};
      const response=await this.handleRequest({tool:params.name,params:supplied});
      return {content:[{type:"text" as const,text:JSON.stringify(response.error||response.result)}],isError:Boolean(response.error)};
    });
    await server.connect(new StdioServerTransport());
  }
}

export const mcpServer = new MCPServer();
