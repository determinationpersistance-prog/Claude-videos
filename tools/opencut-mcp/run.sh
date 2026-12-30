#!/bin/bash
# Launches opencut-mcp (stdio). Expects the clone next to this repo, as the
# SessionStart hook and the environment setup script make it. stdout is the
# MCP channel: nothing else may print to it.
set -euo pipefail
here="$(cd "$(dirname "$0")/../.." && pwd)"
mcp="${OPENCUT_MCP_DIR:-$here/../opencut-mcp}"
export PATH="$HOME/.bun/bin:$PATH"
if [ -z "${OPENCUT_CHROMIUM_PATH:-}" ]; then
  for c in /opt/pw-browsers/chromium-*/chrome-linux64/chrome; do
    [ -x "$c" ] && export OPENCUT_CHROMIUM_PATH="$c"
  done
fi
# The server opens the editor at startup, so wait for the dev server (up to 2 min).
url="${OPENCUT_BASE_URL:-http://localhost:3000}"
for _ in $(seq 1 120); do
  curl -s --noproxy '*' -o /dev/null "$url" && break
  sleep 1
done
cd "$mcp"
exec bunx tsx src/index.ts
