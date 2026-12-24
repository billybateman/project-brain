import fs from "fs-extra";
import path from "path";
import type { IntelligenceEngine } from "./index";
import { writeJsonAtomic } from "./index";

export interface RevisionBundle {
  version: 1;
  revision: string;
  graph: any;
  history: any;
  state: {status:string;revision:string;updatedAt:string;fingerprint:string;indexVersion:number;indexStats:unknown};
}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export class RevisionStore {
  constructor(private engine:IntelligenceEngine) {}
  get directory(){return path.join(this.engine.brainDir,"revisions");}
  get pointer(){return path.join(this.engine.brainDir,"current-revision.json");}
  private async checkPaths(){
    if(await fs.pathExists(this.directory)) {
      if((await fs.lstat(this.directory)).isSymbolicLink()) throw new Error("Revision directory may not be a symlink.");
    }
    if(await fs.pathExists(this.pointer)&& (await fs.lstat(this.pointer)).isSymbolicLink()) throw new Error("Revision pointer may not be a symlink.");
  }
  private file(id:string){
    if(!uuid.test(id)) throw new Error("Invalid intelligence revision identifier.");
    return path.join(this.directory,id+".json");
  }
  async read(id:string):Promise<RevisionBundle>{
    await this.checkPaths();
    const file=this.file(id);
    if((await fs.lstat(file)).isSymbolicLink()) throw new Error("Revision file may not be a symlink.");
    const value=await fs.readJson(file);
    if(value.version!==1||value.revision!==id||value.graph?.revision!==id||value.state?.revision!==id||!Array.isArray(value.history?.commits)) throw new Error("Invalid committed intelligence revision "+id);
    return value;
  }
  async current():Promise<RevisionBundle|undefined>{
    await this.checkPaths();
    if(!(await fs.pathExists(this.pointer))) return undefined;
    const pointer=await fs.readJson(this.pointer);
    if(pointer.version!==1||typeof pointer.revision!=="string") throw new Error("Invalid current intelligence revision pointer.");
    return this.read(pointer.revision);
  }
  /** Call only while holding the repository writer lease. */
  async prepare(bundle:RevisionBundle){
    await this.checkPaths();
    await writeJsonAtomic(this.file(bundle.revision),bundle);
  }
  /** Atomic commit boundary for graph, history and revision metadata. */
  async commit(id:string){
    await this.read(id);
    const old=await fs.readJson(this.pointer).catch((error:NodeJS.ErrnoException)=>{if(error.code==="ENOENT") return null;throw error;});
    const history=[id,...(old?.history||[old?.revision]).filter((value:unknown)=>typeof value==="string"&&uuid.test(value as string)&&value!==id)].slice(0,5);
    await writeJsonAtomic(this.pointer,{version:1,revision:id,history});
  }
  async list(){
    const current=await this.current();
    if(!(await fs.pathExists(this.directory))) return [];
    const result:{revision:string;generatedAt:string;current:boolean}[]=[];
    const pointer=await fs.readJson(this.pointer).catch((error:NodeJS.ErrnoException)=>{if(error.code==="ENOENT") return null;throw error;});
    const ids:string[]=pointer?.history|| (current?[current.revision]:[]);
    for(const id of ids){
      const bundle=await this.read(id).catch(()=>undefined);
      if(bundle) result.push({revision:bundle.revision,generatedAt:bundle.state.updatedAt,current:bundle.revision===current?.revision});
    }
    return result.sort((a,b)=>b.generatedAt.localeCompare(a.generatedAt));
  }
  async prune(){
    const kept=new Set((await this.list()).map(entry=>entry.revision));
    for(const file of await fs.readdir(this.directory)){
      const id=file.slice(0,-5);
      if(!file.endsWith(".json")||!uuid.test(id)||kept.has(id)) continue;
      const full=path.join(this.directory,file);
      // Avoid disturbing a reader holding a recently replaced pointer.
      if(Date.now()-(await fs.stat(full)).mtimeMs>24*60*60*1000) await fs.remove(full);
    }
  }
  async remove(){
    await this.checkPaths();
    await fs.remove(this.pointer);
    if(await fs.pathExists(this.directory)) {
      for(const file of await fs.readdir(this.directory)) if(file.endsWith(".json")&&uuid.test(file.slice(0,-5))) await fs.remove(path.join(this.directory,file));
    }
  }
}
