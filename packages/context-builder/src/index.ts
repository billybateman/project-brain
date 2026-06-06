import { KnowledgeGraph, Context, Intent, FeatureNode, RouteNode, ApiNode, DatabaseNode, Commit } from "@project-brain/types";
import { Logger } from "@project-brain/shared";
import { detectIntent, resolveFeature } from "./intent";

export class ContextBuilder {
  private graph: KnowledgeGraph;
  private history: Commit[];
  private config: any;
  private logger: Logger;

  constructor(graph: KnowledgeGraph, history: Commit[] = [], config: any = {}) {
    this.graph = graph;
    this.history = history;
    this.config = config;
    this.logger = new Logger({ prefix: "context-builder" });
  }

  /**
   * Detect intent from a query string.
   */
  detectIntent(query: string): Intent {
    return detectIntent(query);
  }

  /**
   * Resolve feature nodes from intent.
   */
  resolveFeature(intent: Intent, graph: KnowledgeGraph): FeatureNode[] {
    return resolveFeature(intent, graph);
  }

  /**
   * Resolve files related to a feature.
   */
  resolveFiles(feature: FeatureNode, graph: KnowledgeGraph): string[] {
    const files: string[] = [];

    try {
      files.push(...(feature.routes || []));
      files.push(...(feature.apis || []));
      files.push(...(feature.tables || []));
      files.push(...(feature.components || []));
      files.push(...(feature.controllers || []));
    } catch (error) {
      this.logger.error("Failed to resolve files", error);
    }

    return files;
  }

  /**
   * Resolve routes related to a feature.
   */
  resolveRoutes(feature: FeatureNode, graph: KnowledgeGraph): RouteNode[] {
    const routes: RouteNode[] = [];

    try {
      if (graph.routes && feature.routes) {
        for (const routeId of feature.routes) {
          const route = graph.routes.find((r) => r.id === routeId);
          if (route) routes.push(route);
        }
      }
    } catch (error) {
      this.logger.error("Failed to resolve routes", error);
    }

    return routes;
  }

  /**
   * Resolve APIs related to a feature.
   */
  resolveApis(feature: FeatureNode, graph: KnowledgeGraph): ApiNode[] {
    const apis: ApiNode[] = [];

    try {
      if (graph.apis && feature.apis) {
        for (const apiId of feature.apis) {
          const api = graph.apis.find((a) => a.id === apiId);
          if (api) apis.push(api);
        }
      }
    } catch (error) {
      this.logger.error("Failed to resolve APIs", error);
    }

    return apis;
  }

  /**
   * Resolve database tables related to a feature.
   */
  resolveTables(feature: FeatureNode, graph: KnowledgeGraph): DatabaseNode[] {
    const tables: DatabaseNode[] = [];

    try {
      if (graph.database && feature.tables) {
        for (const tableId of feature.tables) {
          const table = graph.database.find((t) => t.id === tableId);
          if (table) tables.push(table);
        }
      }
    } catch (error) {
      this.logger.error("Failed to resolve tables", error);
    }

    return tables;
  }

  /**
   * Resolve test files related to a feature.
   */
  resolveTests(feature: FeatureNode, graph: KnowledgeGraph): string[] {
    const tests: string[] = [];

    try {
      tests.push(...(feature.tests || []));
    } catch (error) {
      this.logger.error("Failed to resolve tests", error);
    }

    return tests;
  }

  /**
   * Resolve history for a feature.
   */
  resolveHistory(feature: FeatureNode, history: Commit[]): Commit[] {
    try {
      return history.filter((commit) =>
        commit.filesChanged.some((file) => {
          const parts = file.split("/");
          return parts.some((part) => part.includes(feature.name));
        })
      );
    } catch (error) {
      this.logger.error("Failed to resolve history", error);
      return [];
    }
  }

  /**
   * Main pipeline to build context from query.
   */
  buildContext(query: string): Context {
    const context: Context = {
      query,
      feature: undefined,
      featureNodes: [],
      routes: [],
      apis: [],
      database: [],
      files: [],
      tests: [],
      services: [],
      history: [],
      relatedFiles: [],
      scope: "repository",
    };

    try {
      const intent = this.detectIntent(query);
      context.scope = intent.scope;
      context.feature = intent.feature;

      const features = this.resolveFeature(intent, this.graph);
      context.featureNodes = features;

      for (const feature of features) {
        context.files.push(...this.resolveFiles(feature, this.graph));
        context.routes.push(...this.resolveRoutes(feature, this.graph));
        context.apis.push(...this.resolveApis(feature, this.graph));
        context.database.push(...this.resolveTables(feature, this.graph));
        context.tests.push(...this.resolveTests(feature, this.graph));
        context.history.push(...this.resolveHistory(feature, this.history));
      }
    } catch (error) {
      this.logger.error("Failed to build context", error);
    }

    return context;
  }
}
