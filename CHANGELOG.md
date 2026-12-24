# Changelog

## 0.2.0-beta.1 — unreleased

First candidate for a public beta in this repository.

- Centralized synchronization, consistent committed revisions, incremental file extraction, Git history, safe generated instruction blocks and Git hook integration.
- Background monitoring, status, repair, forced rebuild and source-diff commands.
- Explicit persistent project memory and standard stdio MCP tools.
- Source-level JS/TS declaration indexing, local import resolution, lexical context ranking, existing-implementation lookup and static change impact.
- Common SQL and ORM schema discovery, foreign keys, index and migration-source provenance, candidate usage evidence, database impact and schema drift checks.
- Removed unused vulnerable Git/glob dependencies, updated Zod and minimatch, and made SQLite a separately installed optional peer.
- Fixed source inventory under macOS-style symlinked repository roots and retained descendant symlink exclusion.
- One npm distribution containing the CLI and MCP server, beta-only publication safeguards and clean-install verification. Internal workspaces remain private.
- Limitations: static/heuristic analysis, source-only schema inference, incomplete cross-language and framework support, and no persistent operating-system monitoring service.

The release has not been published. Confirm the npm scope, review the package contents and verify CI before publication.
