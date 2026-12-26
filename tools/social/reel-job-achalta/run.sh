set -e
export DEV=${DEV:-GPU}; mkdir -p /tmp/a out fr; cp tex/*.png /tmp/a/
printf "%s\n" "s11 24" "s9 24" "s2 24" "s8 24" "s4 24" "s10 24" "s6 24" "s7 12" "s3 12" "s5 12" "s1 12" | xargs -P ${P:-3} -L1 bash one.sh
ls -la out
