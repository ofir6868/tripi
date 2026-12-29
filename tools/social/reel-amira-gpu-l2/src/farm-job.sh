#!/bin/bash
# amira Reel, a few frames of one shot at full size. env: SHOT, RANGE (python), TV (folder under reels-amira/tv or empty), OUTD, W, H, SPP, FPS
P=/mnt/project-files/instagram/reels-amira; L=/tmp/amira; mkdir -p $L/src $L/out/$OUTD/$SHOT $P/$OUTD/$SHOT
python3 -c "import bpy" 2>/dev/null || python3 -m pip install -q bpy==5.3.1 2>&1 | tail -2
rm -rf $L/src-$$; cp -r $P/src $L/src-$$; cp $P/cut.json $L/cut-$$.json; T=; [ -n "$TV" ] && { mkdir -p $L/tv; cp -r $P/tv/$TV $L/tv/ ; T=$L/tv/$TV; }
( while sleep 20; do rsync -a --ignore-existing --exclude '*.tmp*' $L/out/$OUTD/$SHOT/ $P/$OUTD/$SHOT/ 2>/dev/null || cp -n $L/out/$OUTD/$SHOT/[0-9][0-9][0-9][0-9].* $P/$OUTD/$SHOT/ 2>/dev/null; done ) & C=$!
FPS=${FPS:-25} timeout 3400 python3 $L/src-$$/amira.py $L/cut-$$.json $SHOT $L/out/$OUTD/$SHOT ${W:-1080} ${H:-1920} ${SPP:-14} "[i for i in $RANGE if not __import__('os').path.exists('$P/$OUTD/$SHOT/%04d.png'%i)]" $T; R=$?
kill $C 2>/dev/null || true; for f in $L/out/$OUTD/$SHOT/[0-9][0-9][0-9][0-9].*; do cp -n "$f" $P/$OUTD/$SHOT/ ; done; exit $R
