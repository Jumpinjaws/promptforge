// mcp-server/src/__tests__/validator.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, writeFile, rm } from 'fs/promises';
import { join } from 'path';
import { tmpdir } from 'os';
import { validateParams } from '../engine/validator.js';

let tmpDir: string;

const schema = {
  $schema: 'http://json-schema.org/draft-07/schema#',
  type: 'object',
  required: ['pages', 'theme'],
  properties: {
    pages: { type: 'array', items: { type: 'string' } },
    theme: { type: 'string', enum: ['dark', 'light', 'cyberpunk'], default: 'dark' },
    colorScheme: { type: 'string', default: '#6366f1' },
  },
};

beforeEach(async () => {
  tmpDir = await mkdtemp(join(tmpdir(), 'promptforge-validator-'));
  await writeFile(join(tmpDir, 'schema.json'), JSON.stringify(schema));
});

afterEach(async () => {
  await rm(tmpDir, { recursive: true, force: true });
});

describe('validateParams', () => {
  it('returns valid:true for correct params', async () => {
    const params = { pages: ['Hero', 'About'], theme: 'dark' };
    const result = await validateParams(tmpDir, params);
    expect(result.valid).toBe(true);
    expect(result.missing).toHaveLength(0);
  });

  it('returns missing fields for absent required params', async () => {
    const params = {};
    const result = await validateParams(tmpDir, params);
    expect(result.valid).toBe(false);
    expect(result.missing).toContain('pages');
    expect(result.missing).toContain('theme');
  });

  it('returns valid:false with errors for wrong types', async () => {
    const params = { pages: 'not-an-array', theme: 'dark' };
    const result = await validateParams(tmpDir, params);
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it('applies default values via ajv useDefaults', async () => {
    const params: Record<string, unknown> = { pages: ['Hero'], theme: 'dark' };
    const result = await validateParams(tmpDir, params);
    expect(result.valid).toBe(true);
    expect(params.colorScheme).toBe('#6366f1');
  });
});
