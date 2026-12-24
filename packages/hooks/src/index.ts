import fs from "fs-extra";
import path from "path";
import { execFileSync } from "child_process";

export interface HookConfig { projectRoot: string; brainExec: string; hooks: string[]; }
const defaultHooks = ["post-commit", "post-merge", "post-checkout", "post-rewrite", "pre-push"];
const start = "# PROJECT-BRAIN:START", end = "# PROJECT-BRAIN:END";

export class HookInstaller {
  constructor(private projectRoot: string) {}
  private hooksDir(): string {
    const configured = execFileSync("git", ["rev-parse", "--git-path", "hooks"], { cwd: this.projectRoot, encoding: "utf8" }).trim();
    return path.resolve(this.projectRoot, configured);
  }

  async install(hookNames = defaultHooks): Promise<void> {
    const dir = this.hooksDir();
    await fs.ensureDir(dir);
    for (const name of hookNames) {
      if (!defaultHooks.includes(name)) throw new Error("Unsupported hook: " + name);
      const file = path.join(dir, name);
      const old = await fs.readFile(file, "utf8").catch((error: NodeJS.ErrnoException) => {
        if (error.code === "ENOENT") return "#!/bin/sh\n";
        throw error;
      });
      if (old.startsWith("#!") && !/^#![^\n]*(?:sh|bash)(?:\s|$)/.test(old)) {
        throw new Error("Non-shell hook requires manual integration: " + file);
      }
      if (old.includes("# Project Brain - Auto-update") || old.includes("# Project Brain - Pre-push validation")) {
        // Replace only the exact legacy generated script; never overwrite mixed user hooks.
        if (!/^#!\/bin\/bash\n# Project Brain - [^\n]+\n(?:npx )?project-brain (?:update|status) 2>\/dev\/null \|\| true\n?$/.test(old)) throw new Error("Review legacy hook before migration: " + file);
      }
      const base = old.includes("# Project Brain - Auto-update") || old.includes("# Project Brain - Pre-push validation") ? "#!/bin/sh\n" : old;
      const command = name === "pre-push" ? "status" : "update";
      const block = [
        start,
        'if [ -x "./node_modules/.bin/project-brain" ]; then',
        '  ./node_modules/.bin/project-brain ' + command + ' || echo "Project Brain hook failed" >&2',
        'elif command -v project-brain >/dev/null 2>&1; then',
        '  project-brain ' + command + ' || echo "Project Brain hook failed" >&2',
        'else',
        '  echo "Project Brain not installed locally or globally; install the verified Project Brain beta package" >&2',
        'fi',
        end
      ].join("\n");
      const a = base.indexOf(start), b = base.indexOf(end);
      if ((a === -1) !== (b === -1) || (a >= 0 && b < a)) throw new Error("Invalid managed hook block: " + file);
      // Run Project Brain before existing shell code, which may exit early.
      const newline = base.indexOf("\n");
      const next = a >= 0 ? base.slice(0,a) + block + base.slice(b+end.length)
        : newline >= 0 && base.startsWith("#!") ? base.slice(0,newline+1) + block + "\n" + base.slice(newline+1)
        : "#!/bin/sh\n" + block + "\n" + base;
      await fs.writeFile(file, next, { mode: 0o755 });
      await fs.chmod(file, 0o755);
    }
  }

  async uninstall(hookNames = defaultHooks): Promise<void> {
    const dir = this.hooksDir();
    for (const name of hookNames) {
      if (!defaultHooks.includes(name)) continue;
      const file = path.join(dir,name);
      if (!(await fs.pathExists(file))) continue;
      const old = await fs.readFile(file,"utf8");
      const next = old.replace(/# PROJECT-BRAIN:START[\s\S]*?# PROJECT-BRAIN:END\n?/g,"");
      if (next !== old) await fs.writeFile(file,next);
    }
  }

  async isInstalled(name: string): Promise<boolean> {
    try {
      const file = path.join(this.hooksDir(), name);
      const content = await fs.readFile(file,"utf8");
      return content.includes(start) && content.includes(end);
    } catch { return false; }
  }
  async list(): Promise<{name:string;installed:boolean}[]> {
    return Promise.all(defaultHooks.map(async name => ({ name, installed: await this.isInstalled(name) })));
  }
}
export const hookInstaller = (projectRoot: string) => new HookInstaller(projectRoot);
