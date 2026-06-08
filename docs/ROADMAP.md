# Project Brain Roadmap

This roadmap outlines the path from the current foundation to a full production release.

## Phase 1: Core Intelligence (Completed)
- [x] Monorepo structure and shared utilities.
- [x] Foundational scanners (File, Route, API, DB).
- [x] Initial Knowledge Graph implementation.
- [x] Basic Agent Instruction generation.
- [x] Git Hook integration.

## Phase 2: Enhanced Discovery & Relationships
### Task Group 1: Deep Scanning (In Progress)
- [x] Implement advanced AST parsing for API and Route discovery.
- [x] Implement Service discovery and dependency mapping.
- [x] Expand Framework support (Python/FastAPI, PHP/Laravel).
- [ ] Add support for "Utility" and "Hook" detection.

### Task Group 2: Advanced Relationships (Completed)
- [x] Build "Feature Map" logic to group routes/APIs/tables into logical features.
- [x] Implement deep cross-reference logic (API -> DB).
- [ ] Implement Dependency Graph visualization support.

### Task Group 3: History & Attribution (Next)
- [ ] Build Change Attribution engine (linking commits to features).
- [ ] Implement Snapshot comparison tools (detecting architecture drift).
- [ ] Add "Architectural History" view to status commands.

## Phase 3: AI Context & Integration
### Task Group 4: Context Optimization (Completed/In Progress)
- [x] Implement Intent Detection (mapping natural language to graph nodes).
- [x] Build context pruning logic to stay within token limits.
- [ ] Add support for "RAG-lite" using local embeddings for code search.

### Task Group 5: Agent Ecosystem (Completed)
- [x] Finalize MCP Server implementation with tool support (search, impact analysis).
- [x] Create dedicated rule sets for Cursor (.mdc), Windsurf, and Claude.
- [x] Implement Live Documentation injection into README.

### Task Group 6: Watch & Automation (In Progress)
- [x] Implement high-performance Watch Mode with debouncing.
- [ ] Build automatic "Issue-to-Context" mapping for GitHub/Linear.
- [ ] Create CI/CD actions for automated knowledge graph validation.

## Phase 4: Developer Experience & Launch
### Task Group 7: CLI Polishing (Completed)
- [x] Implement interactive `init` wizard.
- [x] Add color-coded status and doctor reports.
- [ ] Build `project-brain explain` command.

### Task Group 8: Documentation & Examples
- [ ] Launch official documentation site.
- [ ] Create "Golden Examples" for various tech stacks.

### Task Group 9: Final Release
- [ ] Implement SQLite-based persistence layer for scalability.
- [ ] Conduct security and performance audit.
- [ ] Launch v1.0.0 on NPM.
