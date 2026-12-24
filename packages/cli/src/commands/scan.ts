import { IntelligenceEngine, writeJsonAtomic } from "@project-brain/engine";
import path from "path";
export interface ScanOptions { output?: string; json?: boolean; sqlite?: boolean; }
export async function scanCommand(options: ScanOptions = {}): Promise<void> {
  const { graph } = await (await IntelligenceEngine.open()).synchronize({ sqlite: options.sqlite, force: true });
  if (options.output) await writeJsonAtomic(path.resolve(options.output), graph);
  if (options.json) console.log(JSON.stringify(graph, null, 2));
  else console.log("Scan complete: " + Object.keys(graph.files).length + " files, " + graph.features.length + " features.");
}
