# Project Brain Roadmap

This roadmap outlines the path from the current foundation to a full production release.

## Phase 1: Core Intelligence (Current)
- [x] Monorepo structure and shared utilities.
- [x] Foundational scanners (File, Route, API, DB).
- [x] Initial Knowledge Graph implementation.
- [x] Basic Agent Instruction generation.
- [x] Git Hook integration.

## Phase 2: Enhanced Discovery & Relationships
### Task Group 1: Deep Scanning
- Implement advanced AST parsing for Component and Service discovery.
- Add support for complex Database relationships (Many-to-Many).
- Expand Framework support (Vue, Svelte, Django, Spring Boot).

### Task Group 2: Advanced Relationships
- Build "Feature Map" logic to group routes/APIs/tables into logical features.
- Implement Dependency Graph visualization support.
- Add cross-package relationship tracking in monorepos.

### Task Group 3: History & Attribution
- Build Change Attribution engine (linking commits to features).
- Implement Snapshot comparison tools (detecting architecture drift).
- Add "Architectural History" view to status commands.

## Phase 3: AI Context & Integration
### Task Group 4: Context Optimization
- Implement Semantic Intent Detection (mapping natural language to graph nodes).
- Build context pruning logic to stay within token limits.
- Add support for "RAG-lite" using local embeddings for code search.

### Task Group 5: Agent Ecosystem
- Finalize MCP Server implementation with full tool support.
- Create dedicated rule sets for Cursor (.cursorrules), Windsurf, and JetBrains AI.
- Build "Agent Test Suite" to verify context accuracy across different models.

### Task Group 6: Watch & Automation
- Implement high-performance Watch Mode using native filesystem events.
- Build automatic "Issue-to-Context" mapping for GitHub/Linear.
- Create CI/CD actions for automated knowledge graph validation.

## Phase 4: Developer Experience & Launch
### Task Group 7: CLI Polishing
- Implement interactive `doctor` and `init` wizards.
- Add color-coded, rich text status reports using Ink/Chalk.
- Build `project-brain explain` command to describe architecture in plain English.

### Task Group 8: Documentation & Examples
- Launch official documentation site.
- Create "Golden Examples" for various tech stacks.
- Produce onboarding video series.

### Task Group 9: Final Release
- Conduct security and performance audit.
- Launch v1.0.0 on NPM.
- Execute Marketing & Exposure strategy.
