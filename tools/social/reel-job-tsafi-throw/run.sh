set -eo pipefail
free -g | sed -n 2p; pip -q install -U diffusers gguf accelerate 2>&1 | tail -1
python3 -c "import torch,diffusers;print(torch.__version__,diffusers.__version__,torch.cuda.get_device_name())"
mkdir -p out; pip -q install -U transformers sentencepiece 2>&1 | tail -1; python3 draw.py 2>&1 | grep -viE 'warn|it/s|Fetching' || true
B=https://huggingface.co/jayn7/WAN2.2-I2V_A14B-DISTILL-LIGHTX2V-4STEP-GGUF/resolve/main; Q=${Q:-Q4_K_S}
curl -sfL --retry 5 -o hi.gguf $B/high_noise_1030/wan2.2_i2v_A14b_high_noise_lightx2v_4step_1030-$Q.gguf &
curl -sfL --retry 5 -o lo.gguf $B/low_noise/wan2.2_i2v_A14b_low_noise_lightx2v_4step-$Q.gguf & wait
curl -sfL --retry 5 --create-dirs -o cfg/vae/diffusion_pytorch_model.safetensors https://huggingface.co/Wan-AI/Wan2.2-I2V-A14B-Diffusers/resolve/main/vae/diffusion_pytorch_model.safetensors
ls -la *.gguf cfg/vae; PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True python3 i2v.py 2>&1 | grep -viE "warn|deprecat"
