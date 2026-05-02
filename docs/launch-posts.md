# Launch Post Copy

## Reddit — r/ClaudeAI (post this tonight)

**Title:**
I built a prompt package registry for Claude Code — one command scaffolds a full Three.js site, SaaS dashboard, or REST API

**Body:**
Hey r/ClaudeAI,

I got frustrated writing the same scaffolding prompts over and over, so I built **PromptForge** — a prompt package registry for Claude Code.

The idea: instead of writing a prompt from scratch every time, you install a versioned, schema-validated "package" and run it with params.

```
/forge run threejs-immersive-site pages='["Hero","Work","Contact"]' theme=cyberpunk
```

Claude builds the whole thing — Three.js scene graph, GPU-instanced particles (50k), GSAP scroll animations, GLSL shaders, Vite config, TypeScript types. From one command.

**5 packages included out of the box:**
- `threejs-immersive-site` — immersive 3D portfolio/site
- `saas-dashboard` — React SaaS admin with Recharts + shadcn
- `api-microservice` — Fastify REST API with Docker + tests
- `react-component-library` — Vite lib mode + Storybook 8
- `cli-tool` — Node.js CLI with commander + chalk

**Install:**
```
/plugin marketplace add Jumpinjaws/promptforge
/plugin install promptforge@promptforge
```

Or one-liner:
```bash
git clone https://github.com/Jumpinjaws/promptforge && cd promptforge && bash scripts/install-local.sh
```

It's open source, MIT, and contributions (new packages) are very welcome.

GitHub: https://github.com/Jumpinjaws/promptforge

Would love feedback on what packages you'd want to see next!

---

## Twitter/X thread (post tonight, tag @AnthropicAI)

**Tweet 1:**
Just shipped PromptForge — a prompt package registry for @ClaudeAI Code 🔥

One command scaffolds an entire project architecture:

`/forge run threejs-immersive-site pages='["Hero","Work"]' theme=cyberpunk`

Claude builds the full Three.js site — GPU particles, GSAP scroll, GLSL shaders.

🔗 github.com/Jumpinjaws/promptforge

**Tweet 2:**
5 packages ship out of the box:

🌐 threejs-immersive-site — GPU particles + GLSL shaders
📊 saas-dashboard — React + Recharts + shadcn
⚡ api-microservice — Fastify + Docker + Vitest
🎨 react-component-library — Storybook 8
🖥️ cli-tool — commander + chalk

Each is schema-validated with JSON Schema draft-07.

**Tweet 3:**
Install it as a native Claude Code plugin in 2 commands:

```
/plugin marketplace add Jumpinjaws/promptforge
/plugin install promptforge@promptforge
```

Then: /forge list → /forge run

Open source, MIT, PRs welcome 🙌

#ClaudeCode #MCP #DevTools #AI #OpenSource @AnthropicAI

---

## Hacker News — Show HN (post tomorrow morning 9am EST for max visibility)

**Title:**
Show HN: PromptForge – A prompt package registry for Claude Code

**Body:**
I built PromptForge because I kept writing the same complex scaffolding prompts from scratch. The idea: treat prompts like npm packages — versioned, schema-validated, parameterized blueprints that Claude executes.

Each "package" is a directory with:
- prompt.md — template with {{param}} slots
- schema.json — JSON Schema draft-07 for validation
- constraints.md — rules Claude must follow
- meta.json — metadata

When you run `/forge run threejs-immersive-site pages='["Hero","Work"]' theme=cyberpunk`, the MCP server validates params, fills the template, and hands the rendered prompt + constraints to Claude, which executes immediately.

Ships with 5 packages: Three.js immersive site, React SaaS dashboard, Fastify microservice, React component library, Node.js CLI tool.

Tech: TypeScript, @modelcontextprotocol/sdk, ajv, zod, vitest. 15 unit tests + package render tests in CI.

GitHub: https://github.com/Jumpinjaws/promptforge

---

## awesome-mcp-servers PR description

**Title:** Add PromptForge — prompt package registry for Claude Code

**Body:**
PromptForge is an MCP server + Claude Code plugin that acts as a prompt package registry. Run `/forge run <package> [params]` and Claude scaffolds an entire project from a versioned, schema-validated blueprint.

- 4 MCP tools: forge_list, forge_search, forge_info, forge_run
- 5 bundled packages: Three.js site, SaaS dashboard, REST API, component library, CLI tool
- JSON Schema validation, {{slot}} rendering, default values
- TypeScript, MIT, CI passing

https://github.com/Jumpinjaws/promptforge
