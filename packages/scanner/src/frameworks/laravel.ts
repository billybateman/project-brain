import { RouteMatch } from "./index";
export function scanLaravel(content: string): RouteMatch[] {
  const routes: RouteMatch[] = [];
  const re = /Route::(get|post|put|patch|delete|any)\s*\(\s*['"`]([^'"`]+)['"`]/g;
  let m;
  while ((m = re.exec(content)) !== null) routes.push({ path: m[2], method: m[1].toUpperCase() });
  return routes;
}
