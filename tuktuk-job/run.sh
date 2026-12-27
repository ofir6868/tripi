# 8 friends on one tuk-tuk. FR="range(0,608)" or a list; writes out/part_N.mkv (near lossless) and out/index.txt
export DEV=${DEV:-GPU} THREADS=6 MBLUR=1; W=${W:-1080}; H=${H:-1920}; [ -f part.env ] && . ./part.env; N=${N:-3}; SPP=${SPP:-24}; mkdir -p out fr; PIDS=""
$PY - "$FR" $N <<'P'
import sys; f = list(eval(sys.argv[1])); n = int(sys.argv[2])
for k in range(n): open(f'list{k}', 'w').write(','.join(map(str, f[k::n]))+(',' if len(f[k::n]) == 1 else ''))
P
nvidia-smi --query-gpu=name,memory.total --format=csv 2>/dev/null; nproc
for k in $(seq 0 $((N-1))); do timeout ${MYLIMIT:-6000} $PY -u gpu_run.py $DEV src/scene.py -- $PWD/fr $W $H $SPP "$(sed 's/,$//' list$k)" > out/log$k.txt 2>&1 & PIDS="$PIDS $!"; done
( while sleep 60; do echo "$(date +%T) $(ls fr | wc -l) frames"; done ) & T=$!
RC=0; for p in $PIDS; do wait $p || RC=1; done; kill $T
grep -hE "^GPU|Error|Traceback" out/log*.txt | sort | uniq -c | head
ls fr/*.png | sort > all.txt; split -l 110 -d all.txt sp_
for s in sp_*; do mkdir -p q_$s; i=0; while read -r p; do ln -s "$PWD/$p" $(printf "q_$s/%04d.png" $i); i=$((i+1)); done < $s; ffmpeg -nostdin -loglevel error -y -framerate 30 -start_number 0 -i q_$s/%04d.png -c:v libx264 -preset medium -crf ${CRF:-9} -pix_fmt yuv444p10le -vf scale=out_color_matrix=bt709:out_range=tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv out/part_${s#sp_}.mkv || RC=1; done
sed 's/.*f_0*\([0-9]\)/\1/; s/.png//' all.txt > out/index.txt; ls -la out; exit $RC
