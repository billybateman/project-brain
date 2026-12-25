# Project Brain - API Catalog (historical planning notes)

> Historical planning or generated discovery notes, retained for reference only. Claims, estimates, completion statuses and security descriptions are not validated against the current beta. Do not use these notes as an installation, security or product-capability reference. See the [current README](../README.md) and [synchronization guide](../docs/SYNCHRONIZATION.md).

## Internal Tooling APIs (MCP)

Project Brain exposes several tools via its MCP (Model Context Protocol) server for AI agents to consume.

### `get_context`
- **Description**: Returns the full AI context (files, nodes, history) for a given query.
- **Input**: `query` (string)
- **Output**: `Context` object.

### `get_feature`
- **Description**: Retrieves details about a specific named feature.
- **Input**: `name` (string)
- **Output**: `FeatureNode` or null.

### `get_route` / `get_api` / `get_table`
- **Description**: Specialized lookups for architectural entities.
- **Input**: `route` | `endpoint` | `table` (string)

## Discovered Application APIs (Scanner Output)

The `scanner` package is capable of detecting the following API patterns in user projects:

### Supported Frameworks
- **Express**: Detects `.get()`, `.post()`, etc.
- **NestJS**: Detects `@Get()`, `@Post()` decorators.
- **Laravel (PHP)**: Detects `Route::` definitions and controller methods.
- **FastAPI / Django (Python)**: Detects route decorators.

### Data Model
Discovered APIs are stored in `apis.json` with the following structure:
```json
{
  "method": "POST",
  "endpoint": "/api/auth/register",
  "controller": "AuthController",
  "file": "src/controllers/AuthController.ts"
}
```
