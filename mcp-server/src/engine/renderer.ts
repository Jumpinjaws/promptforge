// mcp-server/src/engine/renderer.ts
import { readFile } from 'fs/promises';
import { join } from 'path';

export interface RenderResult {
  prompt: string;
  constraints: string;
  warnings: string[];
}

function fillSlots(
  template: string,
  params: Record<string, unknown>
): { text: string; warnings: string[] } {
  const warnings: string[] = [];
  const text = template.replace(/\{\{(\w+)\}\}/g, (match, key: string) => {
    if (key in params) {
      const val = params[key];
      return Array.isArray(val) ? (val as unknown[]).map(String).join(', ') : String(val);
    }
    warnings.push(`Unfilled slot: {{${key}}}`);
    return match;
  });
  return { text, warnings };
}

export async function renderPackage(
  packageDir: string,
  params: Record<string, unknown>
): Promise<RenderResult> {
  const [promptTemplate, constraintsTemplate] = await Promise.all([
    readFile(join(packageDir, 'prompt.md'), 'utf-8'),
    readFile(join(packageDir, 'constraints.md'), 'utf-8'),
  ]);

  const { text: prompt, warnings: pw } = fillSlots(promptTemplate, params);
  const { text: constraints, warnings: cw } = fillSlots(constraintsTemplate, params);

  return { prompt, constraints, warnings: [...pw, ...cw] };
}
