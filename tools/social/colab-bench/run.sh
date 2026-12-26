# Speed of render settings on this GPU. Start it as job = bench:<branch>:<folder>, gpu = G4,L4,A100
nvidia-smi --query-gpu=name,memory.total,driver_version --format=csv,noheader || true; nproc; O=$PWD/out; mkdir -p $O /tmp/a
S=${SETS:-1080x1920x16,1080x1920x8,900x1600x12,720x1280x8}
go() { timeout 200 $PY -u sets_run.py "$@" 2>&1 | grep -v "WARN\|Saved\|RENDERED"; }
go s10 $O 24-31 $S & go s3 $O 36-43 $S & wait; echo "both at $SECONDS s"
(cd src; true); KIND=CUDA go s10 $O/cuda 24-28 1080x1920x16
KIND=OPTIX go s10 $O/optix 24-28 1080x1920x16; echo "end at $SECONDS s"
