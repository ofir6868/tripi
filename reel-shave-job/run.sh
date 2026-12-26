mkdir -p out k; export TIMES=$PWD/out/times.jsonl
go() { for n in 1 2; do $PY -u gpu_run.py GPU shots.py k 1080 1920 14 $1 0 1 >> $1.log 2>&1 && return; done; echo "FAIL $1" >> out/fail.txt; }
( go A; go D; go G ) & ( go H ) & ( go F; go C; go E ) & wait
for s in A C D E F G H; do ffmpeg -loglevel error -y -framerate 24 -i k/${s}_%03d.png -c:v libx264 -preset slow -crf 9 -pix_fmt yuv444p -color_range pc out/$s.mp4 || echo "MP4 $s" >> out/fail.txt; tail -n 3 $s.log > out/$s.txt; done; ls -la out; ls k | wc -l
