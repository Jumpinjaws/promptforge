# PromptForge

> Reusable generative prompt packages for Claude Code — scaffold entire project architectures on demand.

Run `/forge run threejs-immersive-site pages='["Hero","Work","Contact"]' theme=cyberpunk` and watch Claude build a complete Three.js site with GPU particles, GSAP scroll, and shader transitions. In one command.

---

## Quick Start

### Claude Code Plugin (Recommended)

Install PromptForge as a native Claude Code plugin — adds the `/forge` command, a smart agent, an auto-activating skill, and the MCP server automatically:

```
# Add the PromptForge marketplace
/plugin marketplace add your-username/promptforge

# Install the plugin
/plugin install promptforge@promptforge
```

Restart Claude Code, enable the **promptforge** plugin in Settings → Plugins, then:

```
/forge list
```

### One-Line Local Install

```bash
git clone https://github.com/your-username/promptforge
cd promptforge
bash scripts/install-local.sh
```

Restart Claude Code and enable the **promptforge** plugin in Settings → Plugins.

### MCP Server Only

Add PromptForge as a standalone MCP server (no plugin layer):

```bash
claude mcp add promptforge -- node /path/to/promptforge/mcp-server/dist/index.js
```

---

## Usage

```
/forge list                                               # browse all packages
/forge search 3d                                          # search by keyword
/forge info threejs-immersive-site                        # see parameter schema
/forge run threejs-immersive-site pages='["Hero","About","Work"]' theme=cyberpunk
/forge run saas-dashboard appName="Acme" features='["Overview","Users","Billing"]'
/forge run api-microservice serviceName=user-service authType=jwt
/forge run react-component-library libraryName=spark-ui
/forge run cli-tool cliName=deplo commands='["init","deploy","status"]'
```

---

## Packages

| Package | What it scaffolds |
|---|---|
| `threejs-immersive-site` | Full Three.js site — GSAP scroll, GPU-instanced particles, GLSL shader transitions, Vite |
| `saas-dashboard` | React SaaS dashboard — sidebar, Recharts, auth layout, Zustand, dark mode |
| `api-microservice` | Fastify/Express REST API — Zod validation, JWT/API-key auth, Docker, tests |
| `react-component-library` | Vite lib mode — Storybook 8, Vitest, npm publish config |
| `cli-tool` | Node.js CLI — commander v12, chalk, conf, auto-update notifier |

---

## How It Works

Each package is a directory in `packages/` containing:

- `prompt.md` — generative prompt template with `{{param}}` slots
- `constraints.md` — rules Claude must follow when executing the prompt
- `schema.json` — JSON Schema draft-07 for parameter validation
- `meta.json` — package metadata (name, version, tags, author)

When you run `/forge run <package> key=value ...`:
1. The MCP server validates your params against the JSON Schema
2. Fills all `{{param}}` slots in the prompt and constraints templates
3. Returns the rendered prompt + constraints to Claude
4. Claude reads the constraints first, then executes the prompt immediately

---

## Contributing

Add your own packages — copy `packages/_template/`, fill in the 5 files, run `bash scripts/test-packages.sh`, open a PR.

See [CONTRIBUTING.md](./CONTRIBUTING.md) for full guidelines.

---

## License

MIT
