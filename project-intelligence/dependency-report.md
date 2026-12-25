# Project Brain - Dependency Report (historical planning notes)

> Historical planning or generated discovery notes, retained for reference only. Claims, estimates, completion statuses and security descriptions are not validated against the current beta. Do not use these notes as an installation, security or product-capability reference. See the [current README](../README.md) and [synchronization guide](../docs/SYNCHRONIZATION.md).

## Core Dependencies (Monorepo)
- **TypeScript (v5.0.0)**: Primary language and compiler.
- **TurboRepo**: Build and task orchestration.
- **fs-extra**: File system utilities with promise support.
- **Zod**: Schema validation for configuration and models.
- **Prettier & ESLint**: Code quality and formatting.
- **tsx**: Modern TypeScript execution.

## Supported Project Dependencies (Scanner)
Project Brain is capable of identifying dependencies across various ecosystems by parsing lockfiles and manifests:
- **Node.js**: `package.json`
- **PHP**: `composer.json`
- **Go**: `go.mod`
- **Rust**: `Cargo.toml`
- **Python**: `pyproject.toml`
- **Ruby**: `Gemfile`

## Vulnerability Management
While Project Brain does not currently perform security scans on dependencies, it identifies their presence and versions, allowing AI agents to cross-reference them with known vulnerability databases.
