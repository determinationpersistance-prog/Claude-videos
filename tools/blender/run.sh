#!/bin/bash
# Run a Python script inside headless Blender with the installed extensions.
home="${BLENDER_HOME:-$HOME/.blender-tools}"
export BLENDER_USER_RESOURCES="$home/profile"
exec "$home/venv/bin/python" "$(dirname "${BASH_SOURCE[0]}")/launch.py" "$@"
