import fs from "fs-extra";

export interface RustScanResult {
  routes: { route: string; method: string; file: string }[];
}

export class RustScanner {
  async scan(projectRoot: string, files: string[]): Promise<RustScanResult> {
    const routes: RustScanResult["routes"] = [];
    for (const f of files) {
      if (!f.endsWith(".rs")) continue;

      try {
        const content = await fs.readFile(f, "utf-8");

        // Actix/Axum style: .route("/...", get(...)) or #[get("/...")]
        const routeRegex = /#\[(get|post|put|patch|delete)\s*\(\s*["']([^"']+)["']/g;
        let match;
        while ((match = routeRegex.exec(content)) !== null) {
          routes.push({
            route: match[2],
            method: match[1].toUpperCase(),
            file: f,
          });
        }
      } catch { /* skip */ }
    }
    return { routes };
  }
}

export const rustScanner = new RustScanner();
