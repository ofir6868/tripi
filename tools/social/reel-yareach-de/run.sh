# Shots of a Reel, one after the other. part.txt lines: SHOT FIRST LAST SPP
export YTEX=$PWD/tex DEV=${DEV:-GPU} THREADS=8; mkdir -p fr out; O=$PWD/fr; N=${NPROC_R:-2}; W=${W:-1080}; H=${H:-1920}; ALL=0
while read -r SHOT F0 F1 SPP; do
  [ -n "$SHOT" ] || continue
  S=$SECONDS
  if [ "$SHOT" = b ]; then (cd src; $PY -u plate_clouds.py -- $YTEX/cloudR.exr ${PW:-1900} ${PH:-2800} ${PS:-64} 28 && $PY grade_plate.py $YTEX/cloudR.exr $YTEX/cloudG.exr) > out/plate.log 2>&1 || { tail -5 out/plate.log; ALL=1; }; echo "plate $((SECONDS-S)) s"; fi
  PIDS=""; for k in $(seq 0 $((N-1))); do (cd src; exec $PY -u shot_$SHOT.py -- $O $W $H $SPP "range($F0+$k,$F1+1,$N)") > out/log_$SHOT$k.txt 2>&1 & PIDS="$PIDS $!"; done
  for p in $PIDS; do wait $p || ALL=1; done
  grep -hE "^GPU|Error|Traceback" out/log_$SHOT*.txt | sort | uniq -c | head; grep -h RENDERED out/log_${SHOT}0.txt | tail -2; echo "shot $SHOT: $(ls fr/${SHOT}_*.png 2>/dev/null | wc -l) frames, $((SECONDS-S)) s"
  ffmpeg -nostdin -loglevel error -y -framerate 30 -start_number $F0 -i fr/${SHOT}_%04d.png -c:v libx264 -preset medium -crf ${CRF:-8} -pix_fmt yuv444p10le -vf scale=out_color_matrix=bt709:out_range=tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv out/$SHOT.mp4 || ALL=1
done < part.txt
ls -la out; exit $ALL
