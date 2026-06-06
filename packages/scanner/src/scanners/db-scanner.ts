import fs from "fs-extra";

export interface DbScanResult {
  tables: { table: string; columns: { name: string; type: string; nullable: boolean; primaryKey: boolean }[]; orm: string }[];
}

export class DbScanner {
  async scan(projectRoot: string, files: string[]): Promise<DbScanResult> {
    const tablesMap = new Map<string, { columns: { name: string; type: string; nullable: boolean; primaryKey: boolean }[]; orm: string }>();
    for (const f of files) {
      if (!/(?:prisma|sql|php|ts|tsx|js|jsx|py)$/.test(f)) continue;
      try {
        const content = await fs.readFile(f, "utf-8");
        let orm: string | null = null;
        if (/\bprisma\b/i.test(content) && /^model\s+\w+/m.test(content)) orm = "prisma";
        else if (/\bCREATE\s+TABLE\b/i.test(content)) orm = "raw-sql";
        else if (/\bSchema::/i.test(content)) orm = "eloquent";
        else if (/drizzle/i.test(content)) orm = "drizzle";
        else if (/\bKnex\b/i.test(content)) orm = "knex";
        else if (/@Entity|typeorm/i.test(content)) orm = "typeorm";

        if (!orm) continue;

        if (orm === "prisma") {
          const tableRegex = /^model\s+(\w+)\s*\{/gm;
          let tableMatch;
          while ((tableMatch = tableRegex.exec(content)) !== null) {
            const tableName = tableMatch[1].toLowerCase();
            const tableStart = tableMatch.index + tableMatch[0].length;
            let i = tableStart, depth = 1;
            const bodyLines: string[] = [];
            while (i < content.length && depth > 0) {
              if (content[i] === "{") depth++;
              else if (content[i] === "}") { depth--; if (depth === 0) break; }
              else if (content[i] === "\n" && depth >= 1) bodyLines.push(content.substring(tableStart + 1, i).trim());
              i++;
            }
            const columns = bodyLines.filter(l => l.length > 0).map(line => {
              const parts = line.split(/\s+/);
              return { name: parts[0], type: parts[1] || "String", nullable: false, primaryKey: parts[0] === "id" };
            });
            tablesMap.set(tableName, { columns, orm: "prisma" });
          }
        } else if (orm === "raw-sql") {
          const tableRegex = /\bCREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?["`]?(\w+)["`]?/gi;
          let m;
          while ((m = tableRegex.exec(content)) !== null) {
            if (!tablesMap.has(m[1].toLowerCase())) tablesMap.set(m[1].toLowerCase(), { columns: [], orm: "raw-sql" });
          }
        } else {
          const modelMatch = content.match(/(?:class\s+(\w+)\s+extends\s+(?:Model|BaseModel)|entity\s*\(\s*['"`]([\w]+)['"`])/);
          const tableName = (modelMatch?.[1] || modelMatch?.[2] || "").toLowerCase();
          if (tableName && !tablesMap.has(tableName)) tablesMap.set(tableName, { columns: [], orm });
        }
      } catch { /* skip */ }
    }
    return { tables: Array.from(tablesMap.entries()).map(([table, data]) => ({ table, ...data })) };
  }
}

export const dbScanner = new DbScanner();
