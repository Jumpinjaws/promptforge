## Rules for api-microservice execution

- Use {{framework}}'s native patterns — no Express patterns in Fastify code
- All request bodies must be validated with Zod before handler logic
- In-memory Map store only — do not install or configure any database
- Dockerfile must be multi-stage (builder + runner)
- Create the project in a folder named {{serviceName}}
- All route files must export a router/plugin, not inline routes on app
