nvidia-smi | sed -n 3,4p
(uv venv -q --python 3.11 /content/cb && uv pip install -q --python /content/cb/bin/python chatterbox-tts setuptools"<81" && timeout 900 /content/cb/bin/python cb.py) > out/cb.log 2>&1 || true
tail -5 out/cb.log
(uv venv -q --python 3.12 /content/vo && uv pip install -q --python /content/vo/bin/python vllm==0.34.0 vllm-omni==0.34.0) > out/vo-install.log 2>&1 || true
tail -3 out/vo-install.log
/content/vo/bin/python -c "import torch;print(torch.__version__,torch.cuda.is_available())" 2>&1 | tail -2
cd /content; nohup /content/vo/bin/vllm serve bosonai/higgs-tts-3-4b --omni --dtype half --port 8095 > /content/vo.log 2>&1 &
cd /content/job
for i in $(seq 1 60); do curl -sf localhost:8095/health >/dev/null && break; pgrep -f "vllm serve" >/dev/null || break; sleep 10; done
/content/vo/bin/python hg.py || true
grep -iE "error|memory|exception" /content/vo.log | tail -15 | cut -c1-400; tail -c 6000 /content/vo.log > out/vo.log; pkill -f "vllm serve" || true
