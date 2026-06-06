import { RouteMatch } from "./index";
export function scanExpress(content: string): RouteMatch[] {
  const routes: RouteMatch[] = [];
  const re = /\.(get|post|put|patch|delete|head|options|all)\s*\(\s*['"`]([^'"`]+)['"`]/g;
  let m;
  while ((m = re.exec(content)) !== null) routes.push({ path: m[2], method: m[1].toUpperCase() });
  return routes;
}
