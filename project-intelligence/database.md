# Project Brain - Database Intelligence (historical planning notes)

> Historical planning or generated discovery notes, retained for reference only. Claims, estimates, completion statuses and security descriptions are not validated against the current beta. Do not use these notes as an installation, security or product-capability reference. See the [current README](../README.md) and [synchronization guide](../docs/SYNCHRONIZATION.md).

## Overview
Project Brain performs static analysis on database-related files to map schema definitions and relationships. It supports various ORMs and raw SQL patterns.

## Discovered Tables (Internal)
Currently, Project Brain does not use a central database for its own storage, relying instead on JSON-based persistence in `.project-brain/knowledge/`. However, future versions (v2.0+) are planned to use SQLite or PostgreSQL.

## Supported Database Technologies (Scanner)
- **Prisma**: Parses `schema.prisma` for models and relationships.
- **Drizzle**: Detects table definitions in TypeScript files.
- **Eloquent (Laravel)**: Identifies models and migration files.
- **TypeORM / Knex**: Detects entity decorators and table builders.
- **Raw SQL**: Parses `CREATE TABLE` statements.

## Relationship Mapping
The `graph` package maps the following relationships:
- **One-to-One**
- **One-to-Many**
- **Many-to-Many** (detected via junction tables or ORM-specific metadata)

## Data Model (database.json)
```json
{
  "table": "users",
  "columns": [
    { "name": "id", "type": "String", "primaryKey": true },
    { "name": "email", "type": "String", "unique": true }
  ],
  "relationships": [
    { "type": "one-to-many", "targetTable": "posts", "sourceColumn": "id", "targetColumn": "authorId" }
  ]
}
```
