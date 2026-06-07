import fs from "fs-extra";
import * as ts from "typescript";

export interface RouteScanResult {
  routes: { path: string; route: string; method: string; framework: string; file: string }[];
}

export class RouteScanner {
  async scan(projectRoot: string, files: string[]): Promise<RouteScanResult> {
    const results: RouteScanResult["routes"] = [];
    for (const f of files) {
      const ext = f.split(".").pop()?.toLowerCase();
      if (!["ts", "tsx", "js", "jsx"].includes(ext || "")) continue;

      try {
        const content = await fs.readFile(f, "utf-8");

        // Next.js App Router (File-based, but we can check the file path and content)
        if (f.includes("/app/") && f.endsWith("/page.tsx") || f.endsWith("/page.jsx")) {
           const relativePath = f.split("/app/")[1];
           const routePath = "/" + relativePath.replace(/\/page\.[jt]sx?$/, "").replace(/\[\.\.\.(\w+)\]/g, "*:$1").replace(/\[(\w+)\]/g, ":$1");
           results.push({ path: f, file: f, route: routePath || "/", method: "GET", framework: "nextjs" });
        }

        const sourceFile = ts.createSourceFile(f, content, ts.ScriptTarget.Latest, true);
        this.visit(sourceFile, f, results);
      } catch (err) {
        // skip
      }
    }

    const unique: RouteScanResult["routes"] = [];
    const seen = new Set<string>();
    for (const r of results) {
      const key = `${r.framework}::${r.route}::${r.method}`;
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(r);
      }
    }
    return { routes: unique };
  }

  private visit(node: ts.Node, filePath: string, results: RouteScanResult["routes"]) {
    // Detect React Router <Route path="/..." />
    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) {
      const openingElement = ts.isJsxElement(node) ? node.openingElement : node;
      if (openingElement.tagName.getText() === "Route") {
        openingElement.attributes.properties.forEach(attr => {
          if (ts.isJsxAttribute(attr) && attr.name.getText() === "path" && attr.initializer) {
            let pathValue = "";
            if (ts.isStringLiteral(attr.initializer)) {
              pathValue = attr.initializer.text;
            } else if (ts.isJsxExpression(attr.initializer) && attr.initializer.expression && ts.isStringLiteral(attr.initializer.expression)) {
              pathValue = attr.initializer.expression.text;
            }
            if (pathValue) {
              results.push({ path: filePath, file: filePath, route: pathValue, method: "GET", framework: "react-router" });
            }
          }
        });
      }
    }

    ts.forEachChild(node, n => this.visit(n, filePath, results));
  }
}

export const routeScanner = new RouteScanner();
