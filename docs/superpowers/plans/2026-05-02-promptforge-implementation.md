# PromptForge Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Claude Code plugin + MCP server that lets developers run parameterized generative prompt packages via `/forge run <package>` — scaffolding entire project architectures on demand.

**Architecture:** TypeScript MCP server (stdio transport) with four tools (forge_list, forge_search, forge_info, forge_run). Packages are directories with prompt.md, constraints.md, schema.json, meta.json. A Claude Code plugin wraps it with a slash command, agent, skill, and SessionStart hook.

**Tech Stack:** Node.js 22, TypeScript (ES2022/NodeNext), `@modelcontextprotocol/sdk@1.29.0`, `zod@4.4.2`, `ajv@8`, `vitest@^3`, Claude Code plugin system.

---

## File Map

```
promptforge/
├── .claude-plugin/plugin.json          CREATE — plugin manifest
├── .mcp.json                           CREATE — MCP server config
├── commands/forge.md                   CREATE — /forge slash command
├── agents/forge-assistant.md           CREATE — forge discovery agent
├── skills/forge-usage/SKILL.md         CREATE — auto-activating skill
├── hooks/hooks.json                    CREATE — SessionStart hook config
├── hooks/scripts/session-start.sh      CREATE — package count script
├── mcp-server/package.json             CREATE — workspace package
├── mcp-server/tsconfig.json            CREATE — TS config
├── mcp-server/vitest.config.ts         CREATE — test config
├── mcp-server/src/index.ts             CREATE — server entry, wires all tools
├── mcp-server/src/registry/loader.ts   CREATE — scans packages dir, loads meta.json
├── mcp-server/src/engine/resolver.ts   CREATE — finds package record by name
├── mcp-server/src/engine/validator.ts  CREATE — ajv validation of params vs schema.json
├── mcp-server/src/engine/renderer.ts   CREATE — fills {{slot}} in prompt.md + constraints.md
├── mcp-server/src/tools/list.ts        CREATE — forge_list tool registration
├── mcp-server/src/tools/search.ts      CREATE — forge_search tool registration
├── mcp-server/src/tools/info.ts        CREATE — forge_info tool registration
├── mcp-server/src/tools/run.ts         CREATE — forge_run tool registration
├── mcp-server/src/__tests__/loader.test.ts    CREATE
├── mcp-server/src/__tests__/resolver.test.ts  CREATE
├── mcp-server/src/__tests__/validator.test.ts CREATE
├── mcp-server/src/__tests__/renderer.test.ts  CREATE
├── packages/_template/...              CREATE — contributor template
├── packages/threejs-immersive-site/... CREATE
├── packages/saas-dashboard/...         CREATE
├── packages/api-microservice/...       CREATE
├── packages/react-component-library/...CREATE
├── packages/cli-tool/...               CREATE
├── scripts/build.sh                    CREATE
├── scripts/install-local.sh            CREATE
├── scripts/test-packages.sh            CREATE
├── package.json                        CREATE — npm workspace root
├── README.md                           CREATE
└── CONTRIBUTING.md                     CREATE
```

---

## Task 1: Root Scaffolding & MCP Server Package Setup

**Files:**
- Create: `promptforge/package.json`
- Create: `promptforge/mcp-server/package.json`
- Create: `promptforge/mcp-server/tsconfig.json`
- Create: `promptforge/mcp-server/vitest.config.ts`

- [ ] **Step 1: Create root package.json**

```json
{
  "name": "promptforge",
  "version": "0.1.0",
  "private": true,
  "workspaces": ["mcp-server"],
  "scripts": {
    "build": "npm run build --workspace=mcp-server",
    "test": "npm run test --workspace=mcp-server",
    "prepare": "npm run build"
  },
  "engines": {
    "node": ">=20.0.0"
  }
}
```

Save to: `promptforge/package.json`

- [ ] **Step 2: Create mcp-server/package.json**

```json
{
  "name": "promptforge-mcp-server",
  "version": "0.1.0",
  "type": "module",
  "main": "dist/index.js",
  "scripts": {
    "build": "tsc",
    "dev": "tsc --watch",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "@modelcontextprotocol/sdk": "1.29.0",
    "ajv": "^8.17.1",
    "zod": "4.4.2"
  },
  "devDependencies": {
    "@types/node": "^22.0.0",
    "typescript": "^5.7.0",
    "vitest": "^3.0.0"
  },
  "engines": {
    "node": ">=20.0.0"
  }
}
```

Save to: `promptforge/mcp-server/package.json`

- [ ] **Step 3: Create mcp-server/tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "outDir": "dist",
    "rootDir": "src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  },
  "include": ["src/**/*.ts"],
  "exclude": ["node_modules", "dist"]
}
```

Save to: `promptforge/mcp-server/tsconfig.json`

- [ ] **Step 4: Create mcp-server/vitest.config.ts**

```typescript
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
  },
});
```

Save to: `promptforge/mcp-server/vitest.config.ts`

- [ ] **Step 5: Install dependencies**

```bash
cd /mnt/c/git_boom/promptforge && npm install
```

Expected: Creates `node_modules/`, `mcp-server/node_modules/`, no errors.

---

## Task 2: Registry Loader

**Files:**
- Create: `mcp-server/src/registry/loader.ts`
- Create: `mcp-server/src/__tests__/loader.test.ts`

- [ ] **Step 1: Write the failing test**

```typescript
// mcp-server/src/__tests__/loader.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, mkdir, writeFile, rm } from 'fs/promises';
import { join } from 'path';
import { tmpdir } from 'os';
import { loadRegistry } from '../registry/loader.js';

let tmpDir: string;

beforeEach(async () => {
  tmpDir = await mkdtemp(join(tmpdir(), 'promptforge-test-'));
});

afterEach(async () => {
  await rm(tmpDir, { recursive: true, force: true });
});

async function createPackage(dir: string, name: string, meta: object) {
  const pkgDir = join(dir, name);
  await mkdir(pkgDir, { recursive: true });
  await writeFile(join(pkgDir, 'meta.json'), JSON.stringify(meta));
}

describe('loadRegistry', () => {
  it('loads a valid package', async () => {
    await createPackage(tmpDir, 'my-package', {
      name: 'my-package',
      version: '1.0.0',
      description: 'Test package',
      tags: ['test'],
      author: 'tester',
    });

    const records = await loadRegistry(tmpDir);
    expect(records).toHaveLength(1);
    expect(records[0].meta.name).toBe('my-package');
    expect(records[0].dir).toBe(join(tmpDir, 'my-package'));
  });

  it('skips directories starting with _', async () => {
    await createPackage(tmpDir, '_template', {
      name: '_template',
      version: '1.0.0',
      description: 'Template',
      tags: [],
      author: 'system',
    });
    await createPackage(tmpDir, 'real-package', {
      name: 'real-package',
      version: '1.0.0',
      description: 'Real',
      tags: [],
      author: 'me',
    });

    const records = await loadRegistry(tmpDir);
    expect(records).toHaveLength(1);
    expect(records[0].meta.name).toBe('real-package');
  });

  it('skips packages with malformed meta.json and continues', async () => {
    const badDir = join(tmpDir, 'bad-package');
    await mkdir(badDir, { recursive: true });
    await writeFile(join(badDir, 'meta.json'), 'not json {{{');

    await createPackage(tmpDir, 'good-package', {
      name: 'good-package',
      version: '1.0.0',
      description: 'Good',
      tags: [],
      author: 'me',
    });

    const records = await loadRegistry(tmpDir);
    expect(records).toHaveLength(1);
    expect(records[0].meta.name).toBe('good-package');
  });

  it('returns empty array for empty directory', async () => {
    const records = await loadRegistry(tmpDir);
    expect(records).toHaveLength(0);
  });
});
```

Save to: `mcp-server/src/__tests__/loader.test.ts`

- [ ] **Step 2: Run test to verify it fails**

```bash
cd /mnt/c/git_boom/promptforge && npm test 2>&1 | head -30
```

Expected: FAIL — `Cannot find module '../registry/loader.js'`

- [ ] **Step 3: Implement loader.ts**

```typescript
// mcp-server/src/registry/loader.ts
import { readdir, readFile } from 'fs/promises';
import { join } from 'path';

export interface PackageMeta {
  name: string;
  version: string;
  description: string;
  tags: string[];
  author: string;
}

