set -eo pipefail
nvidia-smi | sed -n 9,10p; free -g | sed -n 2p; pip -q install -U diffusers accelerate transformers sentencepiece peft 2>&1 | tail -1
export PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True
python3 g.py 2>&1 | grep -viE "warn|deprecat|it/s" || true; mv out/reg*.jpg data/; ls data | wc -l
python3 train.py 2>&1 | grep -viE "warn|deprecat|it/s" || true
python3 test.py 2>&1 | grep -viE "warn|deprecat|it/s" || true
ls out | wc -l
