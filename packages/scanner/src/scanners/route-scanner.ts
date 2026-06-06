import path from "path";
import { RouteNode, ProjectConfig } from "@project-brain/types";
import { Logger, FileHelper } from "@project-brain/shared";
import { Parser } from "@project-brain/parser";

export class RouteScanner {
  private logger: Logger;
  private parser: Parser;

  constructor() {
    this.logger = new Logger({ prefix: "route-scanner" });
    this.parser = new Parser();
  }

  /**
   * Scan project for route definitions.
   */
  async scan(
    projectRoot: string,
    files: Map<any, any>,
    config: ProjectConfig
  ): Promise<{ path: string; route: string; method: string; framework: string }[]> {
    const routes: { path: string; route: string; method: string; framework: string }[] = [];

    try {
      const framework = this.detectFramework(projectRoot);

      for (const [filepath, _] of files) {
        const ext = path.extname(filepath);
        if (this.isRouteFile(filepath) || ext.match(/\.(ts|tsx|js|jsx|vue)$/)) {
          // Placeholder - would read file and parse routes
        }
      }

      this.logger.info(`Found ${routes.length} routes`);
    } catch (error) {
      this.logger.error("Failed to scan routes", error);
    }

    return routes;
  }

  private detectFramework(projectRoot: string): string {
    try {
      if (require("fs").existsSync(path.join(projectRoot, "package.json"))) {
        const pkg = require(path.join(projectRoot, "package.json"));
        const deps = { ...pkg.dependencies, ...pkg.devDependencies };
        
        if (deps.next) return "nextjs";
        if (deps.react) return "react";
        if (deps.express) return "express";
      }
      if (require("fs").existsSync(path.join(projectRoot, "composer.json"))) {
        return "laravel";
      }
    } catch {
      // Return default
    }
    return "unknown";
  }

  private isRouteFile(filepath: string): boolean {
    const ext = path.extname(filepath);
    const basename = path.basename(filepath).toLowerCase();
    const dir = path.dirname(filepath).toLowerCase();
    
    return (
      basename.includes("route") ||
      dir.includes("/routes/") ||
      dir.includes("/pages/") ||
      dir.includes("/app/") ||
      basename === "index." + ext.slice(1) ||
      basename === "page." + ext.slice(1) ||
      basename === "page." + (ext === ".ts" ? "tsx" : "vue")
    );
  }
}
