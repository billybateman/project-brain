import { RouteMatch } from "./index";
export function scanCakePHP(content: string): RouteMatch[] {
  const routes: RouteMatch[] = [];
  const re = /\$routes\.(get|post|put|patch|delete|connect)\s*\(\s*['"`]([^'"`]+)['"`]/g;
  let m;
  while ((m = re.exec(content)) !== null) routes.push({ path: m[2], method: m[1].toUpperCase() });
  return routes;
}
