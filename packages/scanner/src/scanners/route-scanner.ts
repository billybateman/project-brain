import fs from "fs-extra";

export interface RouteScanResult {
  routes: { path: string; route: string; method: string; framework: string; file: string }[];
}

export class RouteScanner {
  async scan(projectRoot: string, files: string[]): Promise<RouteScanResult> {
    const results: any[] = [];
    for (const f of files) {
      const ext = f.split(".").pop()?.toLowerCase();
      if (!["ts","tsx","js","jsx"].includes(ext || "")) continue;
      try {
        const content = await fs.readFile(f, "utf-8");
        if (/next\/image|app\/directory|generateStaticParams/i.test(content)) {
          const segs = f.match(/\/app\/(.*)\/page\.[jt]sx?$/);
          if (segs) {
            const routePath = "/" + segs[1].replace(/\/page$/, "").replace(/\[\.\.\.(\w+)\]/g, "*:$1");
            results.push({ path: f, file: f, route: routePath || "/", method: "GET", framework: "nextjs" });
          }
        }
        if (/<Route\b|react-router|BrowserRouter|Routes/i.test(content)) {
          const re = /<Route\s+(?:path=(?:"([^"]+)"|'([^']+)')|path=\{([^}]+)\})/g;
          let m;
          while ((m = re.exec(content)) !== null) {
            const routePath = (m[1] || m[2] || m[3] || "").replace(/^\//, "");
            results.push({ path: f, file: f, route: routePath, method: "GET", framework: "react-router" });
          }
        }
        if (/Route::(get|post|put|patch|delete|any)/i.test(content)) {
          const re = /Route::(get|post|put|patch|delete|any)\s*\(\s*['"`]([^'"`]+)['"`]/g;
          let m;
          while ((m = re.exec(content)) !== null) results.push({ path: f, file: f, route: m[2], method: m[1].toUpperCase(), framework: "laravel" });
        }
        if (/\.(get|post|put|patch|delete)\s*\(/i.test(content) && !/Route::/i.test(content)) {
          const re = /\.(get|post|put|patch|delete)\s*\(\s*['"`]([^'"`]+)['"`]/g;
          let m;
          while ((m = re.exec(content)) !== null) results.push({ path: f, file: f, route: m[2], method: m[1].toUpperCase(), framework: "express" });
        }
      } catch { /* skip */ }
    }
    const unique: RouteScanResult["routes"] = [];
    const seen = new Set<string>();
    for (const r of results) {
      const key = r.framework + "::" + r.route + "::" + r.method;
      if (!seen.has(key)) { seen.add(key); unique.push(r); }
    }
    return { routes: unique };
  }
}

export const routeScanner = new RouteScanner();
