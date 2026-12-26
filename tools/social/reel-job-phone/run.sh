set -e
export DEV=GPU
for a in 0 1 2; do $PY h_alpha.py out/H 1080 1920 48 $a 3 2>&1 | grep -E "Error|DEVICE|Saved.*0\.png" & done; wait
ls out/H | wc -l; du -sh out; [ $(ls out/H | wc -l) -ge 150 ]
