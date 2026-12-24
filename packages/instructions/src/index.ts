import fs from "fs-extra";
import path from "path";
import { KnowledgeGraph, FeatureNode } from "@project-brain/types";

export interface GeneratedInstructions {
  claude: string;
  codex: string;
  cline: string;
  cursor: string;
  roo: string;
  windsurf: string;
}

export class InstructionGenerator {
  generateAgentInstructions(graph: KnowledgeGraph): GeneratedInstructions {
    return {
      claude: this.generateCLAUDE(graph),
      codex: this.generateAGENTS(graph),
      cline: this.generateCLINERULES(graph),
      cursor: this.generateCURSOR(graph),
      roo: this.generateROORULES(graph),
      windsurf: this.generateWINDSURF(graph),
    };
  }

  private generateCLAUDE(graph: KnowledgeGraph): string {
    const featureCount = graph.features?.length || 0;
    const features = (graph.features || []).slice(0, 20).map((f: FeatureNode) => f.name).join(", ");

    return `# Project Brain - Development Instructions

This project uses Project Brain for repository intelligence.

## Project Overview
- Features: ${featureCount}
- Known Features: ${features || "None detected yet"}

## Workflow
1. Always check \`.project-brain/knowledge/\` for current architecture.
2. Use \`project-brain context "your task"\` to get relevant files.
3. Follow existing patterns and update knowledge after changes.
4. Use project-brain memory list to review manually recorded decisions before structural changes.
5. Before creating a new implementation, run project-brain find-existing with the intended symbol or capability; inspect candidate source files before deciding to reuse or extend them.
6. Run project-brain impact with the file or exact symbol before changing shared code.
`;
  }

  private generateAGENTS(graph: KnowledgeGraph): string {
    return `# Project Brain - AGENTS.md
Follow the project architecture defined in \`.project-brain/knowledge/\`.
Run \`project-brain update\` after structural changes.
Review recorded project memory with \`project-brain memory list\`.
Before adding functionality, run \`project-brain find-existing "capability"\` and inspect the matching declarations.
Before editing shared code, run \`project-brain impact "file or symbol"\` and review affected tests.
`;
  }

  private generateCLINERULES(graph: KnowledgeGraph): string {
    return `# Project Brain Rules
- Consult .project-brain/knowledge/ before coding.
- Never guess file locations.
- Search existing declarations with project-brain find-existing before creating new code.
- Inspect static change impact with project-brain impact before editing shared code.
- Update intelligence after modifications.
`;
  }

  private generateCURSOR(graph: KnowledgeGraph): string {
    return `---
description: Project Brain Repository Intelligence
globs: **/*
---
# Project Brain Cursor Rules

You are working in a repository managed by Project Brain.

## Instructions
1. Read the Knowledge Graph in \`.project-brain/knowledge/\` to understand the codebase.
2. Use the available context files to identify Routes, APIs, and Database tables.
3. Ensure all changes maintain architectural consistency.
4. Use project-brain find-existing before adding new functionality and project-brain impact before changing shared code.
`;
  }

  private generateROORULES(graph: KnowledgeGraph): string {
    return this.generateCLINERULES(graph);
  }

  private generateWINDSURF(graph: KnowledgeGraph): string {
    return `# Windsurf Rules
Use Project Brain intelligence to navigate the repository.
Refer to \`.project-brain/knowledge/\` for feature and route maps.
Use project-brain find-existing before creating new functionality, and project-brain impact before editing shared code.
`;
  }

