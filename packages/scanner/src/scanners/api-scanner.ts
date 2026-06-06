import fs from "fs-extra";

export interface ApiScanResult {
  apis: { method: string; endpoint: string; controller?: string; file: string }[];
}

export class ApiScanner {
  async scan(projectRoot: string, files: string[]): Promise<ApiScanResult> {
    const results: ApiScanResult["apis"] = [];
    for (const f of files) {
      const ext = f.split(".").pop()?.toLowerCase();
      if (!["ts","tsx","js","jsx","py","php"].includes(ext || "")) continue;
      try {
        const content = await fs.readFile(f, "utf-8");
        if (ext === "php") {
          for (const m of content.matchAll(/public\s+function\s+(\w+)\s*\([^)]*\)/g)) {
            const routeMatch = content.match(new RegExp(`Route::\\w+\\(['"]([^'"]+)['"]\\s*,.*?${m[1]}\\(`));
            results.push({ method: "GET", endpoint: routeMatch ? routeMatch[1] : m[1], controller: f.split("/").pop()?.replace(".php",""), file: f });
          }
        } else if (ext === "py") {
          for (const m of content.matchAll(/@(?:app|router)\.(get|post|put|patch|delete|options)\s*\(\s*["']([^"']+)["']\)/g)) {
            results.push({ method: m[1].toUpperCase(), endpoint: m[2], file: f });
          }
        } else {
          const controllerMatch = content.match(/(?:class\s+(\w+Controller)|export\s+.*class\s+(\w+))/);
          const controllerName = controllerMatch?.[1] || controllerMatch?.[2];
          for (const m of content.matchAll(/\.(get|post|put|patch|delete|head|options)\s*\(\s*[`"']([^`"']+)[`"']/g)) {
            results.push({ method: m[1].toUpperCase(), endpoint: m[2], controller: controllerName, file: f });
          }
          for (const m of content.matchAll(/@(Get|Post|Put|Patch|Delete|Head|Options)\s*\(\s*[`"']([^`"']+)[`"']/g)) {
            results.push({ method: m[1].toUpperCase(), endpoint: m[2], controller: controllerName, file: f });
          }
        }
      } catch { /* skip */ }
    }
    return { apis: results };
  }
}

export const apiScanner = new ApiScanner();
