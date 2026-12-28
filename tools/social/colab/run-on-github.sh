# The body of .github/workflows/colab-render.yml. Prints no project, account or key.
# `run-on-github.sh close` only deletes the machines that this same run left behind.
set -euo pipefail
export RUN_ID="$GITHUB_RUN_ID"
KEY=""; P=""; N=0
for X in $(gcloud projects list --format='value(projectId)'); do
  echo "::add-mask::$X"; N=$((N+1))
  if K=$(gcloud secrets versions access latest --secret colab-render-key --project "$X" 2>/dev/null); then P=$X; KEY=$K; break; fi
done
if [ -z "$KEY" ]; then echo "NO_KEY_YET (looked in $N projects): run tools/gcp/colab-key.sh once in Google Cloud Shell"; exit 1; fi
echo "::add-mask::$KEY"; echo "::add-mask::$(printf '%s' "$KEY" | jq -r .refresh_token)"
export COLAB_KEY="$KEY" COLAB_PROJECT="$P"
python -m pip install -q requests && python -m pip install -q --no-deps google-colab-cli==0.8.1
if [ "${1:-}" = close ]; then python tools/social/colab/render.py close; exit 0; fi
python tools/social/colab/render.py check
URL="https://x-access-token:${GH_TOKEN}@github.com/${GITHUB_REPOSITORY}.git"
if [ -z "${JOB:-}" ]; then echo "KEY_OK. No job was given, so nothing to render."; exit 0; fi
case "$JOB" in probe:*) python tools/social/colab/render.py probe "${JOB#probe:}" "${GPU:-L4,T4}"; exit 0;; esac
MODE=""; case "$JOB" in bench:*) MODE=bench; JOB=${JOB#bench:};; esac
# results of the last 12 hours stay, older ones go: the repo is public
git ls-remote --heads "$URL" 'render-out-*' | sed 's#.*refs/heads/##' | while read -r B; do
  D=$(gh api "repos/$GITHUB_REPOSITORY/commits/$B" --jq .commit.committer.date 2>/dev/null) || continue
  if [ $(( $(date +%s) - $(date -d "$D" +%s) )) -gt 43200 ]; then git push -q "$URL" --delete "$B" && echo "old result removed: $B" || true; fi
done
git clone -q --depth 1 -b "${JOB%%:*}" "$URL" "$RUNNER_TEMP/job"
# The lip sync model stops at fewer than 30 latents and the shot is lost (Dec 28: 2 of 3 shots of one run), so lift them here, before a GPU is taken.
F="$RUNNER_TEMP/job/${JOB#*:}"
if [ -f "$F/k2v.py" ] && [ -f "$F/shots.json" ]; then
  jq '[.[] | if (.latents // 32) < 30 then .latents = 30 else . end]' "$F/shots.json" > "$RUNNER_TEMP/s" && ! cmp -s <(jq . "$F/shots.json") "$RUNNER_TEMP/s" && { echo "latents below 30 lifted to 30"; cp "$RUNNER_TEMP/s" "$F/shots.json"; }
fi
# "L4" alone means a model too big for a T4: an A100 does those much faster, and Google can only give one
# while no other GPU runs, so ask for it first. Blender jobs ask L4,T4 and stay there (an A100 has no ray cores).
if [ -z "$MODE" ] && [ "${GPU:-}" = L4 ]; then GPU=A100,L4; fi
RC=0; OUT="$RUNNER_TEMP/out"; python tools/social/colab/render.py $MODE "$RUNNER_TEMP/job/${JOB#*:}" "$OUT" "${GPU:-L4,T4}" || RC=$?
[ -d "$OUT" ] || exit 1
cd "$OUT"; find . -size +95M -print -delete | sed 's/^/too big for GitHub, left out: /'
echo '{"git":{"deploymentEnabled":false}}' > vercel.json
BR="render-out-$RUN_ID"
git init -q -b "$BR"; git config user.name tripmaker-render; git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git add -A; git commit -qm "render [skip ci]"; git push -q --force "$URL" "$BR"; [ $RC = 0 ] || { echo "RENDER_PARTIAL on the branch $BR"; exit 1; }; echo "RENDER_OK on the branch $BR"
