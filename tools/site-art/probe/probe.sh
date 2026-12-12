#!/usr/bin/env bash
# One-off research run 2 (art providers): HF Space API + FLUX.2 klein on this runner's CPU.
set -u
PART="${2:-all}"
OUT="${1:-probe-out}"; mkdir -p "$OUT"; OUT=$(cd "$OUT" && pwd)
node -e "const d=require('./tools/site-art/draw.js');const fs=require('fs');fs.writeFileSync('$OUT/p-build.txt',d.TZAFI_POSES.build);fs.writeFileSync('$OUT/p-jan.txt',d.MONTHS.january)"
REF=$PWD/tools/site-art/tzafi-ref.png
echo "== HF space API =="
python3 -m pip install -q gradio_client >/dev/null 2>&1
for sp in black-forest-labs/FLUX.2-klein-4B black-forest-labs/FLUX.2-klein-9B black-forest-labs/flux-3-image-klein; do
  echo "--- $sp"
  curl -s -m 30 "https://huggingface.co/api/spaces/$sp" | python3 -c "import json,sys;x=json.load(sys.stdin);r=x.get('runtime') or {};print('stage',r.get('stage'),'hw',(r.get('hardware') or {}).get('current'),'sdk',x.get('sdk'),x.get('sdkVersion'))"
  curl -s -m 30 "https://huggingface.co/spaces/$sp/raw/main/app.py" | grep -nE "def |gr\.(Image|Gallery|Slider|Number|Textbox|Checkbox|File)|api_name|duration|max_|MAX" | head -60
  timeout 120 python3 -c "
from gradio_client import Client
c=Client('$sp'); c.view_api(print_info=True)" 2>&1 | head -80
done
[ "$PART" = space ] && exit 0
echo "== sd.cpp on CPU =="
D=$RUNNER_TEMP/sdcpp; mkdir -p $D && cd $D
t0=$(date +%s)
curl -sL -o sd.zip https://github.com/leejet/stable-diffusion.cpp/releases/download/master-1233-571e42f/sd-master-571e42f-bin-Linux-Ubuntu-24.04-x86_64.zip && unzip -q -o sd.zip && ls -la | head -20
HF=https://huggingface.co
curl -sL -o klein.gguf $HF/leejet/FLUX.2-klein-4B-GGUF/resolve/main/flux-2-klein-4b-Q8_0.gguf &
curl -sL -o qwen.gguf $HF/unsloth/Qwen3-4B-GGUF/resolve/main/Qwen3-4B-Q8_0.gguf &
curl -sL -o vae.safetensors $HF/black-forest-labs/FLUX.2-small-decoder/resolve/main/full_encoder_small_decoder.safetensors &
wait; ls -la *.gguf *.safetensors; echo "download $(( $(date +%s)-t0 ))s"
SD=$(find . -name 'sd-cli' -o -name 'sd' -type f | head -1); chmod +x "$SD"; echo "bin $SD"; "$SD" --help 2>&1 | grep -E -- "-r,|--ref|--llm|--diffusion-fa|--threads|-t," | head
run() { # name W H prompt-file
  t=$(date +%s)
  "$SD" --diffusion-model klein.gguf --vae vae.safetensors --llm qwen.gguf -r "$REF" -p "$(cat $4)" \
     --cfg-scale 1.0 --steps 4 --sampling-method euler -W $2 -H $3 -s 7 -t 4 --diffusion-fa -o "$OUT/cpu-$1.png" 2>&1 | grep -vE "^\s*\|" | tail -6
  echo "cpu $1 ${2}x$3: $(( $(date +%s)-t ))s"
}
run build 768 768 $OUT/p-build.txt
run jan 1344 768 $OUT/p-jan.txt
lscpu | grep -o -E "avx512[a-z_]*|avx2|amx[a-z_]*" | sort -u | tr '\n' ' '
