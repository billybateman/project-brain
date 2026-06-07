# Master Implementation Plan (A-Z)

This document provides a robust, granular task list to take Project Brain from its current foundational state to a feature-complete v1.0.0.

## Phase 1: Robust Scanning & Parsing
### Task Group 1.1: AST Intelligence
- [ ] Integrate `typescript` and `@babel/parser` into `packages/scanner`.
- [ ] Rewrite `ApiScanner` to use AST to detect decorators, types, and controller logic.
- [ ] Rewrite `RouteScanner` to accurately parse Next.js App Router and React Router configurations.

### Task Group 1.2: Deep Entity Discovery
- [ ] Implement `ServiceScanner` to detect business logic layers and their dependencies.
- [ ] Enhance `DbScanner` to parse table columns, indexes, and complex constraints (FKs, Checks).
- [ ] Add support for specialized "Utility" and "Hook" detection.

### Task Group 1.3: Multi-Language Expansion
- [ ] Build native Python scanner for Django/FastAPI/Flask.
- [ ] Build native PHP scanner for Laravel/Symfony.
- [ ] Build generic "Language-Agnostic" scanner using Tree-Sitter for Go, Rust, and Ruby.

## Phase 2: Knowledge Graph & Context
### Task Group 2.1: Advanced Relationship Engine
- [ ] Implement "Cross-Reference" logic: linking API endpoints to the Database tables they query.
- [ ] Build "Feature Inference": automatically grouping files into features based on folder structure and imports.
- [ ] Add "Schema Drift" detection: comparing database migrations against current models.

### Task Group 2.2: Semantic Context Builder
- [ ] Implement local embedding generation using `Transformers.js` or similar.
- [ ] Build a vector-search index for semantic file and feature lookup.
- [ ] Create context "pruning" algorithms to fit within LLM context windows (e.g., summary vs. full file).

### Task Group 2.3: MCP Tool Expansion
- [ ] Add `search_code` tool to MCP server.
- [ ] Add `get_impact_analysis` tool (predicting changes based on dependencies).
- [ ] Implement `get_history_summary` with AI-generated commit grouping.

## Phase 3: Developer Experience & Automation
### Task Group 3.1: CLI Evolution
- [ ] Build interactive `init` wizard using `inquirer` or `enquirer`.
- [ ] Implement `doctor` command to validate repository health and Project Brain configuration.
- [ ] Add `watch` mode optimizations (debounce, incremental updates, glob filtering).

### Task Group 3.2: Agent Ecosystem (The "Rule Factory")
- [ ] Expand `packages/instructions` to support Cursor (.cursorrules), Windsurf, and JetBrains.
- [ ] Build "Live Documentation" generator: updating READMEs with current API/Route lists in realtime.
- [ ] Create a "Context Simulator" to help developers see what an AI agent sees.

### Task Group 3.3: Production & Performance
- [ ] Implement a SQLite-based persistence layer to replace JSON for large repositories.
- [ ] Conduct performance benchmarking for repos with >50k files.
- [ ] Finalize CI/CD pipeline for automated multi-package publishing.

## Phase 4: Final Release
- [ ] Complete v1.0.0 Security & Performance Audit.
- [ ] Launch Documentation Site (Docusaurus/VitePress).
- [ ] Execute v1.0.0 Marketing Strategy.
