import { Logger } from "@project-brain/shared";
import { ContextBuilder } from "@project-brain/context-builder";
import { KnowledgeGraph } from "@project-brain/types";

export async function contextCommand(query: string, options: { format?: string; scope?: string }): Promise<void> {
  const logger = new Logger({ prefix: "context" });
  
  try {
    const builder = new ContextBuilder({} as KnowledgeGraph, [], {});
    const context = builder.buildContext(query);

    if (options.format === "markdown") {
      console.log(`# Context for: ${query}`);
      console.log(`\n## Feature: ${context.feature || "N/A"}`);
      console.log(`\n### Files:\n${context.files.map((f) => `- ${f}`).join("\n")}`);
    } else {
      console.log(JSON.stringify(context, null, 2));
    }
  } catch (error) {
    logger.error("Failed to build context", error);
  }
}
