import { KnowledgeGraph, ScanResult, RouteNode, ApiNode, DatabaseNode, ProjectConfig, FeatureNode } from "@project-brain/types";
import { Logger } from "@project-brain/shared";

export class KnowledgeGraphBuilder {
  private routes: any[];
  private apis: any[];
  private database: any[];
  private logger: Logger;

  constructor(routes: any[] = [], apis: any[] = [], database: any[] = []) {
    this.routes = routes;
    this.apis = apis;
    this.database = database;
    this.logger = new Logger({ prefix: "knowledge-graph" });
  }

  /**
   * Build full knowledge graph from scan results.
   */
  async build(scannedFiles: Map<any, any>, routes: any[], apis: any[], database: any[], config: ProjectConfig): Promise<any> {
    const graph: KnowledgeGraph = {
      generatedAt: new Date().toISOString(),
      projectRoot: "",
      features: [],
      routes: routes || [],
      apis: apis || [],
      database: database || [],
      files: {},
      dependencies: [],
      relationships: [],
    };

    try {
      graph.features = this.buildFeatureGraph(graph);
      graph.relationships = this.buildRelationships(graph);
      this.logger.info("Knowledge graph built successfully");
    } catch (error) {
      this.logger.error("Failed to build knowledge graph", error);
    }

    return graph;
  }

  /**
   * Group routes/apis/tables into features by folder/namespace.
   */
  buildFeatureGraph(graph: KnowledgeGraph): Map<string, any> {
    const features = new Map<string, FeatureNode>();

    try {
      // Group routes by folder
      if (graph.routes) {
        for (const route of graph.routes) {
          const folder = this.extractFeatureFromPath(route.path);
          if (!features.has(folder)) {
            features.set(folder, {
              id: folder,
              name: folder,
              description: `Feature in ${folder}`,
              routes: [],
              pages: [],
              apis: [],
              services: [],
              tables: [],
              tests: [],
              components: [],
              controllers: [],
              folder,
              status: "active",
            });
          }
          features.get(folder)!.routes.push(route.id);
        }
      }

      // Convert to FeatureNode[]
      graph.features = Array.from(features.values());
    } catch (error) {
      this.logger.error("Failed to build feature graph", error);
    }

    return features;
  }

  /**
   * Extract relationships between nodes.
   */
  buildRelationships(graph: KnowledgeGraph): { from: string; to: string; type: string }[] {
    const relationships: { from: string; to: string; type: string }[] = [];

    try {
      // Placeholder - would extract actual relationships from imports/references
    } catch (error) {
      this.logger.error("Failed to build relationships", error);
    }

    return relationships;
  }

  /**
   * Merge existing graph with updated graph.
   */
  merge(existing: any, updated: any): any {
    try {
      return {
        ...existing,
        ...updated,
        features: [...(existing.features || []), ...(updated.features || [])],
        routes: [...(existing.routes || []), ...(updated.routes || [])],
        apis: [...(existing.apis || []), ...(updated.apis || [])],
        database: [...(existing.database || []), ...(updated.database || [])],
        relationships: [...(existing.relationships || []), ...(updated.relationships || [])],
      };
    } catch {
      return updated;
    }
  }

  /**
   * Serialize graph to JSON string.
   */
  serialize(graph: any): string {
    try {
      return JSON.stringify(graph, null, 2);
    } catch {
      return "{}";
    }
  }

  /**
   * Deserialize JSON string to graph object.
   */
  deserialize(data: string): any {
    try {
      return JSON.parse(data);
    } catch {
      return { features: [], routes: [], apis: [], database: [] };
    }
  }

  private extractFeatureFromPath(filepath: string): string {
    const parts = filepath.split("/");
    for (let i = parts.length - 1; i >= 0; i--) {
      if (parts[i] === "src" || parts[i] === "app" || parts[i] === "lib") {
        return parts[i + 1] || "root";
      }
    }
    return "root";
  }
}
