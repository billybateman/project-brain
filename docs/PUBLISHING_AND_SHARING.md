# Publishing and Sharing Project Brain

This document outlines how to release Project Brain to the public so that any developer can use it with a single command.

## 1. Prerequisites
- An account on [npmjs.com](https://www.npmjs.com/).
- Access to the repository's GitHub Actions secrets for automation.

## 2. Preparing the Monorepo for Release
Before publishing, ensure all packages have matching versions and correct internal dependencies.
1. Run \`npm run build\` from the root to generate all \`dist/\` folders.
2. Ensure all packages in \`packages/\` have \`"publishConfig": { "access": "public" }\`.

## 3. Registering the Package
The main package is named \`project-brain\` (the CLI).
- The first time you publish, run:
  \`\`\`bash
  npm login
  npm publish --workspaces --access public
  \`\`\`
- This will register \`project-brain\` and all \`@project-brain/*\` scoped packages simultaneously.

## 4. Enabling `npx project-brain`
Because the package \`project-brain\` has a \`bin\` field in its \`package.json\` mapping \`project-brain\` to \`./bin/project-brain.js\`, NPM automatically makes it executable via \`npx\`.

## 5. How Users Consume Project Brain
A developer wanting to add Project Brain to their project simply runs:
\`\`\`bash
npx project-brain init
\`\`\`

### What happens in the user's project?
1. **Intelligence Layer**: Project Brain creates a \`.project-brain/\` folder. This is the "brain" of their project.
2. **Local Database**: It scans their source code and populates \`.project-brain/knowledge/\` with JSON and SQLite data.
3. **Agent Instructions**: It creates \`CLAUDE.md\`, \`.clinerules\`, and \`.cursor/rules/project-brain.mdc\`. These files tell AI agents (like Claude or Cursor) how to use the intelligence layer.
4. **Git Hooks**: It installs hooks so that every time the user commits code, the intelligence layer updates automatically.

## 6. Marketing and Exposure
- **Submit to MCP Registries**: Add the Project Brain MCP server to lists of Model Context Protocol tools.
- **Showcase on Social Media**: Share videos of \`npx project-brain init\` followed by an AI agent solving a complex multi-file task perfectly.
- **GitHub Discussions**: Use the repository as a hub for community feedback and feature requests.
