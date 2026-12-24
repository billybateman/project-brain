import chokidar from "chokidar";
import path from "path";
import { IntelligenceEngine } from "@project-brain/engine";

export interface WatchOptions {daemon?:boolean;worker?:string;}
export async function runWatcher(engine:IntelligenceEngine, callbacks:{shouldStop?:()=>Promise<boolean>;heartbeat?:(state:{status:string;lastSuccess?:string;error?:string})=>Promise<void>}={}):Promise<void> {
  let running:Promise<void>|undefined, pending=false, stopped=false, timer:NodeJS.Timeout|undefined, lastSuccess:string|undefined,lastError:string|undefined;
  let finish!:()=>void;
  const finished=new Promise<void>(resolve=>{finish=resolve;});
  const delay=Math.max(250,engine.config.scanInterval);
  const heartbeat=async(status:string,error?:string)=>callbacks.heartbeat?.({status,lastSuccess,error});
  const update=()=>{
    if(stopped||running) {pending=true;return;}
    pending=false;
    running=(async()=>{
      try {
        const result=await (await IntelligenceEngine.open(engine.root)).synchronize();
        lastSuccess=new Date().toISOString();lastError=undefined;
        if(result.stats.indexed||result.stats.deleted) console.log("Knowledge synchronized:",result.stats);
        await heartbeat("running");
      } catch(error){lastError=String(error);console.error("Update failed:",error);await heartbeat("error",lastError);}
      finally {running=undefined;if(pending&&!stopped)queue();}
    })();
  };
  const queue=()=>{
    if(stopped)return;
    pending=true;
    if(timer)clearTimeout(timer);
    timer=setTimeout(update,delay);
  };
  const ignoredNames=new Set(["node_modules","dist","build",".git",".next","coverage","vendor",".patches",".env"]);
  const watcher=chokidar.watch(engine.root,{
    ignoreInitial:true,ignored:(p:string)=>{
      const relative=path.relative(engine.root,p),brain=path.relative(engine.root,engine.brainDir);
      return relative===brain||relative.startsWith(brain+path.sep)||relative.split(path.sep).some(part=>ignoredNames.has(part)||part.startsWith(".env."));
    },awaitWriteFinish:{stabilityThreshold:500,pollInterval:100}
  });
  watcher.on("all",(_event,file)=>{
    if(["AGENTS.md","CLAUDE.md","CODEX.md","README.md",".clinerules",".roorules",".windsurfrules",".cursor/rules/project-brain.mdc"].includes(path.relative(engine.root,file)))return;
    queue();
  });
  watcher.on("ready",update);
  watcher.on("error",error=>{console.error("Watcher failed:",error);process.exitCode=1;void stop();});
  let ticking=false,lastReconcile=Date.now();
  const interval=setInterval(async()=>{
    if(ticking||stopped)return;
    ticking=true;
    try{
      if(await callbacks.shouldStop?.()){await stop();return;}
      await heartbeat(running?"syncing":lastError?"error":"running",lastError);
      if(Date.now()-lastReconcile>=30000){lastReconcile=Date.now();update();}
    }catch(error){console.error("Monitor control failed:",error);process.exitCode=1;await stop();}
    finally{ticking=false;}
  },1000);
  async function stop(){
    if(stopped)return;
    stopped=true;clearInterval(interval);if(timer)clearTimeout(timer);
    try{await watcher.close();await running;await heartbeat("stopped");}
    finally{process.removeListener("SIGINT",onSignal);process.removeListener("SIGTERM",onSignal);finish();}
  }
  const onSignal=()=>{void stop();};
  process.once("SIGINT",onSignal);process.once("SIGTERM",onSignal);
  await heartbeat("running");
  console.log("Watcher active. Press Ctrl+C to stop.");
  await finished;
}
export async function watchCommand(options:WatchOptions={}):Promise<void>{
  const {startMonitor,runMonitorWorker}=await import("./monitor");
  const engine=await IntelligenceEngine.open();
  if(options.worker){await runMonitorWorker(engine,options.worker);return;}
  if(options.daemon){await startMonitor(engine);return;}
  await runWatcher(engine);
}
