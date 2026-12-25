# Project Brain - Page Audit (CLI & Dashboard) (historical planning notes)

> Historical planning or generated discovery notes, retained for reference only. Claims, estimates, completion statuses and security descriptions are not validated against the current beta. Do not use these notes as an installation, security or product-capability reference. See the [current README](../README.md) and [synchronization guide](../docs/SYNCHRONIZATION.md).

## CLI "Pages" (Output Screens)

### 1. `status` Screen
- **Status**: Production Ready (Basic)
- **Planned Improvements**: Add color-coded feature health, last scan duration, and "top contributors" summary.

### 2. `scan` Progress Screen
- **Status**: Incomplete
- **Planned Improvements**: Implement a realtime progress bar and per-package scan statistics.

### 3. `context` Preview Screen
- **Status**: Placeholder
- **Planned Improvements**: Show a tree-view of the generated context package before outputting JSON.

## Dashboard Screens (Planned v2.0)

### 1. Repository Overview
- **UI Components**: High-level metrics (Routes, APIs, DB Tables), recent architectural changes, and a "Knowledge Completeness" score.

### 2. Relationship Graph
- **UI Components**: An interactive 2D/3D force-directed graph showing how files and features are connected.

### 3. Change History Timeline
- **UI Components**: A visual timeline of commits linked to specific features and architectural shifts.

### 4. Configuration Panel
- **UI Components**: Forms to manage `brain.config.json` patterns and scanner settings.
