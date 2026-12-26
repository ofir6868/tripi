# Runs on the Colab machine: installs Blender once, then the job's run.sh, then packs out/.
set -e
nvidia-smi --query-gpu=name --format=csv,noheader || true
export PY=/content/v/bin/python
if [ -z "${SKIP_INSTALL:-}" ]; then
  (apt-get -qq update; apt-get -qq install -y libfribidi0 libxkbcommon0 libsm6 libice6 libxi6 libxrender1 libxxf86vm1 libxfixes3 libgl1 libegl1 libgomp1 ffmpeg) >/content/apt.log 2>&1
  pip -q install uv; uv venv -q --clear --python 3.13 /content/v; uv pip install -q --python $PY bpy==5.3.1 numpy scipy pillow
fi
echo "installed in $SECONDS s"
cd "${JOB:-/content/job}"; mkdir -p out; RC=0
timeout -k 30 "${LIMIT:-120}m" bash run.sh || RC=$?
[ $RC = 0 ] || echo "run.sh stopped with code $RC (124 = out of time); packing what out/ holds"
echo "rendered at $SECONDS s"; tar cf "${RES:-/content/res.tar}" -C out .; exit $RC
