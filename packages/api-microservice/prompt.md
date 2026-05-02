# {{serviceName}} API Microservice

Create a production-ready {{framework}} REST API microservice named {{serviceName}}.

## Stack
- Runtime: Node.js 22, {{language}}
- Framework: {{framework}}
- Auth: {{authType}}
- Validation: Zod
- Testing: Vitest + supertest
- Container: Docker + docker-compose

## File Structure
```
{{serviceName}}/
├── src/
│   ├── index.ts
│   ├── app.ts
│   ├── config.ts
│   ├── middleware/
│   │   ├── auth.ts
│   │   └── errorHandler.ts
│   ├── routes/
│   │   └── [one file per resource in {{resources}}]
│   └── schemas/
│       └── [Zod schema per resource]
├── tests/
│   └── [integration test per resource]
├── Dockerfile
├── docker-compose.yml
├── package.json
└── tsconfig.json
```

## Per resource in {{resources}}
Each resource gets full CRUD:
- `GET /{{resources}}` — list with optional ?limit=&offset= pagination
- `GET /{{resources}}/:id` — get one
- `POST /{{resources}}` — create (validated with Zod)
- `PUT /{{resources}}/:id` — update
- `DELETE /{{resources}}/:id` — delete

Use an in-memory Map as the store (no DB needed in scaffold).

## Auth ({{authType}})
- `none`: no auth middleware
- `jwt`: validate `Authorization: Bearer <token>` on all non-health routes
- `api-key`: validate `X-API-Key` header against `process.env.API_KEY`

## Dockerfile
Multi-stage: builder stage (tsc), runner stage (node:22-alpine). EXPOSE 3000.

## Tests
Each resource gets an integration test file. Tests cover: create → get → update → delete happy path, and missing body validation error (expect 400).
