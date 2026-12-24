import { IntelligenceEngine, ProjectMemory, MemoryKind, memoryKinds } from "@project-brain/engine";
function kind(value?:string):MemoryKind|undefined {
  if(value===undefined) return undefined;
  if(!memoryKinds.includes(value as MemoryKind)) throw new Error("Kind must be one of: "+memoryKinds.join(", "));
  return value as MemoryKind;
}
export async function rememberCommand(text:string,options:{kind?:string}={}) {
  const entry=await new ProjectMemory(await IntelligenceEngine.open()).remember(text,kind(options.kind));
  console.log("Recorded "+entry.kind+" ("+entry.id+")");
}
export async function memoryListCommand(options:{kind?:string;all?:boolean;json?:boolean}={}) {
  const entries=await new ProjectMemory(await IntelligenceEngine.open()).list({kind:kind(options.kind),all:options.all});
  if(options.json) console.log(JSON.stringify(entries,null,2));
  else if(!entries.length) console.log("No saved project memory.");
  else for(const entry of entries) console.log("["+entry.kind+"] "+entry.id+(entry.archivedAt?" (archived)":"")+"\n  "+entry.text);
}
export async function memoryArchiveCommand(id:string) {
  const entry=await new ProjectMemory(await IntelligenceEngine.open()).archive(id);
  console.log("Archived "+entry.id);
}
