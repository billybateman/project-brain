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
`;
  }

  private generateAGENTS(graph: KnowledgeGraph): string {
    return `# Project Brain - AGENTS.md
Follow the project architecture defined in \`.project-brain/knowledge/\`.
Run \`project-brain update\` after structural changes.
`;
  }

  private generateCLINERULES(graph: KnowledgeGraph): string {
    return `# Project Brain Rules
- Consult .project-brain/knowledge/ before coding.
- Never guess file locations.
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
`;
  }

  private generateROORULES(graph: KnowledgeGraph): string {
    return this.generateCLINERULES(graph);
  }

  private generateWINDSURF(graph: KnowledgeGraph): string {
    return `# Windsurf Rules
Use Project Brain intelligence to navigate the repository.
Refer to \`.project-brain/knowledge/\` for feature and route maps.
`;
  }

  async generateAll(projectRoot: string, graph: KnowledgeGraph): Promise<void> {
    const instructions = this.generateAgentInstructions(graph);
    const brainDir = path.join(projectRoot, ".project-brain");
    await fs.ensureDir(brainDir);

    const files: Record<string, string> = {
      [path.join(projectRoot, "CLAUDE.md")]: instructions.claude,
      [path.join(projectRoot, "AGENTS.md")]: instructions.codex,
      [path.join(projectRoot, "CODEX.md")]: instructions.codex,
      [path.join(projectRoot, ".clinerules")]: instructions.cline,
      [path.join(projectRoot, ".roorules")]: instructions.roo,
    };

    for (const [filePath, content] of Object.entries(files)) {
      await fs.writeFile(filePath, content, "utf-8");
    }

    const cursorDir = path.join(projectRoot, ".cursor", "rules");
    await fs.ensureDir(cursorDir);
    await fs.writeFile(path.join(cursorDir, "project-brain.mdc"), instructions.cursor, "utf-8");

    await this.injectLiveDocs(projectRoot, graph);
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
      content = content.replace(new RegExp(`${startMarker}[\\s\\S]*${endMarker}`), injection.trim());
    } else {
      content += "\n\n" + injection.trim();
    }

    await fs.writeFile(readmePath, content, "utf-8");
  }
}

export const instructionGenerator = new InstructionGenerator();
