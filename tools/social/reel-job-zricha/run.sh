set -e
uv pip install -q --python $PY OpenEXR opencv-python-headless
export PEOPLE=$PWD/people FONT=$PWD/src/Rubik.ttf DEV=${DEV:-GPU}
nproc; free -g | head -2
$PY -u farm.py 1080 1920 ${SPP:-20} ${PAR:-2}
