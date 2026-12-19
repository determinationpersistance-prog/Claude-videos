#!/bin/bash
# SessionStart hook (cloud sessions only): installs this repo's npm deps and
# brings up the OpenCut classic fork + opencut-mcp used by the "opencut" MCP
# server in .mcp.json. Logs go to stderr so they don't enter Claude's context.
set -euo pipefail

if [ "${CLAUDE_CODE_REMOTE:-}" != "true" ]; then
  exit 0
fi

cd "${CLAUDE_PROJECT_DIR:-.}"
repo="$(pwd)"
base="$(cd .. && pwd)"
classic="$base/opencut-classic"
mcp="$base/opencut-mcp"
hook="$repo/.claude/hooks/session-start.sh"
export PATH="$HOME/.bun/bin:$PATH"
log() { echo "[session-start] $*" >&2; }

# --- This repo's npm dependencies -------------------------------------------
npm_install() { # dir
  local dir="$1" hashes="$1/node_modules/.session-start.sha256"
  if ! sha256sum --check --status "$hashes" 2>/dev/null; then
    rm -f "$hashes"
    log "npm install in $dir"
    (cd "$dir" && npm install --no-audit --no-fund >&2)
    sha256sum "$hook" "$dir/package.json" "$dir/package-lock.json" > "$hashes" || rm -f "$hashes"
  fi
}
npm_install "$repo"
npm_install "$repo/tools/perplexity-mcp"

# --- OpenCut classic fork + opencut-mcp -------------------------------------
[ -d "$classic" ] || git clone -q --depth 1 https://github.com/kenimo49/opencut-classic.git "$classic"
[ -d "$mcp" ] || git clone -q --depth 1 https://github.com/kenimo49/opencut-mcp.git "$mcp"

# Local fixes to opencut-mcp (made against kenimo49/opencut-mcp@9771b30):
# use the preinstalled Chromium, correct split/delete/move/trim arguments,
# and have opencut_export write the file to disk. Not fatal if upstream moves on.
patch="$repo/tools/opencut-mcp/opencut-mcp.patch"
if ! git -C "$mcp" apply --reverse --check "$patch" 2>/dev/null; then
  git -C "$mcp" checkout -- src
  git -C "$mcp" apply "$patch" || log "opencut-mcp.patch did not apply; opencut tools may misbehave"
fi
[ -f "$classic/apps/web/.env.local" ] || cp "$classic/apps/web/.env.example" "$classic/apps/web/.env.local"

bun_install() { # dir manifest...
  local dir="$1" hashes="$1/node_modules/.session-start.sha256"; shift
  if ! sha256sum --check --status "$hashes" 2>/dev/null; then
    rm -f "$hashes"
    log "bun install in $dir"
    (cd "$dir" && bun install >&2)
    local files=("$hook"); local f
    for f in "$@"; do files+=("$dir/$f"); done
    sha256sum "${files[@]}" > "$hashes" || rm -f "$hashes"
  fi
}
bun_install "$classic" package.json apps/web/package.json bun.lock
bun_install "$mcp" package.json bun.lock

# Test media for opencut-mcp's scripts/demo.ts (not shipped in its repo).
if [ ! -f "$mcp/media/demo-video.mp4" ] || [ ! -f "$mcp/media/demo-bgm.mp3" ]; then
  mkdir -p "$mcp/media"
  ffmpeg -loglevel error -y -f lavfi -i testsrc2=size=1280x720:rate=30 -f lavfi -i sine=frequency=440 \
    -t 10 -c:v libx264 -pix_fmt yuv420p -c:a aac -shortest "$mcp/media/demo-video.mp4"
  ffmpeg -loglevel error -y -f lavfi -i "sine=frequency=220:duration=10" -c:a libmp3lame "$mcp/media/demo-bgm.mp3"
fi

# --- Services: Docker (Postgres/Redis) and the dev server on :3000 ----------
# Failures here are reported but don't block the session.
if ! docker info >/dev/null 2>&1; then
  log "starting dockerd"
  setsid nohup dockerd >/tmp/dockerd.log 2>&1 </dev/null &
  for _ in $(seq 1 30); do docker info >/dev/null 2>&1 && break; sleep 1; done
fi
if docker info >/dev/null 2>&1; then
  (cd "$classic" && FREESOUND_CLIENT_ID= FREESOUND_API_KEY= \
    docker compose up -d db redis serverless-redis-http >/tmp/opencut-compose.log 2>&1) \
    || log "docker compose up failed, see /tmp/opencut-compose.log"
else
  log "dockerd did not start, see /tmp/dockerd.log"
fi

if ! curl -s --noproxy '*' -o /dev/null http://localhost:3000; then
  log "starting OpenCut dev server (log: /tmp/opencut-dev.log)"
  (cd "$classic" && setsid nohup bun run dev:web >/tmp/opencut-dev.log 2>&1 </dev/null &)
fi
