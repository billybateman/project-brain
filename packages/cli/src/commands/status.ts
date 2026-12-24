import { monitorStatus } from "./monitor";
import { IntelligenceEngine } from "@project-brain/engine";
export async function statusCommand(): Promise<void> {
  const engine = await IntelligenceEngine.open();
  const { state, graph, consistent } = await engine.readStatus();
  if (!graph) { console.error("Knowledge missing. Run project-brain scan."); process.exitCode = 1; return; }
  const fresh = consistent && state.fingerprint === await engine.fingerprint();
  console.log("Project Brain status: " + (fresh ? "current" : "stale or incomplete"));
  console.log("Last generated: " + graph.generatedAt);
  for (const key of ["features", "routes", "apis", "database", "relationships"]) {
    console.log(key + ": " + (graph[key]?.length || 0));
  }
  console.log("Files: " + Object.keys(graph.files || {}).length);
  if (state.indexStats) console.log("Last index: " + state.indexStats.indexed + " indexed, " + state.indexStats.reused + " reused, " + state.indexStats.deleted + " removed");
  console.log("Monitor: " + (await monitorStatus(engine)).status);
  if (!fresh) process.exitCode = 1;
}
