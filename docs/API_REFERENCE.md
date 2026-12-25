# Command and MCP reference

Use `npx --no-install project-brain --help` and `npx --no-install project-brain <command> --help` for the installed version's complete flags.

| Command | Purpose |
| --- | --- |
| init | Configure and initialize intelligence; optional hooks and instructions |
| sync / update | Refresh incremental intelligence |
| scan | Scan and optionally produce JSON or an output file |
| rebuild | Force a complete derived refresh |
| diff | Changes since last saved index |
| status / doctor | Freshness and health; doctor --fix repairs projections |
| context / simulate | Task-oriented context |
| find-existing / impact | Source declarations and static change impact |
| watch / monitor-status / stop / restart | Repository monitoring |
| remember / memory | Explicit durable memory |
| revisions / snapshots / graph / drift | Revision, graph and schema inspection |
| explain / lint / uninstall | Explanation, checks and removal |

The MCP stdio server discovers its tools using the standard MCP tool-list request. It exposes task context, existing implementations, features, routes, APIs, tables, Git history, related files, code search, static impact, graph and recorded memory. Use the [README's MCP configuration](../README.md#mcp-integration) and [synchronization guide](SYNCHRONIZATION.md). The server is intended for trusted local use, not an unauthenticated network service.
