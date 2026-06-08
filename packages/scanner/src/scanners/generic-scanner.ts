import fs from "fs-extra";
import path from "path";

export interface GenericScanResult {
  entities: { name: string; type: string; file: string }[];
}

export class GenericScanner {
  async scan(projectRoot: string, files: string[]): Promise<GenericScanResult> {
    const entities: GenericScanResult["entities"] = [];
    const targetExts = [".rb", ".rs", ".go", ".java", ".kt", ".swift", ".cpp", ".c", ".cs"];

    for (const f of files) {
      const ext = path.extname(f).toLowerCase();
      if (!targetExts.includes(ext)) continue;

      try {
        const content = await fs.readFile(f, "utf-8");
        const basename = path.basename(f, ext);

        // Very basic heuristic for entities in unknown languages
        if (content.includes("class ") || content.includes("struct ") || content.includes("package ")) {
           entities.push({ name: basename, type: "module", file: f });
        }
      } catch { /* skip */ }
    }
    return { entities };
  }
}

export const genericScanner = new GenericScanner();
