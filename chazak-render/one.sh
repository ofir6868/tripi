s=$1; spp=$2; part=$3; $PY -u chazak.py cut.json $s fr ${RW:-1080} ${RH:-1920} $spp all $part > out/$s-${part%/*}.log 2>&1 || { tail -5 out/$s-${part%/*}.log; exit 1; }
tail -1 out/$s-${part%/*}.log
