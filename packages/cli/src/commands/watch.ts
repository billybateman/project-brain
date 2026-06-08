import chokidar from "chokidar";
import path from "path";
import { ConfigLoader } from "@project-brain/shared";
import { Scanner } from "@project-brain/scanner";
import { KnowledgeGraphBuilder } from "@project-brain/graph";
import { logger } from "@project-brain/shared";

export async function watchCommand(): Promise<void> {
  const projectRoot = process.cwd();
  const config = await new ConfigLoader(projectRoot).load();
  const brainDir = path.join(projectRoot, config.brainDir, config.knowledgeDir);

  logger.info("Starting watch mode...");

  const update = async () => {
    try {
      const scanner = new Scanner();
      const scanResult = await scanner.scan(projectRoot);
      const builder = new KnowledgeGraphBuilder();
      const filesMap = new Map<string, { path: string; type: string; extension: string; size: number }>();
      for (const file of Object.keys(scanResult.files)) filesMap.set(file, { path: file, ...(scanResult.files as any)[file] });
      const graph = await builder.build(filesMap, scanResult.routes, scanResult.apis, scanResult.database, scanResult.components, scanResult.tests, scanResult.services, config);
      await require("fs-extra").writeJson(path.join(brainDir, "knowledge-graph.json"), graph, { spaces: 2 });
      logger.info("Knowledge graph updated");
    } catch (err) {
      logger.error(`Watch update failed: ${err}`);
    }
  };

  const watcher = chokidar.watch(projectRoot, {
    ignored: /(^|[\/\\])\../,
    ignoreInitial: true,
    awaitWriteFinish: { stabilityThreshold: 500, pollInterval: 200 },
  });

  watcher.on("change", (filepath: string) => {
    const ext = path.extname(filepath).toLowerCase();
    if (["ts","tsx","js","jsx","py","php","rb","go","rs","sql","prisma","graphql","json"].includes(ext)) {
      logger.debug(`Changed: ${filepath}`);
      update();
    }
  });

  watcher.on("add", (filepath: string) => {
    const ext = path.extname(filepath).toLowerCase();
    if (["ts","tsx","js","jsx","py","php"].includes(ext)) update();
  });

  watcher.on("unlink", (filepath: string) => {
    const ext = path.extname(filepath).toLowerCase();
    if (["ts","tsx","js","jsx","py","php"].includes(ext)) update();
  });

  logger.info("Watching for changes...");
}
