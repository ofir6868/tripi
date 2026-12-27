set -eo pipefail
pip -q install -U diffusers gguf accelerate transformers peft sentencepiece ftfy 2>&1 | tail -1
python3 -c "import torch,diffusers;print(torch.__version__,diffusers.__version__,torch.cuda.get_device_name())"
H=https://huggingface.co; Q=${Q:-Q5_K_M}; g(){ curl -sfL --retry 5 --create-dirs -o $1 $2; }
g hi.gguf $H/neuregex/Bernini-R-GGUF/resolve/main/bernini_r_high_noise_14B-$Q.gguf &
g lo.gguf $H/neuregex/Bernini-R-GGUF/resolve/main/bernini_r_low_noise_14B-$Q.gguf &
g hi.safetensors $H/rzgar/Bernini-R-LightX2V-4step-loras/resolve/main/Bernini-R_LightX2V_high_noise.safetensors &
g lo.safetensors $H/rzgar/Bernini-R-LightX2V-4step-loras/resolve/main/Bernini-R_LightX2V_low_noise.safetensors &
hf download ByteDance/Bernini-R-Diffusers --include "text_encoder/*" "tokenizer/*" "vae/*" "scheduler/*" "transformer/config.json" --local-dir cfg > /dev/null & wait
ls -la *.gguf *.safetensors cfg/*; PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True python3 bern.py 2>&1 | grep -viE "warn|deprecat"
