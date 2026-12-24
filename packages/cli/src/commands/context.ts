import { IntelligenceEngine } from "@project-brain/engine";
import { ContextBuilder } from "@project-brain/context-builder";
export interface ContextOptions { json?: boolean; }
export async function contextCommand(query: string, options: ContextOptions = {}): Promise<void> {
  const { graph, history } = await (await IntelligenceEngine.open()).synchronize({ instructions: false });
  const ctx = await new ContextBuilder(graph, history.commits).buildContext(query);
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
  }
}
