import fs from "fs-extra";
import path from "path";
import { execSync, execFileSync } from "child_process";
import { Commit, Branch, GitHistory } from "@project-brain/types";

export class GitIntelligence {
  private gitDir: string;

  constructor(gitDir: string) {
    this.gitDir = gitDir;
  }

  async scan(): Promise<GitHistory & { currentBranch: string }> {
    const commits = this.getCommits();
    const branches = this.getBranches();
    const currentBranch = branches.find(b => b.current)?.name || "unknown";
    return {
      commits,
      branches,
      tags: this.getTags(),
      lastScan: new Date().toISOString(),
      currentBranch
    };
  }

  private getTags(): string[] {
    try { return execFileSync("git",["tag","--list"],{cwd:path.dirname(this.gitDir),encoding:"utf8",stdio:["ignore","pipe","ignore"]}).split("\n").filter(Boolean); } catch { return []; }
  }

  private getCommits(): Commit[] {
    try {
      const output = execSync('git log -n 100 --pretty=format:"%H|%an|%ae|%ad|%s" --date=iso', { cwd: path.dirname(this.gitDir), stdio:["ignore","pipe","ignore"] }).toString();
      return output.split("\n").filter(Boolean).map(line => {
        const [hash, author, email, date, ...parts] = line.split("|");
        const message = parts.join("|");
        return {
          hash,
          author,
          email,
          message,
          date,
          filesChanged: this.getCommitFiles(hash),
          tags: []
        };
      });
    } catch { return []; }
  }

  private getCommitFiles(hash: string): string[] {
    try {
      const output = execFileSync("git",["diff-tree","--root","--no-commit-id","--name-only","-r","-z",hash], { cwd: path.dirname(this.gitDir), encoding:"utf8" });
      return output.split("\0").filter(Boolean);
    } catch { return []; }
  }

  private getBranches(): Branch[] {
    try {
      const output = execSync("git branch --list", { cwd: path.dirname(this.gitDir), stdio:["ignore","pipe","ignore"] }).toString();
      return output.split("\n").filter(Boolean).map(line => ({
        name: line.replace("*", "").trim(),
        current: line.startsWith("*"),
        ahead: 0,
        behind: 0,
      }));
    } catch { return []; }
  }

  async save(history: GitHistory, filePath: string): Promise<void> {
    await fs.ensureDir(path.dirname(filePath));
    await fs.writeJson(filePath, history, { spaces: 2 });
  }
}

export const gitIntelligence = (gitDir: string) => new GitIntelligence(gitDir);
export * from "./history";
