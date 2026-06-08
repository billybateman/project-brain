import path from "path";
import { Scanner } from "@project-brain/scanner";
import { KnowledgeGraphBuilder } from "@project-brain/graph";
import { ConfigLoader } from "@project-brain/shared";
import { logger } from "@project-brain/shared";

export interface ContextOptions { json?: boolean; }

export async function contextCommand(query: string, options: ContextOptions = {}): Promise<void> {
  const projectRoot = process.cwd();
  logger.info("Building context for: " + query);
  const config = await new ConfigLoader(projectRoot).load();
  const scanner = new Scanner();
  const scanResult = await scanner.scan(projectRoot);
  const builder = new KnowledgeGraphBuilder();
  const filesMap = new Map<string, { path: string; type: string; extension: string; size: number }>();
  for (const file of Object.keys(scanResult.files)) filesMap.set(file, { path: file, ...(scanResult.files as any)[file] });
  const graph: any = await builder.build(filesMap, scanResult.routes, scanResult.apis, scanResult.database, scanResult.components, scanResult.tests, scanResult.services, config);

  let history: any[] = [];
  try {
    const giModule = await import("@project-brain/git-intelligence");
    const git = new giModule.GitIntelligence(path.join(projectRoot, ".git"));
    const gitResult = await git.scan();
    history = gitResult.commits;
  } catch { /* skip */ }

  const cbModule = await import("@project-brain/context-builder");
  const contextBuilder = new cbModule.ContextBuilder(graph, history);
  const ctx = await contextBuilder.buildContext(query);

  if (options.json) {
    console.log(JSON.stringify(ctx, null, 2));
  } else {
    logger.info("\nQuery: " + query);
    logger.info("Feature: " + (ctx.feature || "none detected"));
    logger.info("Scope: " + ctx.scope);
    logger.info("\nRelevant files (" + ctx.files.length + "):");
    for (const f of ctx.files) logger.info("  - " + f);
    if (ctx.routes.length > 0) {
      logger.info("\nRelevant routes (" + ctx.routes.length + "):");
      for (const r of ctx.routes) logger.info("  - " + (typeof r === "string" ? r : (r as any).route || JSON.stringify(r)));
    }
    if (ctx.database.length > 0) {
      logger.info("\nRelevant tables (" + ctx.database.length + "):");
      for (const t of ctx.database) logger.info("  - " + (typeof t === "string" ? t : (t as any).table || JSON.stringify(t)));
    }
    if (ctx.apis.length > 0) {
      logger.info("\nRelevant APIs (" + ctx.apis.length + "):");
      for (const a of ctx.apis) logger.info("  - " + (typeof a === "string" ? a : (a as any).endpoint || JSON.stringify(a)));
    }
    if (ctx.relatedFiles.length > 0) {
      logger.info("\nRelated files (" + ctx.relatedFiles.length + "):");
      for (const f of ctx.relatedFiles) logger.info("  - " + f);
    }
  }
}
