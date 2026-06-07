import fs from "fs-extra";
import * as ts from "typescript";

export interface ServiceScanResult {
  services: { name: string; file: string; methods: string[]; dependencies: string[] }[];
}

export class ServiceScanner {
  async scan(projectRoot: string, files: string[]): Promise<ServiceScanResult> {
    const services: ServiceScanResult["services"] = [];
    for (const f of files) {
      const ext = f.split(".").pop()?.toLowerCase();
      if (!["ts", "js"].includes(ext || "")) continue;
      if (!f.toLowerCase().includes("service")) continue;

      try {
        const content = await fs.readFile(f, "utf-8");
        const sourceFile = ts.createSourceFile(f, content, ts.ScriptTarget.Latest, true);
        this.visit(sourceFile, f, services);
      } catch (err) {
        // skip
      }
    }
    return { services };
  }

  private visit(node: ts.Node, filePath: string, services: ServiceScanResult["services"]) {
    if (ts.isClassDeclaration(node) && node.name) {
      const name = node.name.getText();
      if (name.toLowerCase().includes("service")) {
        const methods: string[] = [];
        const dependencies: string[] = [];

        node.members.forEach(member => {
          if (ts.isMethodDeclaration(member) && member.name) {
            methods.push(member.name.getText());
          }
          if (ts.isConstructorDeclaration(member)) {
            member.parameters.forEach(param => {
              if (param.type) {
                dependencies.push(param.type.getText());
              }
            });
          }
        });

        services.push({ name, file: filePath, methods, dependencies });
      }
    }
    ts.forEachChild(node, n => this.visit(n, filePath, services));
  }
}

export const serviceScanner = new ServiceScanner();
