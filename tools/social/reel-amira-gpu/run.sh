# amira Reel: seven shots, one near-lossless clip and the phone track per shot
set -e
mkdir -p out fr; export DEV=${DEV:-GPU} FPS=25; W=${W:-1080}; H=${H:-1920}
one() { S=$1; N=$2; T=$3; mkdir -p fr/$S; $PY src/amira.py cut.json $S fr/$S $W $H 14 "${RNG:-range($N)}" $T 2>&1 | grep -E "FRAME|GPU|Error" | awk 'NR<4||NR%25==0' || true
  ls fr/$S/0*.png | wc -l; ffmpeg -loglevel error -y -framerate 25 -i fr/$S/%04d.png -c:v libx264 -crf 9 -preset fast -pix_fmt yuv444p out/$S.mp4; [ -e fr/$S/0000.json ] && tar cf out/$S-track.tar -C fr/$S $(cd fr/$S; ls *.json) || true; echo DONE $S; }
( one O4 62 tv/call; one A3 121; one A6 138 ) & ( one L3 60 tv/A6; one L2 55 tv/call; one A1 118; one A5 116 ) & wait
ls -la out
