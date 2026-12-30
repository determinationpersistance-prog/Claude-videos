#!/bin/bash
# Fetches Motion Lab (https://patch.gg/blendi/motion-lab, MIT code, ~770 MB) at a
# pinned commit next to this repo, plus a Python environment for its fitting
# tools. Needs git.patch.gg in the allowed hosts. Model weights for tracking new
# video are separate: see motion-lab/fit/README.md.
set -euo pipefail
repo="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
dir="${MOTION_LAB_DIR:-$(dirname "$repo")/motion-lab}"
venv="${BLENDER_HOME:-$HOME/.blender-tools}/fit-venv"
commit=7fc0425371abedb0ee3f83027c1f0d1d2f44f523

[ -d "$dir/.git" ] || git init -q "$dir"
if [ "$(git -C "$dir" rev-parse -q --verify HEAD || true)" != "$commit" ]; then
  git -C "$dir" fetch -q --depth 1 https://git.patch.gg/blendi/motion-lab.git "$commit"
  git -C "$dir" checkout -q --detach FETCH_HEAD
fi
[ -x "$venv/bin/python" ] || uv venv -q --python 3.12 "$venv"
uv pip install -q --python "$venv/bin/python" -r "$dir/fit/requirements.txt" -r "$dir/fit/tracking/requirements.txt"
echo "Motion Lab: $dir"
echo "Fitting Python: $venv/bin/python"
