# Project Brain - Security Audit (historical planning notes)

> Historical planning or generated discovery notes, retained for reference only. Claims, estimates, completion statuses and security descriptions are not validated against the current beta. Do not use these notes as an installation, security or product-capability reference. See the [current README](../README.md) and [synchronization guide](../docs/SYNCHRONIZATION.md).

## Authentication & Authorization
- **CLI**: Relies on local filesystem permissions. No multi-user authentication is required for local operation.
- **MCP Server**: Currently assumes a trusted local environment. Future versions should implement token-based authentication if the server is exposed over a network.

## Secrets Management
- **Environment Variables**: Project Brain scans for `.env` files but explicitly excludes them from the knowledge graph to prevent accidental exposure of secrets.
- **Scanner Rules**: Scanners are configured to ignore sensitive directories like `.ssh`, `.aws`, and common secret storage paths.

## API Security
- **Input Validation**: All configuration and scan results are validated using **Zod** schemas to prevent injection or malformed data issues.
- **Read-Only Mode**: The MCP server and Context Builder operate in a read-only capacity relative to the project's source code, minimizing the risk of destructive AI actions through the Project Brain interface.

## Recommended Improvements
1. **Dependency Auditing**: Integrate `npm audit` or `snyk` into the CI/CD pipeline.
2. **Secret Detection**: Implement a dedicated "Secret Scanner" to warn users if they have exposed credentials in their source code (not just in `.env`).
