import { RouteMatch } from "./index";
export function scanVueRouter(content: string): RouteMatch[] {
  const routes: RouteMatch[] = [];
  const re = /path:\s*['"`]([^'"`]+)['"`]/g;
  let m;
  while ((m = re.exec(content)) !== null) routes.push({ path: m[1], method: "GET" });
  return routes;
}
