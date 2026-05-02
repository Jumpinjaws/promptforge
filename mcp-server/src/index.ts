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
