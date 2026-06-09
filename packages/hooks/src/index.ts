import fs from "fs-extra";
import path from "path";

export interface HookConfig {
  projectRoot: string;
  brainExec: string;
  hooks: string[];
}

const getHookTemplate = (exec: string) => ({
  "post-commit": `#!/bin/bash
# Project Brain - Auto-update after commit
${exec} update 2>/dev/null || true\n`,
  "post-merge": `#!/bin/bash
# Project Brain - Auto-update after merge/pull
${exec} update 2>/dev/null || true\n`,
  "post-checkout": `#!/bin/bash
# Project Brain - Auto-update after checkout
${exec} update 2>/dev/null || true\n`,
  "pre-push": `#!/bin/bash
# Project Brain - Pre-push validation
${exec} status 2>/dev/null || true\n`,
});

export class HookInstaller {
  private projectRoot: string;
  private hooksDir: string;

  constructor(projectRoot: string) {
    this.projectRoot = projectRoot;
    this.hooksDir = path.join(projectRoot, ".git", "hooks");
  }

  async install(hookNames: string[] = ["post-commit", "post-merge", "post-push"]): Promise<void> {
    if (!(await fs.pathExists(path.join(this.projectRoot, ".git")))) {
       throw new Error("Git not initialized in this directory.");
    }

    await fs.ensureDir(this.hooksDir);

    // Determine the execution command
    const hasLocalBin = await fs.pathExists(path.join(this.projectRoot, "node_modules", ".bin", "project-brain"));
    const exec = hasLocalBin ? "npx project-brain" : "project-brain";

    const templates = getHookTemplate(exec);

    for (const name of hookNames) {
      const hookPath = path.join(this.hooksDir, name);
      const template = (templates as any)[name];
      if (template) {
        await fs.writeFile(hookPath, template, { mode: 0o755 });
      }
    }
  }

  async uninstall(hookNames: string[] = ["post-commit", "post-merge", "post-push"]): Promise<void> {
    for (const name of hookNames) {
      const hookPath = path.join(this.hooksDir, name);
      if (await fs.pathExists(hookPath)) {
        const content = await fs.readFile(hookPath, "utf-8");
        if (content.includes("Project Brain")) await fs.remove(hookPath);
      }
    }
  }

  async isInstalled(hookName: string): Promise<boolean> {
    const hookPath = path.join(this.hooksDir, hookName);
    if (!(await fs.pathExists(hookPath))) return false;
    const content = await fs.readFile(hookPath, "utf-8");
    return content.includes("Project Brain");
  }

  async list(): Promise<{ name: string; installed: boolean }[]> {
    const allHooks = ["post-commit", "post-merge", "post-checkout", "pre-push"];
    return Promise.all(allHooks.map(async name => ({ name, installed: await this.isInstalled(name) })));
  }
}

export const hookInstaller = (projectRoot: string) => new HookInstaller(projectRoot);
