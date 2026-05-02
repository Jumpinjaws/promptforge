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
      params: z.record(z.string(), z.unknown()).describe('Package parameters as key-value pairs'),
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
      if (!validation.valid) {
        return {
          content: [{
            type: 'text' as const,
            text: JSON.stringify({
              error: validation.missing.length > 0 ? 'Missing required params' : 'Invalid params',
              ...(validation.missing.length > 0 && { missing: validation.missing }),
              ...(validation.errors.length > 0 && { errors: validation.errors }),
            }),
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
