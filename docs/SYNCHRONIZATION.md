# Repository intelligence synchronization (development branch)

This branch centralizes the CLI, installer, and MCP refresh lifecycle around
`@project-brain/engine`. No npm release has been published from this branch.

## Commands

Run from the target repository root after installing the new CLI locally:

- `project-brain init` — initialize configuration, intelligence, and optional hooks.
- `project-brain update` or `project-brain sync` — compare repository content and Git HEAD with the last successful fingerprint; reuse a verified saved graph if unchanged, otherwise rebuild the derived maps.
- `project-brain rebuild` or `project-brain update --force` — force a full derived intelligence scan. These do not erase the knowledge directory before scanning.
- `project-brain scan --json` — full scan with JSON output; `--output <path>` writes the graph to a chosen path.
- `project-brain watch` — foreground monitoring with an initial refresh and debounced synchronization.
- `project-brain status` — report freshness, including a nonzero status when stale.
- `project-brain doctor` — check configuration, graph freshness, hooks and instruction files.
- `project-brain context "your task" --json` — refresh when needed and return task context using the same persisted graph as MCP.
- `project-brain-mcp` — start the standard stdio MCP server.

## Data safety

The engine writes each derived JSON file atomically, serializes writers using
`sync.lock` and checks the state revision and derived maps before reusing the graph.
An interrupted multi-file update is not a database transaction: run
`project-brain rebuild` to restore consistent projections. A stale lock can be
removed manually only after confirming no synchronization process is running.
The previous graph is not deleted before scans, and snapshots, history and manually
recorded memory outside the knowledge directory are preserved by rebuilds.

Agent instructions use managed markers; existing user text is retained. Legacy
generated instructions without markers are not deleted automatically. Git hooks
preserve shell hook contents and require manual integration for non-shell hooks.
Install the CLI in the target project or globally; npx-only initialization does
not guarantee a persistent executable for future Git hooks.

## Validation

`npm test` builds workspace packages and runs isolated temporary-repository
regression tests. `npm run release -- --check` creates package tarballs,
installs them into a clean project and smoke-tests the CLI. Publishing is
explicitly separate and requires `--publish --confirm`, valid npm credentials,
and manually coordinated version changes. Review the draft PR and CI before
publishing.

## Known remaining work

- A changed fingerprint currently triggers a full repository analysis; this is
  a freshness-aware cache, not true per-file incremental extraction.
- Background daemon lifecycle, automatic stale-lock recovery and transactionally
  versioned projections are future work.
- SQL discovery handles common source DDL; it is not a live database introspector
  or exhaustive migration interpreter. ORM, framework, imports and relationship
  extraction still rely partly on heuristics.
- SQLite remains an optional partial projection, not the authoritative store.
- Persistent project memory CLI and token-budgeted semantic context ranking are
  future work. Context uses heuristic relevance and repository-relative paths.
- Further coverage for watch events, custom Git hook managers, Windows, large
  repositories and schema validation is required.