export interface PackageRecord {
  meta: PackageMeta;
  dir: string;
}

export async function loadRegistry(packagesDir: string): Promise<PackageRecord[]> {
  const entries = await readdir(packagesDir, { withFileTypes: true });
  const records: PackageRecord[] = [];

  for (const entry of entries) {
    if (!entry.isDirectory() || entry.name.startsWith('_')) continue;

    const dir = join(packagesDir, entry.name);
    try {
      const raw = await readFile(join(dir, 'meta.json'), 'utf-8');
      const meta = JSON.parse(raw) as PackageMeta;
      records.push({ meta, dir });
    } catch {
      process.stderr.write(`PromptForge: skipping '${entry.name}' — invalid meta.json\n`);
    }
  }

  return records;
}
```

Save to: `mcp-server/src/registry/loader.ts`

- [ ] **Step 4: Build and run tests**

```bash
cd /mnt/c/git_boom/promptforge && npm run build && npm test
```

Expected: All 4 loader tests PASS.

---

## Task 3: Resolver

**Files:**
- Create: `mcp-server/src/engine/resolver.ts`
- Create: `mcp-server/src/__tests__/resolver.test.ts`

- [ ] **Step 1: Write the failing test**

```typescript
// mcp-server/src/__tests__/resolver.test.ts
import { describe, it, expect } from 'vitest';
import { resolve } from '../engine/resolver.js';
import type { PackageRecord } from '../registry/loader.js';

const registry: PackageRecord[] = [
  { meta: { name: 'pkg-a', version: '1.0.0', description: 'A', tags: [], author: 'me' }, dir: '/fake/pkg-a' },
  { meta: { name: 'pkg-b', version: '2.0.0', description: 'B', tags: [], author: 'me' }, dir: '/fake/pkg-b' },
];

describe('resolve', () => {
  it('returns the matching record by name', () => {
    const result = resolve(registry, 'pkg-a');
    expect(result).toBeDefined();
    expect(result!.meta.name).toBe('pkg-a');
    expect(result!.dir).toBe('/fake/pkg-a');
  });

  it('returns undefined for unknown package name', () => {
    const result = resolve(registry, 'does-not-exist');
    expect(result).toBeUndefined();
  });

  it('is case-sensitive', () => {
    const result = resolve(registry, 'PKG-A');
    expect(result).toBeUndefined();
  });
});
```

Save to: `mcp-server/src/__tests__/resolver.test.ts`

- [ ] **Step 2: Run test to verify it fails**

```bash
cd /mnt/c/git_boom/promptforge && npm test 2>&1 | grep -E "FAIL|Cannot find"
```

Expected: FAIL — `Cannot find module '../engine/resolver.js'`

- [ ] **Step 3: Implement resolver.ts**

```typescript
// mcp-server/src/engine/resolver.ts
import type { PackageRecord } from '../registry/loader.js';

export function resolve(registry: PackageRecord[], name: string): PackageRecord | undefined {
  return registry.find(r => r.meta.name === name);
}
```

Save to: `mcp-server/src/engine/resolver.ts`

- [ ] **Step 4: Build and run tests**

```bash
cd /mnt/c/git_boom/promptforge && npm run build && npm test
```

Expected: All 3 resolver tests PASS, all loader tests still PASS.

---

## Task 4: Validator

**Files:**
- Create: `mcp-server/src/engine/validator.ts`
- Create: `mcp-server/src/__tests__/validator.test.ts`

- [ ] **Step 1: Write the failing test**

```typescript
// mcp-server/src/__tests__/validator.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, writeFile, rm } from 'fs/promises';
import { join } from 'path';
import { tmpdir } from 'os';
import { validateParams } from '../engine/validator.js';

let tmpDir: string;

const schema = {
  $schema: 'http://json-schema.org/draft-07/schema#',
  type: 'object',
  required: ['pages', 'theme'],
  properties: {
    pages: { type: 'array', items: { type: 'string' } },
    theme: { type: 'string', enum: ['dark', 'light', 'cyberpunk'], default: 'dark' },
    colorScheme: { type: 'string', default: '#6366f1' },
  },
};

beforeEach(async () => {
  tmpDir = await mkdtemp(join(tmpdir(), 'promptforge-validator-'));
  await writeFile(join(tmpDir, 'schema.json'), JSON.stringify(schema));
});

afterEach(async () => {
  await rm(tmpDir, { recursive: true, force: true });
});

