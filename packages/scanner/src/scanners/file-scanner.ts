import fs from "fs-extra";
import path from "path";
import { createHash } from "crypto";
import { execFileSync } from "child_process";
import * as ts from "typescript";
import { minimatch } from "minimatch";

export interface IndexedSymbol { name:string; kind:string; line:number; endLine:number; exported:boolean; }
export interface FileInfo {
  path: string;
  type: string;
  extension: string;
  size: number;
  imports: string[];
  exports: string[];
  symbols: IndexedSymbol[];
  databaseReferences: {table:string;line:number;kind:string}[];
  contentHash: string;
  modifiedAt: number;
}
export interface FileScanResult { paths: string[]; files: Map<string, FileInfo>; }
export interface FileScanOptions {
  since?: number;
  brainDir?: string;
  includePatterns?: string[];
  excludePatterns?: string[];
  previousFiles?: Record<string, FileInfo>;
}
const excluded = new Set(["node_modules", "dist", "build", ".next", ".git", ".project-brain", "vendor", "__pycache__", ".venv", "target", "coverage", ".patches"]);
const secret = /^(?:\.env(?:\..*)?|\.npmrc|\.netrc|\.pypirc|id_rsa|id_ed25519|.*\.(?:pem|key|p12|pfx))$/i;
const generated = new Set(["AGENTS.md", "CLAUDE.md", "CODEX.md", ".clinerules", ".roorules", ".windsurfrules", "README.md", "brain.config.json"]);
export function normalizePath(p: string): string { return p.split(path.sep).join("/"); }
export function eligiblePath(root: string, file: string, options: FileScanOptions = {}): boolean {
  const relative = normalizePath(path.relative(root, file));
  const brain = normalizePath(path.relative(root, path.resolve(root, options.brainDir || ".project-brain")));
  const parts = relative.split("/");
  if (!relative || relative === ".." || relative.startsWith("../") || path.isAbsolute(relative)) return false;
  if (relative === brain || relative.startsWith(brain + "/")) return false;
  if (parts.some(p => excluded.has(p) || secret.test(p))) return false;
  if (generated.has(relative) || relative === ".cursor/rules/project-brain.mdc") return false;
  if ((options.excludePatterns || []).some(pattern => minimatch(relative, pattern, { dot: true, matchBase: true }) || parts.includes(pattern))) return false;
  return !options.includePatterns?.length || options.includePatterns.some(pattern => minimatch(relative, pattern, { dot: true, matchBase: true }));
}
export class FileScanner {
  async inventory(root: string, options: FileScanOptions = {}): Promise<string[]> {
    const projectRoot = path.resolve(root);
    // The repository root itself may be reached through an OS path alias
    // (macOS /var -> /private/var) or a user-selected directory symlink.
    // Compare each candidate to its expected canonical path under that root,
    // while keeping the caller's lexical paths for cache keys and graph IDs.
    const realRoot = await fs.realpath(projectRoot);
    let candidates: string[] = [];
    try {
      candidates = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], { cwd: projectRoot, encoding: "utf8", stdio:["ignore","pipe","ignore"], maxBuffer: 64 * 1024 * 1024 }).split("\0").filter(Boolean).map(p => path.resolve(projectRoot, p));
    } catch {
      const walk = async (directory: string): Promise<void> => {
        for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
          const file = path.join(directory, entry.name);
          if (entry.isDirectory()) {
            if (!excluded.has(entry.name) && !secret.test(entry.name) && !file.startsWith(path.resolve(projectRoot, options.brainDir || ".project-brain") + path.sep) && file !== path.resolve(projectRoot, options.brainDir || ".project-brain")) await walk(file);
          } else if (entry.isFile()) candidates.push(file);
        }
      };
      await walk(projectRoot);
    }
    const result: string[] = [];
    for (const file of [...new Set(candidates)].sort()) {
      if (!eligiblePath(projectRoot,file,options)) continue;
      try {
        const stat = await fs.lstat(file);
        const expected = path.join(realRoot, path.relative(projectRoot,file));
        if (stat.isFile() && stat.size <= 10 * 1024 * 1024 && await fs.realpath(file) === expected) result.push(file);
      } catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error; }
    }
    return result;
  }
  async scan(projectRoot: string, options: FileScanOptions = {}): Promise<FileScanResult> {
    const files = new Map<string, FileInfo>();
    for (const file of await this.inventory(projectRoot,options)) {
      const stat = await fs.stat(file);
      if (options.since && stat.mtimeMs < options.since) continue;
      const ext = path.extname(file).slice(1).toLowerCase();
      const bytes = await fs.readFile(file);
      const contentHash=createHash("sha256").update(bytes).digest("hex");
      const previous=options.previousFiles?.[file];
      if(previous?.contentHash===contentHash && previous.path===file && Array.isArray(previous.imports) && Array.isArray(previous.exports) && Array.isArray(previous.symbols) && Array.isArray(previous.databaseReferences)) {
        files.set(file,{...previous,size:stat.size,modifiedAt:stat.mtimeMs});
        continue;
      }
      const info: FileInfo = { path:file, type:this.detectType(path.basename(file),ext), extension:ext,size:stat.size, imports:[], exports:[], symbols:[], databaseReferences:[], contentHash, modifiedAt:stat.mtimeMs };
      if (["ts","tsx","js","jsx","mts","cts","mjs","cjs"].includes(ext)) {
        const source = ts.createSourceFile(file,bytes.toString("utf8"),ts.ScriptTarget.Latest,true);
        const addSymbol = (node:ts.Node, name:string, kind:string, exported:boolean) => {
          info.symbols.push({name,kind,line:source.getLineAndCharacterOfPosition(node.getStart(source)).line+1,endLine:source.getLineAndCharacterOfPosition(node.getEnd()).line+1,exported});
        };
        const hasExport = (node:ts.Node) => Boolean(ts.canHaveModifiers(node) && ts.getModifiers(node)?.some(m=>m.kind===ts.SyntaxKind.ExportKeyword));
        const visitImports = (node:ts.Node) => {
          if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) info.imports.push(node.moduleSpecifier.text);
          if (ts.isExportDeclaration(node) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) info.imports.push(node.moduleSpecifier.text);
          if (ts.isImportEqualsDeclaration(node) && ts.isExternalModuleReference(node.moduleReference) && node.moduleReference.expression && ts.isStringLiteral(node.moduleReference.expression)) info.imports.push(node.moduleReference.expression.text);
          if (ts.isCallExpression(node) && node.arguments.length===1 && ts.isStringLiteral(node.arguments[0]) &&
              (node.expression.kind===ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(node.expression)&&node.expression.text==="require"))) info.imports.push(node.arguments[0].text);
          const addReference=(value:string,kind:string)=>{
            const table=value.replace(/["']/g,"").toLowerCase();
            if(!/^[a-z_][a-z0-9_$]*(?:\.[a-z_][a-z0-9_$]*)?$/.test(table))return;
            const line=source.getLineAndCharacterOfPosition(node.getStart(source)).line+1;
            if(!info.databaseReferences.some(ref=>ref.table===table&&ref.line===line&&ref.kind===kind))info.databaseReferences.push({table,line,kind});
          };
          if(ts.isStringLiteralLike(node)&&/\b(?:select|insert\s+into|update|delete\s+from)\b/i.test(node.text)){
            for(const match of node.text.matchAll(/\b(?:from|join|insert\s+into|update)\s+((?:"[^"]+"|[a-z_][\w$]*)(?:\.(?:"[^"]+"|[a-z_][\w$]*))?)/gi))addReference(match[1],"sql-literal");
          }
          if(ts.isCallExpression(node)&&node.arguments.length&&ts.isStringLiteralLike(node.arguments[0])){
            if(ts.isIdentifier(node.expression)&&node.expression.text==="knex")addReference(node.arguments[0].text,"knex-literal");
            else if(ts.isPropertyAccessExpression(node.expression)&&["from","table"].includes(node.expression.name.text))addReference(node.arguments[0].text,"table-call-candidate");
          }
          ts.forEachChild(node,visitImports);
        };
        visitImports(source);
        ts.forEachChild(source,node => {
          const exported=hasExport(node);
          if (ts.isExportDeclaration(node) && node.exportClause && ts.isNamedExports(node.exportClause)) info.exports.push(...node.exportClause.elements.map(e => e.name.text));
          if (ts.isExportAssignment(node)) info.exports.push("default");
          if (ts.isFunctionDeclaration(node)||ts.isClassDeclaration(node)||ts.isInterfaceDeclaration(node)||ts.isTypeAliasDeclaration(node)||ts.isEnumDeclaration(node)) {
            const kind=ts.isFunctionDeclaration(node)?"function":ts.isClassDeclaration(node)?"class":ts.isInterfaceDeclaration(node)?"interface":ts.isTypeAliasDeclaration(node)?"type":"enum";
            if(node.name) {
              addSymbol(node,node.name.text,kind,exported);
              if(exported) info.exports.push(node.name.text);
              if(ts.isClassDeclaration(node)||ts.isInterfaceDeclaration(node)) for(const member of node.members) {
                if(member.name && (ts.isIdentifier(member.name)||ts.isStringLiteral(member.name))) {
                  const callable=ts.isMethodDeclaration(member)||ts.isMethodSignature(member);
                  addSymbol(member,node.name.text+"."+member.name.text,callable?"method":"member",exported);
                }
              }
            }
          }
          if(ts.isVariableStatement(node)) for(const d of node.declarationList.declarations) if(ts.isIdentifier(d.name)) {
            const kind=d.initializer&&(ts.isArrowFunction(d.initializer)||ts.isFunctionExpression(d.initializer))?"function":"variable";
            addSymbol(d,d.name.text,kind,exported);
            if(exported) info.exports.push(d.name.text);
          }
        });
        info.imports=[...new Set(info.imports)];
        info.exports=[...new Set(info.exports)];

      }
      files.set(file,info);
    }
    return { paths:[...files.keys()],files };
  }
  private detectType(name:string, ext:string): string {
    const lower=name.toLowerCase();
    for(const type of ["controller","service","model","migration","test","middleware","config","schema","route"]) if(lower.includes(type)) return type === "route" ? "page" : type;
    if(lower.includes("spec")) return "test";
    if(ext==="prisma") return "schema";
    if(["tsx","jsx","ts","js","py","php","rb","go","rs"].includes(ext)) return "component";
    return "unknown";
  }
}
export const fileScanner = new FileScanner();
