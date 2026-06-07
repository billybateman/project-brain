# Usage Guide

Project Brain provides a set of commands to help you maintain a living knowledge graph of your repository and provide perfect context to AI coding agents.

## Core Commands

### Scan the Repository
Manually trigger a full scan of your project to update all intelligence layers.
```bash
project-brain scan
```
This updates your Route Map, API Map, Database Map, Feature Map, and Knowledge Graph.

### View Status
Get a high-level overview of what Project Brain knows about your project.
```bash
project-brain status
```
Displays counts of routes, APIs, features, tables, components, and the timestamp of the last scan.

### Watch Mode
Keep Project Brain running in the background to monitor file changes and update the graph in real-time.
```bash
project-brain watch
```

### Update Intelligence
Refresh specific parts of the intelligence layer, such as Git history and dependency maps.
```bash
project-brain update
```

### Generate Context
Generate precise AI context for a specific task or query.
```bash
project-brain context "Add MFA to registration"
```
This identifies the exact files, APIs, and database tables involved in the requested change.

## AI Agent Integration

Project Brain is designed to work out-of-the-box with your favorite AI coding tools.

### Claude Code
Project Brain generates a `CLAUDE.md` file. Claude Code reads this file to understand your project's architecture and follows the embedded instructions automatically.

### Codex / Cursor
Generates `AGENTS.md` and `.cursor/rules`. These files provide Cursor with the necessary context to navigate your codebase effectively.

### Cline & Roo Code
Generates `.clinerules` and `.roorules`. These tools will use these rules to ensure they stay within your project's architectural guidelines.

## Continuous Intelligence

You don't need to run commands manually most of the time. Project Brain installs Git hooks that automatically trigger `project-brain update` after:
- Commits
- Merges
- Branch Checkouts

This ensures your AI assistant always has the most up-to-date understanding of the codebase.

## Recommended Workflow

1.  **Initialize**: Run `npx project-brain init` in a new or existing project.
2.  **Code**: Develop as usual. Project Brain tracks your changes via Git hooks.
3.  **Collaborate with AI**: Open your AI coding agent. It will use the generated instruction files to understand your project.
4.  **Verify**: Occasionally run `project-brain status` to ensure everything is being tracked correctly.
