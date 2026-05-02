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
