import { IntelligenceEngine } from "@project-brain/engine";
export async function updateCommand(options: { force?: boolean } = {}): Promise<void> {
  const { graph, stats } = await (await IntelligenceEngine.open()).synchronize({ force: options.force });
  console.log("Intelligence updated: " + graph.generatedAt);
  console.log("Indexed: " + stats.indexed + " | reused: " + stats.reused + " | deleted: " + stats.deleted);
}
