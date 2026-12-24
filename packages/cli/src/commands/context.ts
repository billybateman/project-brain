import { IntelligenceEngine, ProjectMemory } from "@project-brain/engine";
import { ContextBuilder } from "@project-brain/context-builder";
export interface ContextOptions { json?: boolean; maxFiles?: number; }
export async function contextCommand(query: string, options: ContextOptions = {}): Promise<void> {
  const engine=await IntelligenceEngine.open();
  const { graph, history } = await engine.synchronize();
  const ctx = { ...await new ContextBuilder(graph, history.commits).buildContext(query,{maxFiles:options.maxFiles}), memory:await new ProjectMemory(engine).forContext(query) };
  if (options.json) console.log(JSON.stringify(ctx, null, 2));
  else {
    console.log("Query: " + query);
    console.log("Feature: " + (ctx.feature || "none detected"));
    console.log("Relevant files:");
    for (const evidence of ctx.evidence) console.log("  " + evidence.file + " — " + evidence.reasons.join("; "));
    if(ctx.existingImplementations.length){console.log("Existing implementation candidates:");for(const match of ctx.existingImplementations) console.log("  "+match.file+":"+match.line+" "+match.name);}
    console.log("Related files:");
    for (const file of ctx.relatedFiles) console.log("  " + file);
    console.log("Routes:", ctx.routes);
    console.log("APIs:", ctx.apis);
    console.log("Database:", ctx.database);
    if(ctx.memory.length) {console.log("Recorded project memory:");for(const entry of ctx.memory) console.log("["+entry.kind+"] "+entry.text);}
  }
}
