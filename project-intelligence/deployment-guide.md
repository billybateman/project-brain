# Project Brain - Deployment Guide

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
npx project-brain init
```
This installs the necessary intelligence layer locally.

## CI/CD Pipeline
- **GitHub Actions**: Runs linting and builds on every pull request to `main`.
- **Release Automation**: (Planned) Automatically publishes to NPM when a new release is created on GitHub.
