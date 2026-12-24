# Repository intelligence synchronization (development branch)

This branch centralizes the CLI, installer, and MCP refresh lifecycle around
`@project-brain/engine`. No npm release has been published from this repository.

## Commands

Run from the target repository root after installing the new CLI locally:

- `project-brain init` — initialize configuration, intelligence, and optional hooks.
- `project-brain update` or `project-brain sync` — compare repository content and Git HEAD with the last successful fingerprint; reuse a verified saved graph if unchanged, otherwise re-extract changed files and regenerate derived maps.
- `project-brain diff --json` — inspect added, modified and deleted files since the last saved graph without changing the index.
- `project-brain rebuild` or `project-brain update --force` — force a full derived intelligence scan. These do not erase the knowledge directory before scanning.
- `project-brain scan --json` — full scan with JSON output; `--output <path>` writes the graph to a chosen path.
- `project-brain watch` — foreground monitoring with an initial refresh and debounced synchronization.
- `project-brain watch --daemon` — start a detached repository-scoped monitor.
- `project-brain monitor-status --json` — inspect last heartbeat, last successful refresh and errors.
- `project-brain stop` and `project-brain restart` — control the background monitor.
- `project-brain revisions --json` — list the five most recent committed intelligence revisions.
- `project-brain doctor --fix` — synchronize and repair derived projections.
- `project-brain status` — report freshness, including a nonzero status when stale.
- `project-brain doctor` — check configuration, graph freshness, hooks and instruction files.
- `project-brain context "your task" --json` — refresh when needed and return task context using the same persisted graph as MCP.
- `project-brain-mcp` — start the standard stdio MCP server.

## Incremental indexing and durable memory

The engine saves extraction results indexed by file path and SHA-256 content hash
in the configured cache directory. Unchanged files reuse previously extracted
imports, exports, components, services, routes, APIs and other local entities.
Additions and changes re-run those extractors; deletions remove the old entries.
Renames are represented as a deletion and addition. Database analysis is
recomputed when potentially schema-bearing files change, and dependencies and
the global graph are rebuilt from the complete current inventory. File hashes
are checked even for unchanged files; this is not an mtime-only shortcut.
The cache can be discarded without losing project memory; the rebuild command
bypasses it. Index statistics reflect extraction reuse, not total I/O.

Explicit memory commands:

```sh
project-brain remember "Use the existing execution service" --kind decision
project-brain remember "Preserve user-authored agent instructions" --kind rule
project-brain memory list --json
project-brain memory archive <entry-id>
```

Kinds: decision, rule, goal, issue, lesson, note. Memory is stored in
`.project-brain/memory/entries.json` (or the configured brain directory); keep
a private backup because the brain directory is normally ignored by Git.
Only explicitly supplied entries are recorded. Do not store credentials or
secret values. The task context returns relevant active memory as a separate
data field, within a bounded character budget. MCP exposes active memory
through the read-only get_memory tool. Archived entries remain available
through memory list --all and are excluded from task context. No memory is
erased during rebuild or derived-knowledge removal.

## Data safety

The engine saves an immutable JSON bundle containing the graph, Git history
and revision metadata, then atomically advances `current-revision.json` only
after successful generation. CLI and MCP readers use the committed bundle.
An interrupted or failed projection update leaves the previous committed
bundle readable. Compatibility maps, instruction files, optional SQLite and
raw extraction cache remain separate projections, so direct reads of those
files during a refresh can see mixed revisions. Use `project-brain context`
or the revision pointer for consistent reads. A subsequent sync repairs
out-of-date projections. The five latest committed revisions are listed;
unlisted revision files are removed only after a 24-hour grace period.

Writer operations use a heartbeat-based directory lease. An expired lease can
be reclaimed after 30 seconds; live writers renew their lease every five seconds.
Stop older Project Brain watchers before upgrading, because earlier versions do
not renew their lock. Filesystems with unusually long pauses or unreliable
timestamps require extra care; do not use concurrent writers on such mounts.
Snapshots, manually recorded memory and history outside the derived knowledge
directory are preserved by rebuilds.

## Background monitoring

Run `project-brain watch --daemon` in the target repository. The detached
worker checks a repository-local control token and writes a heartbeat and log
under the brain directory. The monitor also reconciles periodically (30 seconds)
to catch missed events and Git-only changes. Use `monitor-status` to verify
its health, and `stop` before uninstalling or upgrading. The stop command asks
the worker to exit gracefully rather than signaling a potentially reused PID.
A missing or stale heartbeat is reported as stopped/unresponsive according to
the requested state, not as proof that a process has been killed. The worker is
not an operating-system service: it does not automatically restart after reboot,
logout or a process crash. Logs are currently append-only.

