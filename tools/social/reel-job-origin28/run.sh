# lip sync, faster kit (Dec 28): same models, seeds and steps as templates/lipsync. Downloads run beside the work, VAE in half precision,
# and on a big card (A100, G4) the model stays on it. env: LIMIT = minutes for the first stage.
set -eo pipefail
free -g | sed -n 2p; nvidia-smi --query-gpu=name,memory.total --format=csv,noheader; df -h . | tail -1
pip -q install -U diffusers accelerate transformers sentencepiece bitsandbytes gguf 2>&1 | tail -1
export PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True HF_XET_HIGH_PERFORMANCE=1 HF_HUB_DISABLE_PROGRESS_BARS=1
F='warn|deprecat|it/s|s/it|torchao'
B=https://huggingface.co/jayn7/WAN2.2-I2V_A14B-DISTILL-LIGHTX2V-4STEP-GGUF/resolve/main; Q=Q4_K_S
( python3 -c "
from huggingface_hub import snapshot_download as d
d('kandinskylab/Kandinsky-S2V-1.0-Pro-distill-Diffusers',allow_patterns=['transformer/*','vae/*','scheduler/*','modular_model_index.json'])"
  while [ $(df --output=avail -BG . | tail -1 | tr -dc 0-9) -lt 45 ] && [ ! -f stage1 ]; do sleep 10; done   # little disk: wait until the first model is gone
  curl -sfL --retry 5 -o lo.part $B/low_noise/wan2.2_i2v_A14b_low_noise_lightx2v_4step-$Q.gguf && mv lo.part lo.gguf
  curl -sfL --retry 5 --create-dirs -o cfg/vae/diffusion_pytorch_model.safetensors https://huggingface.co/Wan-AI/Wan2.2-I2V-A14B-Diffusers/resolve/main/vae/diffusion_pytorch_model.safetensors
  python3 -c "
from huggingface_hub import snapshot_download as d
d('Wan-AI/Wan2.2-I2V-A14B-Diffusers',allow_patterns=['text_encoder/*','tokenizer/*','transformer/config.json','vae/config.json'])"
  curl -sfL --retry 5 -o hi.part $B/high_noise_1030/wan2.2_i2v_A14b_high_noise_lightx2v_4step_1030-$Q.gguf && mv hi.part hi.gguf || true ) >fetch.log 2>&1 &
FETCH=$!
nvidia-smi --query-gpu=utilization.gpu,memory.used --format=csv,noheader,nounits -l 20 > smi.txt 2>/dev/null & SMI=$!
python3 g.py 2>&1 | grep -viE "$F" || true
rm -rf ~/.cache/huggingface/hub/models--black-forest-labs*
MODEL=Pro LIMIT=30 python3 k2v.py 2>&1 | grep -viE "$F" || true
rm -rf ~/.cache/huggingface/hub/models--kandinskylab*; touch stage1; echo "stage 1 done at $SECONDS s"; awk -F, '{u+=$1;if($2>m)m=$2;n++}END{if(n)print "GPU busy",u/n"%, most memory",m,"MB"}' smi.txt; kill $SMI || true
wait $FETCH || { tail -5 fetch.log; false; }
python3 wantext.py wanjobs.json 2>&1 | grep -viE "$F" || true
python3 refine.py 2>&1 | grep -viE "$F" || true
# the shots without speech
[ -s shots.pt ] && grep -q frames wanjobs.json && [ -f hi.gguf ] && WH=704x1280 NS=1 OUT=out python3 i2v.py 2>&1 | grep -viE "$F" || true
for f in out/s3w*.mp4 out/s3gs-*-r55.mp4; do n=$(basename $f .mp4); mkdir -p u/$n; R=$(ffprobe -v error -select_streams v -show_entries stream=r_frame_rate -of csv=p=0 $f); python3 up.py $f u/$n f && ffmpeg -nostdin -y -loglevel error -r $R -i u/$n/f_%03d.png -vf scale=out_range=tv:out_color_matrix=bt709,format=yuv444p -c:v libx264 -crf 9 out/$n-up.mp4; done || true
echo "all done at $SECONDS s"; ls out | wc -l
