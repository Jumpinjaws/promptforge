#!/usr/bin/env bash
set -e
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"

echo "Building PromptForge MCP server..."
cd "$ROOT_DIR"
npm run build
echo "Build complete. Output: mcp-server/dist/"
