import fs from "fs-extra";
import * as ts from "typescript";

export interface ApiScanResult {
  apis: { method: string; endpoint: string; controller?: string; file: string }[];
}

export class ApiScanner {
  async scan(projectRoot: string, files: string[]): Promise<ApiScanResult> {
    const results: ApiScanResult["apis"] = [];
    for (const f of files) {
      const ext = f.split(".").pop()?.toLowerCase();
      if (!["ts", "tsx", "js", "jsx"].includes(ext || "")) {
        // Fallback for non-TS/JS files (Regex for now)
        if (ext === "php" || ext === "py") {
           await this.regexScan(f, ext, results);
        }
        continue;
      }

      try {
        const content = await fs.readFile(f, "utf-8");
        const sourceFile = ts.createSourceFile(f, content, ts.ScriptTarget.Latest, true);
        this.visit(sourceFile, f, results);
      } catch (err) {
        console.warn(`Error parsing ${f}: ${err}`);
      }
    }
    return { apis: results };
  }

  private visit(node: ts.Node, filePath: string, results: ApiScanResult["apis"]) {
    // Detect NestJS-style decorators
    if (ts.isClassDeclaration(node)) {
      const controllerName = node.name?.getText();
      node.members.forEach(member => {
        if (ts.isMethodDeclaration(member)) {
          const decorators = ts.canHaveDecorators(member) ? ts.getDecorators(member) : undefined;
          decorators?.forEach(decorator => {
            const decoratorText = decorator.expression.getText();
            const match = decoratorText.match(/^(Get|Post|Put|Patch|Delete|Head|Options)\s*\(\s*['"`]([^'"`]+)['"`]\)/i);
            if (match) {
              results.push({
                method: match[1].toUpperCase(),
                endpoint: match[2],
                controller: controllerName,
                file: filePath
              });
            }
          });
        }
      });
    }

    // Detect Express-style calls: app.get('/path', ...)
    if (ts.isCallExpression(node)) {
      const expression = node.expression;
      if (ts.isPropertyAccessExpression(expression)) {
        const methodName = expression.name.getText();
        const methods = ["get", "post", "put", "patch", "delete", "head", "options"];
        if (methods.includes(methodName.toLowerCase()) && node.arguments.length >= 1) {
          const firstArg = node.arguments[0];
          if (ts.isStringLiteral(firstArg) || ts.isNoSubstitutionTemplateLiteral(firstArg)) {
            results.push({
              method: methodName.toUpperCase(),
              endpoint: firstArg.text,
              file: filePath
            });
          }
        }
      }
    }

    ts.forEachChild(node, n => this.visit(n, filePath, results));
  }

  private async regexScan(f: string, ext: string, results: ApiScanResult["apis"]) {
    try {
      const content = await fs.readFile(f, "utf-8");
      if (ext === "php") {
        for (const m of content.matchAll(/public\s+function\s+(\w+)\s*\([^)]*\)/g)) {
          const routeMatch = content.match(new RegExp(`Route::\\w+\\(['"]([^'"]+)['"]\\s*,.*?${m[1]}\\(`));
          results.push({ method: "GET", endpoint: routeMatch ? routeMatch[1] : m[1], controller: f.split("/").pop()?.replace(".php", ""), file: f });
        }
      } else if (ext === "py") {
        for (const m of content.matchAll(/@(?:app|router)\.(get|post|put|patch|delete|options)\s*\(\s*["']([^"']+)["']\)/g)) {
          results.push({ method: m[1].toUpperCase(), endpoint: m[2], file: f });
        }
      }
    } catch { /* skip */ }
  }
}

export const apiScanner = new ApiScanner();
