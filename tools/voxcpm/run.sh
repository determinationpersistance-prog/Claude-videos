#!/bin/bash
# Run the VoxCPM CLI on the weights setup.sh installed:
#   run.sh design|clone|batch [options]    (run.sh design --help lists them)
set -euo pipefail
home="${VOXCPM_HOME:-$HOME/.voxcpm}"
cli="$home/venv/bin/voxcpm"
[ -x "$cli" ] || { echo "VoxCPM is not installed; run $(dirname "${BASH_SOURCE[0]}")/setup.sh" >&2; exit 1; }

case "${1:-}" in
  design|clone|batch)
    cmd="$1"; shift
    # The denoiser is a separate ModelScope download, only needed for --denoise.
    defaults=(--model-path "$home/VoxCPM2" --no-optimize)
    case " $* " in *" --denoise "*) ;; *) defaults+=(--no-denoiser) ;; esac
    exec "$cli" "$cmd" "${defaults[@]}" "$@" ;;
  *) exec "$cli" "$@" ;;
esac
