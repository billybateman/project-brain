# How Project Brain works

The scoped npm distribution contains the CLI and stdio MCP server. Both use the same intelligence engine. Synchronization inventories eligible files, checks content hashes and Git metadata, reuses unchanged extraction results, regenerates derived relationships, and atomically publishes a complete JSON revision. Failed refreshes retain the previous successful revision.

Task context ranks indexed evidence; durable project memory is explicitly recorded, not automatically inferred. Static language and schema heuristics are not runtime tracing or complete semantic understanding.

See [synchronization details](SYNCHRONIZATION.md) for indexing, refresh triggers, consistency, monitoring, safety, and known limits.
