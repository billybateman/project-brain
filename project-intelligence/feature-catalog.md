# Project Brain - Master Feature Catalog (historical planning notes)

> Historical planning or generated discovery notes, retained for reference only. Claims, estimates, completion statuses and security descriptions are not validated against the current beta. Do not use these notes as an installation, security or product-capability reference. See the [current README](../README.md) and [synchronization guide](../docs/SYNCHRONIZATION.md).

## 1. Repository Discovery
- **Status**: Complete
- **Description**: Core scanning logic for files, routes, and APIs.
- **Components**: `packages/scanner`

## 2. Knowledge Graph Generation
- **Status**: Complete
- **Description**: Building a relationship map between discovered entities.
- **Components**: `packages/graph`

## 3. AI Agent Integration
- **Status**: Complete
- **Description**: Automated generation of instruction files for Claude, Cursor, Cline, etc.
- **Components**: `packages/instructions`

## 4. Context Building
- **Status**: Partial
- **Description**: Mapping user queries to relevant graph nodes. Advanced intent detection is planned.
- **Components**: `packages/context-builder`

## 5. Git Intelligence
- **Status**: Complete
- **Description**: Historical analysis of commits and architectural changes.
- **Components**: `packages/git-intelligence`

## 6. MCP Server
- **Status**: Complete (Core)
- **Description**: Standard interface for AI agents to query project intelligence.
- **Components**: `packages/mcp-server`

## 7. Automation (Hooks)
- **Status**: Complete
- **Description**: Git hooks to keep the knowledge graph up to date.
- **Components**: `packages/hooks`
