# Project Brain

Persistent, local repository intelligence for AI coding agents.

Project Brain maintains a source-derived knowledge graph, a Git history index and explicitly recorded project memory. It helps coding agents find existing implementations, trace static change impact and retrieve context based on the current repository instead of repeatedly guessing at its architecture.

> Public beta package: [`@billybateman/project-brain@0.2.0-beta.1`](https://www.npmjs.com/package/@billybateman/project-brain). The CLI executable is `project-brain`. The unrelated unscoped npm package `project-brain` is not this project.

## Installation

Requires Node.js 20 or newer, npm and Git for Git integration. Install the beta in the repository you want to analyze:

```sh
npm install -D @billybateman/project-brain@beta
npx --no-install project-brain init
```

The local installation keeps the executable available to Git hooks. An npx-only initialization does not guarantee future hook availability. Use `--skip-hooks` or `--skip-instructions` on initialization if you do not want Project Brain to manage those files.

Review and ignore generated local data and configuration as appropriate:

```gitignore
.project-brain/
brain.config.json
```

Generated knowledge can contain repository metadata. Keep it private unless you have reviewed it; do not put credentials in project memory. The scanner excludes common sensitive paths and ignored untracked files, but cannot guarantee detection of every sensitive value in source code.

## Refreshing context

```sh
npx --no-install project-brain sync
npx --no-install project-brain context "Implement agent scheduling" --json
npx --no-install project-brain find-existing "scheduleAgent"
npx --no-install project-brain impact "src/services/scheduler.ts"
npx --no-install project-brain impact "table:tasks"
```

The context command and MCP queries refresh automatically when eligible files or Git metadata change. Incremental indexing reuses unchanged extraction results; a consistent committed revision is retained if a refresh fails. Use `rebuild` for a forced complete rescan, `diff` for source changes since the last index, and `doctor --fix` to repair derived projections.

For continuous monitoring, run `project-brain watch` or `project-brain watch --daemon` from the repository using the locally installed binary:

```sh
npx --no-install project-brain watch --daemon
npx --no-install project-brain monitor-status
npx --no-install project-brain stop
```

The detached monitor is not an operating-system service and does not automatically restart after a reboot.

## Explicit project memory

```sh
npx --no-install project-brain remember "Reuse the existing scheduling service" --kind decision
npx --no-install project-brain memory list
```

Record important decisions, goals and constraints explicitly. Rebuilding intelligence does not erase recorded memory. Back up your local memory independently.

## MCP integration

The same distribution includes a standard stdio MCP server. Configure your MCP client to run the installed executable with the target repository as its working directory. Example client configuration (adjust absolute paths to the project):

```json
{
  "mcpServers": {
    "project-brain": {
      "command": "node",
      "args": ["/absolute/project/node_modules/@billybateman/project-brain/bin/project-brain-mcp.cjs"],
      "cwd": "/absolute/project"
    }
  }
}
```

Client configuration formats differ; if the client does not accept a `cwd` property, use its supported working-directory mechanism. MCP exposes context, memory, existing implementations, relationships, table details, static impact and Git history.

## Scope and limitations

Project Brain indexes JS/TS declarations and local imports, common routes, APIs, test files and SQL/ORM schema patterns. Other language scanners and framework recognition are heuristic. Ranked results are not semantic proof, database inference is not live introspection, and impact analysis does not trace runtime calls. Verify candidate findings in source and run the project's tests. SQLite is an optional projection; JSON revisions are authoritative. If you explicitly need SQLite, install a reviewed compatible sqlite3 adapter separately. It is not installed by default.

## Development and release

```sh
npm ci
npm test
npm run release -- --check
```

The check builds and tests the workspaces, assembles one public-facing tarball, installs it into a clean temporary fixture, and verifies both CLI and MCP behavior. No npm publish is performed. See [release preparation](docs/RELEASE.md) and [synchronization details](docs/SYNCHRONIZATION.md) for development and known limits.

## Contributing and security

Read the [installation guide](docs/INSTALLATION.md), [command reference](docs/API_REFERENCE.md), [contribution guide](CONTRIBUTING.md), and [security policy](SECURITY.md). This is beta software; report reproducible issues without attaching private source code, credentials, or generated project intelligence.

## License

MIT. See [LICENSE](LICENSE).
