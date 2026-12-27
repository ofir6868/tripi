set -eo pipefail
free -g | sed -n 2p; python3 gup.py; pip -q install -U diffusers gguf accelerate transformers sentencepiece 2>&1 | tail -1
export PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True
B=https://huggingface.co/jayn7/WAN2.2-I2V_A14B-DISTILL-LIGHTX2V-4STEP-GGUF/resolve/main; Q=Q5_K_M
( curl -sfL --retry 5 -o hi.gguf $B/high_noise_260412/wan2.2_i2v_A14b_high_noise_lightx2v_4step_720p_260412-$Q.gguf ) &
( curl -sfL --retry 5 -o lo.gguf $B/low_noise_260412/wan2.2_i2v_A14b_low_noise_lightx2v_4step_720p_260412-$Q.gguf ) &
curl -sfL --retry 5 --create-dirs -o cfg/vae/diffusion_pytorch_model.safetensors https://huggingface.co/Wan-AI/Wan2.2-I2V-A14B-Diffusers/resolve/main/vae/diffusion_pytorch_model.safetensors
wait; ls -la *.gguf
python3 wantext.py wanjobs.json 2>&1 | grep -viE "warn|deprecat|it/s|torchao" || true
NS=2 python3 i2v.py 2>&1 | grep -viE "warn|deprecat|torchao"; rm -f out/latents.pt
rm -rf in; mkdir in; python3 gup.py; ls -la out out/up
