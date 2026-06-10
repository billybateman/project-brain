# 🧠 Project Brain: The Persistent Memory for AI Coding Agents

**If you are using AI to code any part of your project, Project Brain is the most important tool you will install today.**

Modern AI coding agents (Claude Code, Cursor, Cline, Roo Code, Aider, Windsurf) are incredibly powerful, but they suffer from a fatal flaw: **They have no long-term memory of your repository's architecture.**

Every time you prompt an AI, it often starts from a blank slate. It rescans your files, re-reads your code, and frequently "hallucinates" or guesses where files are located. This leads to:
- 💸 **Millions of wasted tokens** being sent back and forth.
- 🕒 **Hitting rate limits** hourly instead of daily.
- 📉 **Lower accuracy** as the AI loses context of deep architectural relationships.

**Project Brain solves this by creating a persistent, living knowledge graph of your entire repository.** It ensures your AI agent knows exactly what it's looking at, reducing token waste by up to 80% and increasing code generation accuracy by 10x.

---

## 🚀 Quick Start (The Magic Command)

Transform your repository into an intelligent system in under 60 seconds:

```bash
npx project-brain init -i
```

The `-i` (Interactive) flag will guide you through detecting your framework, setting up your intelligence directory (`.project-brain/`), and installing automatic update hooks.

---

## 🔥 Why Project Brain is Essential

### 🌍 Automatic Architectural Mapping
Project Brain doesn't just list files. It uses AST-based scanning to map:
- **Routes:** Next.js App Router, React Router, Express, FastAPI, Laravel, and more.
- **APIs:** Endpoints, Controllers, and their relationships.
- **Databases:** Prisma models, SQL tables, and Drizzle schemas.
- **Services:** Business logic layers and their internal dependencies.

### 🤖 Instant AI Context (Zero Guesswork)
When you ask an AI to "Add MFA to registration," Project Brain identifies the *exact* files, APIs, and tables involved. No more sending 50 files just to be safe.

### 🕰️ Git Intelligence
Project Brain links your Git history directly to your features. It tells the AI not just *what* the code is, but *why* it was changed in the last 10 commits.

### 🔌 Model Context Protocol (MCP) Support
Project Brain comes with a built-in MCP server. Connect it to Claude Desktop or Cursor to give your AI agent "Senior Engineer" level awareness of your codebase.

---

## 🛠 Command Reference

### `project-brain init`
The entry point. Sets up the intelligence layer and installs Git hooks.
```bash
npx project-brain init -i
```

### `project-brain scan`
Performs a deep architectural audit. Maps every relationship in your repo.
```bash
project-brain scan --sqlite
```

### `project-brain context "<query>"`
Generates a targeted context package for a specific task.
```bash
project-brain context "Fix the checkout flow"
```

### `project-brain watch`
Runs in the background. As you code, your Knowledge Graph updates in real-time.
```bash
project-brain watch
```

### `project-brain explain`
The AI-powered architecture manual.
```bash
project-brain explain "Authentication"
```

### `project-brain lint`
Architectural hygiene. Detects circular dependencies and orphaned APIs before they become bugs.
```bash
project-brain lint
```

---

## 📂 Project Structure

- **`.project-brain/`**: Your repository's "brain." Contains the Knowledge Graph, snapshots, and history.
- **`CLAUDE.md` / `.clinerules`**: Auto-generated instruction files that tell agents how to use Project Brain.
- **`brain.config.json`**: Your custom configuration for scanners and ignore patterns.

---

## 👨‍💻 Built by Frustrated Developers

Project Brain was born out of frustration with spending hundreds of dollars a month on AI tokens just to have the AI repeatedly send the same unneeded file context. We fixed the bottleneck so you can focus on building.

---

## 📜 License

MIT © 2026 Project Brain.
