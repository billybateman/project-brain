import chokidar from "chokidar";
import { Logger } from "@project-brain/shared";

export async function watchCommand(): Promise<void> {
  const logger = new Logger({ prefix: "watch" });
  
  try {
    logger.info("Starting filesystem watcher...");

    const watcher = chokidar.watch(".", {
      ignored: [/node_modules/, /\.git/, /dist/, /build/],
      persistent: true,
    });

    watcher.on("change", (filepath) => {
      logger.info(`File changed: ${filepath}`);
      // Placeholder - would trigger incremental update
    });

    logger.info("Watching for changes. Press Ctrl+C to stop.");
  } catch (error) {
    logger.error("Watch failed", error);
  }
}
