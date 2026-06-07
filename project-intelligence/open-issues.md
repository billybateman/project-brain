# Project Brain - Open Issues & TODOs

## TODOs
- [ ] Implement AST-based scanning for TypeScript (currently regex-based).
- [ ] Add support for "Service" discovery in `packages/scanner`.
- [ ] Build interactive CLI wizard for `init` command.
- [ ] Implement incremental scanning in Watch mode.
- [ ] Add unit tests for `packages/graph` relationship logic.
- [ ] Create `.cursorrules` and `CODEX.md` generators.

## FIXMEs
- [ ] FIX: Relationship mapping fails for complex many-to-many Prisma models.
- [ ] FIX: Git Intelligence scanner fails on shallow clones.
- [ ] FIX: Memory leak in Watch mode when monitoring very large repositories (>10k files).

## Known Bugs
- `status` command incorrectly counts total files if `excludePatterns` overlap.
- MCP server `get_context` occasionally returns duplicate file entries.
