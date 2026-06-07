# Developer Guide

This guide provides technical details about Project Brain's internal architecture, folder structure, and how to contribute to the project.

## Repository Structure

Project Brain is managed as a monorepo using TurboRepo.

### Packages (`packages/`)

- **`cli`**: The command-line interface for Project Brain.
- **`scanner`**: Core engine for scanning files, routes, APIs, and databases.
- **`graph`**: Builds the Knowledge Graph and manages relationships between entities.
- **`context-builder`**: Logic for intent detection and gathering relevant context for AI.
- **`git-intelligence`**: Analyzes Git history, commits, and branches.
- **`instructions`**: Generates agent-specific rule files (e.g., `CLAUDE.md`, `.clinerules`).
- **`hooks`**: Manages the installation and removal of Git hooks.
- **`shared`**: Common utilities, loggers, and configuration loaders used across all packages.
- **`types`**: Centralized TypeScript definitions and Zod schemas.
- **`mcp-server`**: Implementation of the Model Context Protocol (MCP) for direct AI tool access.

## Knowledge Storage

Project Brain stores its intelligence in a hidden directory: `.project-brain/`

- **`knowledge/`**: Contains JSON files representing the discovered architecture.
  - `files.json`: List of all tracked files and their types.
  - `routes.json`: Discovered application routes.
  - `apis.json`: Catalog of REST and internal APIs.
  - `database.json`: Schema information and table relationships.
  - `relationships.json`: The master graph connecting all entities.
- **`history/`**: Stores tracked changes and Git metadata.
- **`cache/`**: Performance-enhancing artifacts.

## Commands for Developers

From the root of the monorepo:

- **Build all packages**: `npm run build`
- **Run linting**: `npm run lint`
- **Format code**: `npm run format`

## Adding a New Scanner

To add support for a new framework or technology:

1.  Navigate to `packages/scanner/src/scanners/`.
2.  Add a new scanner class or extend an existing one (e.g., `RouteScanner`).
3.  Implement the detection logic in the `scan` method.
4.  Update the main `Scanner` class in `packages/scanner/src/index.ts` to include your new scanner.

## Contributing

1.  Fork the repository.
2.  Create a feature branch.
3.  Implement your changes and add tests where applicable.
4.  Ensure all packages build and linting passes.
5.  Submit a Pull Request.
