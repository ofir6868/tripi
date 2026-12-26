# One time: a Google key for the Hebrew voice of TripMaker's Reels (Gemini TTS, free tier).
# Google does not let a service account speak to Gemini directly, only a key bound to one. Run in Cloud Shell:
#   curl -fsSL https://raw.githubusercontent.com/ofir6868/tripi/main/tools/gcp/voice-key.sh | bash
# Makes, in the seo-bot project (no billing, so it cannot cost money): a service account "reel-voice" with no
# roles at all, and a key of it that works for the Gemini API only. The key is never printed: it goes to Secret
# Manager beside colab-render-key, and only the keyless seo-bot reads it, from main (.github/workflows/reel-voice.yml).
# Safe to run again: old keys of the same name are deleted. To undo: delete the key and the secret.
main(){
set -eu
NAME=reel-voice-key; API=generativelanguage.googleapis.com
W=$(mktemp -d); trap 'rm -rf "$W"' EXIT; chmod 700 "$W"
say(){ printf '\n%s\n' "$*"; }
# something that was just made can refuse for a minute or two
r(){ for i in 1 2 3 4 5 6; do "$@" >/dev/null 2>"$W/err" && return 0; sleep "${WAIT:-12}"; done; sed -E 's/[0-9]{9,}/<n>/g' "$W/err"; say "VOICE_KEY_FAILED at: $2 $3 $4"; exit 1; }
S=$(gcloud projects list --filter='name:seo-bot' --format='value(projectId)' --limit=1)
[ -n "$S" ] || { say "VOICE_KEY_FAILED: seo-bot project not found"; exit 1; }
[ "$(gcloud billing projects describe "$S" --format='value(billingEnabled)' 2>/dev/null)" != "True" ] || { say "VOICE_KEY_FAILED: this project has billing, so it could cost money"; exit 1; }
P=""
for X in $(gcloud projects list --format='value(projectId)'); do
  if gcloud secrets describe colab-render-key --project "$X" -q >/dev/null 2>&1; then P=$X; break; fi
done
[ -n "$P" ] || { say "VOICE_KEY_FAILED: the project that holds colab-render-key was not found"; exit 1; }
r gcloud services enable apikeys.googleapis.com "$API" --project "$S" -q
SA="reel-voice@$S.iam.gserviceaccount.com"
gcloud iam service-accounts describe "$SA" --project "$S" >/dev/null 2>&1 || r gcloud iam service-accounts create reel-voice --display-name="Reel voice (Gemini only, no roles)" --project "$S" -q
OLD=$(gcloud beta services api-keys list --project "$S" --filter="displayName=$NAME" --format='value(name)' 2>/dev/null || true)
r gcloud beta services api-keys create --display-name="$NAME" --api-target="service=$API" --service-account="$SA" --project "$S" -q
for K in $(gcloud beta services api-keys list --project "$S" --filter="displayName=$NAME" --format='value(name)'); do
  case " $(echo $OLD) " in *" $K "*) gcloud beta services api-keys delete "$K" --project "$S" -q >/dev/null 2>&1 || true;; *) NEW=$K;; esac
done
gcloud beta services api-keys get-key-string "$NEW" --project "$S" --format='value(keyString)' | tr -d '\n' > "$W/key"
[ -s "$W/key" ] || { say "VOICE_KEY_FAILED: Google gave no key"; exit 1; }
gcloud secrets describe "$NAME" --project "$P" >/dev/null 2>&1 || r gcloud secrets create "$NAME" --project "$P" --replication-policy=automatic -q
r gcloud secrets versions add "$NAME" --project "$P" --data-file="$W/key" -q
for V in $(gcloud secrets versions list "$NAME" --project "$P" --filter='state=ENABLED' --sort-by=~createTime --format='value(name.basename())' | tail -n +2); do
  gcloud secrets versions destroy "$V" --secret "$NAME" --project "$P" -q >/dev/null 2>&1
done
r gcloud secrets add-iam-policy-binding "$NAME" --project "$P" --member="serviceAccount:seo-bot@$S.iam.gserviceaccount.com" --role=roles/secretmanager.secretAccessor --condition=None -q
say "VOICE_KEY_OK - done, you can close this window."
}
main
