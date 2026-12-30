#!/bin/bash
# Installs headless Blender (the official `bpy` wheel from PyPI) with the
# Scenario, Mantle Skin and Stride Skin extensions, plus the
# conceptual-smooth-rigging skill. Everything goes outside this repo:
#   $BLENDER_HOME (default ~/.blender-tools)  and  ~/.claude/skills
# The upstream sources are fetched at pinned commits, not copied into this repo.
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
home="${BLENDER_HOME:-$HOME/.blender-tools}"
py="$home/venv/bin/python"
skill="$HOME/.claude/skills/conceptual-smooth-rigging"
mkdir -p "$home/src" "$HOME/.claude/skills"

fetch() { # owner/repo commit
  local dir="$home/src/${1#*/}"
  [ -d "$dir/.git" ] || git init -q "$dir"
  if [ "$(git -C "$dir" rev-parse -q --verify HEAD || true)" != "$2" ]; then
    git -C "$dir" fetch -q --depth 1 "https://github.com/$1" "$2"
    git -C "$dir" checkout -q --detach FETCH_HEAD
  fi
}
fetch scenario-labs/blender-plugin d3889f51cf03da23b550f94cbd8d05276398c84e
fetch gokayfem/conceptual-smooth-rigging 82c346fbb85dd340042d879413f193c151f1019a

[ -x "$py" ] || uv venv -q --python 3.13 "$home/venv"
uv pip install -q --python "$py" bpy==5.2.3 numpy scipy

# Build the Scenario extension ZIP (wheels are SHA-256 checked by its own tool).
plugin="$home/src/blender-plugin"
zip="$home/scenario.zip"
rm -rf "$home/build"
PYTHONPATH="$plugin/tools" "$py" -B - "$plugin/scenario" "$home/build" "$home/wheels" <<'PY'
import sys
from pathlib import Path
from wheel_bundle import prepare_source
source, build, cache = map(Path, sys.argv[1:])
prepare_source(source, build, cache=cache)
PY
cli="$("$py" -c 'import bpy; print(bpy.utils.system_resource("SCRIPTS"))' | tail -1)/addons_core/bl_pkg/cli/blender_ext.py"
"$py" "$cli" \
  build --source-dir "$home/build" --output-filepath "$zip"
rm -rf "$home/build"

rm -rf "$skill"
cp -r "$home/src/conceptual-smooth-rigging/skills/conceptual-smooth-rigging" "$skill"

BLENDER_USER_RESOURCES="$home/profile" "$py" "$here/install_extensions.py" \
  "$zip" "$skill"/assets/mantle_skin-*.zip "$skill"/assets/stride_skin-*.zip
echo "Run scripts with: $here/run.sh your_script.py"
