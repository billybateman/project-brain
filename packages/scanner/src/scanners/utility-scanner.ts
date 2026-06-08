import fs from "fs-extra";
import * as ts from "typescript";

export interface UtilityScanResult {
  utilities: { name: string; file: string; description?: string }[];
}

export class UtilityScanner {
  async scan(projectRoot: string, files: string[]): Promise<UtilityScanResult> {
    const utilities: UtilityScanResult["utilities"] = [];
    for (const f of files) {
      const ext = f.split(".").pop()?.toLowerCase();
      if (!["ts", "js"].includes(ext || "")) continue;
      if (!f.toLowerCase().includes("util") && !f.toLowerCase().includes("helper")) continue;

      try {
        const content = await fs.readFile(f, "utf-8");
        const sourceFile = ts.createSourceFile(f, content, ts.ScriptTarget.Latest, true);
        this.visit(sourceFile, f, utilities);
      } catch (err) { /* skip */ }
    }
    return { utilities };
  }

  private visit(node: ts.Node, filePath: string, utilities: UtilityScanResult["utilities"]) {
    if (ts.isFunctionDeclaration(node) && node.name) {
      utilities.push({ name: node.name.getText(), file: filePath });
    } else if (ts.isVariableDeclaration(node) && node.name && ts.isIdentifier(node.name)) {
        if (node.initializer && (ts.isArrowFunction(node.initializer) || ts.isFunctionExpression(node.initializer))) {
            utilities.push({ name: node.name.getText(), file: filePath });
        }
    }
    ts.forEachChild(node, n => this.visit(n, filePath, utilities));
  }
}

export const utilityScanner = new UtilityScanner();
