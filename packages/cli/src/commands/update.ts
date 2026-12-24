import { IntelligenceEngine } from "@project-brain/engine";
export async function updateCommand(options: { force?: boolean } = {}): Promise<void> {
  const { graph } = await (await IntelligenceEngine.open()).synchronize({ force: options.force });
  console.log("Intelligence updated: " + graph.generatedAt);
}
