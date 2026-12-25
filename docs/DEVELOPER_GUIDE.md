# Developer guide

Project Brain uses npm workspaces with TypeScript packages. Start with the CLI in `packages/cli`, synchronization engine in `packages/engine`, source scanners in `packages/scanner` and stdio interface in `packages/mcp-server`. The engine is the shared synchronization boundary. See the actual manifests for internal package names.

```sh
npm ci
npm test
npm run release -- --check
```

The release check creates and exercises a clean-install distribution without publishing. See [synchronization](SYNCHRONIZATION.md) for durable revisions, indexing, memory and safety, and [contributing](../CONTRIBUTING.md) for changes and tests.
