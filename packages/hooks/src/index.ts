import path from "path";
import fs from "fs-extra";
import { Logger } from "@project-brain/shared";

const HOOK_SCRIPTS: Record<string, string> = {
  "post-commit": `#!/bin/sh
# Project Brain post-commit hook
project-brain update --quiet
`,
  "post-merge": `#!/bin/sh
# Project Brain post-merge hook
project-brain update --quiet
`,
  "pre-push": `#!/bin/sh
# Project Brain pre-push hook
project-brain update --quiet
`,
};

export class HookInstaller {
  private projectRoot: string;
  private logger: Logger;

  constructor(projectRoot: string) {
    this.projectRoot = projectRoot;
    this.logger = new Logger({ prefix: "hooks" });
  }

  /**
   * Install git hooks for the project.
   */
  async install(hookNames: string[]): Promise<void> {
    try {
      const hooksDir = path.join(this.projectRoot, ".git", "hooks");
      await fs.ensureDir(hooksDir);

      for (const hookName of hookNames) {
        const hookPath = path.join(hooksDir, hookName);
        const template = this.getHookTemplate(hookName);
        
        await fs.writeFile(hookPath, template, "utf-8");
        await fs.chmod(hookPath, 0o755);
      }

      this.logger.info(`Installed ${hookNames.length} hooks`);
    } catch (error) {
      this.logger.error("Failed to install hooks", error);
    }
  }

  /**
   * Get hook script content by hook name.
   */
  getHookTemplate(hookName: string): string {
    return HOOK_SCRIPTS[hookName] || "";
  }

  /**
   * Uninstall git hooks.
   */
  async uninstall(hookNames: string[]): Promise<void> {
    try {
      const hooksDir = path.join(this.projectRoot, ".git", "hooks");

      for (const hookName of hookNames) {
        const hookPath = path.join(hooksDir, hookName);
        if (await fs.pathExists(hookPath)) {
          await fs.remove(hookPath);
        }
      }

      this.logger.info(`Uninstalled ${hookNames.length} hooks`);
    } catch (error) {
      this.logger.error("Failed to uninstall hooks", error);
    }
  }
}
