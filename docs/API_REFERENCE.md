# API & Command Reference

## CLI Commands

### `project-brain init`
Initialize Project Brain in the current repository.
- `-f, --force`: Force reinitialization.
- `-i, --interactive`: Run interactive setup.

### `project-brain scan`
Perform a full repository scan.
- `--sqlite`: Persist results to a local SQLite database.
- `--json`: Output raw JSON scan results.

### `project-brain context <query>`
Get AI context for a specific task.
- `--json`: Output context in JSON format.

### `project-brain status`
Show high-level repository intelligence summary.

### `project-brain doctor`
Run health checks on the Project Brain installation.

### `project-brain explain [target]`
Provide a natural language explanation of the project or a specific feature.

### `project-brain snapshots`
Manage architectural snapshots.
- `-l, --list`: List existing snapshots.

### `project-brain simulate <query>`
Show the exact context that would be sent to an AI agent.

### `project-brain lint`
Check for architectural issues like circular dependencies or orphaned APIs.

### `project-brain uninstall`
Safely remove all Project Brain data and hooks.

## MCP Tools

The Project Brain MCP server provides the following tools for AI agents:

- `get_context(query)`: Returns full task context.
- `get_feature(name)`: Retrieves feature details.
- `get_route(route)`: Lookup a specific route.
- `get_api(endpoint)`: Lookup a specific API.
- `get_table(table)`: Lookup database table schema.
- `get_history(limit, feature?)`: Get recent Git history.
- `search_code(query)`: Regex search across the repository.
- `get_impact_analysis(target)`: Predict impact of changing an entity.
- `get_graph()`: Get a Mermaid.js relationship graph.
