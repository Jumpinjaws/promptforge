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
