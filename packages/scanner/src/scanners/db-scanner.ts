import fs from "fs-extra";

export interface DbScanResult {
  tables: { table: string; columns: { name: string; type: string; nullable: boolean; primaryKey: boolean }[]; orm: string }[];
}

export class DbScanner {
  async scan(projectRoot: string, files: string[]): Promise<DbScanResult> {
    const tablesMap = new Map<string, { columns: { name: string; type: string; nullable: boolean; primaryKey: boolean }[]; orm: string }>();
    for (const f of files) {
      const ext = f.split(".").pop()?.toLowerCase();
      if (!["prisma", "sql", "ts", "js", "php"].includes(ext || "")) continue;

      try {
        const content = await fs.readFile(f, "utf-8");

        if (ext === "prisma") {
          this.parsePrisma(content, tablesMap);
        } else if (ext === "sql") {
          this.parseSql(content, tablesMap);
        } else if (ext === "php" && content.includes("Schema::create")) {
          this.parseLaravelMigration(content, tablesMap);
        } else if (ext === "ts" || ext === "js") {
          if (content.includes("@Entity") || content.includes("typeorm")) {
             this.parseTypeORM(content, tablesMap);
          } else if (content.includes("pgTable") || content.includes("drizzle-orm")) {
             this.parseDrizzle(content, tablesMap);
          }
        }
      } catch { /* skip */ }
    }
    return { tables: Array.from(tablesMap.entries()).map(([table, data]) => ({ table, ...data })) };
  }

  private parsePrisma(content: string, tablesMap: Map<string, any>) {
    const tableRegex = /^model\s+(\w+)\s*\{/gm;
    let match;
    while ((match = tableRegex.exec(content)) !== null) {
      const tableName = match[1];
      const body = this.extractBraceContent(content, match.index);
      const columns = body.split("\n")
        .map(line => line.trim())
        .filter(line => line && !line.startsWith("//") && !line.startsWith("@@"))
        .map(line => {
          const parts = line.split(/\s+/);
          return {
            name: parts[0],
            type: parts[1]?.replace("?", "") || "Unknown",
            nullable: parts[1]?.includes("?"),
            primaryKey: line.includes("@id")
          };
        })
        .filter(col => col.name && !col.name.startsWith("@"));
      tablesMap.set(tableName.toLowerCase(), { columns, orm: "prisma" });
    }
  }

  private parseSql(content: string, tablesMap: Map<string, any>) {
    const tableRegex = /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?["`]?(\w+)["`]?\s*\(/gi;
    let match;
    while ((match = tableRegex.exec(content)) !== null) {
      const tableName = match[1].toLowerCase();
      tablesMap.set(tableName, { columns: [], orm: "raw-sql" });
    }
  }

  private parseLaravelMigration(content: string, tablesMap: Map<string, any>) {
    const match = content.match(/Schema::create\s*\(\s*['"]([^'"]+)['"]/);
    if (match) {
      const tableName = match[1].toLowerCase();
      tablesMap.set(tableName, { columns: [], orm: "eloquent" });
    }
  }

  private parseTypeORM(content: string, tablesMap: Map<string, any>) {
    const match = content.match(/@Entity\s*\(\s*['"]?(\w+)?['"]?\s*\)/) || content.match(/class\s+(\w+)/);
    if (match) {
      const tableName = (match[1] || match[0].split(" ").pop() || "").toLowerCase();
      tablesMap.set(tableName, { columns: [], orm: "typeorm" });
    }
  }

  private parseDrizzle(content: string, tablesMap: Map<string, any>) {
    const match = content.match(/pgTable\s*\(\s*['"]([^'"]+)['"]/);
    if (match) {
      const tableName = match[1].toLowerCase();
      tablesMap.set(tableName, { columns: [], orm: "drizzle" });
    }
  }

  private extractBraceContent(content: string, startIndex: number): string {
    let depth = 0;
    let start = -1;
    for (let i = startIndex; i < content.length; i++) {
      if (content[i] === "{") {
        if (depth === 0) start = i + 1;
        depth++;
      } else if (content[i] === "}") {
        depth--;
        if (depth === 0) return content.substring(start, i);
      }
    }
    return "";
  }
}

export const dbScanner = new DbScanner();
