s=$1; spp=$2; $PY -u achalta.py cut.json $s fr ${RW:-1080} ${RH:-1920} $spp ${WHAT:-all} > out/$s.log 2>&1 || { tail -5 out/$s.log; exit 1; }
tail -1 out/$s.log; ls fr/${s}_*.json >/dev/null 2>&1 && cp fr/${s}_*.json out/
ls fr/${s}_*.png | sort | sed "s/.*/file '..\/&'/" > out/$s.txt; ffmpeg -loglevel error -y -r 15 -f concat -safe 0 -i out/$s.txt -c:v libx264 -preset slow -crf 7 -pix_fmt yuv444p out/$s.mkv && rm out/$s.txt; ls -la out/$s.mkv
