import fs from "fs-extra";
import path from "path";
import { ProjectFile } from "@project-brain/types";
import { Logger } from "@project-brain/shared";

export class FileScanner {
  private logger: Logger;

  constructor() {
    this.logger = new Logger({ prefix: "file-scanner" });
  }

  /**
   * Scan project directory for all files and return metadata map.
   */
  async scan(projectRoot: string): Promise<Map<string, { path: string; type: string; extension: string; size: number }>> {
    const result = new Map<string, { path: string; type: string; extension: string; size: number }>();

    try {
      const walkDir = async (dir: string): Promise<void> => {
        const entries = await fs.readdir(dir, { withFileTypes: true });
        
        for (const entry of entries) {
          const fullPath = path.join(dir, entry.name);
          const relativePath = path.relative(projectRoot, fullPath);
          
          if (entry.isDirectory()) {
            if (!entry.name.startsWith(".") && entry.name !== "node_modules" && entry.name !== "dist") {
              await walkDir(fullPath);
            }
          } else if (entry.isFile()) {
            const stat = await fs.stat(fullPath);
            const ext = path.extname(fullPath).toLowerCase();
            const type = this.getFileType(ext);
            
            result.set(fullPath, {
              path: relativePath,
              type,
              extension: ext,
              size: stat.size,
            });
          }
        }
      };

      await walkDir(projectRoot);
      this.logger.info(`Scanned ${result.size} files`);
    } catch (error) {
      this.logger.error("Failed to scan files", error);
    }

    return result;
  }

  /**
   * Determine file type from extension.
   */
  private getFileType(extension: string): string {
    const typeMap: Record<string, string> = {
      ".ts": "unknown",
      ".tsx": "component",
      ".js": "unknown",
      ".jsx": "component",
      ".py": "unknown",
      ".php": "unknown",
      ".sql": "schema",
      ".prisma": "schema",
      ".json": "config",
    };
    return typeMap[extension] || "unknown";
  }
}
