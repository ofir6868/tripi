set -eo pipefail
pip -q install -U diffusers accelerate transformers sentencepiece 2>&1 | tail -1
python3 g.py 2>&1 | grep -viE "warn|deprecat|it/s"
