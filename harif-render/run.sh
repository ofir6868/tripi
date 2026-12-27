set -e
export DEV=${DEV:-GPU}; mkdir -p /tmp/a out fr; cp tex/*.png /tmp/a/; SPP=${SPP:-12}
cat > pack.sh <<'P'
s=$1; ls fr/${s}_*.png | grep -v tmp | sort | sed "s/.*/file '..\/&'/" > out/$s.txt; [ -s out/$s.txt ] && ffmpeg -loglevel error -y -r 15 -f concat -safe 0 -i out/$s.txt -c:v libx264 -preset slow -crf 7 -pix_fmt yuv444p out/$s.mkv && rm out/$s.txt; cp fr/${s}_*.json out/ 2>/dev/null || true
P
printf "%s\n" ${SHOTS:-s9 s11 s4 s7 s1 s5 s2 s10 s3 s6 s8} | xargs -P ${P:-3} -I{} bash -c "$PY -u harif.py cut.json {} fr ${RW:-1080} ${RH:-1920} $SPP > out/{}.log 2>&1 || tail -5 out/{}.log; bash pack.sh {}; tail -1 out/{}.log"
ls -la out
