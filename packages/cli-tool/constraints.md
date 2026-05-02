## Rules for cli-tool execution

- The shebang `#!/usr/bin/env node` must be the first line of src/index.ts
- Use chalk for ALL output — zero raw console.log calls in command files
- All commands must support --json output flag
- Create the project in a folder named {{cliName}}
- The bin field in package.json must exactly match {{cliName}}
