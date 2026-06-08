# Master Implementation Plan (A-Z)

## Phase 1: Robust Scanning & Parsing
### Task Group 1.1: AST Intelligence
- [x] Integrate `typescript` into `packages/scanner`.
- [x] Rewrite `ApiScanner` to use AST for NestJS/Express.
- [x] Rewrite `RouteScanner` for Next.js and React Router.

### Task Group 1.2: Deep Entity Discovery
- [x] Implement `ServiceScanner` to detect business logic and dependencies.
- [x] Enhance `DbScanner` to parse Prisma models.
- [ ] Add support for specialized "Utility" and "Hook" detection.

### Task Group 1.3: Multi-Language Expansion
- [x] Build Python scanner for FastAPI/Django (Regex-based).
- [x] Build PHP scanner for Laravel (Regex-based).
- [ ] Build generic "Language-Agnostic" scanner using Tree-Sitter.

## Phase 2: Knowledge Graph & Context
### Task Group 2.1: Advanced Relationship Engine
- [x] Implement "Cross-Reference" logic: linking APIs to DB tables.
- [x] Build "Feature Inference": grouping files into features.
- [ ] Add "Schema Drift" detection: comparing migrations vs models.

### Task Group 2.2: Semantic Context Builder
- [x] Implement Intent Detection with keyword fallback.
- [x] Create context "pruning" algorithms.
- [ ] Implement local embedding generation for semantic search.

### Task Group 2.3: MCP Tool Expansion
- [x] Add `search_code` tool to MCP server.
- [x] Add `get_impact_analysis` tool.
- [ ] Implement `get_history_summary`.

## Phase 3: Developer Experience & Automation
### Task Group 3.1: CLI Evolution
- [x] Build interactive `init` wizard.
- [x] Implement color-coded `doctor` and `status` commands.
- [x] Add `watch` mode optimizations (debounce).

### Task Group 3.2: Agent Ecosystem
- [x] Support Cursor (.mdc) and Windsurf rules.
- [x] Build "Live Documentation" generator.
- [ ] Create a "Context Simulator".

### Task Group 3.3: Production & Performance
- [ ] Implement a SQLite-based persistence layer.
- [ ] Finalize CI/CD pipeline for multi-package publishing.

## Phase 4: Final Release
- [ ] Complete v1.0.0 Security & Performance Audit.
- [ ] Launch Documentation Site.
