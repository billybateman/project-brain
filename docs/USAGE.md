# Usage guide

After [installation](INSTALLATION.md), run from the analyzed project root:

```sh
npx --no-install project-brain sync
npx --no-install project-brain context "Add MFA to registration" --json
npx --no-install project-brain find-existing "authenticate"
npx --no-install project-brain impact "table:users"
npx --no-install project-brain status
```

Sync checks eligible source files and Git metadata. Context and MCP queries also synchronize automatically. Use `diff` to inspect changes, `rebuild` for a complete derived scan and `doctor --fix` for repair. Use `watch` for foreground monitoring or `watch --daemon` for a detached monitor; stop with `stop`. A daemon is not a persistent OS service.

Record decisions explicitly with `remember`; list them via `memory list`. Rebuild preserves recorded memory. Results are candidate evidence from static analysis, not guaranteed complete or accurate. Verify in source and tests. See [synchronization](SYNCHRONIZATION.md) and the [README's MCP configuration](../README.md#mcp-integration).
