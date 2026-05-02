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
