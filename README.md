<div align="center">

# PromptForge

**Reusable generative prompt packages for Claude Code.**  
One command. Entire project architectures — scaffolded instantly.

[![CI](https://github.com/Jumpinjaws/promptforge/actions/workflows/ci.yml/badge.svg)](https://github.com/Jumpinjaws/promptforge/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D22-brightgreen)](package.json)
[![MCP](https://img.shields.io/badge/MCP-1.29.0-purple)](mcp-server/package.json)
[![Claude Code](https://img.shields.io/badge/Claude%20Code-Plugin-orange)](https://claude.ai/code)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

</div>

---

<div align="center">
  <img src="demo.svg" alt="PromptForge demo" width="720"/>
</div>

---

## What is PromptForge?

PromptForge is a **prompt package registry** for Claude Code. Each package is a versioned, schema-validated blueprint — a `prompt.md` template with typed `{{params}}` — that Claude executes to scaffold an entire project.

```
/forge run threejs-immersive-site pages='["Hero","Work","Contact"]' theme=cyberpunk
```

Claude builds the whole thing: Three.js scene graph, GPU-instanced particles, GSAP scroll animations, GLSL shaders, Vite config, and TypeScript types. From one command.

---

## Quick Start

### Claude Code Plugin (Recommended)

```
/plugin marketplace add Jumpinjaws/promptforge
/plugin install promptforge@promptforge
```

Restart Claude Code → Settings → Plugins → enable **promptforge**.

```
/forge list
```

### One-Line Install

```bash
git clone https://github.com/Jumpinjaws/promptforge
cd promptforge
bash scripts/install-local.sh
```

Restart Claude Code → enable **promptforge** plugin → `/forge list`.

### MCP Server Only

```bash
claude mcp add promptforge -- node /path/to/promptforge/mcp-server/dist/index.js
```

---

## Packages

| Package | What Claude builds |
|---|---|
| `threejs-immersive-site` | Full Three.js site — GSAP scroll, GPU-instanced particles, GLSL shader transitions, Vite + TypeScript |
| `saas-dashboard` | React SaaS dashboard — sidebar, Recharts charts, auth layout, Zustand, dark mode |
| `api-microservice` | Fastify/Express REST API — Zod validation, JWT/API-key auth, Docker, Vitest integration tests |
| `react-component-library` | Vite lib mode — Storybook 8, Vitest + Testing Library, full npm publish config |
| `cli-tool` | Node.js CLI — commander v12, chalk output, conf config, auto-update notifier |

---

## Usage

```bash
/forge list                          # browse all packages
/forge search 3d                     # search by keyword
/forge info threejs-immersive-site   # see full parameter schema

# Scaffold a Three.js immersive site
/forge run threejs-immersive-site pages='["Hero","About","Work","Contact"]' theme=cyberpunk

# Scaffold a SaaS dashboard
/forge run saas-dashboard appName="Acme" features='["Overview","Users","Billing","Settings"]'

# Scaffold a REST API
/forge run api-microservice serviceName=user-service authType=jwt

# Scaffold a React component library
/forge run react-component-library libraryName=spark-ui

# Scaffold a CLI tool
/forge run cli-tool cliName=deplo commands='["init","deploy","status","logs"]'
```

---

## How It Works

```
/forge run <package> key=value ...
        │
        ▼
  MCP Server validates params
  against schema.json (JSON Schema draft-07)
        │
        ▼
  Fills {{param}} slots in
  prompt.md + constraints.md
        │
        ▼
  Returns rendered prompt + constraints to Claude
        │
        ▼
  Claude reads constraints first,
  then executes the prompt immediately
```

Each package is a directory in `packages/` with 4 files:

| File | Purpose |
|---|---|
| `prompt.md` | Generative template with `{{param}}` slots |
| `constraints.md` | Rules Claude must follow during execution |
| `schema.json` | JSON Schema draft-07 — validates + defaults params |
| `meta.json` | Name, version, description, tags, author |

---

## Add Your Own Package

```bash
cp -r packages/_template packages/my-package
# fill in meta.json, schema.json, prompt.md, constraints.md, examples/
bash scripts/test-packages.sh   # must pass before PR
```

See [CONTRIBUTING.md](./CONTRIBUTING.md) for full guidelines.

---

## Tech Stack

- **MCP Server** — TypeScript, `@modelcontextprotocol/sdk@1.29.0`, stdio transport
- **Validation** — `ajv@8` (JSON Schema), `zod@4` (MCP tool inputs)
- **Tests** — Vitest, 15 unit tests + 5 package render tests
- **Plugin** — Claude Code native: slash command, agent, skill, SessionStart hook

---

<div align="center">

**[⭐ Star on GitHub](https://github.com/Jumpinjaws/promptforge)** · **[Open an Issue](https://github.com/Jumpinjaws/promptforge/issues)** · **[Submit a Package](CONTRIBUTING.md)**

MIT License · Built for [Claude Code](https://claude.ai/code)

</div>
