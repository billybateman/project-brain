# Publishing and Sharing Project Brain

This document outlines how to release Project Brain to the public so that any developer can use it with a single command.

## 1. Automated Release Script
We provide a built-in script to handle the entire publishing process.
```bash
npm run release
```
This script will:
1. Ask you for the new version number.
2. Run a full project build.
3. Update all package versions.
4. Update internal cross-package dependencies.
5. Publish each package to NPM with public access.

## 2. Prerequisites
- An account on [npmjs.com](https://www.npmjs.com/).
- Run `npm login` before executing the release script.

## 3. Enabling `npx project-brain`
The main package is named `project-brain`. Because it includes a `bin` field, NPM automatically makes it executable via `npx` once published.

## 4. How Users Consume Project Brain
A developer wanting to add Project Brain to their project simply runs:
```bash
npx project-brain init -i
```

## 5. Marketing and Exposure
- **Submit to MCP Registries**: Add the Project Brain MCP server to lists of Model Context Protocol tools.
- **Showcase on Social Media**: Share videos of `npx project-brain init` followed by an AI agent solving a complex multi-file task perfectly.
- **GitHub Discussions**: Use the repository as a hub for community feedback and feature requests.
