import fs from "fs-extra";
import path from "path";
import * as ts from "typescript";

export interface FileScanResult {
  paths: string[];
  files: Map<string, { path: string; type: string; extension: string; size: number; imports: string[]; exports: string[] }>;
}

export class FileScanner {
  private scannedCount = 0;

  async scan(projectRoot: string, options: { since?: number } = {}): Promise<FileScanResult> {
    this.scannedCount = 0;
    await fs.ensureDir(projectRoot);
    const files = new Map<string, any>();

    const walk = async (dir: string): Promise<void> => {
      let entries: fs.Dirent[];
      try { entries = await fs.readdir(dir, { withFileTypes: true }); } catch { return; }
      for (const entry of entries) {
        if (entry.name.startsWith(".") && entry.name !== ".env") continue;
        if (["node_modules","dist","build",".next",".git",".project-brain","vendor","__pycache__",".venv","target","coverage"].includes(entry.name)) continue;
        const fullPath = path.join(dir, entry.name);

        if (entry.isDirectory()) {
           await walk(fullPath);
        } else if (entry.isFile()) {
          const stat = await fs.stat(fullPath);

          // Incremental Scanning: Skip if not modified since last scan
          if (options.since && stat.mtimeMs < options.since) {
             continue;
          }

          this.scannedCount++;
          const ext = path.extname(entry.name).slice(1).toLowerCase();
          const info: any = { path: fullPath, type: this.detectType(entry.name, ext, fullPath), extension: ext, size: stat.size, imports: [], exports: [] };

          if (["ts", "tsx", "js", "jsx"].includes(ext)) {
             try {
                const content = await fs.readFile(fullPath, "utf-8");
                const sourceFile = ts.createSourceFile(fullPath, content, ts.ScriptTarget.Latest, true);
                this.extractImportsExports(sourceFile, info);
             } catch { /* skip */ }
          }
          files.set(fullPath, info);
        }
      }
    };

    await walk(projectRoot);
    return { paths: Array.from(files.keys()), files };
  }

  private extractImportsExports(sourceFile: ts.SourceFile, info: any) {
    ts.forEachChild(sourceFile, node => {
      if (ts.isImportDeclaration(node)) {
        const moduleSpecifier = node.moduleSpecifier.getText(sourceFile).replace(/['"]/g, "");
        info.imports.push(moduleSpecifier);
      }
      if (ts.isExportDeclaration(node) || ts.isExportAssignment(node)) {
        info.exports.push("default");
      }
    });
  }

  private detectType(filename: string, ext: string, fullPath: string): string {
    const lower = filename.toLowerCase();
    if (lower.includes("route") || lower.includes("router")) return "route";
    if (lower.includes("controller") || lower.includes("handler")) return "controller";
    if (lower.includes("service")) return "service";
    if (lower.includes("model")) return "model";
    if (lower.includes("migration")) return "migration";
    if (lower.includes("test") || lower.includes("spec")) return "test";
    if (lower.includes("middleware")) return "middleware";
    if (lower.includes("config")) return "config";
    if (lower.includes("schema") || ext === "prisma") return "schema";
    if (["tsx","jsx"].includes(ext)) return "component";
    if (["ts","js"].includes(ext)) return "component";
    if (["py","php","rb","go","rs"].includes(ext)) return "component";
    if (["sql"].includes(ext)) return "sql";
    return "unknown";
  }
}

export const fileScanner = new FileScanner();
