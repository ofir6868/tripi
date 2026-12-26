export TRES=4k DEV=GPU WEBP=1; $PY fetch.py || exit 1; T0=$(date +%s); f(){ grep --line-buffered "RENDERED\|device\|Error\|SKIP"; }
NT=.007 TL=400 LIM=$((T0+3000)) JOBS="k2,8192,4096,1200 bed,8192,4096,1000 bath,8192,4096,1000" $PY scene.py 2>&1 | f
NT=.006 TL=150 LIM=$((T0+3600)) JOBS="t_liv,2400,1600,2000 t_bed,2400,1600,2000 t_bath,2400,1600,2000" $PY scene.py 2>&1 | f
ls -la out; exit 0
