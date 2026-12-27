set -e
export DEV=${DEV:-GPU}; mkdir -p /tmp/a out fr; cp tex/* /tmp/a/
printf "%s\n" "s9 24" "s8 24" "s4 24" "s10 24" "s6 24" | xargs -P ${P:-3} -L1 bash one.sh
ls -la out
