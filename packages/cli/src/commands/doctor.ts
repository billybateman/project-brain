import path from "path";
import fs from "fs-extra";
import { Logger } from "@project-brain/shared";

export async function doctorCommand(): Promise<void> {
  const logger = new Logger({ prefix: "doctor" });
  const projectRoot = process.cwd();
  
  const checks = [
    { name: ".project-brain directory", path: ".project-brain" },
    { name: "knowledge directory", path: ".project-brain/knowledge" },
    { name: "hooks directory", path: ".project-brain/cache" },
    { name: "configuration file", path: ".project-brain/config.json" },
  ];

  console.log("Project Brain Health Check\n" + "=".repeat(30));

  for (const check of checks) {
    const fullPath = path.join(projectRoot, check.path);
    const exists = await fs.pathExists(fullPath);
    console.log(`${exists ? "✓" : "✗"} ${check.name}: ${exists ? "OK" : "MISSING"}`);
  }
}
