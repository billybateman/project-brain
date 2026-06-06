import path from "path";
import fs from "fs-extra";
import { ProjectConfig } from "@project-brain/types";
import { Logger, FileHelper, ConfigLoader } from "@project-brain/shared";
import { KnowledgeGraphBuilder } from "@project-brain/graph";
import { InstructionGenerator } from "@project-brain/instructions";
import { HookInstaller } from "@project-brain/hooks";

export class ProjectBrainInstaller {
  private projectRoot: string;
  private config: ProjectConfig;
  private logger: Logger;

  constructor(projectRoot: string, config: ProjectConfig) {
    this.projectRoot = projectRoot;
    this.config = config;
    this.logger = new Logger({ prefix: "installer" });
  }

  /**
   * Full installation process.
   */
  async install(): Promise<void> {
    try {
      await this.createDirectories();
      await this.writeConfig();
      const scanResult = await this.runInitialScan();
      await this.generateInstructions(scanResult);
      await this.installHooks();
      
      this.logger.info("Installation completed successfully");
    } catch (error) {
      this.logger.error("Installation failed", error);
    }
  }

  /**
   * Uninstall Project Brain.
   */
  async uninstall(): Promise<void> {
    try {
      const brainDir = this.getBrainDir();
      if (await fs.pathExists(brainDir)) {
        await fs.remove(brainDir);
      }
      await this.uninstallHooks();
      this.logger.info("Uninstallation completed");
    } catch (error) {
      this.logger.error("Uninstall failed", error);
    }
  }

  /**
   * Create necessary directories.
   */
  async createDirectories(): Promise<void> {
    const fileHelper = new FileHelper(this.projectRoot, this.config);
    await fileHelper.ensureBrainDirs();
  }

  /**
   * Write initial configuration file.
   */
  async writeConfig(): Promise<void> {
    const loader = new ConfigLoader(this.projectRoot);
    await loader.save(this.config);
  }

  /**
   * Run initial project scan.
   */
  async runInitialScan(): Promise<any> {
    // Placeholder - would run full scan
    return { files: {}, routes: [], apis: [], database: [] };
  }

  private getBrainDir(): string {
    return path.join(this.projectRoot, this.config.brainDir);
  }

  private async generateInstructions(scanResult: any): Promise<void> {
    const generator = new InstructionGenerator();
    const graph = await new KnowledgeGraphBuilder().build(
      new Map(),
      scanResult.routes,
      scanResult.apis,
      scanResult.database,
      this.config
    );
    await generator.generateAll(this.getBrainDir(), graph);
  }

  private async installHooks(): Promise<void> {
    const installer = new HookInstaller(this.projectRoot);
    await installer.install(["post-commit", "post-merge"]);
  }

  private async uninstallHooks(): Promise<void> {
    const installer = new HookInstaller(this.projectRoot);
    await installer.uninstall(["post-commit", "post-merge"]);
  }
}