Agent instructions use managed markers; existing user text is retained. Legacy
generated instructions without markers are not deleted automatically. Git hooks
preserve shell hook contents and require manual integration for non-shell hooks.
Install the CLI in the target project or globally; npx-only initialization does
not guarantee a persistent executable for future Git hooks.

## Validation

`npm test` builds workspace packages and runs isolated temporary-repository
regression tests. `npm run release -- --check` creates a single distributable tarball,
installs it into a clean project and smoke-tests both CLI and MCP. Publishing is
explicitly separate and requires `--publish --confirm --name <verified-package>`, valid npm credentials,
and manually coordinated version changes. See [release procedure](RELEASE.md). Review the draft PR and CI before
publishing.

## Architecture-aware context

```sh
project-brain context "implement executeAgent" --json --max-files 10
project-brain find-existing "executeAgent"
project-brain impact "src/features/agents/agentService.ts"
project-brain impact "AgentService.executeAgent"
```

Context ranks indexed paths, declarations, exports, route/API terms and
matched features. The JSON includes scores and reasons, along with candidate
existing declarations and their one-based source line ranges. Scores are
heuristic, not probabilities; inspect the actual implementation before
deciding whether to reuse it. Generic words are downweighted or ignored.
The primary file limit defaults to 20 and does not limit separate metadata
or project memory.

JavaScript/TypeScript extraction covers named top-level declarations and
class/interface members, static imports/re-exports and literal dynamic imports
or require calls. Local edges resolve relative specifiers, common extensions,
index files, and direct paths/baseUrl aliases from the nearest eligible
tsconfig.json/jsconfig.json. Raw specifiers remain in importSpecifiers;
imports contains resolved indexed files only. Package resolution, inherited
tsconfig settings, bundler-specific aliases and nonliteral dynamic imports
are not fully modeled. Monorepo package/composer manifests contribute
dependencies with repository-relative manifest locations; detected frameworks
are indicative, not proof of runtime use.

Impact traverses static local imports in both directions (up to five edges),
includes shortest path depth and predecessor, identifies dependent tests and
route/API files, and handles cycles. An exact symbol may identify multiple
files. An unknown target returns no targets; absence of results does not prove
absence of runtime impact. MCP exposes find_existing, get_impact_analysis,
get_related_files and get_context against freshly synchronized knowledge.

## Database intelligence

```sh
project-brain context "tasks schema" --json
project-brain impact "table:tasks"
project-brain snapshots
project-brain drift
```

Database entries include column metadata, named indexes, grouped foreign
keys (including composite keys), source paths, changes observed in source DDL,
and candidate usage locations. The graph preserves foreign-key edges and
source-file references; it no longer infers database usage just because an
API path or service name contains a table name. Impact traverses incoming
foreign keys and follows indexed imports from the schema and usage files
to discover candidate affected callers, API files and tests. The explicit
`table:` prefix keeps table targets distinct from file and symbol targets.

The scanner handles common CREATE TABLE, CREATE/DROP INDEX, ALTER TABLE
(add/drop/rename columns, add/drop named constraints, simple type and
nullability changes), and DROP TABLE statements. It replays eligible SQL
files in lexicographic path order and skips conventional down/rollback SQL
paths. Migration evidence records recognized operations for surviving tables;
it is not an applied migration ledger. It also recognizes common declarative
Prisma models, Drizzle table builders, TypeORM entity decorators, Knex
createTable callbacks and Laravel Schema::create callbacks. SQL takes
precedence when a matching ORM declaration exists, with ORM source paths
retained as provenance. A dropped SQL table is not resurrected by an ORM
declaration.

Literal SQL strings and conventional Knex/table calls are candidate usage
evidence with source line numbers; imported schema files may connect callers
through the static file graph. The result is not a runtime query trace.
Schema snapshots and drift commands synchronize before reading; drift
includes index and foreign-key changes.

Limitations: identifiers are currently normalized to lowercase, independent
schemas/databases with identical names may collide, SQL lexicographic order
is not a migration runner, and unusual rollback conventions, conditional DDL,
stored routines, ORM decorators/relationships across files, migration
functions and dynamic SQL are incomplete. No database is connected to or
modified. Always inspect source migrations and verify against a staging
database before making schema changes.

## Known remaining work

- Native service registration/restart after reboot, log rotation and transactional SQLite projections remain future work.
- Database discovery is source-based; live introspection, dialect-specific migration interpretation and richer cross-file ORM relationship resolution remain future work.
- SQLite remains an optional partial projection, not the authoritative store.
- Token-budgeted semantic/embedding ranking remains future work. Context and recorded memory selection use heuristic relevance and repository-relative paths.
- Further coverage for watch events, custom Git hook managers, Windows, large
  repositories and schema validation is required.
