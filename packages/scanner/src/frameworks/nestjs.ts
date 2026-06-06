import { RouteMatch } from "./index";
export function scanNestJs(content: string): RouteMatch[] {
  const routes: RouteMatch[] = [];
  const re = /@(Get|Post|Put|Patch|Delete|Head|Options)\s*\(\s*['"`]([^'"`]+)['"`]/g;
  let m;
  while ((m = re.exec(content)) !== null) routes.push({ path: m[2], method: m[1].toUpperCase() });
  return routes;
}
