export TRES=4k DEV=GPU WEBP=1; $PY fetch.py || exit 1; T0=$(date +%s); f(){ grep --line-buffered "RENDERED\|device\|Error\|SKIP"; }
# TL is per 2048 px tile: an 8192x4096 panorama has 8 tiles
NT=.006 TL=60 JOBS="t_liv,2400,1600,2000 t_bed,2400,1600,2000 t_bath,2400,1600,2000" $PY scene.py 2>&1 | f
NT=.007 TL=135 LIM=$((T0+5200)) JOBS="living,8192,4096,1200 bed,8192,4096,1200 k2,8192,4096,1200 bath,8192,4096,1200" $PY scene.py 2>&1 | f
ls -la out; exit 0
