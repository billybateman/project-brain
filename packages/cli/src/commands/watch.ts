import chokidar from "chokidar";
import path from "path";
import chalk from "chalk";
import { ConfigLoader } from "@project-brain/shared";
import { Scanner } from "@project-brain/scanner";
import { KnowledgeGraphBuilder } from "@project-brain/graph";
import { logger } from "@project-brain/shared";

export async function watchCommand(): Promise<void> {
  const projectRoot = process.cwd();
  const config = await new ConfigLoader(projectRoot).load();
  const brainDir = path.join(projectRoot, config.brainDir, config.knowledgeDir);

  console.log(chalk.cyan.bold("\n👀 Project Brain Watch Mode\n"));
  console.log(chalk.gray("Watching for repository changes..."));

  let isUpdating = false;
  let updatePending = false;
  let lastUpdateTime = 0;
  const DEBOUNCE_MS = 2000;

  const update = async () => {
    if (isUpdating) {
      updatePending = true;
      return;
    }

    const now = Date.now();
    if (now - lastUpdateTime < DEBOUNCE_MS) {
       // Wait for debounce
       setTimeout(update, DEBOUNCE_MS - (now - lastUpdateTime));
       return;
    }

    isUpdating = true;
    updatePending = false;
    const startTime = Date.now();

    try {
      const scanner = new Scanner();
      const scanResult = await scanner.scan(projectRoot);
      const builder = new KnowledgeGraphBuilder();

      const filesMap = new Map<string, any>();
      for (const file of Object.keys(scanResult.files)) {
        filesMap.set(file, { path: file, ...(scanResult.files as any)[file] });
      }

      const graph = await builder.build(
        filesMap,
        scanResult.routes,
        scanResult.apis,
        scanResult.database,
        scanResult.components,
        scanResult.tests,
        scanResult.services,
        config
      );

      await require("fs-extra").writeJson(path.join(brainDir, "knowledge-graph.json"), graph, { spaces: 2 });

      const duration = Date.now() - startTime;
      console.log(`${chalk.green("✓")} Knowledge graph updated ${chalk.gray(`(${duration}ms)`)}`);
      lastUpdateTime = Date.now();
    } catch (err) {
      console.log(`${chalk.red("✖")} Update failed: ${err}`);
    } finally {
      isUpdating = false;
      if (updatePending) update();
    }
  };

  const watcher = chokidar.watch(projectRoot, {
    ignored: [
      /(^|[\/\\])\../, // ignore dots
      "node_modules",
      "dist",
      "build",
      config.brainDir
    ],
    ignoreInitial: true,
    awaitWriteFinish: { stabilityThreshold: 500, pollInterval: 200 },
  });

  const extensions = [".ts", ".tsx", ".js", ".jsx", ".py", ".php", ".rb", ".go", ".rs", ".sql", ".prisma", ".graphql"];

  watcher.on("all", (event, filepath) => {
    const ext = path.extname(filepath).toLowerCase();
    if (extensions.includes(ext) || filepath.endsWith("package.json")) {
      update();
    }
  });

  console.log(chalk.blue("Watcher active. Press Ctrl+C to stop."));
}
