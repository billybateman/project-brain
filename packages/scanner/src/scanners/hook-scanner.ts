import fs from "fs-extra";
import * as ts from "typescript";

export interface HookScanResult {
  hooks: { name: string; file: string; deps: string[] }[];
}

export class HookScanner {
  async scan(projectRoot: string, files: string[]): Promise<HookScanResult> {
    const hooks: HookScanResult["hooks"] = [];
    for (const f of files) {
      if (!f.endsWith(".ts") && !f.endsWith(".tsx")) continue;
      if (!f.includes("/hooks/")) continue;

      try {
        const content = await fs.readFile(f, "utf-8");
        const sourceFile = ts.createSourceFile(f, content, ts.ScriptTarget.Latest, true);
        this.visit(sourceFile, f, hooks);
      } catch (err) { /* skip */ }
    }
    return { hooks };
  }

  private visit(node: ts.Node, filePath: string, hooks: HookScanResult["hooks"]) {
    if ((ts.isFunctionDeclaration(node) || ts.isVariableDeclaration(node)) && node.name) {
      const name = node.name.getText();
      if (name.startsWith("use") && name.length > 3) {
        hooks.push({ name, file: filePath, deps: [] });
      }
    }
    ts.forEachChild(node, n => this.visit(n, filePath, hooks));
  }
}

export const hookScanner = new HookScanner();
