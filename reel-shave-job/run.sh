mkdir -p out/k; free -g | head -2; nproc
export TIMES=$PWD/out/times.jsonl
go() { $PY -u gpu_run.py GPU shots.py out/k 1080 1920 16 $1 $2 $3 $4 >> out/$1.log 2>&1 || echo "FAIL $1" >> out/fail.txt; }
( go A 0 13; go D 6 14 ) & ( go F 0 12; go C 8 24; go E 18 16 ) & ( go H 0 9; go G 10 16 ) & wait
tail -n 5 out/*.log; $PY - <<'P'
import glob,os
from PIL import Image
for p in glob.glob('out/k/*.png'): Image.open(p).convert('RGB').save(p[:-3]+'jpg',quality=93); os.remove(p)
P
