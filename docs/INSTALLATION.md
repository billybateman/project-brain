# Installation guide

Requires Node.js 20 or newer and npm. Git integration requires a Git repository. Install in the repository to be analyzed:

```sh
npm install -D @billybateman/project-brain@beta
npx --no-install project-brain init
npx --no-install project-brain doctor
```

The npm package is scoped; the executable is not. Never substitute the unrelated unscoped package. A local installation keeps the executable available to hooks. Use `--skip-hooks` or `--skip-instructions` to opt out. For interactive setup use `init -i`.

Keep generated `.project-brain/` and local `brain.config.json` private unless reviewed. Back up explicitly recorded memory before upgrades; use `rebuild` rather than deleting the brain directory. SQLite is optional; see the [README](../README.md).

Next: [usage](USAGE.md), [command reference](API_REFERENCE.md), [synchronization](SYNCHRONIZATION.md).