describe('validateParams', () => {
  it('returns valid:true for correct params', async () => {
    const params = { pages: ['Hero', 'About'], theme: 'dark' };
    const result = await validateParams(tmpDir, params);
    expect(result.valid).toBe(true);
    expect(result.missing).toHaveLength(0);
  });

  it('returns missing fields for absent required params', async () => {
    const params = {};
    const result = await validateParams(tmpDir, params);
    expect(result.valid).toBe(false);
    expect(result.missing).toContain('pages');
    expect(result.missing).toContain('theme');
  });

  it('returns valid:false with errors for wrong types', async () => {
    const params = { pages: 'not-an-array', theme: 'dark' };
    const result = await validateParams(tmpDir, params);
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it('applies default values via ajv useDefaults', async () => {
    const params: Record<string, unknown> = { pages: ['Hero'], theme: 'dark' };
    const result = await validateParams(tmpDir, params);
    expect(result.valid).toBe(true);
    expect(params.colorScheme).toBe('#6366f1');
  });
});
```

Save to: `mcp-server/src/__tests__/validator.test.ts`

- [ ] **Step 2: Run test to verify it fails**

```bash
cd /mnt/c/git_boom/promptforge && npm test 2>&1 | grep -E "FAIL|Cannot find"
```

Expected: FAIL — `Cannot find module '../engine/validator.js'`

- [ ] **Step 3: Implement validator.ts**

```typescript
// mcp-server/src/engine/validator.ts
import Ajv from 'ajv';
import { readFile } from 'fs/promises';
import { join } from 'path';

const ajv = new Ajv({ allErrors: true, useDefaults: true });

export interface ValidationResult {
  valid: boolean;
  missing: string[];
  errors: string[];
}

export async function validateParams(
  packageDir: string,
  params: Record<string, unknown>
): Promise<ValidationResult> {
  const raw = await readFile(join(packageDir, 'schema.json'), 'utf-8');
  const schema = JSON.parse(raw) as object;
  const validate = ajv.compile(schema);
  const valid = validate(params) as boolean;

  if (valid) return { valid: true, missing: [], errors: [] };

  const missing: string[] = [];
  const errors: string[] = [];

  for (const err of validate.errors ?? []) {
    if (err.keyword === 'required') {
      missing.push((err.params as { missingProperty: string }).missingProperty);
    } else {
      errors.push(err.message ?? 'validation error');
    }
  }

  return { valid: false, missing, errors };
}
```

Save to: `mcp-server/src/engine/validator.ts`

- [ ] **Step 4: Build and run tests**

```bash
cd /mnt/c/git_boom/promptforge && npm run build && npm test
```

Expected: All 4 validator tests PASS, all prior tests still PASS.

---

## Task 5: Renderer

**Files:**
- Create: `mcp-server/src/engine/renderer.ts`
- Create: `mcp-server/src/__tests__/renderer.test.ts`

- [ ] **Step 1: Write the failing test**

```typescript
// mcp-server/src/__tests__/renderer.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, writeFile, rm } from 'fs/promises';
import { join } from 'path';
import { tmpdir } from 'os';
import { renderPackage } from '../engine/renderer.js';

let tmpDir: string;

beforeEach(async () => {
  tmpDir = await mkdtemp(join(tmpdir(), 'promptforge-renderer-'));
});

afterEach(async () => {
  await rm(tmpDir, { recursive: true, force: true });
});

describe('renderPackage', () => {
  it('fills {{param}} slots with scalar values', async () => {
    await writeFile(join(tmpDir, 'prompt.md'), 'Build a {{theme}} site named {{name}}.');
    await writeFile(join(tmpDir, 'constraints.md'), 'Use {{theme}} colors only.');
    const result = await renderPackage(tmpDir, { theme: 'dark', name: 'MyApp' });
    expect(result.prompt).toBe('Build a dark site named MyApp.');
    expect(result.constraints).toBe('Use dark colors only.');
    expect(result.warnings).toHaveLength(0);
  });

  it('fills {{param}} slots with array values as comma-joined string', async () => {
    await writeFile(join(tmpDir, 'prompt.md'), 'Pages: {{pages}}.');
    await writeFile(join(tmpDir, 'constraints.md'), '');
    const result = await renderPackage(tmpDir, { pages: ['Hero', 'About', 'Contact'] });
    expect(result.prompt).toBe('Pages: Hero, About, Contact.');
  });

  it('returns warning for unfilled slots and leaves placeholder intact', async () => {
    await writeFile(join(tmpDir, 'prompt.md'), 'Theme: {{theme}}, Color: {{colorScheme}}.');
    await writeFile(join(tmpDir, 'constraints.md'), '');
    const result = await renderPackage(tmpDir, { theme: 'dark' });
    expect(result.prompt).toBe('Theme: dark, Color: {{colorScheme}}.');
    expect(result.warnings).toContain('Unfilled slot: {{colorScheme}}');
  });

  it('handles templates with no slots', async () => {
    await writeFile(join(tmpDir, 'prompt.md'), 'No slots here.');
    await writeFile(join(tmpDir, 'constraints.md'), 'No slots here either.');
    const result = await renderPackage(tmpDir, {});
    expect(result.prompt).toBe('No slots here.');
    expect(result.constraints).toBe('No slots here either.');
    expect(result.warnings).toHaveLength(0);
  });
});
```

Save to: `mcp-server/src/__tests__/renderer.test.ts`

- [ ] **Step 2: Run test to verify it fails**

```bash
cd /mnt/c/git_boom/promptforge && npm test 2>&1 | grep -E "FAIL|Cannot find"
```

Expected: FAIL — `Cannot find module '../engine/renderer.js'`

- [ ] **Step 3: Implement renderer.ts**

```typescript
// mcp-server/src/engine/renderer.ts
import { readFile } from 'fs/promises';
import { join } from 'path';

export interface RenderResult {
  prompt: string;
  constraints: string;
  warnings: string[];
}

function fillSlots(
  template: string,
  params: Record<string, unknown>
): { text: string; warnings: string[] } {
  const warnings: string[] = [];
  const text = template.replace(/\{\{(\w+)\}\}/g, (match, key: string) => {
    if (key in params) {
      const val = params[key];
      return Array.isArray(val) ? (val as unknown[]).map(String).join(', ') : String(val);
    }
    warnings.push(`Unfilled slot: {{${key}}}`);
    return match;
  });
  return { text, warnings };
}

export async function renderPackage(
  packageDir: string,
  params: Record<string, unknown>
): Promise<RenderResult> {
  const [promptTemplate, constraintsTemplate] = await Promise.all([
    readFile(join(packageDir, 'prompt.md'), 'utf-8'),
    readFile(join(packageDir, 'constraints.md'), 'utf-8'),
  ]);

  const { text: prompt, warnings: pw } = fillSlots(promptTemplate, params);
  const { text: constraints, warnings: cw } = fillSlots(constraintsTemplate, params);

  return { prompt, constraints, warnings: [...pw, ...cw] };
}
```

Save to: `mcp-server/src/engine/renderer.ts`

- [ ] **Step 4: Build and run tests**

```bash
cd /mnt/c/git_boom/promptforge && npm run build && npm test
```

Expected: All 4 renderer tests PASS, all prior tests (12 total) still PASS.

---

## Task 6: MCP Tools

**Files:**
- Create: `mcp-server/src/tools/list.ts`
- Create: `mcp-server/src/tools/search.ts`
- Create: `mcp-server/src/tools/info.ts`
- Create: `mcp-server/src/tools/run.ts`

- [ ] **Step 1: Create list.ts**

```typescript
// mcp-server/src/tools/list.ts
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { PackageRecord } from '../registry/loader.js';

export function registerForgeList(server: McpServer, registry: PackageRecord[]): void {
  server.tool(
    'forge_list',
    'List all available PromptForge prompt packages',
    {},
    async () => {
      const packages = registry.map(r => r.meta);
      return {
        content: [{ type: 'text' as const, text: JSON.stringify({ packages }, null, 2) }],
      };
    }
  );
}
```

Save to: `mcp-server/src/tools/list.ts`

- [ ] **Step 2: Create search.ts**

```typescript
// mcp-server/src/tools/search.ts
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { PackageRecord } from '../registry/loader.js';

export function registerForgeSearch(server: McpServer, registry: PackageRecord[]): void {
  server.tool(
    'forge_search',
    'Search PromptForge packages by keyword (searches name, description, tags)',
    { query: z.string().describe('Search keyword') },
    async ({ query }) => {
      const q = query.toLowerCase();
      const packages = registry
        .filter(r =>
          r.meta.name.toLowerCase().includes(q) ||
          r.meta.description.toLowerCase().includes(q) ||
          r.meta.tags.some(t => t.toLowerCase().includes(q))
        )
        .map(r => r.meta);
      return {
        content: [{ type: 'text' as const, text: JSON.stringify({ packages }, null, 2) }],
      };
    }
  );
}
```

Save to: `mcp-server/src/tools/search.ts`

- [ ] **Step 3: Create info.ts**

```typescript
// mcp-server/src/tools/info.ts
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { readFile } from 'fs/promises';
import { join } from 'path';
import type { PackageRecord } from '../registry/loader.js';

export function registerForgeInfo(server: McpServer, registry: PackageRecord[]): void {
  server.tool(
    'forge_info',
    'Get full details and parameter schema for a specific PromptForge package',
    { name: z.string().describe('Package name') },
    async ({ name }) => {
      const record = registry.find(r => r.meta.name === name);
      if (!record) {
        const available = registry.map(r => r.meta.name);
        return {
          content: [{
            type: 'text' as const,
            text: JSON.stringify({ error: `Package '${name}' not found`, available }),
          }],
        };
      }
      const schemaRaw = await readFile(join(record.dir, 'schema.json'), 'utf-8');
      const schema = JSON.parse(schemaRaw) as object;
      return {
        content: [{
          type: 'text' as const,
          text: JSON.stringify({ meta: record.meta, schema }, null, 2),
        }],
      };
    }
  );
}
```

Save to: `mcp-server/src/tools/info.ts`

- [ ] **Step 4: Create run.ts**

```typescript
// mcp-server/src/tools/run.ts
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { PackageRecord } from '../registry/loader.js';
import { validateParams } from '../engine/validator.js';
import { renderPackage } from '../engine/renderer.js';

export function registerForgeRun(server: McpServer, registry: PackageRecord[]): void {
  server.tool(
    'forge_run',
    'Execute a PromptForge package with the given params, returning a rendered prompt and constraints',
    {
      name: z.string().describe('Package name to run'),
      params: z.record(z.unknown()).describe('Package parameters as key-value pairs'),
    },
    async ({ name, params }) => {
      const record = registry.find(r => r.meta.name === name);
      if (!record) {
        const available = registry.map(r => r.meta.name);
        return {
          content: [{
            type: 'text' as const,
            text: JSON.stringify({ error: `Package '${name}' not found`, available }),
          }],
        };
      }

      const validation = await validateParams(record.dir, params);
      if (!validation.valid && validation.missing.length > 0) {
        return {
          content: [{
            type: 'text' as const,
            text: JSON.stringify({ error: 'Missing required params', missing: validation.missing }),
          }],
        };
      }

      const rendered = await renderPackage(record.dir, params);
      const result: Record<string, unknown> = {
        prompt: rendered.prompt,
        constraints: rendered.constraints,
        packageName: name,
        params,
      };
      if (rendered.warnings.length > 0) result.warnings = rendered.warnings;

      return {
        content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }],
      };
    }
  );
}
```

Save to: `mcp-server/src/tools/run.ts`

- [ ] **Step 5: Build to verify no TypeScript errors**

```bash
cd /mnt/c/git_boom/promptforge && npm run build
```

Expected: Clean build — `dist/tools/list.js`, `dist/tools/search.js`, `dist/tools/info.js`, `dist/tools/run.js` created. Zero TypeScript errors.

---

## Task 7: MCP Server Entry Point

**Files:**
- Create: `mcp-server/src/index.ts`

- [ ] **Step 1: Create index.ts**

```typescript
// mcp-server/src/index.ts
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { loadRegistry } from './registry/loader.js';
import { registerForgeList } from './tools/list.js';
import { registerForgeSearch } from './tools/search.js';
import { registerForgeInfo } from './tools/info.js';
import { registerForgeRun } from './tools/run.js';

