import fs from "fs-extra";
import path from "path";
import { minimatch } from "minimatch";
import { BrainConfig } from "./config-loader";

export class FileHelper {
  private projectRoot: string;
  private config: BrainConfig;

  constructor(projectRoot: string, config: BrainConfig) {
    this.projectRoot = projectRoot;
    this.config = config;
  }

  async ensureBrainDirs(): Promise<void> {
    const brainDir = path.join(this.projectRoot, this.config.brainDir);
    await fs.ensureDir(path.join(brainDir, this.config.knowledgeDir));
    await fs.ensureDir(path.join(brainDir, this.config.historyDir));
    await fs.ensureDir(path.join(brainDir, this.config.cacheDir));
  }

  async findFiles(): Promise<string[]> {
    const root=path.resolve(this.projectRoot);
    const files:string[]=[];
    const excluded=new Set([".git","node_modules","dist","build",".project-brain","vendor",".venv","__pycache__"]);
    const secret=/^(?:\.env(?:\..*)?|\.npmrc|\.netrc|\.pypirc|id_rsa|id_ed25519|.*\.(?:pem|key|p12|pfx))$/i;
    const ignored=(relative:string)=>this.config.excludePatterns.some(pattern=>minimatch(relative,pattern,{dot:true,matchBase:true})||relative.split("/").includes(pattern));
    const brain=path.resolve(root,this.config.brainDir);
    const walk=async(directory:string):Promise<void>=>{
      for(const entry of await fs.readdir(directory,{withFileTypes:true})){
        const full=path.join(directory,entry.name),relative=path.relative(root,full).split(path.sep).join("/");
        if(full===brain||excluded.has(entry.name)||secret.test(entry.name)||ignored(relative)||entry.isSymbolicLink())continue;
        if(entry.isDirectory())await walk(full);
        else if(entry.isFile()&&(!this.config.includePatterns.length||this.config.includePatterns.some(pattern=>minimatch(relative,pattern,{dot:true,matchBase:true}))))files.push(full);
      }
    };
    await walk(root);
    return files.sort();
  }

  async getFilesByExtension(extensions: string[]): Promise<string[]> {
    const all = await this.findFiles();
    return all.filter((f: string) => extensions.includes(path.extname(f).toLowerCase()));
  }

  async readFile(filepath: string): Promise<string> {
    try { return await fs.readFile(filepath, "utf-8"); } catch { return ""; }
  }

  fileExists(filepath: string): Promise<boolean> { return fs.pathExists(filepath); }
  getRelativePath(filepath: string): string { return path.relative(this.projectRoot, filepath); }
}
