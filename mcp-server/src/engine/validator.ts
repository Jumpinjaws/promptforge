// mcp-server/src/engine/validator.ts
import { Ajv } from 'ajv';
import { readFile } from 'fs/promises';
import { join } from 'path';

const ajvWithDefaults = new Ajv({ allErrors: true, useDefaults: true });
const ajvStrict = new Ajv({ allErrors: true, useDefaults: false });

export interface ValidationResult {
  valid: boolean;
  missing: string[];
  errors: string[];
}

export async function validateParams(
  packageDir: string,
  params: Record<string, unknown>
): Promise<ValidationResult> {
  const raw = await readFile(join(packageDir, 'schema.json'), 'utf-8');
  const schema = JSON.parse(raw) as object;

  // Validate a copy first (without defaults) to detect missing fields and type errors
  const paramsCopy = { ...params };
  const validateStrict = ajvStrict.compile(schema);
  const strictValid = validateStrict(paramsCopy) as boolean;

  // Apply defaults to the original params object (mutates in place)
  const validateDefaults = ajvWithDefaults.compile(schema);
  validateDefaults(params);

  if (strictValid) return { valid: true, missing: [], errors: [] };

  const missing: string[] = [];
  const errors: string[] = [];

  for (const err of validateStrict.errors ?? []) {
    if (err.keyword === 'required') {
      missing.push((err.params as { missingProperty: string }).missingProperty);
    } else {
      errors.push(err.message ?? 'validation error');
    }
  }

  return { valid: false, missing, errors };
}
