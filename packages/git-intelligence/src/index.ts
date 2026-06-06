import simpleGit, { SimpleGit, LogOptions } from "simple-git";
import fs from "fs-extra";
import path from "path";
import { Commit, Branch, GitHistory } from "@project-brain/types";

export interface GitScanResult {
  commits: Commit[];
  branches: Branch[];
  tags: string[];
  currentBranch: string;
}

export class GitIntelligence {
  private git: SimpleGit;
  private gitDir: string;

  constructor(gitDir: string = ".git") {
    this.gitDir = gitDir;
    this.git = simpleGit(path.resolve(gitDir));
  }

  async getCurrentBranch(): Promise<string> {
    try { return await this.git.revparse(["--abbrev-ref", "HEAD"]); } catch { return "unknown"; }
  }

  async getBranches(): Promise<Branch[]> {
    try {
      const branches = await this.git.branch();
      const result: Branch[] = [];
      branches.all?.forEach(name => result.push({ name, current: name === branches.current, ahead: 0, behind: 0 }));
      return result;
    } catch { return []; }
  }

  async getTags(): Promise<string[]> {
    try { return (await this.git.tags()).all; } catch { return []; }
  }

  async getCommits(options: { limit?: number } = {}): Promise<Commit[]> {
    try {
      const opts: LogOptions = { maxCount: options.limit || 100 };
      const log = await this.git.log(opts);
      return log.all.map(c => ({
        hash: c.hash,
        author: c.author_name,
        email: c.author_email,
        message: c.message,
        date: new Date(c.date).toISOString(),
        filesChanged: [],
        insertions: 0,
        deletions: 0,
        branch: "",
        tags: [],
      }));
    } catch { return []; }
  }

  async getFileHistory(filepath: string, limit = 20): Promise<Commit[]> {
    try {
      const log = await this.git.log({ file: path.resolve(filepath), maxCount: limit });
      return log.all.map(c => ({
        hash: c.hash,
        author: c.author_name,
        email: c.author_email,
        message: c.message,
        date: new Date(c.date).toISOString(),
        filesChanged: [filepath],
        insertions: 0,
        deletions: 0,
        branch: "",
        tags: [],
      }));
    } catch { return []; }
  }

  async getCommitChanges(commitHash: string): Promise<{ file: string; status: string }[]> {
    try {
      const diff = await this.git.diff([commitHash + "^", commitHash]);
      const changes: { file: string; status: string }[] = [];
      for (const line of diff.split("\n")) {
        const m = line.match(/^(\w)\s+(.+)$/);
        if (m) changes.push({ file: m[2].trim(), status: m[1] });
      }
      return changes;
    } catch { return []; }
  }

  async getFeatureHistory(featureName: string, limit = 50): Promise<Commit[]> {
    const log = await this.git.log({ maxCount: limit });
    return log.all.filter(c => c.message.toLowerCase().includes(featureName.toLowerCase())).map(c => ({
      hash: c.hash,
      author: c.author_name,
      email: c.author_email,
      message: c.message,
      date: new Date(c.date).toISOString(),
      filesChanged: [],
      insertions: 0,
      deletions: 0,
      branch: "",
      tags: [],
    }));
  }

  async scan(config: any = {}): Promise<GitScanResult> {
    const currentBranch = await this.getCurrentBranch();
    const [branches, tags, commits] = await Promise.all([this.getBranches(), this.getTags(), this.getCommits(config)]);
    return { commits, branches, tags, currentBranch };
  }

  async save(result: GitScanResult, filepath: string): Promise<void> {
    await fs.ensureDir(path.dirname(filepath));
    await fs.writeJson(filepath, result, { spaces: 2 });
  }

  async load(filepath: string): Promise<GitScanResult | null> {
    try { return await fs.readJson(filepath); } catch { return null; }
  }
}

export const gitIntelligence = new GitIntelligence();
