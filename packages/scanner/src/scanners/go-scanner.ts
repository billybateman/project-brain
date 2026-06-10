import fs from "fs-extra";

export interface GoScanResult {
  routes: { route: string; method: string; file: string }[];
}

export class GoScanner {
  async scan(projectRoot: string, files: string[]): Promise<GoScanResult> {
    const routes: GoScanResult["routes"] = [];
    for (const f of files) {
      if (!f.endsWith(".go")) continue;

      try {
        const content = await fs.readFile(f, "utf-8");

        // Gin style: r.GET("/...", ...)
        const ginRegex = /\.(GET|POST|PUT|PATCH|DELETE)\s*\(\s*["']([^"']+)["']/g;
        let match;
        while ((match = ginRegex.exec(content)) !== null) {
          routes.push({
            route: match[2],
            method: match[1].toUpperCase(),
            file: f,
          });
        }

        // Echo style: e.GET("/...", ...) - handled by same regex above
      } catch { /* skip */ }
    }
    return { routes };
  }
}

export const goScanner = new GoScanner();
