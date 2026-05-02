# Contributing to PromptForge

## Adding a Package

1. Copy `packages/_template/` to `packages/your-package-name/`
2. Fill in all five files: `meta.json`, `schema.json`, `prompt.md`, `constraints.md`, and at least one example
3. Run `bash scripts/test-packages.sh` — all examples must pass
4. Open a PR

## Package Guidelines

- **Name**: kebab-case, descriptive, specific (`react-data-table` not `table`)
- **prompt.md**: Be explicit. Claude follows your prompt literally — vague instructions produce vague results
- **constraints.md**: List every rule that prevents Claude from going off-script
- **schema.json**: Use JSON Schema draft-07. Mark params `required` if the package cannot work without them. Always add `default` for optional params
- **examples/**: At least one example with realistic params that actually produces good output

## Testing

```bash
npm run build
npm test                      # unit tests
bash scripts/test-packages.sh # package render validation
```

All tests must pass before opening a PR.
