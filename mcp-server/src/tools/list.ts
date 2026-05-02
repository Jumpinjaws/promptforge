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
