import path from "path";
import fs from "fs-extra";
import { Dependency } from "@project-brain/types";
import { Logger } from "@project-brain/shared";

export class DependencyScanner {
  private logger: Logger;

  constructor() {
    this.logger = new Logger({ prefix: "dependency-scanner" });
  }

  /**
   * Scan project for dependencies.
   */
  async scan(projectRoot: string): Promise<{ name: string; version: string; source: string }[]> {
    const dependencies: { name: string; version: string; source: string }[] = [];

    try {
      // Check package.json
      const packageJsonPath = path.join(projectRoot, "package.json");
      if (await fs.pathExists(packageJsonPath)) {
        const pkg = await fs.readJson(packageJsonPath);
        const deps = pkg.dependencies || {};
        for (const [name, version] of Object.entries(deps)) {
          dependencies.push({ name, version: version as string, source: "package.json" });
        }
      }

      this.logger.info(`Found ${dependencies.length} dependencies`);
    } catch (error) {
      this.logger.error("Failed to scan dependencies", error);
    }

    return dependencies;
  }
}