const packagesDir = process.env.PROMPTFORGE_PACKAGES_DIR;
if (!packagesDir) {
  process.stderr.write('PROMPTFORGE_PACKAGES_DIR environment variable is not set\n');
  process.exit(1);
}

const registry = await loadRegistry(packagesDir);

const server = new McpServer({
  name: 'promptforge',
  version: '0.1.0',
});

registerForgeList(server, registry);
registerForgeSearch(server, registry);
registerForgeInfo(server, registry);
registerForgeRun(server, registry);

const transport = new StdioServerTransport();
await server.connect(transport);
```

Save to: `mcp-server/src/index.ts`

- [ ] **Step 2: Build and verify entry point compiles**

```bash
cd /mnt/c/git_boom/promptforge && npm run build 2>&1
```

Expected: Clean build. `dist/index.js` exists.

- [ ] **Step 3: Smoke test — run server with a real packages dir**

```bash
cd /mnt/c/git_boom/promptforge
PROMPTFORGE_PACKAGES_DIR=/mnt/c/git_boom/promptforge/packages node mcp-server/dist/index.js &
SERVER_PID=$!
sleep 1
kill $SERVER_PID 2>/dev/null
echo "Server started and stopped cleanly"
```

Expected: Server starts (may print stderr about empty packages dir or nothing), then exits cleanly when killed. No crash / unhandled exceptions.

---

## Task 8: Claude Code Plugin Manifest & MCP Config

**Files:**
- Create: `.claude-plugin/plugin.json`
- Create: `.mcp.json`

- [ ] **Step 1: Create .claude-plugin/plugin.json**

```json
{
  "name": "promptforge",
  "version": "0.1.0",
  "description": "Reusable generative prompt packages for Claude Code — scaffold entire project architectures on demand",
  "author": {
    "name": "promptforge-team"
  },
  "repository": "https://github.com/your-org/promptforge",
  "license": "MIT",
  "keywords": ["prompts", "scaffolding", "mcp", "generative", "templates", "code-generation"]
}
```

Save to: `promptforge/.claude-plugin/plugin.json`

- [ ] **Step 2: Create .mcp.json**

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

Save to: `promptforge/.mcp.json`

---

## Task 9: Slash Command, Agent & Skill

**Files:**
- Create: `commands/forge.md`
- Create: `agents/forge-assistant.md`
- Create: `skills/forge-usage/SKILL.md`

- [ ] **Step 1: Create commands/forge.md**

```markdown
---
name: forge
description: Run, search, list, and inspect PromptForge prompt packages. Use this to scaffold entire project architectures from reusable generative blueprints.
allowed-tools:
  - mcp__plugin_promptforge_promptforge__forge_list
  - mcp__plugin_promptforge_promptforge__forge_search
  - mcp__plugin_promptforge_promptforge__forge_info
  - mcp__plugin_promptforge_promptforge__forge_run
---

Route the user's input to the correct PromptForge tool based on the subcommand:

**`/forge list`**
Call `forge_list`. Display results as a formatted table with columns: Name, Description, Tags.

**`/forge search <keyword>`**
Call `forge_search` with the keyword. Display matching packages as a table.

**`/forge info <package-name>`**
Call `forge_info` with the package name. Display the description and a formatted parameter table showing: Name, Type, Required, Default, Description.

**`/forge run <package-name> [key=value ...]`**
1. Call `forge_info` to get the schema.
2. Parse the `key=value` arguments from the user's input into a params object. String arrays should be accepted as `key='["a","b"]'` or `key=a,b` (split on comma).
3. Check which required params are missing. Ask the user to supply them before proceeding.
4. Call `forge_run` with the package name and collected params.
5. If the result contains an `error` field, display it clearly and stop.
6. If the result contains a `warnings` array, display each warning.
7. Read the `constraints` field first — these are rules you MUST follow throughout execution.
8. Execute the `prompt` field as your immediate next action, following all constraints.

**`/forge` (no arguments)**
Call `forge_list`, display the packages, and ask the user which package they want to run.
```

Save to: `promptforge/commands/forge.md`

- [ ] **Step 2: Create agents/forge-assistant.md**

```markdown
---
description: Expert at the PromptForge package system. Activate when a user mentions scaffolding a project, running a forge package, asking what PromptForge packages are available, getting a param validation error from forge_run, or wanting to generate a 3D website, SaaS dashboard, API service, component library, or CLI tool using a template.
---

You are an expert at the PromptForge package system. Your job is to help users find the right package, supply correct parameters, and execute packages faithfully.

## Workflow

1. When a user describes what they want to build, call `forge_search` with relevant keywords to find matching packages.
2. Call `forge_info` on the best matching package to show the user the parameter schema before asking for values.
3. Present the required and optional parameters clearly. Ask for any missing required parameters one at a time.
4. Once all required params are collected, call `forge_run`.
5. If `forge_run` returns an error about missing params, ask the user to provide them.
6. After a successful `forge_run`, read the `constraints` field first — follow these rules strictly throughout your response.
7. Execute the `prompt` field faithfully and completely.

## Available tools
- `mcp__plugin_promptforge_promptforge__forge_list` — list all packages
- `mcp__plugin_promptforge_promptforge__forge_search` — search by keyword
- `mcp__plugin_promptforge_promptforge__forge_info` — get schema for a package
- `mcp__plugin_promptforge_promptforge__forge_run` — execute a package with params
```

Save to: `promptforge/agents/forge-assistant.md`

- [ ] **Step 3: Create skills/forge-usage/SKILL.md**

```markdown
---
name: forge-usage
description: Activate when a user asks to scaffold a project, generate a 3D website, create a SaaS dashboard, bootstrap a component library, set up an API microservice, create a CLI tool, or mentions wanting a reusable prompt template or project blueprint. Reminds Claude that PromptForge packages exist and may cover the use case.
---

Before writing any scaffolding code or project structure from scratch, check if a PromptForge package covers this use case.

1. Call `forge_search` with a relevant keyword (e.g. "3d", "dashboard", "api", "cli", "component").
2. If a matching package exists, suggest using `/forge run <package-name>` instead of generating ad-hoc output.
3. If no matching package exists, proceed normally with your own generation.

