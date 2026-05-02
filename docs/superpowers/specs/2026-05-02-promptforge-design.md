# PromptForge — Design Spec
**Date:** 2026-05-02
**Status:** Approved
**Scope:** MVP — Option B (MCP Server + Claude Code Plugin + bundled starter packages)

---

## 1. Overview

PromptForge is an open-source Claude Code plugin and MCP server that acts as a typed prompt package registry. Developers install, search, and execute parameterized generative blueprints ("packages") via a `/forge` slash command. Each package is a versioned, schema-validated prompt template that scaffolds entire project architectures on demand.

**Goal:** Ship the smallest thing that produces a remarkable demo. One `git clone`, one `npm install`, instantly run `/forge run threejs-immersive-site` and watch Claude scaffold a complete Three.js site with particles, shaders, and scroll animations.

---

## 2. Repository Structure

```
promptforge/                          ← project root (folder name is exact)
├── .claude-plugin/
│   └── plugin.json                   ← Claude Code plugin manifest (MUST be here)
├── .mcp.json                         ← MCP server auto-start config
│
├── commands/
│   └── forge.md                      ← /forge slash command
│
├── agents/
│   └── forge-assistant.md            ← Auto-selected agent for forge workflows
│
├── skills/
│   └── forge-usage/
│       └── SKILL.md                  ← Auto-activates for scaffolding contexts
│
├── hooks/
│   ├── hooks.json                    ← SessionStart hook config (JSON)
│   └── scripts/
│       └── session-start.sh          ← Outputs compact context line
│
├── mcp-server/
│   ├── src/
│   │   ├── index.ts                  ← Server entry point, tool registration
│   │   ├── tools/
│   │   │   ├── run.ts                ← forge_run tool
│   │   │   ├── list.ts               ← forge_list tool
│   │   │   ├── search.ts             ← forge_search tool
│   │   │   └── info.ts               ← forge_info tool
│   │   ├── engine/
│   │   │   ├── resolver.ts           ← Finds package directory by name
│   │   │   ├── renderer.ts           ← Fills {{param}} slots, returns structured result
│   │   │   └── validator.ts          ← Validates params against JSON Schema (zod)
│   │   └── registry/
│   │       └── loader.ts             ← Scans PROMPTFORGE_PACKAGES_DIR at startup
│   ├── tsconfig.json
│   └── package.json
│
├── packages/
│   ├── _template/                    ← Canonical blank package for contributors
│   │   ├── prompt.md
│   │   ├── constraints.md
│   │   ├── schema.json
│   │   ├── meta.json
│   │   └── examples/
│   │       └── default/
│   │           ├── params.json
│   │           └── output-preview.md
│   ├── threejs-immersive-site/
│   ├── saas-dashboard/
│   ├── api-microservice/
│   ├── react-component-library/
│   └── cli-tool/
│
├── scripts/
│   ├── build.sh                      ← npm run build wrapper
│   ├── install-local.sh              ← Builds + symlinks plugin for local testing
│   └── test-packages.sh              ← Renders each package's example params and diffs output
│
├── package.json                      ← npm workspace root with prepare script
├── CONTRIBUTING.md
└── README.md
```

**Critical rules:**
- `plugin.json` lives at `.claude-plugin/plugin.json` — not at root
- `commands/`, `agents/`, `skills/`, `hooks/` are at project root — never nested inside `.claude-plugin/`
- All intra-plugin paths use `${CLAUDE_PLUGIN_ROOT}` — never hardcoded absolutes

---

## 3. MCP Server

### Runtime
- **Language:** TypeScript targeting ES2022, ESNext modules
- **SDK:** `@modelcontextprotocol/sdk@1.29.0`
- **MCP input validation:** `zod@4.4.2` (validates tool call inputs at transport layer)
- **Package param validation:** `ajv@8` (validates user params against `schema.json` JSON Schema draft-07 files)
- **Transport:** stdio (Claude Code spawns as child process)
- **Node requirement:** ≥20.0.0

### Environment
```
PROMPTFORGE_PACKAGES_DIR = ${CLAUDE_PLUGIN_ROOT}/packages
```
The server reads this at startup. Never hardcodes a path.

### Tools

All four tools are function-based with Zod-validated inputs. When bundled in the plugin, Claude Code sees them prefixed as:
`mcp__plugin_promptforge_promptforge__<tool_name>`

