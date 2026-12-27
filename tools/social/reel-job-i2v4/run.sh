set -eo pipefail
free -g | sed -n 2p; pip -q install -U diffusers gguf accelerate transformers sentencepiece 2>&1 | tail -1
python3 klein.py 2>&1 | grep -viE "warn|deprecat|it/s" || echo "stills failed"; rm -rf ~/.cache/huggingface
[ -e out/r1.png ] || { mkdir -p out; cp tower.png out/ta1.png; cp tower.png out/tb1.png; cp react.png out/r1.png; }
W=https://huggingface.co/Wan-AI/Wan2.2-I2V-A14B-Diffusers/resolve/main
B=https://huggingface.co/jayn7/WAN2.2-I2V_A14B-DISTILL-LIGHTX2V-4STEP-GGUF/resolve/main; Q=${Q:-Q4_K_S}
get(){ curl -sfL --retry 5 --create-dirs -o "$1" "$2"; }
get hi.gguf $B/high_noise_1030/wan2.2_i2v_A14b_high_noise_lightx2v_4step_1030-$Q.gguf & get lo.gguf $B/low_noise/wan2.2_i2v_A14b_low_noise_lightx2v_4step-$Q.gguf &
get cfg/vae/diffusion_pytorch_model.safetensors $W/vae/diffusion_pytorch_model.safetensors &
for f in text_encoder/config.json text_encoder/model.safetensors.index.json text_encoder/model-0000{1,2,3}-of-00003.safetensors tokenizer/{special_tokens_map,tokenizer,tokenizer_config}.json tokenizer/spiece.model; do get te/$f $W/$f & done; wait
ls -la *.gguf cfg/vae te/text_encoder; python3 enc.py 2>&1 | grep -viE "warn|deprecat"; rm -rf te
WH=704x1280 NS=1 PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True python3 i2v.py 2>&1 | grep -viE "warn|deprecat"