  async generateAll(projectRoot: string, graph: KnowledgeGraph, brainDirName = ".project-brain", knowledgeDirName = "knowledge"): Promise<void> {
    const instructions = this.generateAgentInstructions(graph);
    const brainDir = path.join(projectRoot, brainDirName);
    await fs.ensureDir(brainDir);

    const files: Record<string, string> = {
      [path.join(projectRoot, "CLAUDE.md")]: instructions.claude,
      [path.join(projectRoot, "AGENTS.md")]: instructions.codex,
      [path.join(projectRoot, "CODEX.md")]: instructions.codex,
      [path.join(projectRoot, ".clinerules")]: instructions.cline,
      [path.join(projectRoot, ".roorules")]: instructions.roo,
    };

    for (const [filePath, content] of Object.entries(files)) {
      await this.writeManaged(filePath, content.replace(/\.project-brain\/knowledge\//g, brainDirName + "/" + knowledgeDirName + "/"));
    }

    const cursorDir = path.join(projectRoot, ".cursor", "rules");
    await fs.ensureDir(cursorDir);
    await this.writeManaged(path.join(cursorDir, "project-brain.mdc"), instructions.cursor.replace(/\.project-brain\/knowledge\//g, brainDirName + "/" + knowledgeDirName + "/"));
    await this.writeManaged(path.join(projectRoot, ".windsurfrules"), instructions.windsurf.replace(/\.project-brain\/knowledge\//g, brainDirName + "/" + knowledgeDirName + "/"));

    await this.injectLiveDocs(projectRoot, graph);
  }

  private async writeManaged(file: string, content: string): Promise<void> {
    const start = "<!-- PROJECT-BRAIN:START -->";
    const end = "<!-- PROJECT-BRAIN:END -->";
    const existing = await fs.readFile(file, "utf-8").catch((error: NodeJS.ErrnoException) => {
      if (error.code === "ENOENT") return "";
      throw error;
    });
    let prefix = "";
    if (file.endsWith(".mdc") && content.startsWith("---")) {
      const match = content.match(/^---\n[\s\S]*?\n---\n/);
      if (match) { if (!existing) prefix = match[0]; content = content.slice(match[0].length); }
    }
    const block = start + "\n" + content.trim() + "\n" + end;
    const from = existing.indexOf(start), to = existing.indexOf(end);
    if ((from === -1) !== (to === -1) || (from >= 0 && to < from)) throw new Error("Invalid managed block in " + file);
    const next = from >= 0 ? existing.slice(0, from) + block + existing.slice(to + end.length) : existing + prefix + (existing ? "\n\n" : "") + block + "\n";
    if (next !== existing) await fs.outputFile(file, next, "utf-8");
  }

  async removeManaged(projectRoot: string): Promise<void> {
    for (const name of ["CLAUDE.md", "AGENTS.md", "CODEX.md", ".clinerules", ".roorules", ".windsurfrules", ".cursor/rules/project-brain.mdc", "README.md"]) {
      const file = path.join(projectRoot, name);
      if (!(await fs.pathExists(file))) continue;
      const original = await fs.readFile(file, "utf-8");
      const updated = original.replace(/<!-- PROJECT-BRAIN:START -->[\s\S]*?<!-- PROJECT-BRAIN:END -->/g, "").replace(/<!-- PROJECT-BRAIN-START -->[\s\S]*?<!-- PROJECT-BRAIN-END -->/g, "");
      if (updated !== original) {
        if (updated.trim()) await fs.writeFile(file, updated);
        else await fs.remove(file);
      }
    }
  }

  private async injectLiveDocs(projectRoot: string, graph: KnowledgeGraph) {
    const readmePath = path.join(projectRoot, "README.md");
    if (!(await fs.pathExists(readmePath))) return;

    let content = await fs.readFile(readmePath, "utf-8");
    const startMarker = "<!-- PROJECT-BRAIN-START -->";
    const endMarker = "<!-- PROJECT-BRAIN-END -->";

    const apiList = (graph.apis || []).slice(0, 10).map((a: any) => "- " + (a.method || "GET") + " " + (a.endpoint || a)).join("\n");
    const routeList = (graph.routes || []).slice(0, 10).map((r: any) => "- " + (r.route || r)).join("\n");

    const injection = `
${startMarker}
### 🚀 Current Architecture (Live)
**APIs:**
${apiList || "No APIs detected"}

**Routes:**
${routeList || "No routes detected"}
${endMarker}
`;

    if (content.includes(startMarker) && content.includes(endMarker)) {
      content = content.replace(new RegExp(`${startMarker}[\\s\\S]*?${endMarker}`), injection.trim());
    } else {
      content += "\n\n" + injection.trim();
    }

    if (content !== await fs.readFile(readmePath, "utf-8")) await fs.writeFile(readmePath, content, "utf-8");
  }
}

export const instructionGenerator = new InstructionGenerator();
