import readline from "readline";
import { KnowledgeGraph, Context } from "@project-brain/types";
import { Logger } from "@project-brain/shared";

export class MCPServer {
  private graph: KnowledgeGraph;
  private logger: Logger;

  constructor() {
    this.graph = {
      generatedAt: new Date().toISOString(),
      projectRoot: "",
      features: [],
      routes: [],
      apis: [],
      database: [],
      files: {},
      dependencies: [],
      relationships: [],
    };
    this.logger = new Logger({ prefix: "mcp-server" });
  }

  /**
   * Get context for a query.
   */
  get_context(query: string, options?: any): Context {
    return {
      query,
      scope: "repository",
      featureNodes: [],
      routes: [],
      apis: [],
      database: [],
      files: [],
      tests: [],
      services: [],
      history: [],
      relatedFiles: [],
    };
  }

  /**
   * Get feature by name.
   */
  get_feature(name: string): any {
    return this.graph.features?.find((f) => f.name === name);
  }

  /**
   * Get route by path.
   */
  get_route(path: string): any {
    return this.graph.routes?.find((r) => r.route === path);
  }

  /**
   * Get API by endpoint.
   */
  get_api(endpoint: string): any {
    return this.graph.apis?.find((a) => a.endpoint === endpoint);
  }

  /**
   * Get database table by name.
   */
  get_table(name: string): any {
    return this.graph.database?.find((d) => d.table === name);
  }

  /**
   * Get git history.
   */
  get_history(limit?: number): any[] {
    return [];
  }

  /**
   * Get related files for a given file.
   */
  get_related_files(filepath: string): string[] {
    return [];
  }

  /**
   * Set the knowledge graph.
   */
  setGraph(graph: KnowledgeGraph): void {
    this.graph = graph;
  }
}

/**
 * Start MCP server on stdio.
 */
export async function serve(config: any): Promise<void> {
  const server = new MCPServer();
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  rl.on("line", (line) => {
    try {
      const request = JSON.parse(line);
      const result = handleRequest(server, request);
      process.stdout.write(JSON.stringify(result) + "\n");
    } catch (error) {
      server.logger.error("Failed to handle request", error);
    }
  });
}

function handleRequest(server: MCPServer, request: any): any {
  switch (request.method) {
    case "get_context":
      return server.get_context(request.params.query);
    case "get_feature":
      return server.get_feature(request.params.name);
    default:
      return { error: "Unknown method" };
  }
}
