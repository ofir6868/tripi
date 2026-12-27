set -e
export DEV=${DEV:-GPU}; mkdir -p /tmp/a out fr; cp tex/*.png /tmp/a/
printf "%s\n" "s11 16 0/2" "s11 16 1/2" "s4 16 0/1" "s7 16 0/1" "s2 16 0/1" "s1 16 0/1" "s10 16 0/1" "s5 16 0/1" "s6 16 0/1" "s3 16 0/1" "s8 16 0/1" | xargs -P ${P:-3} -L1 bash one.sh || echo "SOME SHOT FAILED"
for s in s1 s2 s3 s4 s5 s6 s7 s8 s10 s11; do ls fr/${s}_*.png | grep -v tmp | sort | sed "s/.*/file '..\/&'/" > out/$s.txt; [ -s out/$s.txt ] && ffmpeg -loglevel error -y -r 15 -f concat -safe 0 -i out/$s.txt -c:v libx264 -preset slow -crf 7 -pix_fmt yuv444p out/$s.mkv && rm out/$s.txt; done
ls -la out
