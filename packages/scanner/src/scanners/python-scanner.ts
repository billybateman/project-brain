import fs from "fs-extra";

export interface PythonScanResult {
  routes: { route: string; method: string; file: string; function?: string }[];
}

export class PythonScanner {
  async scan(projectRoot: string, files: string[]): Promise<PythonScanResult> {
    const routes: PythonScanResult["routes"] = [];
    for (const f of files) {
      if (!f.endsWith(".py")) continue;

      try {
        const content = await fs.readFile(f, "utf-8");

        // FastAPI / Flask style: @app.get("/...")
        const decoratorRegex = /@(app|router|blueprint)\.(get|post|put|patch|delete|route)\s*\(\s*["']([^"']+)["']/g;
        let match;
        while ((match = decoratorRegex.exec(content)) !== null) {
          const method = match[2].toUpperCase() === "ROUTE" ? "GET" : match[2].toUpperCase();
          routes.push({
            route: match[3],
            method,
            file: f,
          });
        }

        // Django style: path('...', views.index)
        const djangoPathRegex = /path\s*\(\s*["']([^"']+)["']\s*,\s*([\w.]+)/g;
        while ((match = djangoPathRegex.exec(content)) !== null) {
          routes.push({
            route: match[1],
            method: "GET", // Default for Django path
            file: f,
            function: match[2],
          });
        }
      } catch { /* skip */ }
    }
    return { routes };
  }
}

export const pythonScanner = new PythonScanner();
