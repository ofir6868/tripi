mkdir -p out k; export TIMES=$PWD/out/times.jsonl
go() { for n in 1 2; do $PY -u gpu_run.py GPU shots.py k 1080 1920 14 $1 $2 1 $3 >> $1.log 2>&1 && return; done; echo "FAIL $1" >> out/fail.txt; }
( go F 0 31; go C 0 99 ) & ( go F 31 99; go G 0 99 ) & ( go D 0 99; go E 0 99 ) & wait
for s in C D E F G; do ffmpeg -loglevel error -y -framerate 24 -i k/${s}_%03d.png -vf "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv444p" -c:v libx264 -preset slow -crf 8 -colorspace bt709 -color_range tv out/$s.mp4 || echo "MP4 $s" >> out/fail.txt; tail -n 3 $s.log > out/$s.txt; done; cp k/C_016.png out/; ls -la out; ls k | wc -l