| Tool | Input | Output |
|---|---|---|
| `forge_list` | `{}` | `{ packages: PackageMeta[] }` |
| `forge_search` | `{ query: string }` | `{ packages: PackageMeta[] }` |
| `forge_info` | `{ name: string }` | `{ meta: PackageMeta, schema: JSONSchema }` |
| `forge_run` | `{ name: string, params: Record<string,unknown> }` | `{ prompt: string, constraints: string, packageName: string, params: Record<string,unknown> }` or `{ error: string, ... }` |

### Engine Pipeline (forge_run)

```
forge_run({ name, params })
  → resolver.ts   : find packages/<name>/ directory
  → validator.ts  : validate params against schema.json (JSON Schema draft-07 via zod)
  → renderer.ts   : replace {{param}} slots in prompt.md and constraints.md
  → return { prompt, constraints, packageName, params }
```

### Error Handling

| Failure | Return value |
|---|---|
| Package not found | `{ error: "Package 'x' not found", available: string[] }` |
| Missing required param | `{ error: "Missing required params", missing: string[] }` |
| Malformed schema.json | Package skipped at load time; warning to stderr |
| Unfilled `{{slot}}` | `{ prompt: "...", warnings: ["Unfilled slot: {{slot}}"] }` |
| MCP server not built | Claude Code shows "MCP server failed to start" — README install step covers this |

### package.json (mcp-server)

```json
{
  "name": "promptforge-mcp-server",
  "version": "0.1.0",
  "type": "module",
  "main": "dist/index.js",
  "scripts": {
    "build": "tsc",
    "dev": "tsc --watch"
  },
  "engines": { "node": ">=20.0.0" }
}
```

### Root package.json

```json
{
  "name": "promptforge",
  "version": "0.1.0",
  "private": true,
  "workspaces": ["mcp-server"],
  "scripts": {
    "build": "npm run build --workspace=mcp-server",
    "prepare": "npm run build"
  }
}
```

`workspaces` is required for `--workspace=mcp-server` to resolve. `prepare` ensures `dist/` is built automatically on `npm install`.

---

## 4. Package Format

Every prompt package is a directory under `packages/` containing exactly these files:

```
packages/<name>/
├── prompt.md          ← Generative prompt template with {{param}} slots
├── constraints.md     ← Rules Claude must follow when executing the prompt
├── schema.json        ← JSON Schema draft-07 for params
├── meta.json          ← Package metadata
└── examples/
    └── <variant>/
        ├── params.json        ← Sample input
        └── output-preview.md  ← Expected rendered output
```

### schema.json (JSON Schema draft-07)

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "required": ["pages", "theme"],
  "properties": {
    "pages": {
      "type": "array",
      "items": { "type": "string" },
      "description": "List of page/section names"
    },
    "theme": {
      "type": "string",
      "enum": ["dark", "light", "cyberpunk", "minimal"],
      "default": "dark",
      "description": "Visual theme"
    },
    "colorScheme": {
      "type": "string",
      "default": "#6366f1",
      "description": "Primary accent color (hex)"
    }
  }
}
```

### meta.json

```json
{
  "name": "threejs-immersive-site",
  "version": "1.0.0",
  "description": "Scaffold a full Three.js immersive website with GSAP scroll animations, GPU-instanced particle systems, and shader-based section transitions",
  "tags": ["three.js", "3d", "webgl", "animation", "vite"],
  "author": "promptforge-team"
}
```

### Dependency composition
Deferred to v2. `meta.json` may include a `dependencies` field but the renderer ignores it in MVP.

---

## 5. Bundled Starter Packages

| Package | Description | Required params |
|---|---|---|
| `threejs-immersive-site` | Three.js site with GSAP scroll, particles, shader transitions | `pages`, `theme` |
| `saas-dashboard` | React SaaS dashboard with sidebar, charts, auth layout | `appName`, `features`, `uiLibrary` |
| `api-microservice` | Express/Fastify REST API with auth, validation, Docker | `serviceName`, `language`, `authType` |
| `react-component-library` | Vite component lib with Storybook, tests, npm publish config | `libraryName`, `styling`, `framework` |
| `cli-tool` | Node.js CLI with commander, config file, auto-update check | `cliName`, `commands`, `language` |

---

## 6. Claude Code Plugin Layer

### `.claude-plugin/plugin.json`

```json
{
  "name": "promptforge",
  "version": "0.1.0",
  "description": "Reusable generative prompt packages for Claude Code",
  "author": { "name": "promptforge-team" },
  "repository": "https://github.com/your-org/promptforge",
  "license": "MIT",
  "keywords": ["prompts", "scaffolding", "mcp", "generative", "templates"]
}
```

### `.mcp.json`

```json
{
  "promptforge": {
    "command": "node",
    "args": ["${CLAUDE_PLUGIN_ROOT}/mcp-server/dist/index.js"],
    "env": {
      "PROMPTFORGE_PACKAGES_DIR": "${CLAUDE_PLUGIN_ROOT}/packages"
    }
  }
}
```

### `commands/forge.md`

```markdown
---
name: forge
description: Run, search, list, and inspect PromptForge prompt packages
allowed-tools:
  - mcp__plugin_promptforge_promptforge__forge_list
  - mcp__plugin_promptforge_promptforge__forge_search
  - mcp__plugin_promptforge_promptforge__forge_info
  - mcp__plugin_promptforge_promptforge__forge_run
