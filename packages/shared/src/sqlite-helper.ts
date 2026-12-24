import type sqlite3 from "sqlite3";
import { promisify } from "util";
import path from "path";
import fs from "fs-extra";

export class SQLiteHelper {
  private db: sqlite3.Database;

  constructor(dbPath: string) {
    fs.ensureDirSync(path.dirname(dbPath));
    let sqlite:typeof sqlite3;
    try { sqlite = require("sqlite3") as typeof sqlite3; } catch { throw new Error("Optional SQLite projection requires a separately installed sqlite3 adapter. JSON intelligence remains available."); }
    this.db = new sqlite.Database(dbPath);
  }

  async initSchema(): Promise<void> {
    const run = (sql: string) => new Promise<void>((res, rej) => {
        this.db.run(sql, (err) => err ? rej(err) : res());
    });

    await run(`
      CREATE TABLE IF NOT EXISTS files (
        id TEXT PRIMARY KEY,
        path TEXT,
        type TEXT,
        extension TEXT,
        size INTEGER
      )
    `);
    await run(`
      CREATE TABLE IF NOT EXISTS features (
        id TEXT PRIMARY KEY,
        name TEXT,
        description TEXT,
        folder TEXT
      )
    `);
    await run(`
      CREATE TABLE IF NOT EXISTS routes (
        id TEXT PRIMARY KEY,
        route TEXT,
        method TEXT,
        file TEXT,
        feature_id TEXT,
        FOREIGN KEY(feature_id) REFERENCES features(id)
      )
    `);
    await run(`
      CREATE TABLE IF NOT EXISTS apis (
        id TEXT PRIMARY KEY,
        endpoint TEXT,
        method TEXT,
        file TEXT,
        feature_id TEXT,
        FOREIGN KEY(feature_id) REFERENCES features(id)
      )
    `);
    await run(`
      CREATE TABLE IF NOT EXISTS relationships (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        from_entity TEXT,
        to_entity TEXT,
        type TEXT
      )
    `);
  }

  async clearAll(): Promise<void> {
    const run = (sql: string) => new Promise<void>((res, rej) => {
        this.db.run(sql, (err) => err ? rej(err) : res());
    });
    await run("DELETE FROM files");
    await run("DELETE FROM features");
    await run("DELETE FROM routes");
    await run("DELETE FROM apis");
    await run("DELETE FROM relationships");
  }

  async insertFile(file: any): Promise<void> {
    return new Promise((res, rej) => {
        this.db.run(
          "INSERT OR REPLACE INTO files (id, path, type, extension, size) VALUES (?, ?, ?, ?, ?)",
          [file.path, file.path, file.type, file.extension, file.size],
          (err) => err ? rej(err) : res()
        );
    });
  }

  async insertFeature(feature: any): Promise<void> {
    return new Promise((res, rej) => {
        this.db.run(
          "INSERT OR REPLACE INTO features (id, name, description, folder) VALUES (?, ?, ?, ?)",
          [feature.id, feature.name, feature.description, feature.folder],
          (err) => err ? rej(err) : res()
        );
    });
  }

  async close(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.db.close((err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }
}
