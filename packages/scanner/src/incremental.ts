import path from "path";
import { FileScanner, FileScanOptions, FileInfo } from "./scanners/file-scanner";
import { RouteScanner, RouteScanResult } from "./scanners/route-scanner";
import { ApiScanner, ApiScanResult } from "./scanners/api-scanner";
import { DbScanner, DbScanResult } from "./scanners/db-scanner";
import { ComponentScanner, ComponentScanResult } from "./scanners/component-scanner";
import { TestScanner, TestScanResult } from "./scanners/test-scanner";
import { DependencyScanner } from "./scanners/dependency-scanner";
import { ServiceScanner, ServiceScanResult } from "./scanners/service-scanner";
import { PythonScanner } from "./scanners/python-scanner";
import { PhpScanner } from "./scanners/php-scanner";
import { UtilityScanner, UtilityScanResult } from "./scanners/utility-scanner";
import { HookScanner, HookScanResult } from "./scanners/hook-scanner";
import { GoScanner } from "./scanners/go-scanner";
import { RustScanner } from "./scanners/rust-scanner";
import { GenericScanner, GenericScanResult } from "./scanners/generic-scanner";
import type { ScanResult } from "./index";

// Bump this whenever extraction semantics change. A different cache version forces reindexing.
export const INDEX_VERSION = 4;
interface Entities {
  routes: RouteScanResult["routes"];
  apis: ApiScanResult["apis"];
  components: ComponentScanResult["components"];
  tests: TestScanResult["tests"];
  services: ServiceScanResult["services"];
  utilities: UtilityScanResult["utilities"];
  hooks: HookScanResult["hooks"];
  generic: GenericScanResult["entities"];
}
type Entry = {file:FileInfo;entities:Entities};
export interface IndexCache { version:number; projectRoot:string; entries:Record<string,Entry>; database:DbScanResult["tables"]; }
export interface IndexStats { total:number; indexed:number; reused:number; added:number; modified:number; deleted:number; databaseRebuilt:boolean; }
const empty=():Entities=>({routes:[],apis:[],components:[],tests:[],services:[],utilities:[],hooks:[],generic:[]});
const keys=Object.keys(empty()) as (keyof Entities)[];
function usable(entry:unknown,file:string):entry is Entry {
  if(!entry||typeof entry!=="object") return false;
  const e=entry as Entry;
  return Boolean(e.file?.path===file && typeof e.file.contentHash==="string" && Array.isArray(e.file.imports) && Array.isArray(e.file.exports) && Array.isArray(e.file.symbols) && Array.isArray(e.file.databaseReferences) && e.entities && keys.every(k=>Array.isArray(e.entities[k]) && e.entities[k].every(item=>item && item.file===file)));
}
export class IncrementalScanner {
  async scan(projectRoot:string, options:FileScanOptions={}, previous?:IndexCache):Promise<{scan:ScanResult;cache:IndexCache;stats:IndexStats}> {
    const root=path.resolve(projectRoot);
    const valid=previous?.version===INDEX_VERSION && previous.projectRoot===root && previous.entries && Array.isArray(previous.database);
    const old:Record<string,Entry>=valid?previous!.entries:{};
    const previousFiles:Record<string,FileInfo> = Object.create(null);
    for(const [file,entry] of Object.entries(old)) if(usable(entry,file)) previousFiles[file]=entry.file;
    const {paths,files}=await new FileScanner().scan(root,{...options,previousFiles});
    const changed=paths.filter(file=>!usable(old[file],file)||old[file].file.contentHash!==files.get(file)!.contentHash);
    const deleted=Object.keys(old).filter(file=>!files.has(file));
    const changedSet=new Set(changed);
    const entries:Record<string,Entry>=Object.create(null);
    for(const file of paths) entries[file]={file:files.get(file)!,entities:changedSet.has(file)?empty():old[file].entities};

    // Local entity extractors only receive changed files. Cross-file database DDL
    // and dependency manifests are kept separate so deletes/renames cannot leave stale entities.
    if(changed.length) {
      const [routes,apis,components,tests,services,utilities,hooks,generic,py,php,go,rust]=await Promise.all([
        new RouteScanner().scan(root,changed),new ApiScanner().scan(root,changed),
        new ComponentScanner().scan(root,changed),new TestScanner().scan(root,changed),
        new ServiceScanner().scan(root,changed),new UtilityScanner().scan(root,changed),
        new HookScanner().scan(root,changed),new GenericScanner().scan(root,changed),
        new PythonScanner().scan(root,changed),new PhpScanner().scan(root,changed),
        new GoScanner().scan(root,changed),new RustScanner().scan(root,changed)
      ]);
      const merged:Entities={
        routes:[...routes.routes,...[["python",py.routes],["php",php.routes],["go",go.routes],["rust",rust.routes]].flatMap(([framework,items])=>(items as typeof py.routes).map(r=>({...r,path:r.file,framework:String(framework)})))],
        apis:apis.apis,components:components.components,tests:tests.tests,services:services.services,
        utilities:utilities.utilities,hooks:hooks.hooks,generic:generic.entities
      };
      for(const key of keys) for(const item of merged[key]) if(changedSet.has(item.file)) {
        // The key fixes the type of both sides; TS cannot narrow the correlated union.
        (entries[item.file].entities[key] as Array<typeof item>).push(item);
      }
    }
    const databaseRebuilt=!valid||[...changed,...deleted].some(file=>/\.(prisma|sql|ts|tsx|mts|cts|js|jsx|mjs|cjs|php)$/i.test(file));
    const database=databaseRebuilt?(await new DbScanner().scan(root,paths)).tables:previous!.database;
    const dependencies=(await new DependencyScanner().scan(root,paths)).dependencies;
    const merged=empty();
    for(const file of paths) for(const key of keys) (merged[key] as any[]).push(...entries[file].entities[key]);
    const deps=new Set(dependencies.map(d=>d.name));
    const frameworks=[["next","Next.js"],["@nestjs/core","NestJS"],["express","Express"],["react","React"],["vue","Vue"],["svelte","Svelte"],["@angular/core","Angular"],["laravel/framework","Laravel"]].filter(([dep])=>deps.has(dep)).map(([,name])=>name);
    const framework=frameworks[0]||"web application";
    const scan:ScanResult={files:Object.fromEntries(files),...merged,database,dependencies,framework,frameworks};
    const stats:IndexStats={total:paths.length,indexed:changed.length,reused:paths.length-changed.length,added:changed.filter(file=>!old[file]).length,modified:changed.filter(file=>Boolean(old[file])).length,deleted:deleted.length,databaseRebuilt};
    return {scan,cache:{version:INDEX_VERSION,projectRoot:root,entries,database},stats};
  }
}
