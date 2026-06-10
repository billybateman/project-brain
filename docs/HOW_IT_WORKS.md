# How Project Brain Works (Deep Dive)

Project Brain is designed to be an **external intelligence layer** that "wraps" around an existing codebase without modifying the original source.

## The `npx` Lifecycle
1. When a user runs \`npx project-brain init\`, NPM downloads the \`project-brain\` CLI package and its internal dependencies (\`@project-brain/scanner\`, \`graph\`, etc.) into a temporary global cache.
2. The CLI executes and analyzes the directory where the command was run (**the target project**).
3. It initializes the persistent storage in \`.project-brain/\` within the target project.

## How the Intelligence is "Imported"
Unlike a standard library, you don't \`import { ... } from "project-brain"\` in your code. Instead, Project Brain is "imported" by your **AI Agent**.

### 1. File-Based Knowledge
AI agents are trained to read files like \`CLAUDE.md\` or \`.cursorrules\`. Project Brain populates these files with direct instructions:
> "To understand this repository, read the files in .project-brain/knowledge/."

### 2. Programmatic Access (MCP)
For more advanced agents, Project Brain provides an **MCP Server**. The agent connects to this server via stdio and calls tools like \`get_context\` or \`get_impact_analysis\`. The server reads the JSON/SQLite data in \`.project-brain/\` to provide instant, precise answers.

## Keeping it in Sync
The integration is kept "fresh" via **Git Hooks**.
- **Post-Commit**: Triggers a partial scan to update changed files.
- **Post-Merge**: Triggers a full scan to ensure new features from other branches are mapped.

This ensures that the AI's "memory" of the repository is never more than one commit behind the actual code.