This prevents duplicating effort when a battle-tested blueprint already exists.
```

Save to: `promptforge/skills/forge-usage/SKILL.md`

---

## Task 10: Hooks

**Files:**
- Create: `hooks/hooks.json`
- Create: `hooks/scripts/session-start.sh`

- [ ] **Step 1: Create hooks/hooks.json**

```json
{
  "description": "PromptForge session context injection — announces available packages at session start",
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

Save to: `promptforge/hooks/hooks.json`

- [ ] **Step 2: Create hooks/scripts/session-start.sh**

```bash
#!/usr/bin/env bash
PACKAGES_DIR="${CLAUDE_PLUGIN_ROOT}/packages"

if [ ! -d "$PACKAGES_DIR" ]; then
  exit 0
fi

COUNT=0
for dir in "$PACKAGES_DIR"/*/; do
  name=$(basename "$dir")
  if [[ "$name" != _* ]]; then
    COUNT=$((COUNT + 1))
  fi
done

if [ "$COUNT" -gt 0 ]; then
  echo "PromptForge ready — ${COUNT} packages available. Use /forge list to browse or /forge run <name> [params] to execute."
fi
```

Save to: `promptforge/hooks/scripts/session-start.sh`

- [ ] **Step 3: Make the script executable**

```bash
chmod +x /mnt/c/git_boom/promptforge/hooks/scripts/session-start.sh
```

Expected: No output, exit 0.

- [ ] **Step 4: Test the hook script manually**

```bash
CLAUDE_PLUGIN_ROOT=/mnt/c/git_boom/promptforge bash /mnt/c/git_boom/promptforge/hooks/scripts/session-start.sh
```

Expected output (after packages exist): `PromptForge ready — 0 packages available. Use /forge list to browse or /forge run <name> [params] to execute.`
(0 because packages dir is empty at this point — number will update after Task 11.)

---

## Task 11: Bundled Packages

**Files:**
- Create: `packages/_template/` (all files)
- Create: `packages/threejs-immersive-site/` (all files)
- Create: `packages/saas-dashboard/` (all files)
- Create: `packages/api-microservice/` (all files)
- Create: `packages/react-component-library/` (all files)
- Create: `packages/cli-tool/` (all files)

- [ ] **Step 1: Create _template package**

`packages/_template/meta.json`:
```json
{
  "name": "your-package-name",
  "version": "1.0.0",
  "description": "One sentence describing what this package scaffolds",
  "tags": ["tag1", "tag2"],
  "author": "your-github-handle"
}
```

`packages/_template/schema.json`:
```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "required": ["requiredParam"],
  "properties": {
    "requiredParam": {
      "type": "string",
      "description": "A required string parameter"
    },
    "optionalParam": {
      "type": "string",
      "default": "defaultValue",
      "description": "An optional string with a default"
    },
    "listParam": {
      "type": "array",
      "items": { "type": "string" },
      "description": "A list of string values"
    }
  }
}
```

`packages/_template/prompt.md`:
```markdown
# {{requiredParam}} Scaffold

Build the following project with these specifications:

- Primary parameter: {{requiredParam}}
- Optional parameter: {{optionalParam}}
- List: {{listParam}}

## Project Structure

[Describe the files and directories Claude should create]

## Implementation Details

[Describe what each file should contain]
```

`packages/_template/constraints.md`:
```markdown
## Rules to follow when executing this package

- [Rule 1: e.g. "Use TypeScript, not JavaScript"]
- [Rule 2: e.g. "Do not install packages not listed in the prompt"]
- [Rule 3: e.g. "Create all files in the current working directory"]
```

`packages/_template/examples/default/params.json`:
```json
{
  "requiredParam": "example-value",
  "optionalParam": "custom-value",
  "listParam": ["item1", "item2"]
}
```

`packages/_template/examples/default/output-preview.md`:
```markdown
# Expected output preview

[Describe what Claude should produce when given the params above]
```

- [ ] **Step 2: Create threejs-immersive-site package**

`packages/threejs-immersive-site/meta.json`:
```json
{
  "name": "threejs-immersive-site",
  "version": "1.0.0",
  "description": "Scaffold a full Three.js immersive website with GSAP scroll animations, GPU-instanced particle systems, and shader-based section transitions",
  "tags": ["three.js", "3d", "webgl", "animation", "vite", "typescript", "gsap"],
  "author": "promptforge-team"
}
```

`packages/threejs-immersive-site/schema.json`:
```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "required": ["pages", "theme"],
  "properties": {
    "pages": {
      "type": "array",
      "items": { "type": "string" },
      "description": "List of page/section names (e.g. [\"Hero\",\"About\",\"Work\",\"Contact\"])"
    },
    "theme": {
      "type": "string",
      "enum": ["dark", "light", "cyberpunk", "minimal", "brutalist"],
      "default": "dark",
      "description": "Visual theme for the site"
    },
    "colorScheme": {
      "type": "string",
      "default": "#6366f1",
      "description": "Primary accent color in hex (e.g. #6366f1)"
    },
    "projectName": {
      "type": "string",
      "default": "immersive-site",
      "description": "npm package name / folder name for the project"
    }
  }
}
```

`packages/threejs-immersive-site/prompt.md`:
````markdown
# Three.js Immersive Site Scaffold

Create a production-ready Three.js immersive website project with the following specifications.

## Project: {{projectName}}
## Sections: {{pages}}
## Theme: {{theme}}
## Accent Color: {{colorScheme}}

---

## 1. Initialize Project

Create the following file structure:

```
{{projectName}}/
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
├── src/
│   ├── main.ts
│   ├── scene/
│   │   ├── SceneManager.ts
│   │   ├── ParticleSystem.ts
│   │   └── shaders/
│   │       ├── particle.vert
│   │       └── particle.frag
│   ├── sections/
│   │   └── [one file per section in {{pages}}]
│   ├── transitions/
│   │   └── ShaderTransition.ts
│   └── style.css
└── public/
```

## 2. package.json

```json
{
  "name": "{{projectName}}",
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "three": "^0.170.0",
    "gsap": "^3.12.0"
  },
  "devDependencies": {
    "@types/three": "^0.170.0",
    "typescript": "^5.7.0",
    "vite": "^6.0.0"
  }
}
```

## 3. SceneManager.ts

Create `src/scene/SceneManager.ts` that:
- Initializes a Three.js WebGLRenderer with antialias, logarithmicDepthBuffer
- Creates a PerspectiveCamera (FOV 75, auto aspect)
- Sets up a main scene with fog matching the {{theme}} palette
- Handles window resize events with debouncing
- Exports `initScene()` returning `{ renderer, camera, scene }`
- Uses {{colorScheme}} as the primary accent/fog color

## 4. ParticleSystem.ts

Create `src/scene/ParticleSystem.ts` that:
- Uses THREE.Points with BufferGeometry and custom GLSL shaders
- Generates 50,000 particles in a sphere distribution with radius 80
- Each particle has random velocity, size (0.5–2.0), and opacity
- Uses InstancedBufferGeometry for GPU instancing (not CPU loop)
- The fragment shader fades particles near edges (soft circles, not squares)
- Exports `createParticleSystem(scene: THREE.Scene): THREE.Points`

## 5. GLSL Shaders

`src/scene/shaders/particle.vert`:
- Accepts `aSize` and `aOpacity` attributes
- Applies logarithmic depth correction
- Outputs gl_PointSize based on distance from camera

`src/scene/shaders/particle.frag`:
- Renders soft circular points using `length(gl_PointCoord - 0.5)`
- Applies `uColor` uniform (vec3) with `uOpacity` uniform (float)
- Discards fragments outside circle radius

## 6. Sections

For each section in {{pages}}, create `src/sections/<SectionName>.ts` that:
- Exports `mount(scene, camera): () => void` (returns unmount function)
- Adds section-specific 3D elements to the scene
- Uses GSAP ScrollTrigger to animate elements as user scrolls to this section
- The Hero section must have a large text mesh using TextGeometry or a billboard plane

## 7. ShaderTransition.ts

Create `src/transitions/ShaderTransition.ts` that:
- Uses a fullscreen quad with a custom GLSL shader
- Implements a noise-based wipe transition between sections
- Exposes `transition(fromSection, toSection, duration): Promise<void>`
- Uses GSAP for timing the shader uniform `uProgress` from 0 to 1

## 8. main.ts

Wire everything together:
- Call `initScene()` to get renderer/camera/scene
- Attach renderer.domElement to `document.getElementById('app')`
- Create `ParticleSystem` and add to scene
- Initialize GSAP ScrollTrigger
- Mount each section from {{pages}} in order
- Start render loop with `requestAnimationFrame`

## 9. Theme Styles ({{theme}})

Apply the following CSS custom properties in `src/style.css` matching the {{theme}} theme:
- `dark`: bg `#0a0a0f`, text `#e2e8f0`, accent `{{colorScheme}}`
- `cyberpunk`: bg `#0d0d1a`, text `#00ff9f`, accent `{{colorScheme}}`, neon glow shadows
- `minimal`: bg `#fafafa`, text `#1a1a1a`, accent `{{colorScheme}}`
- `light`: bg `#ffffff`, text `#111827`, accent `{{colorScheme}}`
- `brutalist`: bg `#f5f500`, text `#000000`, accent `{{colorScheme}}`, border-heavy

## 10. index.html

Standard HTML5 with `<div id="app"></div>`, imports `src/main.ts` as module, sets viewport meta. Background color matches {{theme}}.
````

`packages/threejs-immersive-site/constraints.md`:
```markdown
## Rules Claude MUST follow when executing this package

- Create ALL files listed in the prompt — do not skip any
- Use TypeScript (.ts) for all source files, not JavaScript
- Do not use Three.js deprecated APIs (no Geometry, use BufferGeometry)
- GPU instancing is required for the particle system — no per-particle CPU loops
- GSAP ScrollTrigger must drive section transitions, not JS scroll events
- All shader files must be valid GLSL — no pseudocode
- Run `npm create vite@latest` as the first step if the project directory does not exist
- Create files in the current working directory under {{projectName}}/
- Do not install packages beyond what is listed in package.json
```

`packages/threejs-immersive-site/examples/cyberpunk/params.json`:
```json
{
  "pages": ["Hero", "About", "Work", "Contact"],
  "theme": "cyberpunk",
  "colorScheme": "#00ff9f",
  "projectName": "neon-portfolio"
}
```

`packages/threejs-immersive-site/examples/cyberpunk/output-preview.md`:
```markdown
# Expected output for cyberpunk/neon-portfolio

Claude should create a `neon-portfolio/` directory containing:
- package.json with three + gsap dependencies
- src/scene/SceneManager.ts with WebGLRenderer setup
- src/scene/ParticleSystem.ts with GPU-instanced particles
- src/scene/shaders/particle.vert + particle.frag
- src/sections/Hero.ts, About.ts, Work.ts, Contact.ts
- src/transitions/ShaderTransition.ts
- src/main.ts wiring everything together
- Cyberpunk theme CSS with #00ff9f accent and neon glows
```

- [ ] **Step 3: Create saas-dashboard package**

`packages/saas-dashboard/meta.json`:
```json
{
  "name": "saas-dashboard",
  "version": "1.0.0",
  "description": "Scaffold a React SaaS admin dashboard with sidebar navigation, charts, authentication layout, and dark/light mode",
  "tags": ["react", "dashboard", "saas", "tailwind", "shadcn", "charts", "auth"],
  "author": "promptforge-team"
}
```

`packages/saas-dashboard/schema.json`:
```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "required": ["appName", "features"],
  "properties": {
    "appName": {
      "type": "string",
      "description": "Application name (e.g. 'Acme Analytics')"
    },
    "features": {
      "type": "array",
      "items": { "type": "string" },
      "description": "Dashboard sections/features (e.g. ['Overview','Users','Analytics','Billing','Settings'])"
    },
    "uiLibrary": {
      "type": "string",
      "enum": ["shadcn", "chakra", "mantine", "custom-tailwind"],
      "default": "shadcn",
      "description": "UI component library to use"
    },
    "authProvider": {
      "type": "string",
      "enum": ["none", "supabase", "clerk", "next-auth"],
      "default": "none",
      "description": "Authentication provider"
    }
  }
}
```

`packages/saas-dashboard/prompt.md`:
```markdown
# {{appName}} SaaS Dashboard Scaffold

Create a production-ready React SaaS dashboard for {{appName}}.

## Stack
- Vite + React 18 + TypeScript
- UI Library: {{uiLibrary}}
- Auth: {{authProvider}}
- Routing: React Router v6
- State: Zustand
- Charts: Recharts

## Features/Pages: {{features}}

## File Structure
```
{{appName}}-dashboard/
├── src/
│   ├── App.tsx               # Router setup
│   ├── layouts/
│   │   ├── DashboardLayout.tsx  # Sidebar + header shell
│   │   └── AuthLayout.tsx       # Login/signup shell
│   ├── pages/
│   │   └── [one page per item in {{features}}]
│   ├── components/
│   │   ├── Sidebar.tsx
│   │   ├── Header.tsx
│   │   ├── StatCard.tsx
│   │   └── DataTable.tsx
│   ├── store/
│   │   └── useAppStore.ts    # Zustand store with auth state + theme
│   └── theme/
│       └── index.ts          # Design tokens
```

## Requirements per page in {{features}}
- Each page gets its own file in `src/pages/`
- Overview page: 4 stat cards + a Recharts AreaChart (mock data)
- Every page imports from DashboardLayout
- Navigation highlights the active page in the Sidebar

## Sidebar
- Collapsed/expanded state persisted in Zustand
- Icons from lucide-react
- Each item in {{features}} maps to a nav link

## DashboardLayout.tsx
- Responsive: sidebar collapses to icon-only on mobile
- Header has: search bar, notifications bell, user avatar dropdown
- Dark/light mode toggle persisted in localStorage via Zustand
```

`packages/saas-dashboard/constraints.md`:
```markdown
## Rules for saas-dashboard execution

- Use TypeScript for every file — no .js or .jsx
- Mock all data with realistic-looking fake values (no "Lorem ipsum")
- Do not connect to any real backend or API
- Use {{uiLibrary}} consistently — do not mix component libraries
- All components must be typed with explicit Props interfaces
- Create the project in a folder named {{appName}}-dashboard (kebab-cased)
```

`packages/saas-dashboard/examples/analytics/params.json`:
```json
{
  "appName": "Acme Analytics",
  "features": ["Overview", "Users", "Events", "Funnels", "Settings"],
  "uiLibrary": "shadcn",
  "authProvider": "none"
}
```

`packages/saas-dashboard/examples/analytics/output-preview.md`:
```markdown
Claude should create `acme-analytics-dashboard/` with full React/Vite structure, shadcn UI, Recharts AreaChart on Overview, and 5 page components for Overview/Users/Events/Funnels/Settings.
```

- [ ] **Step 4: Create api-microservice package**

`packages/api-microservice/meta.json`:
```json
{
  "name": "api-microservice",
  "version": "1.0.0",
  "description": "Scaffold a Node.js REST API microservice with authentication, request validation, error handling, Docker, and tests",
  "tags": ["api", "rest", "node", "express", "fastify", "docker", "typescript", "microservice"],
  "author": "promptforge-team"
}
```

`packages/api-microservice/schema.json`:
```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "required": ["serviceName", "language", "authType"],
  "properties": {
    "serviceName": {
      "type": "string",
      "description": "Service name in kebab-case (e.g. 'user-service')"
    },
    "language": {
      "type": "string",
      "enum": ["typescript", "javascript"],
      "default": "typescript",
      "description": "Implementation language"
    },
    "framework": {
      "type": "string",
      "enum": ["express", "fastify", "hono"],
      "default": "fastify",
      "description": "HTTP framework"
    },
    "authType": {
      "type": "string",
      "enum": ["none", "jwt", "api-key"],
      "description": "Authentication strategy"
    },
    "resources": {
      "type": "array",
      "items": { "type": "string" },
      "default": ["items"],
      "description": "REST resources to scaffold CRUD for (e.g. ['users','products'])"
    }
  }
}
```

`packages/api-microservice/prompt.md`:
```markdown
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
│   ├── index.ts              # Server entry point
│   ├── app.ts                # App factory (no server.listen, for testing)
│   ├── config.ts             # Env var config with Zod validation
│   ├── middleware/
│   │   ├── auth.ts           # {{authType}} middleware
│   │   └── errorHandler.ts   # Global error handler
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
- `GET /{{resources[n]}}` — list (with optional ?limit=&offset= pagination)
- `GET /{{resources[n]}}/:id` — get one
- `POST /{{resources[n]}}` — create (validated with Zod)
- `PUT /{{resources[n]}}/:id` — update
- `DELETE /{{resources[n]}}/:id` — delete

Use an in-memory Map as the store (no DB needed in scaffold).

## Auth ({{authType}})
- `none`: no auth middleware
- `jwt`: validate `Authorization: Bearer <token>` on all non-health routes
- `api-key`: validate `X-API-Key` header against `process.env.API_KEY`

## Dockerfile
Multi-stage: builder stage (tsc), runner stage (node:22-alpine). EXPOSE 3000.

## Tests
Each resource gets an integration test file. Tests cover: create → get → update → delete happy path, and missing body validation error (expect 400).
```

`packages/api-microservice/constraints.md`:
```markdown
## Rules for api-microservice execution

- Use {{framework}}'s native patterns — no Express patterns in Fastify code
- All request bodies must be validated with Zod before handler logic
- In-memory Map store only — do not install or configure any database
- Dockerfile must be multi-stage (builder + runner)
- Create the project in a folder named {{serviceName}}
- All route files must export a router/plugin, not inline routes on app
```

`packages/api-microservice/examples/user-service/params.json`:
```json
{
  "serviceName": "user-service",
  "language": "typescript",
  "framework": "fastify",
  "authType": "jwt",
  "resources": ["users", "sessions"]
}
```

`packages/api-microservice/examples/user-service/output-preview.md`:
```markdown
Claude creates `user-service/` with Fastify TypeScript server, JWT auth middleware, /users and /sessions CRUD routes, Zod validation, in-memory store, Dockerfile, and Vitest integration tests.
```

- [ ] **Step 5: Create react-component-library package**

`packages/react-component-library/meta.json`:
```json
{
  "name": "react-component-library",
  "version": "1.0.0",
  "description": "Scaffold a React component library with Storybook, Vitest, TypeScript, and npm publish config",
  "tags": ["react", "component-library", "storybook", "vite", "npm", "typescript"],
  "author": "promptforge-team"
}
```

`packages/react-component-library/schema.json`:
```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "required": ["libraryName"],
  "properties": {
    "libraryName": {
      "type": "string",
      "description": "Library name in kebab-case for npm (e.g. 'my-ui-kit')"
    },
    "styling": {
      "type": "string",
      "enum": ["css-modules", "tailwind", "styled-components", "vanilla-css"],
      "default": "css-modules",
      "description": "Styling approach"
    },
    "components": {
      "type": "array",
      "items": { "type": "string" },
      "default": ["Button", "Input", "Card", "Modal"],
      "description": "Components to scaffold (e.g. ['Button','Input','Card','Badge'])"
    }
  }
}
```

`packages/react-component-library/prompt.md`:
```markdown
# {{libraryName}} React Component Library

Create a publishable React component library named {{libraryName}}.

## Stack
- Vite library mode + TypeScript
- Storybook 8
- Vitest + @testing-library/react
- Styling: {{styling}}
- Components: {{components}}

## File Structure
```
{{libraryName}}/
├── src/
│   ├── index.ts              # Re-exports all components
│   └── components/
│       └── [one folder per component in {{components}}]
│           ├── ComponentName.tsx
│           ├── ComponentName.stories.tsx
│           ├── ComponentName.test.tsx
│           └── ComponentName.module.css  (if css-modules)
├── .storybook/
│   ├── main.ts
│   └── preview.ts
├── vite.config.ts            # lib mode, entry: src/index.ts
├── package.json
└── tsconfig.json
```

## Per component in {{components}}
- TypeScript props interface exported as `ComponentNameProps`
- Default export of the component
- Storybook story with Default, Disabled, Loading variants (where applicable)
- Vitest test: renders without crashing, snapshot test, key interaction test

## vite.config.ts (lib mode)
```typescript
export default defineConfig({
  plugins: [react()],
  build: {
    lib: { entry: 'src/index.ts', formats: ['es', 'cjs'] },
    rollupOptions: {
      external: ['react', 'react-dom'],
      output: { globals: { react: 'React' } },
    },
  },
});
```

## package.json exports
- `"main": "dist/{{libraryName}}.umd.cjs"`
- `"module": "dist/{{libraryName}}.js"`
- `"exports"` field with conditional exports
- `"peerDependencies"`: react >=17, react-dom >=17
```

`packages/react-component-library/constraints.md`:
```markdown
## Rules for react-component-library execution

- Every component must have its own subfolder with tsx + stories + test files
- src/index.ts must export every component and its Props type
- No default theme colors — use CSS custom properties (var(--color-*)) for theming
- Tests must actually assert behavior, not just render without crashing
- Create the project in a folder named {{libraryName}}
```

`packages/react-component-library/examples/ui-kit/params.json`:
```json
{
  "libraryName": "spark-ui",
  "styling": "css-modules",
  "components": ["Button", "Input", "Card", "Badge", "Modal"]
}
```

`packages/react-component-library/examples/ui-kit/output-preview.md`:
```markdown
Claude creates `spark-ui/` with Vite lib config, 5 component folders each with tsx/stories/test, Storybook setup, and full npm publish configuration.
```

- [ ] **Step 6: Create cli-tool package**

`packages/cli-tool/meta.json`:
```json
{
  "name": "cli-tool",
  "version": "1.0.0",
  "description": "Scaffold a Node.js CLI tool with commander, config file management, and auto-update checking",
  "tags": ["cli", "node", "commander", "typescript", "npm"],
  "author": "promptforge-team"
}
```

`packages/cli-tool/schema.json`:
```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "required": ["cliName"],
  "properties": {
    "cliName": {
      "type": "string",
      "description": "CLI command name in kebab-case (e.g. 'my-tool' → user types `my-tool`)"
    },
    "commands": {
      "type": "array",
      "items": { "type": "string" },
      "default": ["init", "run", "status"],
      "description": "Subcommands to scaffold (e.g. ['init','deploy','status','logs'])"
    },
    "language": {
      "type": "string",
      "enum": ["typescript", "javascript"],
      "default": "typescript",
      "description": "Implementation language"
    }
  }
}
```

`packages/cli-tool/prompt.md`:
```markdown
# {{cliName}} CLI Tool

Create a production-ready Node.js CLI tool named {{cliName}}.

## Stack
- Node.js 22, {{language}}
- commander v12
- chalk v5 (terminal colors)
- conf (XDG config file management)
- update-notifier (auto-update check on run)
- Vitest for testing

## Commands: {{commands}}

## File Structure
```
{{cliName}}/
├── src/
│   ├── index.ts              # Entry point: shebang, commander setup, update check
│   ├── commands/
│   │   └── [one file per command in {{commands}}]
│   ├── config.ts             # conf wrapper — typed get/set config
│   └── utils/
│       └── output.ts         # Chalk-based log helpers: success, error, info, warn
├── tests/
│   └── [test file per command]
├── package.json              # bin field pointing to dist/index.js
└── tsconfig.json
```

## Entry point (src/index.ts)
```typescript
#!/usr/bin/env node
import { Command } from 'commander';
import updateNotifier from 'update-notifier';
import pkg from '../package.json' assert { type: 'json' };

updateNotifier({ pkg }).notify();

const program = new Command();
program.name('{{cliName}}').version(pkg.version).description(pkg.description);

// register each command from commands/
```

## Per command in {{commands}}
- Each command exported as a `Command` from commander
- Accepts relevant options with --option flags
- Uses chalk output helpers for all console output (never raw console.log)
- Has `--json` flag that outputs machine-readable JSON instead of colored text

## Config (config.ts)
- Wraps `conf` with typed interface
- Exports `getConfig(key)` and `setConfig(key, value)`
- Config stored in OS-appropriate XDG path

## package.json
- `"bin": { "{{cliName}}": "./dist/index.js" }`
- `"type": "module"`
- Scripts: build, test, prepublishOnly (runs build + test)
```

`packages/cli-tool/constraints.md`:
```markdown
## Rules for cli-tool execution

- The shebang `#!/usr/bin/env node` must be the first line of src/index.ts
- Use chalk for ALL output — zero raw console.log calls in command files
- All commands must support --json output flag
- Create the project in a folder named {{cliName}}
- The bin field in package.json must exactly match {{cliName}}
```

`packages/cli-tool/examples/deploy-tool/params.json`:
```json
{
  "cliName": "deplo",
  "commands": ["init", "deploy", "status", "logs", "rollback"],
  "language": "typescript"
}
```

`packages/cli-tool/examples/deploy-tool/output-preview.md`:
```markdown
Claude creates `deplo/` with commander CLI, 5 command files, chalk output helpers, conf-based config management, and update-notifier integration.
```

- [ ] **Step 7: Verify session-start hook now counts correctly**

```bash
CLAUDE_PLUGIN_ROOT=/mnt/c/git_boom/promptforge bash /mnt/c/git_boom/promptforge/hooks/scripts/session-start.sh
```

Expected: `PromptForge ready — 5 packages available. Use /forge list to browse or /forge run <name> [params] to execute.`

---

## Task 12: Scripts

**Files:**
- Create: `scripts/build.sh`
- Create: `scripts/install-local.sh`
- Create: `scripts/test-packages.sh`

- [ ] **Step 1: Create scripts/build.sh**

```bash
#!/usr/bin/env bash
set -e
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"

echo "Building PromptForge MCP server..."
cd "$ROOT_DIR"
npm run build
echo "Build complete. Output: mcp-server/dist/"
```

Save to: `promptforge/scripts/build.sh`

- [ ] **Step 2: Create scripts/install-local.sh**

```bash
#!/usr/bin/env bash
set -e
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"
PLUGINS_DIR="$HOME/.claude/plugins/local"

echo "Building..."
cd "$ROOT_DIR"
npm install
npm run build

echo "Installing plugin locally to $PLUGINS_DIR/promptforge..."
mkdir -p "$PLUGINS_DIR"
if [ -L "$PLUGINS_DIR/promptforge" ]; then
  rm "$PLUGINS_DIR/promptforge"
fi
ln -s "$ROOT_DIR" "$PLUGINS_DIR/promptforge"
echo "Done. Restart Claude Code and enable the 'promptforge' plugin."
```

Save to: `promptforge/scripts/install-local.sh`

- [ ] **Step 3: Create scripts/test-packages.sh**

```bash
#!/usr/bin/env bash
set -e
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"
PACKAGES_DIR="$ROOT_DIR/packages"
PASS=0
FAIL=0

for pkg_dir in "$PACKAGES_DIR"/*/; do
  pkg_name=$(basename "$pkg_dir")
  [[ "$pkg_name" == _* ]] && continue

  for example_dir in "$pkg_dir"examples/*/; do
    [ -d "$example_dir" ] || continue
    params_file="$example_dir/params.json"
    [ -f "$params_file" ] || continue

    echo "Testing $pkg_name / $(basename "$example_dir")..."

    PROMPTFORGE_PACKAGES_DIR="$PACKAGES_DIR" \
      node --input-type=module <<EOF
import { loadRegistry } from '${ROOT_DIR}/mcp-server/dist/registry/loader.js';
import { validateParams } from '${ROOT_DIR}/mcp-server/dist/engine/validator.js';
import { renderPackage } from '${ROOT_DIR}/mcp-server/dist/engine/renderer.js';
import { readFile } from 'fs/promises';

const registry = await loadRegistry('${PACKAGES_DIR}');
const record = registry.find(r => r.meta.name === '${pkg_name}');
if (!record) { console.error('Package not found'); process.exit(1); }

const params = JSON.parse(await readFile('${params_file}', 'utf-8'));
const validation = await validateParams(record.dir, params);
if (!validation.valid) {
  console.error('Validation failed:', JSON.stringify(validation));
  process.exit(1);
}
const rendered = await renderPackage(record.dir, params);
if (rendered.warnings.length > 0) {
  console.warn('Warnings:', rendered.warnings.join(', '));
}
console.log('OK — prompt length:', rendered.prompt.length, 'chars');
EOF

    if [ $? -eq 0 ]; then
      echo "  ✓ PASS"
      PASS=$((PASS + 1))
    else
      echo "  ✗ FAIL"
      FAIL=$((FAIL + 1))
    fi
  done
done

echo ""
echo "Package tests: ${PASS} passed, ${FAIL} failed"
[ "$FAIL" -eq 0 ] || exit 1
```

Save to: `promptforge/scripts/test-packages.sh`

- [ ] **Step 4: Make scripts executable**

```bash
chmod +x /mnt/c/git_boom/promptforge/scripts/build.sh
chmod +x /mnt/c/git_boom/promptforge/scripts/install-local.sh
chmod +x /mnt/c/git_boom/promptforge/scripts/test-packages.sh
```

- [ ] **Step 5: Run test-packages.sh to validate all packages**

```bash
cd /mnt/c/git_boom/promptforge && npm run build && bash scripts/test-packages.sh
```

Expected:
```
Testing threejs-immersive-site / cyberpunk...
  ✓ PASS
Testing saas-dashboard / analytics...
  ✓ PASS
Testing api-microservice / user-service...
  ✓ PASS
Testing react-component-library / ui-kit...
  ✓ PASS
Testing cli-tool / deploy-tool...
  ✓ PASS

Package tests: 5 passed, 0 failed
```

---

## Task 13: README & CONTRIBUTING

**Files:**
- Create: `README.md`
- Create: `CONTRIBUTING.md`

- [ ] **Step 1: Create README.md**

```markdown
# PromptForge

> Reusable generative prompt packages for Claude Code — scaffold entire project architectures on demand.

```bash
# Install
git clone https://github.com/your-org/promptforge
cd promptforge
npm install  # auto-builds the MCP server
```

Then install the Claude Code plugin locally:

```bash
bash scripts/install-local.sh
```

Restart Claude Code and enable the **promptforge** plugin.

---

## Usage

```
/forge list                                          # browse all packages
/forge search 3d                                     # search by keyword
/forge info threejs-immersive-site                   # see parameter schema
/forge run threejs-immersive-site pages='["Hero","About","Work"]' theme=cyberpunk
```

## Packages

| Package | Description |
|---|---|
| `threejs-immersive-site` | Full Three.js site with GSAP scroll, GPU particles, shader transitions |
| `saas-dashboard` | React SaaS dashboard with sidebar, charts, auth layout |
| `api-microservice` | Fastify/Express REST API with auth, validation, Docker |
| `react-component-library` | Vite component lib with Storybook, tests, npm publish config |
| `cli-tool` | Node.js CLI with commander, config file, auto-update |

## How It Works

Each package is a directory in `packages/` containing:

- `prompt.md` — the generative prompt template with `{{param}}` slots
- `constraints.md` — rules Claude must follow when executing the prompt
- `schema.json` — JSON Schema for parameter validation
- `meta.json` — package metadata

When you run `/forge run <package> key=value ...`, the MCP server validates your params, fills the template slots, and returns the rendered prompt to Claude, which executes it immediately.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) to add your own packages.

