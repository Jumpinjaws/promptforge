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
