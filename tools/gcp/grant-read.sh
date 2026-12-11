# Read-only Google Cloud access for TripMaker's automated runs, with no key and no PC.
# Paste into Google Cloud Shell (shell.cloud.google.com, works from a phone). Safe to run again.
#
# Gives the existing seo-bot service account (made by tools/seo/google-setup.sh) READ-ONLY
# roles on every project of yours that has a Google Maps / Places API turned on:
#   Monitoring Viewer (request counts, 429s), Service Usage Viewer (which APIs, quotas),
#   Browser (see the project exists). No edit, no billing, no secrets, no keys.
# After it, .github/workflows/gcp-read.yml writes the numbers to the gcp-status branch.
# To undo: remove the three roles from seo-bot@... in IAM of that project.
set -eu
SA=$(gcloud iam service-accounts list --project "$(gcloud projects list --filter='name:seo-bot' --format='value(projectId)' --limit=1)" \
      --filter='email~^seo-bot@' --format='value(email)' --limit=1)
[ -n "$SA" ] || { echo "seo-bot not found: run tools/seo/google-setup.sh first"; exit 1; }
DONE=""
for P in $(gcloud projects list --format='value(projectId)'); do
  case "$P" in seo-bot-*) continue;; esac
  ON=$(gcloud services list --enabled --project "$P" --format='value(config.name)' 2>/dev/null \
       | grep -E '^(places|places-backend|maps-backend|geocoding-backend|routes|directions-backend|distance-matrix-backend|maps-embed-backend)\.googleapis\.com$' || true)
  [ -n "$ON" ] || continue
  for R in roles/monitoring.viewer roles/serviceusage.serviceUsageViewer roles/browser; do
    gcloud projects add-iam-policy-binding "$P" --member="serviceAccount:$SA" --role="$R" --condition=None -q >/dev/null
  done
  DONE="$DONE $P"
done
[ -n "$DONE" ] || { echo "No project with a Maps/Places API was found in this account."; exit 1; }
echo; echo "GCP_READ_OK$DONE"
