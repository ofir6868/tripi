# One time: lets GitHub render TripMaker's Reels on Ofir's Google Colab, with no PC and no
# key in GitHub or in a chat. Run it in Google Cloud Shell (shell.cloud.google.com, works from a phone):
#   curl -fsSL https://raw.githubusercontent.com/ofir6868/tripi/main/tools/gcp/colab-key.sh | bash
# (In the phone app it first asks for a Google Cloud sign-in, for this one run.)
# It prints a Google link; approve ONLY the Colab line, copy the code Google shows, paste it here.
#
# What it makes: a Google key that can create, use and delete Colab machines and nothing else
# (no Gmail, Drive or Cloud), kept in Secret Manager of the project that has the Colab API on.
# Only the keyless seo-bot identity can read it, and only runs of this repo on main can be seo-bot
# (tools/seo/google-setup.sh). Reader: .github/workflows/colab-render.yml. Free: 1 secret version of 6.
# To undo: myaccount.google.com/connections > Google Auth Library > delete, and delete the secret.
main(){
set -eu
NAME=colab-render-key
say(){ printf '\n%s\n' "$*"; }
# the Google Cloud phone app opens a shell that is not signed in: sign in here, and out again at the end
IN=""
if ! gcloud auth print-access-token >/dev/null 2>&1; then
  say "SIGN-IN 1 of 2: Google Cloud. Open the link below, approve, copy the code, paste it here."
  env -u CLOUD_SHELL -u DEVSHELL_PROJECT_ID -u DEVSHELL_CLIENT_PORT gcloud auth login --no-launch-browser </dev/tty || true
  gcloud auth print-access-token >/dev/null 2>&1 || { say "Not signed in. Run the same line again."; exit 1; }
  IN=$(gcloud config get-value account 2>/dev/null)
  say "Signed in. Now the Colab key."
fi
P=""
for X in $(gcloud projects list --format='value(projectId)'); do
  if gcloud services list --enabled --project "$X" --format='value(config.name)' 2>/dev/null | grep -qx colaboratory.googleapis.com; then P=$X; break; fi
done
[ -n "$P" ] || { say "No project with the Colab API turned on was found."; exit 1; }
SEO=$(gcloud projects list --filter='name:seo-bot' --format='value(projectId)' --limit=1)
[ -n "$SEO" ] || { say "seo-bot not found: run tools/seo/google-setup.sh first"; exit 1; }
SA="seo-bot@$SEO.iam.gserviceaccount.com"
say "Getting ready (about a minute)..."
gcloud services enable secretmanager.googleapis.com --project "$P" -q
W=$(mktemp -d); trap 'rm -rf "$W"' EXIT; chmod 700 "$W"
python3 -m venv "$W/v" && "$W/v/bin/pip" install -q --disable-pip-version-check --no-deps google-colab-cli==0.8.1 >/dev/null
cat > "$W/key.py" <<'PY'
import base64, glob, hashlib, json, secrets, sys, urllib.error, urllib.parse, urllib.request
C = json.load(open(glob.glob(sys.argv[1] + '/v/lib/python3*/site-packages/colab_cli/oauth_config.json')[0]))['installed']
COLAB = 'https://www.googleapis.com/auth/colaboratory'
BACK = 'https://sdk.cloud.google.com/applicationdefaultauthcode.html'
tty = open('/dev/tty', 'r+b', buffering=0) if len(sys.argv) < 3 else None
def out(s): print(s, file=sys.stderr, flush=True)
def ask(q):
    print(q, end='', file=sys.stderr, flush=True)
    return (tty.readline().decode() if tty else sys.stdin.readline()).strip()
for _ in range(3):
    v = secrets.token_urlsafe(64)
    q = dict(response_type='code', client_id=C['client_id'], redirect_uri=BACK, scope='openid https://www.googleapis.com/auth/userinfo.email ' + COLAB,
             state=secrets.token_urlsafe(16), code_challenge=base64.urlsafe_b64encode(hashlib.sha256(v.encode()).digest()).rstrip(b'=').decode(),
             code_challenge_method='S256', prompt='consent', token_usage='remote', access_type='offline')
    out('\nCOLAB SIGN-IN (the last one). Open this link and approve Colab:\n\n' + C['auth_uri'] + '?' + urllib.parse.urlencode(q) + '\n')
    code = ask('Paste the code from Google here and press Enter: ')
    if not code: continue
    try:
        r = json.load(urllib.request.urlopen(C['token_uri'], urllib.parse.urlencode(dict(code=code, client_id=C['client_id'], client_secret=C['client_secret'],
            redirect_uri=BACK, grant_type='authorization_code', code_verifier=v)).encode(), timeout=60))
    except urllib.error.HTTPError as e:
        out('Google did not accept that code (%s). Trying again with a new link.' % json.load(e).get('error')); continue
    got = set(r.get('scope', '').split())
    if COLAB not in got: out('The Colab line was not ticked. Trying again with a new link.'); continue
    if any('cloud-platform' in s or 'drive' in s for s in got): out('More than Colab was approved, so this key is not kept. Trying again.'); continue
    print(json.dumps(dict(refresh_token=r['refresh_token'])), end=''); sys.exit(0)
sys.exit(1)
PY
python3 "$W/key.py" "$W" ${COLAB_KEY_TEST:+test} > "$W/key" || { say "Nothing was saved. Run the same line again."; exit 1; }
say "Saving..."
# a service that was just turned on can refuse for a minute or two
r(){ for i in 1 2 3 4 5 6 7 8; do "$@" >/dev/null 2>"$W/err" && return 0; sleep 15; done; cat "$W/err"; say "Not saved. Run the same line again."; exit 1; }
gcloud secrets describe "$NAME" --project "$P" >/dev/null 2>&1 || r gcloud secrets create "$NAME" --project "$P" --replication-policy=automatic -q
r gcloud secrets versions add "$NAME" --project "$P" --data-file="$W/key" -q
# one live version is enough, and keeps it inside the free six
for V in $(gcloud secrets versions list "$NAME" --project "$P" --filter='state=ENABLED' --sort-by=~createTime --format='value(name.basename())' | tail -n +2); do
  gcloud secrets versions destroy "$V" --secret "$NAME" --project "$P" -q >/dev/null 2>&1
done
r gcloud secrets add-iam-policy-binding "$NAME" --project "$P" --member="serviceAccount:$SA" --role=roles/secretmanager.secretAccessor --condition=None -q
[ -z "$IN" ] || gcloud auth revoke "$IN" >/dev/null 2>&1 || true
say "COLAB_KEY_OK - done, you can close this window."
}
main
