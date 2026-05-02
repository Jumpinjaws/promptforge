// mcp-server/src/engine/resolver.ts
import type { PackageRecord } from '../registry/loader.js';

export function resolve(registry: PackageRecord[], name: string): PackageRecord | undefined {
  return registry.find(r => r.meta.name === name);
}
