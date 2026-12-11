# Read-only Google Cloud access for TripMaker's automated runs, with no key and no PC.
# Paste into Google Cloud Shell (shell.cloud.google.com, works from a phone). Safe to run again.
#
# Gives the existing seo-bot service account (made by tools/seo/google-setup.sh) READ-ONLY
# roles on every project of yours that has a Google Maps / Places API turned on:
#   Monitoring Viewer (request counts, 429s), Service Usage Viewer (which APIs, quotas),
#   Browser (see the project exists), Service Usage Consumer (Monitoring bills its free reads
#   to a project with billing, and the bot's own has none). No edit, no secrets, no keys.
# Also turns on the free Monitoring / Resource Manager / Service Usage APIs the reads need.
# After it, .github/workflows/gcp-read.yml writes the numbers to the gcp-status branch.
# To undo: remove the four roles from seo-bot@... in IAM of that project.
set -eu
SEO=$(gcloud projects list --filter='name:seo-bot' --format='value(projectId)' --limit=1)
[ -n "$SEO" ] || { echo "seo-bot not found: run tools/seo/google-setup.sh first"; exit 1; }
SA="seo-bot@$SEO.iam.gserviceaccount.com"
# the bot's own project bills its API calls (all free): let it look projects and usage up
gcloud services enable cloudresourcemanager.googleapis.com serviceusage.googleapis.com monitoring.googleapis.com --project "$SEO" -q
DONE=""
for P in $(gcloud projects list --format='value(projectId)'); do
  case "$P" in seo-bot-*) continue;; esac
  ON=$(gcloud services list --enabled --project "$P" --format='value(config.name)' 2>/dev/null \
       | grep -E '^(places|places-backend|maps-backend|geocoding-backend|routes|directions-backend|distance-matrix-backend|maps-embed-backend)\.googleapis\.com$' || true)
  [ -n "$ON" ] || continue
  gcloud services enable monitoring.googleapis.com --project "$P" -q
  for R in roles/monitoring.viewer roles/serviceusage.serviceUsageViewer roles/serviceusage.serviceUsageConsumer roles/browser; do
    gcloud projects add-iam-policy-binding "$P" --member="serviceAccount:$SA" --role="$R" --condition=None -q >/dev/null
  done
  DONE="$DONE $P"
done
[ -n "$DONE" ] || { echo "No project with a Maps/Places API was found in this account."; exit 1; }
echo; echo "GCP_READ_OK$DONE"
