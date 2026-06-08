import fs from "fs-extra";
import path from "path";

export class SnapshotManager {
  private snapshotsDir: string;

  constructor(projectRoot: string, brainDir: string) {
    this.snapshotsDir = path.join(projectRoot, brainDir, "snapshots");
  }

  async takeSnapshot(graph: any): Promise<string> {
    await fs.ensureDir(this.snapshotsDir);
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const filename = `snapshot-${timestamp}.json`;
    const filePath = path.join(this.snapshotsDir, filename);
    await fs.writeJson(filePath, graph, { spaces: 2 });
    return filePath;
  }

  async listSnapshots(): Promise<string[]> {
    if (!(await fs.pathExists(this.snapshotsDir))) return [];
    const files = await fs.readdir(this.snapshotsDir);
    return files.filter(f => f.startsWith("snapshot-") && f.endsWith(".json")).sort().reverse();
  }

  async getLatestSnapshot(): Promise<any | null> {
    const snapshots = await this.listSnapshots();
    if (snapshots.length === 0) return null;
    return fs.readJson(path.join(this.snapshotsDir, snapshots[0]));
  }
}