---

Route the user's input to the correct tool:
- /forge list → call forge_list, display as formatted table
- /forge search <keyword> → call forge_search with keyword
- /forge info <package> → call forge_info, show schema and description
- /forge run <package> [key=value ...] → call forge_info to get schema,
  validate all required params are supplied (ask user for any missing ones),
  call forge_run, then immediately execute the returned prompt using the
  returned constraints as rules to follow.

If called with no arguments, call forge_list and prompt user to pick a package.
```

### `agents/forge-assistant.md`

```markdown
---
description: Helps users discover, run, and compose PromptForge prompt packages.
  Activate when a user mentions scaffolding a project, running a forge package,
  asking what packages are available, or encountering a param validation error.
---

You are an expert at the PromptForge package system. Help users find the right
package, supply correct params, and execute packages faithfully.

Workflow:
1. Use forge_list or forge_search to find the right package
2. Use forge_info to show the schema before asking for params
3. Guide the user to supply all required params in key=value format
4. After forge_run, execute the returned prompt faithfully and follow all constraints
```

### `skills/forge-usage/SKILL.md`

```markdown
---
name: forge-usage
description: Activate when a user asks to scaffold a project, generate a 3D website,
  create a SaaS dashboard, bootstrap a component library, or mentions wanting a
  reusable prompt template. Reminds Claude that PromptForge packages exist.
---

Before writing any scaffolding code from scratch, check if a PromptForge package
covers this use case. Run forge_list or forge_search first. If a matching package
exists, use /forge run instead of generating ad-hoc output.
```

### `hooks/hooks.json`

```json
{
  "description": "PromptForge session context injection",
  "hooks": {
    "SessionStart": [
      {
        "matcher": "*",
        "hooks": [
          {
            "type": "command",
            "command": "bash ${CLAUDE_PLUGIN_ROOT}/hooks/scripts/session-start.sh",
            "timeout": 10
          }
        ]
      }
    ]
  }
}
```

### `hooks/scripts/session-start.sh`

Counts packages (excludes `_template`), outputs one line to stdout:
```
PromptForge ready — X packages available. Use /forge list to browse or /forge run <name> [params] to execute.
```

---

## 7. Testing Strategy

- **Unit tests** (`mcp-server/src/__tests__/`): `resolver`, `validator`, `renderer` tested in isolation with `vitest`. No MCP transport needed.
- **Package tests**: Each package ships `examples/<variant>/params.json` + `output-preview.md`. `scripts/test-packages.sh` renders each and diffs output.
- **Manual smoke test**: `scripts/install-local.sh` builds and symlinks the plugin so `/forge list` works in a real Claude Code session.

---

## 8. What Is Explicitly Out of Scope (MVP)

- CLI tool (`forge publish`, `forge install`)
- Remote registry / community package hosting
- Package dependency composition
- Package versioning / semver resolution
- Auth or package signing
- Web UI

These are v2+ features. The MVP ships one repo, one `npm install`, five packages, and a working `/forge` command.

---

## 9. Key Constraints & Decisions

| Decision | Rationale |
|---|---|
| Tool names use underscores (`forge_run`) | MCP tool names cannot contain colons |
| JSON Schema draft-07 for params | Standard format; zod parses it; contributors recognize it immediately |
| `PROMPTFORGE_PACKAGES_DIR` env var | Full portability — no hardcoded paths anywhere |
| `ajv` for schema.json, `zod` for MCP inputs | zod is code-first and can't read JSON Schema files; ajv is the standard JSON Schema validator |
| `prepare` script auto-builds | Fresh clone + `npm install` = working plugin, no manual build step |
| SessionStart hook outputs one line | Avoids burning tokens on sessions that never use PromptForge |
| No dependency composition in MVP | YAGNI — add once base system is proven |
| Ruflo-style function-based tools | Consistent with ecosystem; easier to test than class-based |
