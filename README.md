# Project Brain

**Persistent repository intelligence for AI coding agents.**

Project Brain is an open-source platform that continuously analyzes your codebase to build a living knowledge graph. It tracks architecture, Git history, APIs, routes, database relationships, and features to provide AI coding agents (Claude, Cursor, Cline, etc.) with precise context before they generate code.

## Why Project Brain?

Modern AI coding tools are powerful, but they often lack deep understanding of the projects they modify. They repeatedly scan files, miss architectural relationships, and overlook historical context.

Project Brain solves this by providing a **persistent memory layer** for your repository.

## Core Features

- **Knowledge Graph**: Automatically maps relationships between Routes, APIs, Components, and Database Tables.
- **Git Intelligence**: Tracks who changed what, when, and most importantly, *why*.
- **Agent Instructions**: Generates optimized rule files (`CLAUDE.md`, `AGENTS.md`, `.clinerules`) automatically.
- **Context Engine**: Maps natural language requests (e.g., "Add MFA") to the specific files and entities involved.
- **MCP Server**: Provides a standard interface for AI models to query your codebase intelligence directly.

## Quick Start

To add Project Brain to your project:
```bash
npx project-brain init
```

```bash
npx project-brain init -i
```

This single command will detect your framework, set up the intelligence directory, and perform your first repository scan.

## Documentation

- [Installation Guide](docs/INSTALLATION.md)
- [Usage Guide](docs/USAGE.md)
- [Developer Guide](docs/DEVELOPER_GUIDE.md)
- [Roadmap](docs/ROADMAP.md)
- [Marketing & Strategy](docs/MARKETING.md)

## Vision

Project Brain is the missing memory layer for AI-assisted development. Our goal is to transform every repository into a living knowledge system, allowing any AI model to work with the context of a senior engineer who knows the codebase inside and out.

## License

MIT
