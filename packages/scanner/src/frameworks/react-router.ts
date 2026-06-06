export interface RouteMatch { path: string; method: string; }
export function scanReactRouter(content: string): RouteMatch[] {
  const routes: RouteMatch[] = [];
  const re = /<Route\s+(?:path=(?:"([^"]+)"|'([^']+)')|path=\{([^}]+)\})/g;
  let m;
  while ((m = re.exec(content)) !== null) {
    const p = m[1] || m[2] || m[3] || "";
    if (p) routes.push({ path: p, method: "GET" });
  }
  return routes;
}
