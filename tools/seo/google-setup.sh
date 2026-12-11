# Keyless Google access for the indexing runs of tripmaker.co.il and practik.co.il.
# Paste into Google Cloud Shell (shell.cloud.google.com). Safe to run again.
# Makes: project "seo-bot", a service account, and a GitHub OIDC trust that only
# ofir6868/tripi and ofir6868/practik-law, on main, can use. No key, no billing.
set -eu
# A new project's IAM can take a few minutes to accept calls: retry quietly for ~5 minutes.
r(){ for i in $(seq 1 15); do "$@" 2>/tmp/seo-err && return 0; echo "waiting for Google ($i/15)..."; sleep 20; done; cat /tmp/seo-err; return 1; }
P=$(gcloud projects list --filter="name:seo-bot" --format="value(projectId)" --limit=1)
[ -n "$P" ] || { P="seo-bot-$(date +%s | tail -c 7)"; gcloud projects create "$P" --name=seo-bot; }
gcloud config set project "$P" -q
N=$(gcloud projects describe "$P" --format="value(projectNumber)")
r gcloud services enable iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com \
  searchconsole.googleapis.com siteverification.googleapis.com indexing.googleapis.com
SA="seo-bot@$P.iam.gserviceaccount.com"
gcloud iam service-accounts describe "$SA" >/dev/null 2>&1 || \
  r gcloud iam service-accounts create seo-bot --display-name="SEO bot (GitHub Actions)"
gcloud iam workload-identity-pools describe github --location=global >/dev/null 2>&1 || \
  r gcloud iam workload-identity-pools create github --location=global --display-name=GitHub
MAP="google.subject=assertion.sub,attribute.repository_id=assertion.repository_id"
COND="assertion.repository_id in ['1325951569','1125533688'] && assertion.ref == 'refs/heads/main'"
if gcloud iam workload-identity-pools providers describe github-repos --location=global --workload-identity-pool=github >/dev/null 2>&1; then
  r gcloud iam workload-identity-pools providers update-oidc github-repos --location=global --workload-identity-pool=github \
    --attribute-mapping="$MAP" --attribute-condition="$COND"
else
  r gcloud iam workload-identity-pools providers create-oidc github-repos --location=global --workload-identity-pool=github \
    --issuer-uri=https://token.actions.githubusercontent.com --attribute-mapping="$MAP" --attribute-condition="$COND"
fi
for R in 1325951569 1125533688; do
  r gcloud iam service-accounts add-iam-policy-binding "$SA" --role=roles/iam.workloadIdentityUser -q \
    --member="principalSet://iam.googleapis.com/projects/$N/locations/global/workloadIdentityPools/github/attribute.repository_id/$R" >/dev/null
done
echo; echo "SEO_SETUP_OK projects/$N/locations/global/workloadIdentityPools/github/providers/github-repos $SA"
