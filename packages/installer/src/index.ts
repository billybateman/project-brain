import fs from "fs-extra";
import path from "path";
import { IntelligenceEngine } from "@project-brain/engine";
import { HookInstaller } from "@project-brain/hooks";
import { InstructionGenerator } from "@project-brain/instructions";
import { ConfigLoader } from "@project-brain/shared";
export interface InstallResult {
  success:boolean; knowledgeDir:string; historyDir:string; cacheDir:string; files:string[];
  features:number; routes:number; apis:number; tables:number;
  graphGenerated:boolean; instructionsGenerated:boolean; hooksInstalled:boolean;
  duration:number; errors:string[];
}
export class ProjectBrainInstaller {
  constructor(private projectRoot:string) { this.projectRoot=path.resolve(projectRoot); }
  async install(force=false):Promise<InstallResult> {
    const started=Date.now();
    const engine=await IntelligenceEngine.open(this.projectRoot);
    const result:InstallResult={success:false,knowledgeDir:engine.knowledgeDir,historyDir:path.join(engine.brainDir,engine.config.historyDir),cacheDir:path.join(engine.brainDir,engine.config.cacheDir),files:[],features:0,routes:0,apis:0,tables:0,graphGenerated:false,instructionsGenerated:false,hooksInstalled:false,duration:0,errors:[]};
    try {
      await new ConfigLoader(this.projectRoot).save(engine.config);
      const {graph}=await engine.synchronize({force});
      Object.assign(result,{files:Object.keys(graph.files),features:graph.features.length,routes:graph.routes.length,apis:graph.apis.length,tables:graph.database.length,graphGenerated:true,instructionsGenerated:engine.config.generateAgentInstructions});
      if(engine.config.installGitHooks) { await new HookInstaller(this.projectRoot).install(); result.hooksInstalled=true; }
      result.success=true;
    } catch(error) { result.errors.push(String(error)); }
    result.duration=Date.now()-started;
    return result;
  }
  async diagnose() {
    const engine=await IntelligenceEngine.open(this.projectRoot);
    const state=await engine.readStatus();
    const issues:string[]=[];
    if(!state.consistent||state.state.fingerprint!==await engine.fingerprint()) issues.push("Intelligence missing, inconsistent or stale");
    if(engine.config.installGitHooks) for(const hook of await new HookInstaller(this.projectRoot).list()) if(!hook.installed) issues.push("Missing hook: "+hook.name);
    return {healthy:issues.length===0,issues};
  }
  async uninstall() {
    const engine=await IntelligenceEngine.open(this.projectRoot);
    if(engine.config.installGitHooks) await new HookInstaller(this.projectRoot).uninstall();
    await new InstructionGenerator().removeManaged(this.projectRoot);
    // Preserve snapshots, user memory, unknown files and configuration.
    await engine.removeDerivedKnowledge();
  }
}
export const installer=(projectRoot:string)=>new ProjectBrainInstaller(projectRoot);
