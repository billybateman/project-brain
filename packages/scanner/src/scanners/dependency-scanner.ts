import fs from "fs-extra";
import path from "path";

export interface DependencyScanResult {
  dependencies: { name: string; version?: string; source: string }[];
}

export class DependencyScanner {
  async scan(projectRoot: string): Promise<DependencyScanResult> {
    const results: DependencyScanResult["dependencies"] = [];
    const readDeps = async (filePath: string, source: string, pattern: RegExp): Promise<void> => {
      if (!await fs.pathExists(filePath)) return;
      try {
        const content = await fs.readFile(filePath, "utf-8");
        for (const m of content.matchAll(pattern)) results.push({ name: m[1], version: m[2], source });
      } catch { /* skip */ }
    };
    for (const [manifest, keys] of [["package.json", ["dependencies","devDependencies","peerDependencies","optionalDependencies"]], ["composer.json",["require","require-dev"]]] as [string,string[]][]) {
      try {
        const data = await fs.readJson(path.join(projectRoot,manifest));
        for (const key of keys) for (const [name,version] of Object.entries(data[key]||{})) if(typeof version==="string") results.push({name,version,source:manifest});
      } catch(error) { if((error as NodeJS.ErrnoException).code!=="ENOENT") throw error; }
    }
    await readDeps(path.join(projectRoot, "go.mod"), "go.mod", /^\s+(\S+)\s+v?([\d.]+)/gm);
    await readDeps(path.join(projectRoot, "Cargo.toml"), "Cargo.toml", /^(\w[\w.-]*)\s*=\s*["']?([^"'\n]+)/gm);
    await readDeps(path.join(projectRoot, "pyproject.toml"), "pyproject.toml", /(\w[\w.-]*)\s*=\s*["']*([^"'\n]+)/gm);
    await readDeps(path.join(projectRoot, "Gemfile"), "Gemfile", /gem\s+['"]([^'"]+)['"]/g);
    return { dependencies: results };
  }
}

export const dependencyScanner = new DependencyScanner();
