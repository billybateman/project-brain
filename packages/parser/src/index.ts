import { ProjectFile } from "@project-brain/types";
import * as path from "path";

export class Parser {
  /**
   * Parse TypeScript/JavaScript file for imports, exports, interfaces, and functions.
   */
  parseTypeScript(filepath: string, content: string): { imports: string[]; exports: string[]; interfaces: string[]; functions: string[] } {
    const result = {
      imports: [] as string[],
      exports: [] as string[],
      interfaces: [] as string[],
      functions: [] as string[],
    };

    try {
      const importRegex = /(?:import\s+(?:[^;]*\s+from\s+)?["']([^"']+)["']/g;
      let match;
      while ((match = importRegex.exec(content)) !== null) {
        result.imports.push(match[1]);
      }

      const exportRegex = /(?:export\s+(?:default\s+)?(?:async\s+)?(?:function\s+|const\s+|let\s+|var\s+|class\s+|interface\s+|type\s+|enum\s+)(\w+)/g;
      while ((match = exportRegex.exec(content)) !== null) {
        result.exports.push(match[1]);
      }

      const interfaceRegex = /interface\s+(\w+)/g;
      while ((match = interfaceRegex.exec(content)) !== null) {
        result.interfaces.push(match[1]);
      }

      const functionRegex = /(?:export\s+)?(?:async\s+)?function\s*(\w+)/g;
      while ((match = functionRegex.exec(content)) !== null) {
        result.functions.push(match[1]);
      }
    } catch {
      // Return empty result on error
    }

    return result;
  }

  /**
   * Parse route definitions from file content based on framework.
   */
  parseRoute(content: string, framework: "react" | "nextjs" | "express" | "laravel" | "vue"): { route: string; method: string }[] {
    const routes: { route: string; method: string }[] = [];

    try {
      switch (framework) {
        case "nextjs":
          const nextRouteRegex = /router\.(?:push|replace)\s*\(\s*["']([^"']+)["']/g;
          let match;
          while ((match = nextRouteRegex.exec(content)) !== null) {
            routes.push({ route: match[1], method: "GET" });
          }
          break;
        case "react":
          const reactRouteRegex = /to\s*=\s*["']([^"']+)["']/g;
          while ((match = reactRouteRegex.exec(content)) !== null) {
            routes.push({ route: match[1], method: "GET" });
          }
          break;
        case "express":
          const expressMethodRegex = /(?:app|router)\.(get|post|put|patch|delete|head|options)\s*\(\s*["']([^"']+)["']/gi;
          while ((match = expressMethodRegex.exec(content)) !== null) {
            routes.push({ route: match[2], method: match[1].toUpperCase() });
          }
          break;
        case "laravel":
          const laravelRouteRegex = /Route::(get|post|put|patch|delete)\s*\(\s*["']([^"']+)["']/gi;
          while ((match = laravelRouteRegex.exec(content)) !== null) {
            routes.push({ route: match[2], method: match[1].toUpperCase() });
          }
          break;
        case "vue":
          const vueRouteRegex = /path:\s*["']([^"']+)["']/g;
          while ((match = vueRouteRegex.exec(content)) !== null) {
            routes.push({ route: match[1], method: "GET" });
          }
          break;
      }
    } catch {
      // Return empty array on error
    }

    return routes;
  }

  /**
   * Parse Prisma schema content for table definitions.
   */
  parsePrismaSchema(content: string): { tables: string[]; columns: { name: string; type: string }[] }[] {
    const tables: { tables: string[]; columns: { name: string; type: string }[] }[] = [];

    try {
      const modelRegex = /model\s+(\w+)\s*\{([^}]+)\}/gs;
      let match;
      while ((match = modelRegex.exec(content)) !== null) {
        const tableName = match[1];
        const modelBody = match[2];
        const columns: { name: string; type: string }[] = [];

        const columnRegex = /(\w+)\s+(\w+)/g;
        let colMatch;
        while ((colMatch = columnRegex.exec(modelBody)) !== null) {
          columns.push({ name: colMatch[1], type: colMatch[2] });
        }

        tables.push({ tables: [tableName], columns });
      }
    } catch {
      // Return empty array on error
    }

    return tables;
  }

  /**
   * Extract table names from SQL content.
   */
  parseSQL(content: string): string[] {
    const tables: string[] = [];

    try {
      const createTableRegex = /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:["\']?([^"\s]+)["\']?/gi;
      let match;
      while ((match = createTableRegex.exec(content)) !== null) {
        tables.push(match[1].replace(/"/g, ""));
      }
    } catch {
      // Return empty array on error
    }

    return tables;
  }

  /**
   * Check if a file is a route file based on path patterns.
   */
  isRouteFile(filepath: string): boolean {
    try {
      const basename = path.basename(filepath).toLowerCase();
      const dir = filepath.toLowerCase();
      return (
        basename.includes("route") ||
        dir.includes("/routes/") ||
        dir.includes("/pages/") ||
        dir.includes("/app/") ||
        basename.startsWith("index.") ||
        basename === "page.tsx" ||
        basename === "page.vue" ||
        basename === "page.jsx"
      );
    } catch {
      return false;
    }
  }

  /**
   * Check if a file is a configuration file.
   */
  isConfigFile(filepath: string): boolean {
    try {
      const basename = path.basename(filepath).toLowerCase();
      return (
        basename === "package.json" ||
        basename === "tsconfig.json" ||
        basename === "prisma.yml" ||
        basename === "prisma" ||
        basename.includes(".config.") ||
        basename.startsWith(".env") ||
        basename === "composer.json" ||
        basename === "go.mod" ||
        basename === "cargo.toml"
      );
    } catch {
      return false;
    }
  }
}

export default Parser;
