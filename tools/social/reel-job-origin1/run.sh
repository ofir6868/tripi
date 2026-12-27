set -eo pipefail
free -g | sed -n 2p; df -h . | tail -1
pip -q install -U diffusers accelerate transformers sentencepiece bitsandbytes 2>&1 | tail -1
python3 -c "import torch,diffusers,transformers;print(torch.__version__,diffusers.__version__,transformers.__version__,torch.cuda.get_device_name())"
export PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True
python3 g.py 2>&1 | grep -viE "warn|deprecat|it/s" || true
rm -rf ~/.cache/huggingface/hub/models--black-forest-labs*
MODEL=Lite python3 k2v.py 2>&1 | grep -viE "warn|deprecat|it/s" || true
MODEL=Pro python3 k2v.py 2>&1 | grep -viE "warn|deprecat|it/s" || true
ls out | wc -l
