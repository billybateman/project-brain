import path from "path";
import { FileScanResult, FileScanOptions, FileInfo } from "./scanners/file-scanner";
import { RouteScanResult } from "./scanners/route-scanner";
import { ApiScanResult } from "./scanners/api-scanner";
import { DbScanResult } from "./scanners/db-scanner";
import { ComponentScanResult } from "./scanners/component-scanner";
import { TestScanResult } from "./scanners/test-scanner";
import { DependencyScanResult } from "./scanners/dependency-scanner";
import { ServiceScanResult } from "./scanners/service-scanner";
import { PythonScanResult } from "./scanners/python-scanner";
import { PhpScanResult } from "./scanners/php-scanner";
import { UtilityScanResult } from "./scanners/utility-scanner";
import { HookScanResult } from "./scanners/hook-scanner";
import { GoScanResult } from "./scanners/go-scanner";
import { RustScanResult } from "./scanners/rust-scanner";
import { GenericScanResult } from "./scanners/generic-scanner";

export * from "./scanners/file-scanner";
export * from "./scanners/route-scanner";
export * from "./scanners/api-scanner";
export * from "./scanners/db-scanner";
export * from "./scanners/component-scanner";
export * from "./scanners/test-scanner";
export * from "./scanners/dependency-scanner";
export * from "./scanners/service-scanner";
export * from "./scanners/python-scanner";
export * from "./scanners/php-scanner";
export * from "./scanners/utility-scanner";
export * from "./scanners/hook-scanner";
export * from "./scanners/go-scanner";
export * from "./scanners/rust-scanner";
export * from "./scanners/generic-scanner";

export interface ScanResult {
  files: Record<string, FileInfo>;
  routes: RouteScanResult["routes"];
  apis: ApiScanResult["apis"];
  database: DbScanResult["tables"];
  components: ComponentScanResult["components"];
  tests: TestScanResult["tests"];
  dependencies: DependencyScanResult["dependencies"];
  services: ServiceScanResult["services"];
  utilities: UtilityScanResult["utilities"];
  hooks: HookScanResult["hooks"];
  generic: GenericScanResult["entities"];
  framework?: string;
  frameworks?: string[];
  language?: string;
}

export class Scanner {
  async scan(projectRoot: string, options: FileScanOptions = {}): Promise<ScanResult> {
    const fileScanner = new (await import("./scanners/file-scanner")).FileScanner();
    const routeScanner = new (await import("./scanners/route-scanner")).RouteScanner();
    const apiScanner = new (await import("./scanners/api-scanner")).ApiScanner();
    const dbScanner = new (await import("./scanners/db-scanner")).DbScanner();
    const componentScanner = new (await import("./scanners/component-scanner")).ComponentScanner();
    const testScanner = new (await import("./scanners/test-scanner")).TestScanner();
    const dependencyScanner = new (await import("./scanners/dependency-scanner")).DependencyScanner();
    const serviceScanner = new (await import("./scanners/service-scanner")).ServiceScanner();
    const pythonScanner = new (await import("./scanners/python-scanner")).PythonScanner();
    const phpScanner = new (await import("./scanners/php-scanner")).PhpScanner();
    const utilityScanner = new (await import("./scanners/utility-scanner")).UtilityScanner();
    const hookScanner = new (await import("./scanners/hook-scanner")).HookScanner();
    const goScanner = new (await import("./scanners/go-scanner")).GoScanner();
    const rustScanner = new (await import("./scanners/rust-scanner")).RustScanner();
    const genericScanner = new (await import("./scanners/generic-scanner")).GenericScanner();

    const { paths: filePaths, files: filesMap } = await fileScanner.scan(projectRoot, options);
    const [routes, apis, components, tests, database, dependencies, services, pyRoutes, phpRoutes, utilities, hooks, goRoutes, rustRoutes, generic] = await Promise.all([
      routeScanner.scan(projectRoot, filePaths),
      apiScanner.scan(projectRoot, filePaths),
      componentScanner.scan(projectRoot, filePaths),
      testScanner.scan(projectRoot, filePaths),
      dbScanner.scan(projectRoot, filePaths),
      dependencyScanner.scan(projectRoot,filePaths),
      serviceScanner.scan(projectRoot, filePaths),
      pythonScanner.scan(projectRoot, filePaths),
      phpScanner.scan(projectRoot, filePaths),
      utilityScanner.scan(projectRoot, filePaths),
      hookScanner.scan(projectRoot, filePaths),
      goScanner.scan(projectRoot, filePaths),
      rustScanner.scan(projectRoot, filePaths),
      genericScanner.scan(projectRoot, filePaths),
    ]);

    const files: Record<string, any> = {};
    filesMap.forEach((v, k) => { files[k] = v; });

    const mergedRoutes = [
      ...routes.routes,
      ...pyRoutes.routes.map(r => ({ ...r, path: r.file, framework: "python" })),
      ...phpRoutes.routes.map(r => ({ ...r, path: r.file, framework: "php" })),
      ...goRoutes.routes.map(r => ({ ...r, path: r.file, framework: "go" })),
      ...rustRoutes.routes.map(r => ({ ...r, path: r.file, framework: "rust" })),
    ];

    // Detect framework
    let detectedFramework = "web application";
    if (files[path.join(projectRoot, "package.json")]) {
       const deps = dependencies.dependencies.map(d => d.name);
       if (deps.includes("next")) detectedFramework = "Next.js";
       else if (deps.includes("express")) detectedFramework = "Express";
       else if (deps.includes("@nestjs/core")) detectedFramework = "NestJS";
    }

    return {
      files,
      routes: mergedRoutes,
      apis: apis.apis,
      database: database.tables,
      components: components.components,
      tests: tests.tests,
      dependencies: dependencies.dependencies,
      services: services.services,
      utilities: utilities.utilities,
      hooks: hooks.hooks,
      generic: generic.entities,
      framework: detectedFramework
    };
  }
}
export * from "./incremental";

export * from "./module-resolution";
