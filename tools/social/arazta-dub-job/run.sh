set -e
mkdir -p /tmp/a out/fr; cp tex/*.png /tmp/a/; export ORIG=$PWD/orig DEV=${DEV:-GPU} THR=2; W=${W:-1080}; H=$((W*16/9)); SPP=${SPP:-20}
printf '%s\n' m2 m4 h5 q e m1 h1 m3 h2 h3 h4 | xargs -P2 -I{} sh -c '$PY dubshots.py cut.json {} out/raw '$W' '$H' '$SPP' > out/log_{} 2>&1 || tail -5 out/log_{}; echo done {}'
cd out/raw; for s in $(ls *.png | sed 's/_[0-9]*\.png//' | sort -u); do ffmpeg -loglevel error -y -framerate 15 -i ${s}_%03d.png -c:v libx264 -crf 9 -preset slow -pix_fmt yuv444p -color_range pc ../fr/$s.mp4; done
cp e_*.json ../fr/ 2>/dev/null || true; cd ..; rm -rf raw log_*
