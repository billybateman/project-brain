# Project Brain - Technical Debt Report (historical planning notes)

> Historical planning or generated discovery notes, retained for reference only. Claims, estimates, completion statuses and security descriptions are not validated against the current beta. Do not use these notes as an installation, security or product-capability reference. See the [current README](../README.md) and [synchronization guide](../docs/SYNCHRONIZATION.md).

## Identified Debt Areas

### 1. Scanner Accuracy
- **Issue**: Current scanners rely heavily on Regex patterns.
- **Impact**: Might miss edge cases in complex codebases.
- **Recommendation**: Transition to AST-based parsing (using Babel or TypeScript API) for more robust discovery.

### 2. Scalability of Knowledge Graph
- **Issue**: Large repositories might result in massive JSON files.
- **Impact**: Slow scan/update times and high memory usage.
- **Recommendation**: Implement incremental scanning and move to a proper database (SQLite/PostgreSQL) as outlined in the roadmap.

### 3. Intent Detection
- **Issue**: Intent detection in `context-builder` is currently keyword-based.
- **Impact**: Might provide irrelevant context for ambiguous queries.
- **Recommendation**: Use local embeddings and semantic search for better intent mapping.

### 4. Language Support
- **Issue**: Strong focus on TypeScript/JavaScript.
- **Impact**: Limited intelligence for projects in Ruby, Go, or Rust.
- **Recommendation**: Implement specialized scanners for non-JS languages.

### 5. Testing Coverage
- **Issue**: Unit tests are sparse across the monorepo.
- **Impact**: High risk of regressions during refactoring.
- **Recommendation**: Implement a comprehensive test suite for every package, especially `scanner` and `graph`.
