set -eo pipefail
pip -q install -U diffusers transformers accelerate hf_transfer 2>&1 | tail -1
python3 gen.py jobs.json 2>&1 | grep -viE "warn|deprecat|it/s|s/it"
