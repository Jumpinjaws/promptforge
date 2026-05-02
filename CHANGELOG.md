# Changelog

## [0.1.0] - 2026-05-02

### Added
- MCP server with 4 tools: `forge_list`, `forge_search`, `forge_info`, `forge_run`
- Claude Code plugin: `/forge` slash command, `forge-assistant` agent, `forge-usage` skill, SessionStart hook
- 5 bundled packages:
  - `threejs-immersive-site` — Three.js + GSAP + GPU particles + GLSL shaders
  - `saas-dashboard` — React + Recharts + Zustand + shadcn
  - `api-microservice` — Fastify/Express + Zod + Docker + Vitest
  - `react-component-library` — Vite lib mode + Storybook 8
  - `cli-tool` — commander v12 + chalk + conf + update-notifier
- JSON Schema draft-07 param validation via `ajv`
- `{{slot}}` template rendering with default value support
- Marketplace support: `/plugin install promptforge@promptforge`
- 15 unit tests, 5/5 package render tests
- GitHub Actions CI
