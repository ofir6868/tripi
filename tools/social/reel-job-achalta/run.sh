set -e
export DEV=${DEV:-GPU}; mkdir -p /tmp/a out fr; cp tex/* /tmp/a/
printf "%s\n" "s11 24" "s2 24" "s1 24" | xargs -P ${P:-3} -L1 bash one.sh
ls -la out
