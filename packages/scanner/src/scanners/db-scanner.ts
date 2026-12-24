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

  // Source-only SQL discovery. This intentionally recognizes common DDL, not arbitrary SQL execution.
  private splitSql(text: string, separator: string): string[] {
    const parts: string[] = [];
    let depth = 0, quote = "", start = 0;
    for(let i=0;i<text.length;i++) {
      const ch=text[i];
      if(quote) {
        if(ch===quote) { if(text[i+1]===quote) i++; else quote=""; }
        continue;
      }
      if(ch==="'"||ch==='"'||ch==='`') {quote=ch;continue;}
      if(ch==="(") depth++;
      if(ch===")") depth--;
      if(ch===separator&&depth===0) {parts.push(text.slice(start,i));start=i+1;}
    }
    parts.push(text.slice(start));
    return parts;
  }
  private parseSql(content: string, tablesMap: Map<string, any>) {
    const id='(?:"[^"]+"|[A-Za-z_][A-Za-z0-9_$]*)';
    const qualified=id+'(?:\\.'+id+')?';
    const name=(value:string)=>value.replace(/["`]/g,"").toLowerCase();
    const column=(definition:string)=>{
      if(/^(?:CONSTRAINT|PRIMARY|FOREIGN|UNIQUE|CHECK|EXCLUDE|LIKE)\b/i.test(definition.trim())) return null;
      const match=definition.trim().match(new RegExp("^("+id+")\\s+(.+)$","is"));
      if(!match) return null;
      const rest=match[2];
      const type=rest.split(/\s+(?:NOT\s+NULL|NULL|DEFAULT|PRIMARY\s+KEY|UNIQUE|REFERENCES|CHECK|GENERATED|COLLATE|CONSTRAINT)\b/i)[0].trim();
      return {name:name(match[1]),type,nullable:!/(?:NOT\s+NULL|PRIMARY\s+KEY)/i.test(rest),primaryKey:/PRIMARY\s+KEY/i.test(rest)};
    };
    const source=content.replace(/^[ \t]*--[^\n]*$/gm,"");
    for(const raw of this.splitSql(source,";")) {
      const statement=raw.trim();
      const create=statement.match(new RegExp("^CREATE\\s+TABLE\\s+(IF\\s+NOT\\s+EXISTS\\s+)?("+qualified+")\\s*\\(([\\s\\S]*)\\)\\s*$","i"));
      if(create) {
        const table=name(create[2]);
        if(create[1]&&tablesMap.has(table)) continue;
        const definitions=this.splitSql(create[3],",");
        const columns=definitions.map(column).filter(Boolean);
        const primary=definitions.find(d=>/(?:^|\s)PRIMARY\s+KEY\s*\(/i.test(d))?.match(/PRIMARY\s+KEY\s*\(([^)]+)\)/i);
        if(primary) for(const c of columns) if(c&&primary[1].split(",").map(x=>name(x.trim())).includes(c.name)) {c.primaryKey=true;c.nullable=false;}
        tablesMap.set(table,{columns,orm:"raw-sql"});
        continue;
      }
      const alter=statement.match(new RegExp("^ALTER\\s+TABLE\\s+(?:IF\\s+EXISTS\\s+)?("+qualified+")\\s+([\\s\\S]+)$","i"));
      if(alter) {
        const entry=tablesMap.get(name(alter[1]));
        if(!entry) continue;
        for(const rawAction of this.splitSql(alter[2],",")) {
          const action=rawAction.trim();
          const add=action.match(/^ADD\s+(?:COLUMN\s+)?(?:IF\s+NOT\s+EXISTS\s+)?([\s\S]+)$/i);
          if(add) {const c=column(add[1]);if(c&&!entry.columns.some((old:any)=>old.name===c.name)) entry.columns.push(c);continue;}
          const drop=action.match(new RegExp("^DROP\\s+COLUMN\\s+(?:IF\\s+EXISTS\\s+)?("+id+")","i"));
          if(drop) entry.columns=entry.columns.filter((c:any)=>c.name!==name(drop[1]));
          const rename=action.match(new RegExp("^RENAME\\s+COLUMN\\s+("+id+")\\s+TO\\s+("+id+")","i"));
          if(rename) {const c=entry.columns.find((c:any)=>c.name===name(rename[1]));if(c)c.name=name(rename[2]);}
        }
      }
      const drop=statement.match(new RegExp("^DROP\\s+TABLE\\s+(?:IF\\s+EXISTS\\s+)?("+qualified+")","i"));
      if(drop) tablesMap.delete(name(drop[1]));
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
