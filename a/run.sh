export TRES=4k DEV=GPU WEBP=1; $PY fetch.py || exit 1; T0=$(date +%s); f(){ grep --line-buffered "RENDERED\|device\|Error\|SKIP"; }
NT=.004 TL=200 JOBS="photo,2560,1460,3000" $PY scene.py --notable 2>&1 | f
NT=.007 TL=400 LIM=$((T0+2700)) JOBS="k1,8192,4096,1200 living,8192,4096,1200" $PY scene.py 2>&1 | f
ls -la out; exit 0
