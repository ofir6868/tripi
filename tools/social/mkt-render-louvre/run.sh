set -e
export DEV=${DEV:-GPU} TEXDIR=$PWD/tex; mkdir -p out fr tex; P=${PAR:-3}; N=510
for k in $(seq 0 $((P-1))); do a=$((N*k/P)); b=$((N*(k+1)/P)); THR=2 TIMES=$PWD/out/times.jsonl $PY -u gpu_run.py $DEV src/louvre.py fr ${RW:-1080} ${RH:-1920} ${SPP:-24} ${WHAT:-$a-$b} > out/log_$k.txt 2>&1 & done; wait
ls fr/*.png | wc -l
ffmpeg -loglevel error -y -framerate 30 -pattern_type glob -i 'fr/l_*.png' -c:v libx264 -preset slow -crf 7 -pix_fmt yuv444p out/louvre.mkv; ls -la out
