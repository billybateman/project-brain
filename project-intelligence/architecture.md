# Project Brain - Architecture Report (historical planning notes)

> Historical planning or generated discovery notes, retained for reference only. Claims, estimates, completion statuses and security descriptions are not validated against the current beta. Do not use these notes as an installation, security or product-capability reference. See the [current README](../README.md) and [synchronization guide](../docs/SYNCHRONIZATION.md).

## System Overview
Project Brain is built as a TypeScript monorepo using TurboRepo for efficient build orchestration. It follows a modular architecture where specific concerns (scanning, graph building, AI context) are isolated into independent packages.

## Package Architecture

### Core Engines
- **`scanner`**: Responsible for static analysis of the repository. It contains specialized scanners for different layers (File, Route, API, Database, Component, Test).
- **`graph`**: Consumes scan results to build a `KnowledgeGraph`. It maps relationships like "Route contains Component" or "API calls Service".
- **`context-builder`**: The intelligence layer that detects user intent and performs graph lookups to package relevant context for AI.

### Infrastructure & Tools
- **`cli`**: The primary entry point for users, providing commands for initialization, scanning, and monitoring.
- **`mcp-server`**: Implements the Model Context Protocol, allowing AI tools to interact with Project Brain programmatically.
- **`git-intelligence`**: Integrates Git history into the knowledge graph to provide historical context.
- **`instructions`**: Automates the generation of agent-specific rule files (e.g., `CLAUDE.md`).

## Data Flow
1. **Trigger**: Manual (`scan`) or Automatic (Git Hook).
2. **Scan**: `scanner` traverses the filesystem and applies regex/parsing patterns.
3. **Build**: `graph` processes entities and builds a relationship map.
4. **Store**: Results are persisted as JSON in `.project-brain/knowledge/`.
5. **Consume**: AI agents read generated rule files or query the `mcp-server`.

## Technology Stack
- **Language**: TypeScript
- **Runtime**: Node.js 20+
- **Build System**: TurboRepo / TSC
- **Validation**: Zod (for data models and config)
- **Filesystem**: fs-extra
