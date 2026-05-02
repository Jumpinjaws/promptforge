# {{cliName}} CLI Tool

Create a production-ready Node.js CLI tool named {{cliName}}.

## Stack
- Node.js 22, {{language}}
- commander v12
- chalk v5 (terminal colors)
- conf (XDG config file management)
- update-notifier (auto-update check on run)
- Vitest for testing

## Commands: {{commands}}

## File Structure
```
{{cliName}}/
├── src/
│   ├── index.ts
│   ├── commands/
│   │   └── [one file per command in {{commands}}]
│   ├── config.ts
│   └── utils/
│       └── output.ts
├── tests/
│   └── [test file per command]
├── package.json
└── tsconfig.json
```

## Entry point (src/index.ts)
```typescript
#!/usr/bin/env node
import { Command } from 'commander';
import updateNotifier from 'update-notifier';
import pkg from '../package.json' assert { type: 'json' };

updateNotifier({ pkg }).notify();

const program = new Command();
program.name('{{cliName}}').version(pkg.version).description(pkg.description);

// register each command from commands/
```

## Per command in {{commands}}
- Each command exported as a `Command` from commander
- Accepts relevant options with --option flags
- Uses chalk output helpers for all console output (never raw console.log)
- Has `--json` flag that outputs machine-readable JSON instead of colored text

## Config (config.ts)
- Wraps `conf` with typed interface
- Exports `getConfig(key)` and `setConfig(key, value)`
- Config stored in OS-appropriate XDG path

## package.json
- `"bin": { "{{cliName}}": "./dist/index.js" }`
- `"type": "module"`
- Scripts: build, test, prepublishOnly (runs build + test)
