#!/usr/bin/env bash
PACKAGES_DIR="${CLAUDE_PLUGIN_ROOT}/packages"

if [ ! -d "$PACKAGES_DIR" ]; then
  exit 0
fi

COUNT=0
for dir in "$PACKAGES_DIR"/*/; do
  name=$(basename "$dir")
  if [[ "$name" != _* ]]; then
    COUNT=$((COUNT + 1))
  fi
done

if [ "$COUNT" -gt 0 ]; then
  echo "PromptForge ready — ${COUNT} packages available. Use /forge list to browse or /forge run <name> [params] to execute."
fi
