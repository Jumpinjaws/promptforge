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
