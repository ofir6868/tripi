export TRES=4k; $PY fetch.py || exit 1; export DEV=GPU; T0=$(date +%s)
JOBS="photo,960,547,64" $PY scene.py --notable > l0 2>&1; grep "RENDERED\|device\|Error" l0; cp out/photo.png out/test.png || { tail -30 l0; exit 1; }
NT=.004 TL=260 JOBS="photo,2560,1460,3000" $PY scene.py --notable 2>&1 | grep "RENDERED\|Error"
NT=.006 TL=200 JOBS="t_liv,2400,1600,2000 t_bed,2400,1600,2000 t_bath,2400,1600,2000" $PY scene.py 2>&1 | grep "RENDERED\|Error"
NT=.007 TL=560 LIM=$((T0+4300)) JOBS="k1,8192,4096,1200 living,8192,4096,1200 k2,8192,4096,1200 bed,8192,4096,1200 bath,8192,4096,1200" $PY scene.py 2>&1 | grep "RENDERED\|Error\|SKIP"
for n in k1 living k2 bed bath; do [ -f out/$n.png ] && $PY cube.py $n; done; ls -la out; exit 0
