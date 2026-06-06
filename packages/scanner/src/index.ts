import { FileScanner } from "./scanners/file-scanner";
import { RouteScanner } from "./scanners/route-scanner";
import { ApiScanner } from "./scanners/api-scanner";
import { DbScanner } from "./scanners/db-scanner";
import { ComponentScanner } from "./scanners/component-scanner";
import { TestScanner } from "./scanners/test-scanner";
import { DependencyScanner } from "./scanners/dependency-scanner";
import { ScanResult, ProjectConfig } from "@project-brain/types";
import { Logger } from "@project-brain/shared";

export class Scanner {
  private fileScanner: FileScanner;
  private routeScanner: RouteScanner;
  private apiScanner: ApiScanner;
  private dbScanner: DbScanner;
  private componentScanner: ComponentScanner;
  private testScanner: TestScanner;
  private dependencyScanner: DependencyScanner;
  private logger: Logger;

  constructor(config: ProjectConfig) {
    this.logger = new Logger({ prefix: "scanner" });
    this.fileScanner = new FileScanner();
    this.routeScanner = new RouteScanner();
    this.apiScanner = new ApiScanner();
    this.dbScanner = new DbScanner();
    this.componentScanner = new ComponentScanner();
    this.testScanner = new TestScanner();
    this.dependencyScanner = new DependencyScanner();
  }

  /**
   * Run all scanners and return combined results.
   */
  async scan(projectRoot: string, config: ProjectConfig): Promise<ScanResult> {
    this.logger.info("Starting full scan...");

    const files = await this.fileScanner.scan(projectRoot);
    const fileArray = Array.from(files.values());

    const [routes, apis, database, components, tests, dependencies] = await Promise.all([
      this.routeScanner.scan(projectRoot, files, config),
      this.apiScanner.scan(projectRoot, fileArray),
      this.dbScanner.scan(projectRoot, fileArray),
      this.componentScanner.scan(projectRoot, fileArray),
      this.testScanner.scan(projectRoot, fileArray),
      this.dependencyScanner.scan(projectRoot),
    ]);

    return {
      files,
      routes,
      apis,
      database,
      components,
      tests,
      services: [],
      framework: config.framework,
      language: config.language,
    };
  }
}

export { FileScanner } from "./scanners/file-scanner";
export { RouteScanner } from "./scanners/route-scanner";
export { ApiScanner } from "./scanners/api-scanner";
export { DbScanner } from "./scanners/db-scanner";
export { ComponentScanner } from "./scanners/component-scanner";
export { TestScanner } from "./scanners/test-scanner";
export { DependencyScanner } from "./scanners/dependency-scanner";
export { Parser } from "@project-brain/parser";
