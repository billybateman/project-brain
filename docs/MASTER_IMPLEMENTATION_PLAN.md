# Master Implementation Plan (A-Z) (historical planning notes)

> Historical planning or generated discovery notes, retained for reference only. Claims, estimates, completion statuses and security descriptions are not validated against the current beta. Do not use these notes as an installation, security or product-capability reference. See the [current README](../README.md) and [synchronization guide](../docs/SYNCHRONIZATION.md).

## Phase 1: Robust Scanning & Parsing (COMPLETE)
### Task Group 1.1: AST Intelligence
- [x] Integrate `typescript` into `packages/scanner`.
- [x] Rewrite `ApiScanner` to use AST for NestJS/Express.
- [x] Rewrite `RouteScanner` for Next.js and React Router.
- [x] Implement file-level import/export tracking.

### Task Group 1.2: Deep Entity Discovery
- [x] Implement `ServiceScanner` to detect business logic and dependencies.
- [x] Enhance `DbScanner` to parse Prisma models.
- [x] Add support for specialized "Utility" and "Hook" detection.

### Task Group 1.3: Multi-Language Expansion
- [x] Build Python scanner for FastAPI/Django.
- [x] Build PHP scanner for Laravel.
- [x] Build scanners for Go and Rust.

## Phase 2: Knowledge Graph & Context (COMPLETE)
### Task Group 2.1: Advanced Relationship Engine
- [x] Implement "Cross-Reference" logic: linking APIs to DB tables.
- [x] Build "Feature Inference": grouping files into features.
- [x] Implement Schema Drift detection.

### Task Group 2.2: Semantic Context Builder
- [x] Implement Intent Detection with keyword fallback.
- [x] Create context "pruning" algorithms.
- [x] Include recent changes in context.

### Task Group 2.3: MCP Tool Expansion
- [x] Add `search_code` and `get_impact_analysis` tools.
- [x] Add `get_history_summary` and `get_graph`.

## Phase 3: Developer Experience & Automation (COMPLETE)
### Task Group 3.1: CLI Evolution
- [x] Build interactive `init` wizard.
- [x] Implement color-coded `doctor`, `status`, and `lint` commands.
- [x] Add `watch` mode optimizations (debounce).

### Task Group 3.2: Agent Ecosystem
- [x] Support Cursor (.mdc) and Windsurf rules.
- [x] Build "Live Documentation" generator for README.
- [x] Create context simulation command (`simulate`).

### Task Group 3.3: Production & Performance
- [x] Implement a SQLite-based persistence layer.
- [x] Implement full project lifecycle (uninstall command).
