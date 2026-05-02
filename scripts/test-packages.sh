#!/usr/bin/env bash
set -e
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"
PACKAGES_DIR="$ROOT_DIR/packages"
PASS=0
FAIL=0

for pkg_dir in "$PACKAGES_DIR"/*/; do
  pkg_name=$(basename "$pkg_dir")
  [[ "$pkg_name" == _* ]] && continue

  for example_dir in "$pkg_dir"examples/*/; do
    [ -d "$example_dir" ] || continue
    params_file="$example_dir/params.json"
    [ -f "$params_file" ] || continue

    echo "Testing $pkg_name / $(basename "$example_dir")..."

    node --input-type=module <<EOF
import { loadRegistry } from '${ROOT_DIR}/mcp-server/dist/registry/loader.js';
import { validateParams } from '${ROOT_DIR}/mcp-server/dist/engine/validator.js';
import { renderPackage } from '${ROOT_DIR}/mcp-server/dist/engine/renderer.js';
import { readFile } from 'fs/promises';

const registry = await loadRegistry('${PACKAGES_DIR}');
const record = registry.find(r => r.meta.name === '${pkg_name}');
if (!record) { console.error('Package not found'); process.exit(1); }

const params = JSON.parse(await readFile('${params_file}', 'utf-8'));
const validation = await validateParams(record.dir, params);
if (!validation.valid) {
  console.error('Validation failed:', JSON.stringify(validation));
  process.exit(1);
}
const rendered = await renderPackage(record.dir, params);
if (rendered.warnings.length > 0) {
  console.warn('Warnings:', rendered.warnings.join(', '));
}
console.log('OK — prompt length:', rendered.prompt.length, 'chars');
EOF

    if [ $? -eq 0 ]; then
      echo "  ✓ PASS"
      PASS=$((PASS + 1))
    else
      echo "  ✗ FAIL"
      FAIL=$((FAIL + 1))
    fi
  done
done

echo ""
echo "Package tests: ${PASS} passed, ${FAIL} failed"
[ "$FAIL" -eq 0 ] || exit 1
