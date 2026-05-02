#!/usr/bin/env bash
set -e
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"
PLUGINS_DIR="$HOME/.claude/plugins/local"

echo "📦 Installing dependencies and building MCP server..."
cd "$ROOT_DIR"
npm install

echo "🔗 Linking plugin to $PLUGINS_DIR/promptforge..."
mkdir -p "$PLUGINS_DIR"
if [ -L "$PLUGINS_DIR/promptforge" ]; then
  rm "$PLUGINS_DIR/promptforge"
fi
ln -s "$ROOT_DIR" "$PLUGINS_DIR/promptforge"

echo ""
echo "✅ Done! Next steps:"
echo "   1. Restart Claude Code"
echo "   2. Open Settings → Plugins"
echo "   3. Enable 'promptforge'"
echo "   4. Run: /forge list"
