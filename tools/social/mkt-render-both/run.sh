set -e
export DEV=${DEV:-GPU} TEXDIR=$PWD/tex; mkdir -p out tex; P=${PAR:-3}
one() { mkdir -p fr_$1 tex_$1; for k in $(seq 0 $((P-1))); do a=$(($3*k/P)); b=$(($3*(k+1)/P)); TEXDIR=$PWD/tex_$1 THR=2 TIMES=$PWD/out/times_$1.jsonl $PY -u gpu_run.py $DEV src/$1.py fr_$1 ${RW:-1080} ${RH:-1920} ${SPP:-24} ${WHAT:-$a-$b} > out/log_$1_$k.txt 2>&1 & done; wait
ls fr_$1/*.png | wc -l; ffmpeg -loglevel error -y -framerate 30 -pattern_type glob -i "fr_$1/$2_*.png" -c:v libx264 -preset slow -crf 7 -pix_fmt yuv444p out/$1.mkv; ls -la out; }
one louvre l 492
one days d 508
