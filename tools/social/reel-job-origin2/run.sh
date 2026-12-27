set -eo pipefail
free -g | sed -n 2p
pip -q install -U diffusers accelerate transformers sentencepiece bitsandbytes gguf 2>&1 | tail -1
export PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True
F='warn|deprecat|it/s|torchao'
MODEL=Pro LIMIT=50 python3 k2v.py 2>&1 | grep -viE "$F" || true
MODEL=Lite LIMIT=14 python3 k2v.py 2>&1 | grep -viE "$F" || true
ls out/*-P1.mp4 >/dev/null 2>&1 || sed -i 's/-P/-L/g' refine.json
rm -rf ~/.cache/huggingface/hub/models--kandinskylab*
B=https://huggingface.co/jayn7/WAN2.2-I2V_A14B-DISTILL-LIGHTX2V-4STEP-GGUF/resolve/main; Q=Q4_K_S
curl -sfL --retry 5 -o lo.gguf $B/low_noise/wan2.2_i2v_A14b_low_noise_lightx2v_4step-$Q.gguf
curl -sfL --retry 5 --create-dirs -o cfg/vae/diffusion_pytorch_model.safetensors https://huggingface.co/Wan-AI/Wan2.2-I2V-A14B-Diffusers/resolve/main/vae/diffusion_pytorch_model.safetensors
python3 wantext.py wanjobs.json 2>&1 | grep -viE "$F" || true
python3 refine.py 2>&1 | grep -viE "$F" || true
ls out | wc -l
