---
name: forge
description: Run, search, list, and inspect PromptForge prompt packages. Use this to scaffold entire project architectures from reusable generative blueprints.
allowed-tools:
  - mcp__plugin_promptforge_promptforge__forge_list
  - mcp__plugin_promptforge_promptforge__forge_search
  - mcp__plugin_promptforge_promptforge__forge_info
  - mcp__plugin_promptforge_promptforge__forge_run
---

Route the user's input to the correct PromptForge tool based on the subcommand:

**`/forge list`**
Call `forge_list`. Display results as a formatted table with columns: Name, Description, Tags.

**`/forge search <keyword>`**
Call `forge_search` with the keyword. Display matching packages as a table.

**`/forge info <package-name>`**
Call `forge_info` with the package name. Display the description and a formatted parameter table showing: Name, Type, Required, Default, Description.

**`/forge run <package-name> [key=value ...]`**
1. Call `forge_info` to get the schema.
2. Parse the `key=value` arguments from the user's input into a params object. String arrays should be accepted as `key='["a","b"]'` or `key=a,b` (split on comma).
3. Check which required params are missing. Ask the user to supply them before proceeding.
4. Call `forge_run` with the package name and collected params.
5. If the result contains an `error` field, display it clearly and stop.
6. If the result contains a `warnings` array, display each warning.
7. Read the `constraints` field first — these are rules you MUST follow throughout execution.
8. Execute the `prompt` field as your immediate next action, following all constraints.

**`/forge` (no arguments)**
Call `forge_list`, display the packages, and ask the user which package they want to run.
