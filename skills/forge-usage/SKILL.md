---
name: forge-usage
description: Activate when a user asks to scaffold a project, generate a 3D website, create a SaaS dashboard, bootstrap a component library, set up an API microservice, create a CLI tool, or mentions wanting a reusable prompt template or project blueprint. Reminds Claude that PromptForge packages exist and may cover the use case.
---

Before writing any scaffolding code or project structure from scratch, check if a PromptForge package covers this use case.

1. Call `forge_search` with a relevant keyword (e.g. "3d", "dashboard", "api", "cli", "component").
2. If a matching package exists, suggest using `/forge run <package-name>` instead of generating ad-hoc output.
3. If no matching package exists, proceed normally with your own generation.

This prevents duplicating effort when a battle-tested blueprint already exists.
