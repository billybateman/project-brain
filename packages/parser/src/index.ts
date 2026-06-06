import { ProjectFile } from "@project-brain/types";

const RE_IMPORT = /^\s*(import\s+.*?\s+from\s+['"](.+?)['"]|import\s*\{[^}]*\}\s*from\s+['"](.+?)['"]|require\s*\(\s*['"](.+?)['"]\s*\))/gm;
const RE_EXPORT = /^\s*(export\s+(default\s+)?(function|class|const|let|var|interface|type|enum)\s+(\w+)|export\s*\{[^}]*\})/gm;
const RE_PRISMA_TABLE = /^model\s+(\w+)\s*\{/gm;
const RE_SQL_TABLE = /\bCREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?["`]?(\w+)["`]?/gi;

export class Parser {
  parseTypeScript(filepath: string, content: string): {
    imports: string[], exports: string[], interfaces: string[], functions: string[]
  } {
    const imports: string[] = [];
    const exports: string[] = [];
    const interfaces: string[] = [];
    const functions: string[] = [];
    let match;
    while ((match = RE_IMPORT.exec(content)) !== null) {
      const src = match[2] || match[3] || match[4];
      if (src && !src.startsWith(".") && !src.startsWith("@/")) imports.push(src);
    }
    while ((match = RE_EXPORT.exec(content)) !== null) {
      const name = match[4];
      if (name) exports.push(name);
    }
    for (const m of content.matchAll(/export\s+(?:async\s+)?function\s+(\w+)/g)) functions.push(m[1]);
    for (const m of content.matchAll(/export\s+interface\s+(\w+)/g)) interfaces.push(m[1]);
    return { imports, exports, interfaces, functions };
  }

  detectFramework(content: string, filepath: string): string | null {
    if (/next\/image|app\/directory|generateStaticParams|metadata/i.test(content)) return "nextjs";
    if (/<Route\b|react-router|BrowserRouter|Routes/i.test(content)) return "react-router";
    if (/Route::(get|post|put|delete|any)/i.test(content)) return "laravel";
    if (/\.(get|post|put|patch|delete)\s*\(/i.test(content)) return "express";
    if (/@nestjs|@Controller|@Get|@Post/i.test(content)) return "nestjs";
    if (/createRouter|createWebHistory|VueRouter/i.test(content)) return "vue-router";
    if (/Koa|koa-router|new Router\s*\(/i.test(content)) return "koa";
    return null;
  }

  detectORM(content: string): string | null {
    if (/@prisma|\bprisma\./i.test(content)) return "prisma";
    if (/drizzle-orm|drizzle/i.test(content)) return "drizzle";
    if (/typeorm|@Entity|@Column|@PrimaryGeneratedColumn/i.test(content)) return "typeorm";
    if (/\bknex\b|new\s+Knex|Knex/i.test(content)) return "knex";
    if (/Schema::|Blueprint|migrations/i.test(content)) return "eloquent";
    if (/\bCREATE\s+TABLE\b/i.test(content)) return "raw-sql";
    return null;
  }

  detectTestFramework(content: string): string | null {
    if (/vitest/i.test(content)) return "vitest";
    if (/jest/i.test(content)) return "jest";
    if (/def test_|import pytest/i.test(content)) return "pytest";
    if (/function\s+test_|PHPUnit|TestCase/i.test(content)) return "phpunit";
    if (/describe\s*\(|it\s*\(|expect\s*\(/i.test(content)) return "jest";
    return null;
  }

  parsePrismaSchema(content: string): { tables: string[]; columns: { name: string; type: string }[] }[] {
    const tables: { tables: string[]; columns: { name: string; type: string }[] }[] = [];
    let tableMatch;
    while ((tableMatch = RE_PRISMA_TABLE.exec(content)) !== null) {
      const tableName = tableMatch[1];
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
        return { name: parts[0], type: parts[1] || "String" };
      });
      tables.push({ tables: [tableName], columns });
    }
    return tables;
  }

  parseSQL(content: string): string[] {
    const tables: string[] = [];
    let m;
    while ((m = RE_SQL_TABLE.exec(content)) !== null) tables.push(m[1]);
    return tables;
  }

  isRouteFile(filepath: string): boolean {
    const upper = filepath.toUpperCase();
    return upper.includes("ROUTES") || upper.includes("ROUTER") || upper.includes("API/") || upper.includes("/ROUTES/");
  }

  isConfigFile(filepath: string): boolean {
    const ext = filepath.split(".").pop()?.toLowerCase();
    return ext === "json" || ext === "yaml" || ext === "yml" || ext === "toml" || filepath.endsWith(".config.ts");
  }
}

export const parser = new Parser();
