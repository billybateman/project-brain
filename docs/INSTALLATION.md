# Installation Guide

Project Brain is a repository intelligence layer that continuously analyzes your codebase and builds a living knowledge graph that AI coding agents can use to understand your project.

## Requirements

Before installing Project Brain, ensure your environment meets the following requirements:

- **Node.js**: Version 20 or higher
- **Git**: Installed and configured in your project
- **Package Manager**: NPM, PNPM, Yarn, or Bun

## One-Command Installation

To add Project Brain to your project, open a terminal in your project's root directory and run:

```bash
npx project-brain init
```

### What happens during initialization?

When you run the init command, Project Brain performs several automated setup tasks:

1.  **Framework Detection**: Automatically detects your project's frontend and backend frameworks.
2.  **Technology Discovery**: Identifies database technologies and other core dependencies.
3.  **Directory Creation**: Creates the `.project-brain/` directory structure:
    - `knowledge/`: Stores the generated knowledge graph and entity maps.
    - `history/`: Tracks architectural changes and Git intelligence.
    - `cache/`: Speeds up subsequent scans and context generation.
    - `snapshots/`: Stores periodic snapshots of your project's state.
4.  **Configuration**: Generates a `brain.config.json` file in your root directory.
5.  **Git Hooks**: Installs Git hooks (post-commit, post-merge, post-checkout) to keep the intelligence layer up to date automatically.
6.  **Agent Instructions**: Generates instruction files for popular AI coding agents (`CLAUDE.md`, `AGENTS.md`, `.clinerules`, `.roorules`, etc.).
7.  **Initial Scan**: Performs an initial repository scan to populate the knowledge graph.

## Manual Installation (Development)

If you are contributing to Project Brain or want to install it from source:

1.  Clone the repository:
    ```bash
    git clone https://github.com/your-repo/project-brain.git
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Build the project:
    ```bash
    npm run build
    ```

## Upgrading

To update Project Brain to the latest version, run:

```bash
npm update project-brain
```

## Uninstallation

If you wish to remove Project Brain from your project:

```bash
npx project-brain uninstall
```

This will safely remove the knowledge files, history, hooks, and agent instructions while leaving your source code untouched.
