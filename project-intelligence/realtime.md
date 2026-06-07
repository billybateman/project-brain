# Project Brain - Realtime Communication Report

## Overview
As a local CLI-first tool, Project Brain primarily operates on a request-response basis. However, certain features leverage or plan to leverage realtime capabilities.

## Current Implementation
- **Watch Mode (`project-brain watch`)**: Uses `chokidar` to monitor filesystem events in realtime and trigger partial graph updates.

## Planned Capabilities
- **MCP Streaming**: Supporting server-sent events or streaming responses via the Model Context Protocol for long-running context generation tasks.
- **Local Dashboard**: A realtime web-based dashboard showing the live state of the repository intelligence layer as changes occur.

## Event Bus (Internal)
The project plans to implement an internal event bus to allow packages to react to changes in the knowledge graph without tight coupling (e.g., the `instructions` package reacting to a `graph.updated` event).
