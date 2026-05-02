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
      let schema: object;
      try {
        const schemaRaw = await readFile(join(record.dir, 'schema.json'), 'utf-8');
        schema = JSON.parse(schemaRaw) as object;
      } catch {
        return {
          content: [{
            type: 'text' as const,
            text: JSON.stringify({ error: `schema.json not found or invalid for package '${name}'` }),
          }],
        };
      }
      return {
        content: [{
          type: 'text' as const,
          text: JSON.stringify({ meta: record.meta, schema }, null, 2),
        }],
      };
    }
  );
}
