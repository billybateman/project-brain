import fs from "fs-extra";
import path from "path";

export class JsonHelper {
  static async readJson<T>(filepath: string): Promise<T> {
    try {
      const content = await fs.readFile(filepath, "utf-8");
      return JSON.parse(content) as T;
    } catch (error) {
      console.warn(`Failed to read JSON from ${filepath}:`, error);
      return {} as T;
    }
  }

  static async writeJson(filepath: string, data: unknown): Promise<void> {
    await fs.ensureDir(path.dirname(filepath));
    await fs.writeJson(filepath, data, { spaces: 2 });
  }

  static async readJsonl<T>(filepath: string): Promise<T[]> {
    try {
      const content = await fs.readFile(filepath, "utf-8");
      const lines = content.split("\n").filter((line) => line.trim() !== "");
      return lines.map((line) => JSON.parse(line) as T);
    } catch (error) {
      console.warn(`Failed to read JSONL from ${filepath}:`, error);
      return [];
    }
  }

  static async writeJsonl(filepath: string, data: unknown[]): Promise<void> {
    await fs.ensureDir(path.dirname(filepath));
    const lines = data.map((item) => JSON.stringify(item)).join("\n");
    await fs.writeFile(filepath, lines + "\n", "utf-8");
  }

  static async mergeJson(filepath: string, newData: Record<string, unknown>): Promise<void> {
    const existing = (await JsonHelper.readJson<Record<string, unknown>>(filepath)) || {};
    const merged = { ...existing, ...newData };
    await JsonHelper.writeJson(filepath, merged);
  }

  static async appendToArray(filepath: string, item: unknown): Promise<void> {
    const existing = await JsonHelper.readJson<unknown[]>(filepath);
    if (!Array.isArray(existing)) return;
    existing.push(item);
    await JsonHelper.writeJson(filepath, existing);
  }
}

export class CacheHelper {
  private cacheDir: string;
  private ttlMs: number;

  constructor(cacheDir: string, ttlMs = 5 * 60 * 1000) {
    this.cacheDir = cacheDir;
    this.ttlMs = ttlMs;
  }

  private cachePath(key: string): string {
    const safeKey = key.replace(/[^a-zA-Z0-9._-]/g, "_");
    return path.join(this.cacheDir, `${safeKey}.json`);
  }

  async get<T>(key: string): Promise<T | null> {
    const filepath = this.cachePath(key);
    if (!(await fs.pathExists(filepath))) return null;

    try {
      const stat = await fs.stat(filepath);
      const age = Date.now() - stat.mtimeMs;
      if (age > this.ttlMs) {
        await fs.remove(filepath);
        return null;
      }

      const data = await fs.readJson(filepath);
      return data as T;
    } catch (error) {
      console.warn(`Cache read error for ${key}:`, error);
      return null;
    }
  }

  async set(key: string, value: unknown): Promise<void> {
    await fs.ensureDir(this.cacheDir);
    await fs.writeJson(this.cachePath(key), value, { spaces: 2 });
  }

  async invalidate(key: string): Promise<void> {
    const filepath = this.cachePath(key);
    if (await fs.pathExists(filepath)) {
      await fs.remove(filepath);
    }
  }

  async clear(): Promise<void> {
    await fs.emptyDir(this.cacheDir);
  }
}
