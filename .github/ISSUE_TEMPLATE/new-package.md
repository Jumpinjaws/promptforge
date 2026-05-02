---
name: Submit a Package
about: Submit a new prompt package to the registry
title: "[PACKAGE] your-package-name"
labels: new-package
assignees: ''
---

## Package Name
`your-package-name`

## What it scaffolds
<!-- One sentence describing what Claude builds when this package runs -->

## Why it should be included
<!-- What gap does this fill? What's the use case? -->

## Parameters
<!-- List the key params users will supply -->
| Name | Type | Required | Description |
|---|---|---|---|
| `param1` | string | yes | ... |

## Sample command
```
/forge run your-package-name param1=value
```

## Checklist
- [ ] I have copied `packages/_template/` and filled in all 5 files
- [ ] `bash scripts/test-packages.sh` passes locally
- [ ] The prompt produces genuinely useful output (tested manually)
