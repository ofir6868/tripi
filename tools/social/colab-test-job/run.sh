set -e
$PY -u run_job.py plan.json
cd out/hd; for s in s3 s10; do ls ${s}_*.png | sort | sed "s/.*/file '&'/" > $s.txt; ffmpeg -loglevel error -y -r 15 -f concat -safe 0 -i $s.txt -c:v libx264 -crf 14 -pix_fmt yuv420p $s.mp4; done
rm -f *.txt; ls *.png | sed -n '2~4p' >/dev/null; for f in *.png; do case $f in s3_051.png|s10_039.png) ;; *) rm $f;; esac; done
