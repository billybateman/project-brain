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
    const featureCount = graph.features?.length || 0;
    const routeCount = graph.routes?.length || 0;
    const apiCount = graph.apis?.length || 0;
    const tableCount = graph.database?.length || 0;
    const framework = graph.framework || "unknown";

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
    const routeCount = graph.routes?.length || 0;
    const apiCount = graph.apis?.length || 0;
    const tableCount = graph.database?.length || 0;
    const framework = graph.framework || "";
    const features = (graph.features || []).slice(0, 20).map((f: FeatureNode) => f.name).join(", ");

    return `# Project Brain - Development Instructions

This project uses Project Brain for repository intelligence. Before making any code changes, follow these instructions.

## Project Overview
- Framework: ${framework || "Unknown"}
- Features: ${featureCount}
- Routes: ${routeCount}
- APIs: ${apiCount}
- Database Tables: ${tableCount}
- Known Features: ${features || "None detected yet"}

## Before Coding
1. **Read the knowledge graph**: Check \`.project-brain/knowledge/\` files for the latest project structure.
2. **Identify impacted files**: Use the knowledge files to determine which files, routes, APIs, and database tables are affected.
3. **Check git history**: Review recent commits in \`.project-brain/history/\` for context.
4. **Use related file resolver**: Follow import chains to understand dependencies.

## Workflow
1. Query Project Brain context for any programming task.
2. Identify the specific feature being modified.
3. Locate related routes, APIs, database tables, and tests.
4. Make minimal, targeted changes.
5. Run tests after modifications.
6. Update knowledge files if structure changes.

## Available Knowledge Files
- \`.project-brain/knowledge/files.json\` - All project files with types
- \`.project-brain/knowledge/routes.json\` - Route map
- \`.project-brain/knowledge/apis.json\` - API endpoints
- \`.project-brain/knowledge/database.json\` - Database schema
- \`.project-brain/knowledge/features.json\` - Feature grouping
- \`.project-brain/knowledge/dependencies.json\` - Dependencies
- \`.project-brain/knowledge/relationships.json\` - File relationships
- \`.project-brain/knowledge/components.json\` - UI components
- \`.project-brain/knowledge/tests.json\` - Test suites

## Important Rules
- Never guess about file locations - always consult Project Brain first.
- Never modify files not related to the current task.
- Always run relevant tests before and after changes.
- Update Project Brain knowledge after structural changes.

## Commands
- \`project-brain scan\` - Full repository scan
- \`project-brain update\` - Incremental update
- \`project-brain context "query"\` - Get context for a task
- \`project-brain status\` - Show scan status
- \`project-brain doctor\` - Check health
`;
  }

  private generateAGENTS(graph: KnowledgeGraph): string {
    return `# Project Brain - AGENTS.md

You are required to use Project Brain for this repository.

## Before Coding
- Read \`.project-brain/knowledge/features.json\` to understand feature groupings.
- Read \`.project-brain/knowledge/routes.json\` for the route map.
- Read \`.project-brain/knowledge/database.json\` for the database schema.
- Check \`.project-brain/knowledge/files.json\` for file locations.
- Review \`.project-brain/history/\` for recent changes.

## After Coding
- Run \`project-brain update\` to refresh knowledge files.
- Verify tests pass.
- Do not add files outside existing architecture.

## Constraints
- Only modify files related to the current task.
- Follow existing patterns in the codebase.
- Maintain consistency with database schemas.
- Update tests alongside implementation.

## Never
- Guess file locations.
- Create new files without checking conventions.
- Modify unrelated code.
- Skip test updates.
`;
  }

  private generateCLINERULES(graph: KnowledgeGraph): string {
    return `# Project Brain Rules

1. Always read .project-brain/knowledge/ before making changes.
2. Identify impacted files using knowledge graph.
3. Never guess file locations.
4. Update knowledge after structural changes.
5. Run tests after modifications.
`;
  }

  private generateCURSOR(graph: KnowledgeGraph): string {
    return this.generateCLAUDE(graph);
  }

  private generateROORULES(graph: KnowledgeGraph): string {
    return this.generateCLINERULES(graph);
  }

  private generateWINDSURF(graph: KnowledgeGraph): string {
    return this.generateCLAUDE(graph);
  }

  async generateAll(projectRoot: string, graph: KnowledgeGraph): Promise<void> {
    const instructions = this.generateAgentInstructions(graph);
    const brainDir = path.join(projectRoot, ".project-brain");
    await fs.ensureDir(brainDir);

    const files: Record<string, string> = {
      [path.join(projectRoot, "CLAUDE.md")]: instructions.claude,
      [path.join(projectRoot, "AGENTS.md")]: instructions.codex,
      [path.join(projectRoot, "CODEX.md")]: instructions.codex,
      [path.join(projectRoot, "CODEX.md")]: instructions.codex,
      [path.join(projectRoot, ".clinerules")]: instructions.cline,
      [path.join(projectRoot, ".roorules")]: instructions.roo,
    };

    for (const [filePath, content] of Object.entries(files)) {
      await fs.writeFile(filePath, content, "utf-8");
    }

    const cursorDir = path.join(projectRoot, ".cursor");
    await fs.ensureDir(cursorDir);
    await fs.writeFile(path.join(cursorDir, "rules"), instructions.cursor, "utf-8");

    await fs.ensureDir(path.join(brainDir, "prompts"));
  }
}

export const instructionGenerator = new InstructionGenerator();
