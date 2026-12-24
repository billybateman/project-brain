import type { IntelligenceEngine } from "./index";
import { writeJsonAtomic } from "./index";
import fs from "fs-extra";
import path from "path";
import { randomUUID } from "crypto";

export const memoryKinds=["decision","rule","goal","issue","lesson","note"] as const;
export type MemoryKind=typeof memoryKinds[number];
export interface MemoryEntry {
  id:string;kind:MemoryKind;text:string;createdAt:string;archivedAt?:string;
}
function isEntry(value:unknown):value is MemoryEntry {
  if(!value||typeof value!=="object") return false;
  const entry=value as MemoryEntry;
  return typeof entry.id==="string" && memoryKinds.includes(entry.kind) && typeof entry.text==="string" && typeof entry.createdAt==="string" && (entry.archivedAt===undefined || typeof entry.archivedAt==="string");
}
export class ProjectMemory {
  constructor(private engine:IntelligenceEngine) {}
  private get directory() {return path.join(this.engine.brainDir,"memory");}
  private get file() {return path.join(this.directory,"entries.json");}
  private async verifyDirectory():Promise<void> {
    const brain=path.resolve(this.engine.brainDir), directory=path.resolve(this.directory);
    for(const value of [this.engine.config.knowledgeDir,this.engine.config.historyDir,this.engine.config.cacheDir]) {
      const candidate=path.resolve(brain,value);
      if(candidate===directory||candidate.startsWith(directory+path.sep)||directory.startsWith(candidate+path.sep)) throw new Error("The memory directory overlaps with generated intelligence storage. Change brain.config.json.");
    }
    if(await fs.pathExists(this.directory)) {
      const real=await fs.realpath(this.directory), realBrain=await fs.realpath(brain);
      if(real!==path.join(realBrain,"memory")) throw new Error("Memory directory may not be a symlink.");
    }
    if(await fs.pathExists(this.file)) {
      if((await fs.lstat(this.file)).isSymbolicLink()) throw new Error("Memory file may not be a symlink.");
    }
  }
  private async readAll():Promise<MemoryEntry[]> {
    await this.verifyDirectory();
    if(!(await fs.pathExists(this.file))) return [];
    const data=await fs.readJson(this.file);
    if(data.version!==1||!Array.isArray(data.entries)||!data.entries.every(isEntry)) throw new Error("Invalid memory file; preserve and repair it manually.");
    return data.entries;
  }
  async list(options:{kind?:MemoryKind;all?:boolean}={}):Promise<MemoryEntry[]> {
    return (await this.readAll()).filter(e=>(options.all||!e.archivedAt)&&(!options.kind||e.kind===options.kind));
  }
  async remember(text:string,kind:MemoryKind="note"):Promise<MemoryEntry> {
    if(!memoryKinds.includes(kind)) throw new Error("Unknown memory kind: "+kind);
    const value=text.trim();
    if(!value||value.length>4000) throw new Error("Memory text must contain 1–4000 characters.");
    return this.engine.withLock(async()=>{
      const entries=await this.readAll();
      const entry:MemoryEntry={id:randomUUID(),kind,text:value,createdAt:new Date().toISOString()};
      entries.push(entry);
      await writeJsonAtomic(this.file,{version:1,entries});
      return entry;
    });
  }
  async archive(id:string):Promise<MemoryEntry> {
    return this.engine.withLock(async()=>{
      const entries=await this.readAll();
      const entry=entries.find(e=>e.id===id);
      if(!entry) throw new Error("Memory entry not found.");
      if(!entry.archivedAt) entry.archivedAt=new Date().toISOString();
      await writeJsonAtomic(this.file,{version:1,entries});
      return entry;
    });
  }
  async forContext(query:string):Promise<MemoryEntry[]> {
    const tokens=query.toLowerCase().match(/[a-z0-9]{3,}/g)||[];
    const ranked=(await this.list()).map(entry=>{
      const matches=tokens.filter(t=>entry.text.toLowerCase().includes(t)).length;
      return {entry,score:matches+(entry.kind==="rule"||entry.kind==="decision"?2:0)};
    }).filter(item=>item.score>0).sort((a,b)=>b.score-a.score||b.entry.createdAt.localeCompare(a.entry.createdAt));
    const selected:MemoryEntry[]=[];
    let remaining=6000;
    for(const {entry} of ranked) {
      if(selected.length===8) break;
      if(entry.text.length<=remaining) {selected.push(entry);remaining-=entry.text.length;}
    }
    return selected;
  }
}
