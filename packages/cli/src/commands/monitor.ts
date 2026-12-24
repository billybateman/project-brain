import fs from "fs-extra";
import path from "path";
import { randomUUID } from "crypto";
import { spawn } from "child_process";
import { IntelligenceEngine, writeJsonAtomic } from "@project-brain/engine";
import { runWatcher } from "./watch";

type Control={token:string;desired:"running"|"stopped";startedAt:string};
type Heartbeat={token:string;pid:number;status:string;heartbeatAt:string;lastSuccess?:string;error?:string};
const sleep=(ms:number)=>new Promise(resolve=>setTimeout(resolve,ms));
const files=(engine:IntelligenceEngine)=>({control:path.join(engine.brainDir,"monitor-control.json"),heartbeat:path.join(engine.brainDir,"monitor-heartbeat.json"),log:path.join(engine.brainDir,"monitor.log")});
async function read<T>(file:string):Promise<T|undefined>{
  try{if((await fs.lstat(file)).isSymbolicLink())throw new Error("Monitor state may not be a symlink.");return await fs.readJson(file);}catch(error){if((error as NodeJS.ErrnoException).code==="ENOENT")return undefined;throw error;}
}
export async function monitorStatus(engine:IntelligenceEngine){
  const p=files(engine),control=await read<Control>(p.control),heartbeat=await read<Heartbeat>(p.heartbeat);
  const matching=heartbeat?.token===control?.token&&Boolean(control);
  const fresh=matching&&Date.now()-Date.parse(heartbeat!.heartbeatAt)<15000;
  const status=control?.desired==="stopped"?(matching&&fresh&&heartbeat!.status!=="stopped"?"stopping":"stopped"):!control?"stopped":fresh?heartbeat!.status:Date.now()-Date.parse(control.startedAt)<15000?"starting":"unresponsive";
  return {status,desired:control?.desired||"stopped",pid:matching?heartbeat?.pid:undefined,heartbeatAt:matching?heartbeat?.heartbeatAt:undefined,lastSuccess:matching?heartbeat?.lastSuccess:undefined,error:matching?heartbeat?.error:undefined};
}
export async function startMonitor(engine:IntelligenceEngine){
  const p=files(engine);
  await engine.withLock(async()=>{
    const status=await monitorStatus(engine);
    if(["starting","running","syncing","error","stopping"].includes(status.status))throw new Error("Monitor already active: "+status.status);
    const token=randomUUID();
    await writeJsonAtomic(p.control,{token,desired:"running",startedAt:new Date().toISOString()});
    if(await fs.pathExists(p.log)&&(await fs.lstat(p.log)).isSymbolicLink())throw new Error("Monitor log may not be a symlink.");
    const fd=await fs.open(p.log,"a");
    try {
      const child=spawn(process.execPath,[path.resolve(process.argv[1]),"watch","--worker",token],{cwd:engine.root,detached:true,stdio:["ignore",fd,fd],windowsHide:true});
      await new Promise<void>((resolve,reject)=>{child.once("spawn",resolve);child.once("error",reject);});
      child.unref();
    }catch(error){
      await writeJsonAtomic(p.control,{token,desired:"stopped",startedAt:new Date().toISOString()});throw error;
    }finally{await fs.close(fd);}
  });
  for(let i=0;i<30;i++){
    const status=await monitorStatus(engine);
    if(status.status!=="starting"){if(["running","syncing","error"].includes(status.status)){console.log("Monitor started. PID:",status.pid);return;}break;}
    await sleep(250);
  }
  throw new Error("Monitor did not acknowledge startup. Check monitor.log and monitor status.");
}
export async function stopMonitor(engine:IntelligenceEngine){
  const p=files(engine);
  await engine.withLock(async()=>{
    const control=await read<Control>(p.control);
    if(control)await writeJsonAtomic(p.control,{...control,desired:"stopped"});
  });
  for(let i=0;i<60;i++){
    const status=await monitorStatus(engine);
    if(status.status==="stopped"){console.log("Monitor stopped (or no active heartbeat).");return;}
    await sleep(250);
  }
  throw new Error("Stop requested; monitor still completing work. Check monitor status.");
}
export async function runMonitorWorker(engine:IntelligenceEngine,token:string){
  const p=files(engine);
  const shouldStop=async()=>{
    const control=await read<Control>(p.control);
    return !control||control.token!==token||control.desired!=="running";
  };
  if(await shouldStop())return;
  await runWatcher(engine,{shouldStop,heartbeat:async state=>{
    const control=await read<Control>(p.control);
    if(control?.token!==token)return;
    await writeJsonAtomic(p.heartbeat,{token,pid:process.pid,heartbeatAt:new Date().toISOString(),...state});
  }});
}
export async function monitorStatusCommand(options:{json?:boolean}={}){
  const status=await monitorStatus(await IntelligenceEngine.open());
  console.log(options.json?JSON.stringify(status,null,2):"Monitor: "+status.status+(status.pid?" (PID "+status.pid+")":"")+(status.lastSuccess?" | Last successful sync: "+status.lastSuccess:""));
}
export async function stopMonitorCommand(){await stopMonitor(await IntelligenceEngine.open());}
export async function restartMonitorCommand(){const engine=await IntelligenceEngine.open();await stopMonitor(engine);await startMonitor(engine);}
