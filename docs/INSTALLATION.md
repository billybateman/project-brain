# Installation Guide

Project Brain is a repository intelligence layer that continuously analyzes your codebase and builds a living knowledge graph.

## Requirements

- **Node.js**: Version 20 or higher
- **Git**: Configured in your project
- **Package Manager**: NPM, PNPM, Yarn, or Bun

## Quick Setup

Open a terminal in your project's root directory and run:

```bash
npx project-brain init -i
```

The `-i` flag triggers **Interactive Mode**, where Project Brain will guide you through:
1.  Detecting your project framework (Next.js, Express, etc.).
2.  Configuring the data storage directory (default: `.project-brain/`).
3.  Installing Git hooks for automatic intelligence updates.
4.  Generating optimized instructions for AI agents like Claude, Cursor, and Windsurf.

## Post-Installation

After initialization, it is recommended to run a full scan:

```bash
project-brain scan
```

To keep your knowledge graph updated in real-time while you code, use:

```bash
project-brain watch
```

## Global Installation (Optional)

If you prefer to have Project Brain available everywhere without `npx`:

```bash
npm install -g @project-brain/cli
```

## Uninstallation

To remove Project Brain data, hooks, and agent instructions:

```bash
project-brain uninstall
```