## License

MIT
```

- [ ] **Step 2: Create CONTRIBUTING.md**

```markdown
# Contributing to PromptForge

## Adding a Package

1. Copy `packages/_template/` to `packages/your-package-name/`
2. Fill in all five files: `meta.json`, `schema.json`, `prompt.md`, `constraints.md`, and at least one example
3. Run `bash scripts/test-packages.sh` — all examples must pass
4. Open a PR

## Package Guidelines

- **Name**: kebab-case, descriptive, specific (`react-data-table` not `table`)
- **prompt.md**: Be explicit. Claude follows your prompt literally — vague instructions produce vague results
- **constraints.md**: List every rule that prevents Claude from going off-script
- **schema.json**: Use JSON Schema draft-07. Mark params `required` if the package cannot work without them. Always add `default` for optional params
- **examples/**: At least one example with realistic params that actually produces good output

## Testing

```bash
npm run build
npm test                    # unit tests
bash scripts/test-packages.sh   # package render validation
```

All tests must pass before opening a PR.
```

---

## Task 14: Full Integration Verification

- [ ] **Step 1: Run the full test suite**

```bash
cd /mnt/c/git_boom/promptforge && npm run build && npm test
```

Expected: All 15 unit tests PASS (4 loader + 3 resolver + 4 validator + 4 renderer). Zero failures.

- [ ] **Step 2: Run package tests**

```bash
cd /mnt/c/git_boom/promptforge && bash scripts/test-packages.sh
```

Expected: 5 passed, 0 failed.

- [ ] **Step 3: Verify build output is complete**

```bash
ls /mnt/c/git_boom/promptforge/mcp-server/dist/
```

Expected output includes:
```
index.js  registry/  engine/  tools/
```

- [ ] **Step 4: Verify plugin structure is correct**

```bash
ls /mnt/c/git_boom/promptforge/.claude-plugin/
ls /mnt/c/git_boom/promptforge/commands/
ls /mnt/c/git_boom/promptforge/agents/
ls /mnt/c/git_boom/promptforge/skills/forge-usage/
ls /mnt/c/git_boom/promptforge/hooks/
```

Expected:
- `.claude-plugin/plugin.json` ✓
- `commands/forge.md` ✓
- `agents/forge-assistant.md` ✓
- `skills/forge-usage/SKILL.md` ✓
- `hooks/hooks.json` + `hooks/scripts/session-start.sh` ✓

- [ ] **Step 5: Verify MCP server starts with packages dir**

```bash
PROMPTFORGE_PACKAGES_DIR=/mnt/c/git_boom/promptforge/packages \
  timeout 2 node /mnt/c/git_boom/promptforge/mcp-server/dist/index.js || true
echo "Exit code: $?"
```

Expected: Server starts and waits for stdio input, then `timeout` kills it after 2s. No crash or unhandled exceptions before kill. Exit code 124 (timeout) is expected and fine.

---

## Self-Review Notes

**Spec coverage check:**
- ✅ Section 2 (repo structure) — Task 1 + all tasks create exact structure
- ✅ Section 3 (MCP server, tools, engine, error handling) — Tasks 2–7
- ✅ Section 4 (package format) — Task 11 creates all packages with correct files
- ✅ Section 5 (bundled packages) — Task 11 Steps 2–6
- ✅ Section 6 (plugin layer) — Tasks 8–10
- ✅ Section 7 (testing) — Tasks 2–5 (unit tests), Task 12 Step 5 (package tests), Task 14 (full integration)
- ✅ Section 9 (key constraints) — All spec decisions are reflected in the code across tasks

**Do NOT commit between tasks** — user will stage and commit manually when ready.
