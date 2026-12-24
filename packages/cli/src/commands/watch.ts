import chokidar from "chokidar";
import path from "path";
import { IntelligenceEngine } from "@project-brain/engine";

export async function watchCommand(): Promise<void> {
  const engine = await IntelligenceEngine.open();
  let running = false, pending = false, stopped = false;
  let timer: NodeJS.Timeout | undefined;
  const delay = Math.max(250, engine.config.scanInterval);
  const update = async () => {
    if (stopped || running) return;
    pending = false;
    running = true;
    try {
      await (await IntelligenceEngine.open(engine.root)).synchronize({});
      console.log("Knowledge synchronized.");
    } catch (error) { console.error("Update failed:", error); }
    finally { running = false; if (pending && !stopped) queue(); }
  };
  const queue = () => {
    pending = true;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => { void update(); }, delay);
  };
  const ignoredNames = new Set(["node_modules", "dist", "build", ".git", ".next", "coverage", "vendor", ".patches", ".env"]);
  const watcher = chokidar.watch(engine.root, {
    ignoreInitial: true,
    ignored: (p: string) => {
      const relative = path.relative(engine.root, p);
      const brain = path.relative(engine.root, engine.brainDir);
      return relative === brain || relative.startsWith(brain + path.sep) || relative.split(path.sep).some(part => ignoredNames.has(part) || part.startsWith(".env."));
    },
    awaitWriteFinish: { stabilityThreshold: 500, pollInterval: 100 }
  });
  watcher.on("all", (_event, file) => {
    if (["AGENTS.md", "CLAUDE.md", "CODEX.md", "README.md", ".clinerules", ".roorules", ".windsurfrules", ".cursor/rules/project-brain.mdc"].includes(path.relative(engine.root,file))) return;
    queue();
  });
  watcher.on("ready", queue);
  watcher.on("error", error => { console.error("Watcher failed:", error); process.exitCode = 1; void stop(); });
  async function stop() {
    stopped = true;
    if (timer) clearTimeout(timer);
    await watcher.close();
  }
  process.once("SIGINT", () => { void stop(); });
  process.once("SIGTERM", () => { void stop(); });
  console.log("Watcher active. Press Ctrl+C to stop.");
}
