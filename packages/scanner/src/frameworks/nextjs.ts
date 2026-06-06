import { RouteMatch } from "./index";
export function scanNextJs(content: string, filepath: string): RouteMatch[] {
  const seg = filepath.match(/\/app\/(.*)\/page\.[jt]sx?$/);
  if (!seg) return [];
  const path = "/" + seg[1].replace(/\/page$/, "").replace(/\[\.\.\.(\w+)\]/g, "*:$1");
  return [{ path: path || "/", method: "GET" }];
}
