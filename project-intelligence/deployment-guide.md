# Project Brain - Deployment Guide (historical planning notes)

> Historical planning or generated discovery notes, retained for reference only. Claims, estimates, completion statuses and security descriptions are not validated against the current beta. Do not use these notes as an installation, security or product-capability reference. See the [current README](../README.md) and [synchronization guide](../docs/SYNCHRONIZATION.md).

## Local Development Setup
1. **Clone**: `git clone https://github.com/billybateman/project-brain.git`
2. **Install**: `npm install`
3. **Build**: `npm run build`
4. **Link**: `npm link` (allows using the `project-brain` command globally for local testing)

## Library Distribution (NPM)
Project Brain is intended to be distributed as a scoped NPM package.
- **Versioning**: Follows Semantic Versioning (SemVer).
- **Build Artifacts**: Distributed as compiled JavaScript in the `dist/` directory.
- **Publication**: Handled via GitHub Actions on tagged releases.

## Integration in Target Projects
End users "deploy" Project Brain into their own repositories via:
```bash
npm install -D @billybateman/project-brain@beta && npx --no-install project-brain init
```
This installs the necessary intelligence layer locally.

## CI/CD Pipeline
- **GitHub Actions**: Runs linting and builds on every pull request to `main`.
- **Release Automation**: (Planned) Automatically publishes to NPM when a new release is created on GitHub.
