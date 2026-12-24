import fs from "fs-extra";
import path from "path";
import * as ts from "typescript";

interface LocalConfig { directory:string; baseUrl?:string; paths:Record<string,string[]>; }

// Resolve only files actually present in the eligible inventory. Never read
// dependency packages, follow symlinks, or execute project configuration.
export async function resolveLocalImports(root:string, files:Map<string,{imports:string[]}>):Promise<Map<string,string[]>> {
  const configs=new Map<string,LocalConfig>();
  for(const file of files.keys()) {
    if(!/^(?:tsconfig|jsconfig)\.json$/.test(path.posix.basename(file))) continue;
    const parsed=ts.parseConfigFileTextToJson(file,await fs.readFile(path.join(root,file),"utf8"));
    if(parsed.error) continue;
    const options=parsed.config?.compilerOptions||{};
    const directory=path.posix.dirname(file);
    if(configs.has(directory)&&path.posix.basename(file)==="jsconfig.json") continue;
    configs.set(directory,{directory,baseUrl:typeof options.baseUrl==="string"?options.baseUrl:undefined,paths:options.paths&&typeof options.paths==="object"?options.paths:{}});
  }
  const findConfig=(file:string):LocalConfig|undefined=>{
    let dir=path.posix.dirname(file);
    while(true) {
      if(configs.has(dir)) return configs.get(dir);
      if(dir===".") return undefined;
      dir=path.posix.dirname(dir);
    }
  };
  const locate=(base:string):string|undefined=>{
    base=path.posix.normalize(base);
    if(base.startsWith("../")||path.posix.isAbsolute(base)) return undefined;
    const exts=[".ts",".tsx",".mts",".cts",".js",".jsx",".mjs",".cjs",".json"];
    const mapped=base.replace(/\.(?:js|jsx|mjs|cjs)$/,"");
    const candidates=[base,...(mapped!==base?exts.map(ext=>mapped+ext):[]),...exts.map(ext=>base+ext),...exts.map(ext=>path.posix.join(base,"index"+ext))];
    return candidates.find(candidate=>files.has(candidate));
  };
  const result=new Map<string,string[]>();
  for(const [file,info] of files) {
    const config=findConfig(file);
    const resolved=new Set<string>();
    for(const specifier of info.imports||[]) {
      let target:string|undefined;
      if(specifier.startsWith(".")) target=locate(path.posix.join(path.posix.dirname(file),specifier));
      else if(!specifier.startsWith("/")&&!specifier.startsWith("node:")) {
        const aliasBase=config?path.posix.join(config.directory,config.baseUrl||"."):".";
        const aliases=Object.keys(config?.paths||{}).filter(key=>{
          const [prefix,suffix]=key.split("*");
          return key===specifier||(key.includes("*")&&specifier.startsWith(prefix)&&specifier.endsWith(suffix)&&specifier.length>=prefix.length+suffix.length);
        }).sort((a,b)=>Number(b===specifier)-Number(a===specifier)||b.split("*")[0].length-a.split("*")[0].length||a.localeCompare(b));
        if(aliases.length) {
          const key=aliases[0], [prefix,suffix=""]=key.split("*");
          const capture=key.includes("*")?specifier.slice(prefix.length,specifier.length-suffix.length):"";
          const targets=config!.paths[key];
          if(Array.isArray(targets)) for(const candidate of targets) {
            if(typeof candidate!=="string"||path.posix.isAbsolute(candidate)) continue;
            target=locate(path.posix.join(aliasBase,candidate.replace("*",capture)));
            if(target) break;
          }
        } else {
          if(config?.baseUrl!==undefined) target=locate(path.posix.join(aliasBase,specifier));
          if(!target&&specifier.startsWith("@/")) target=locate(path.posix.join(config?.directory||".","src",specifier.slice(2)));
        }
      }
      if(target&&target!==file) resolved.add(target);
    }
    result.set(file,[...resolved].sort());
  }
  return result;
}
