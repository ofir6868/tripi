# The body of .github/workflows/colab-render.yml. Prints no project, account or key.
set -euo pipefail
KEY=""; P=""; N=0
for X in $(gcloud projects list --format='value(projectId)'); do
  echo "::add-mask::$X"; N=$((N+1))
  if K=$(gcloud secrets versions access latest --secret colab-render-key --project "$X" 2>/dev/null); then P=$X; KEY=$K; break; fi
done
if [ -z "$KEY" ]; then echo "NO_KEY_YET (looked in $N projects): run tools/gcp/colab-key.sh once in Google Cloud Shell"; exit 1; fi
echo "::add-mask::$KEY"; echo "::add-mask::$(printf '%s' "$KEY" | jq -r .refresh_token)"
export COLAB_KEY="$KEY" COLAB_PROJECT="$P"
python -m pip install -q requests && python -m pip install -q --no-deps google-colab-cli==0.8.1
python tools/social/colab/render.py check
URL="https://x-access-token:${GH_TOKEN}@github.com/${GITHUB_REPOSITORY}.git"
if [ -z "${JOB:-}" ]; then echo "KEY_OK. No job was given, so nothing to render."; exit 0; fi
git clone -q --depth 1 -b "${JOB%%:*}" "$URL" "$RUNNER_TEMP/job"
OUT="$RUNNER_TEMP/out"; python tools/social/colab/render.py "$RUNNER_TEMP/job/${JOB#*:}" "$OUT" "${GPU:-L4,T4}"
cd "$OUT"; find . -size +95M -print -delete | sed 's/^/too big for GitHub, left out: /'
echo '{"git":{"deploymentEnabled":false}}' > vercel.json
git init -q -b render-out; git config user.name tripmaker-render; git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git add -A; git commit -qm "render [skip ci]"; git push -q --force "$URL" render-out; echo "RENDER_OK on the branch render-out"
