#!/bin/bash
# Installs VoxCPM (https://github.com/OpenBMB/VoxCPM, Apache-2.0 text-to-speech and
# voice cloning, Malay included) with the VoxCPM2 weights. Needs about 15 GB of disk
# and access to PyPI and huggingface.co. Everything goes outside this repo:
#   $VOXCPM_HOME (default ~/.voxcpm)
# Safe to re-run: finished parts are kept and partial downloads resume.
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
home="${VOXCPM_HOME:-$HOME/.voxcpm}"
py="$home/venv/bin/python"
model="$home/VoxCPM2"
base=https://huggingface.co/openbmb/VoxCPM2/resolve/7936080b41163874f38610f46f438e2c0757f9fd
mkdir -p "$model"

# VoxCPM needs Python < 3.13. requirements.txt pins torch 2.8.0: newer releases
# dropped torch.jit.script, which VoxCPM 2.0.3 uses at import.
install_packages() {
  [ -x "$py" ] || uv venv -q --python 3.12 "$home/venv"
  UV_HTTP_TIMEOUT=300 uv pip install -q --python "$py" -r "$here/requirements.txt"
}

fetch() { # file [sha256]
  local out="$model/$1"
  [ -f "$out" ] && return 0
  curl -fsSL --retry 4 -C - -o "$out.part" "$base/$1"
  if [ -n "${2:-}" ] && ! echo "$2  $out.part" | sha256sum -c --quiet -; then
    rm -f "$out.part"
    echo "Checksum mismatch for $1; run setup again." >&2
    return 1
  fi
  mv "$out.part" "$out"
}

echo "Installing VoxCPM into $home (about 15 GB)..."
pids=()
install_packages & pids+=($!)
for f in config.json special_tokens_map.json tokenization_voxcpm2.py tokenizer.json tokenizer_config.json; do
  fetch "$f" & pids+=($!)
done
fetch audiovae.pth 94b5d51e107e0507d4acc976cfdadb64edd6fd06d1f751dadbf2fd1594274bf1 & pids+=($!)
fetch model.safetensors f7f964cfa9da23653baec6e6f7750719977ad944ed9f95fe52fe3a620506891d & pids+=($!)
failed=0
for pid in "${pids[@]}"; do wait "$pid" || failed=1; done
[ "$failed" = 0 ] || { echo "Setup failed; see the errors above." >&2; exit 1; }

"$py" -W ignore -c 'import voxcpm'
echo "Try: $here/run.sh design --control \"young woman, cheerful\" --text \"Hai semua!\" --output raw/vo.wav"
