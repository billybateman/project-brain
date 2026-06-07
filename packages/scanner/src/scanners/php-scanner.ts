import fs from "fs-extra";

export interface PhpScanResult {
  routes: { route: string; method: string; file: string; controller?: string }[];
}

export class PhpScanner {
  async scan(projectRoot: string, files: string[]): Promise<PhpScanResult> {
    const routes: PhpScanResult["routes"] = [];
    for (const f of files) {
      if (!f.endsWith(".php")) continue;

      try {
        const content = await fs.readFile(f, "utf-8");

        // Laravel style: Route::get('/...', ...)
        const laravelRegex = /Route::(get|post|put|patch|delete|any)\s*\(\s*['"]([^'"]+)['"]/gi;
        let match;
        while ((match = laravelRegex.exec(content)) !== null) {
          routes.push({
            route: match[2],
            method: match[1].toUpperCase(),
            file: f,
          });
        }

        // Symfony style: #[Route('/...', methods: ['GET'])]
        const symfonyRegex = /#\[Route\s*\(\s*['"]([^'"]+)['"](?:.*methods:\s*\[([^\]]+)\])?/gi;
        while ((match = symfonyRegex.exec(content)) !== null) {
          const methods = match[2] ? match[2].replace(/['"\s]/g, "").split(",") : ["GET"];
          methods.forEach(method => {
            routes.push({
              route: match[1],
              method: method.toUpperCase(),
              file: f,
            });
          });
        }
      } catch { /* skip */ }
    }
    return { routes };
  }
}

export const phpScanner = new PhpScanner();
