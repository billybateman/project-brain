import { IntelligenceEngine, ProjectMemory } from "@project-brain/engine";
import { ContextBuilder } from "@project-brain/context-builder";
export interface ContextOptions { json?: boolean; }
export async function contextCommand(query: string, options: ContextOptions = {}): Promise<void> {
  const engine=await IntelligenceEngine.open();
  const { graph, history } = await engine.synchronize();
  const ctx = { ...await new ContextBuilder(graph, history.commits).buildContext(query), memory:await new ProjectMemory(engine).forContext(query) };
  if (options.json) console.log(JSON.stringify(ctx, null, 2));
  else {
    console.log("Query: " + query);
    console.log("Feature: " + (ctx.feature || "none detected"));
    console.log("Relevant files:");
    for (const file of ctx.files) console.log("  " + file);
    console.log("Related files:");
    for (const file of ctx.relatedFiles) console.log("  " + file);
    console.log("Routes:", ctx.routes);
    console.log("APIs:", ctx.apis);
    console.log("Database:", ctx.database);
    if(ctx.memory.length) {console.log("Recorded project memory:");for(const entry of ctx.memory) console.log("["+entry.kind+"] "+entry.text);}
  }
}
