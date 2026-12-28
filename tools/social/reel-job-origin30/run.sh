set -eo pipefail
free -g | sed -n 2p; pip -q install -U diffusers accelerate transformers sentencepiece 2>&1 | tail -1
export PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True
python3 g.py 2>&1 | grep -viE "warn|deprecat|it/s" || true
ls out | wc -l
