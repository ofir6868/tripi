#!/usr/bin/env bash
# The last provider of the drawing chain (tools/social/ai-art.js): FLUX.2 [klein] 4B, the
# model Cloudflare runs, drawn on this machine's CPU by stable-diffusion.cpp. No account,
# no key, no quota, but slow: a 4-core GitHub runner took 30 minutes for a full 768x768
# picture (Dec 12 2026). So it draws small (about 0.3 megapixels, ~12 minutes) and scales up
# to the size asked for; ai-art.js redraws such a picture with a better provider on a
# later run. Weights (~9 GB, openly licensed and ungated on Hugging Face) and the program
# are fetched into $ART_CPU_DIR (default ~/.cache/tripmaker-art-cpu) in about 20 seconds.
#
# Called by ai-art.js with: ART_PROMPT_FILE ART_OUT ART_W ART_H ART_SEED ART_REFS
# (one reference path per line). Exit 75 = can't draw here (e.g. a download failed).
set -euo pipefail
DIR="${ART_CPU_DIR:-$HOME/.cache/tripmaker-art-cpu}"
SD_TAG=master-1233-571e42f
SD_ZIP="sd-master-571e42f-bin-Linux-Ubuntu-24.04-x86_64.zip"
HF=https://huggingface.co
mkdir -p "$DIR"
fetch() { # url file
  [ -s "$DIR/$2" ] && return 0
  curl -fsSL --retry 3 -o "$DIR/$2.part" "$1" && mv "$DIR/$2.part" "$DIR/$2"
}
{
  fetch "https://github.com/leejet/stable-diffusion.cpp/releases/download/$SD_TAG/$SD_ZIP" sd.zip &
  fetch "$HF/leejet/FLUX.2-klein-4B-GGUF/resolve/main/flux-2-klein-4b-Q8_0.gguf" klein-4b-Q8_0.gguf &
  fetch "$HF/unsloth/Qwen3-4B-GGUF/resolve/main/Qwen3-4B-Q8_0.gguf" qwen3-4b-Q8_0.gguf &
  fetch "$HF/black-forest-labs/FLUX.2-small-decoder/resolve/main/full_encoder_small_decoder.safetensors" flux2-vae.safetensors &
  wait
} || { echo "cpu: download failed" >&2; exit 75; }
for f in sd.zip klein-4b-Q8_0.gguf qwen3-4b-Q8_0.gguf flux2-vae.safetensors; do [ -s "$DIR/$f" ] || { echo "cpu: missing $f" >&2; exit 75; }; done
if [ ! -x "$DIR/bin/sd-cli" ]; then
  mkdir -p "$DIR/bin" && unzip -q -o "$DIR/sd.zip" -d "$DIR/bin"
  SD=$(find "$DIR/bin" -type f \( -name sd-cli -o -name sd \) | head -1)
  [ -n "$SD" ] || { echo "cpu: no sd-cli in the release" >&2; exit 75; }
  [ "$SD" = "$DIR/bin/sd-cli" ] || ln -sf "$SD" "$DIR/bin/sd-cli"
  chmod +x "$SD"
fi
REFS=()
while IFS= read -r r; do [ -n "$r" ] && REFS+=(-r "$r"); done <<< "${ART_REFS:-}"
# draw at most ~0.3 megapixels (multiples of 16), then scale up to the size asked for
read -r W H < <(python3 -c "
import math; w,h=$ART_W,$ART_H; k=min(1.0, math.sqrt(327680/(w*h)))
print(max(256,round(w*k/16)*16), max(256,round(h*k/16)*16))")
SMALL="$DIR/out-small.png"; rm -f "$SMALL"
LD_LIBRARY_PATH="$DIR/bin:$(dirname "$(readlink -f "$DIR/bin/sd-cli")"):${LD_LIBRARY_PATH:-}" \
"$DIR/bin/sd-cli" --diffusion-model "$DIR/klein-4b-Q8_0.gguf" --vae "$DIR/flux2-vae.safetensors" --llm "$DIR/qwen3-4b-Q8_0.gguf" \
  "${REFS[@]}" -p "$(cat "$ART_PROMPT_FILE")" --cfg-scale 1.0 --steps 4 --sampling-method euler \
  -W "$W" -H "$H" -s "$ART_SEED" -t "$(nproc)" --diffusion-fa -o "$SMALL" >&2
[ -s "$SMALL" ] || { echo "cpu: sd-cli wrote nothing" >&2; exit 1; }
PY="$HOME/.cache/tripmaker-art-space"   # art-space.py keeps pillow here too
python3 -c "import PIL" 2>/dev/null || [ -d "$PY/PIL" ] || python3 -m pip install -q --target "$PY" pillow >&2
PYTHONPATH="$PY:${PYTHONPATH:-}" python3 -I -c "
import sys; sys.path.insert(0, '$PY')
from PIL import Image, ImageFilter
im = Image.open('$SMALL').convert('RGB').resize(($ART_W, $ART_H), Image.LANCZOS)
im.filter(ImageFilter.UnsharpMask(radius=1.2, percent=60, threshold=2)).save('$ART_OUT')"
[ -s "$ART_OUT" ] || { echo "cpu: scaling up failed" >&2; exit 1; }
echo "engine: FLUX.2-klein-4B Q8 on CPU, drawn at ${W}x${H} (stable-diffusion.cpp $SD_TAG)"
