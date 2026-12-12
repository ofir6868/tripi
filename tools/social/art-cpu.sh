#!/usr/bin/env bash
# The last provider of the drawing chain (tools/social/ai-art.js): FLUX.2 [klein] 4B, the
# model Cloudflare runs, drawn on this machine's CPU by stable-diffusion.cpp. No account,
# no key, no quota; a GitHub Actions runner draws a 1088x1360 slide in a few minutes.
# Weights (~9 GB, all openly licensed and ungated on Hugging Face) and the program are
# fetched once into $ART_CPU_DIR (default ~/.cache/tripmaker-art-cpu, which the
# workflows keep with actions/cache).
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
# the sizes must be multiples of 16
W=$(( (ART_W + 8) / 16 * 16 )); H=$(( (ART_H + 8) / 16 * 16 ))
LD_LIBRARY_PATH="$DIR/bin:$(dirname "$(readlink -f "$DIR/bin/sd-cli")"):${LD_LIBRARY_PATH:-}" \
"$DIR/bin/sd-cli" --diffusion-model "$DIR/klein-4b-Q8_0.gguf" --vae "$DIR/flux2-vae.safetensors" --llm "$DIR/qwen3-4b-Q8_0.gguf" \
  "${REFS[@]}" -p "$(cat "$ART_PROMPT_FILE")" --cfg-scale 1.0 --steps 4 --sampling-method euler \
  -W "$W" -H "$H" -s "$ART_SEED" -t "$(nproc)" --diffusion-fa -o "$ART_OUT" >&2
[ -s "$ART_OUT" ] || { echo "cpu: sd-cli wrote nothing" >&2; exit 1; }
echo "engine: FLUX.2-klein-4B Q8 on CPU (stable-diffusion.cpp $SD_TAG)"
