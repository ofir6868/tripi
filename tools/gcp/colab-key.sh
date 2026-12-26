# One time: lets GitHub render TripMaker's Reels on Ofir's Google Colab, with no PC and no
# key in GitHub or in a chat. Run it in Google Cloud Shell (shell.cloud.google.com, works from a phone):
#   curl -fsSL https://raw.githubusercontent.com/ofir6868/tripi/main/tools/gcp/colab-key.sh | bash
# It asks for one or two codes. Their links are fixed: LINKS=1 bash tools/gcp/colab-key.sh prints them.
# Link 1 (only where the shell is not signed in) is Google Cloud for this run; link 2 is the Colab key.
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
W=$(mktemp -d); trap 'rm -rf "$W"' EXIT; chmod 700 "$W"
cat > "$W/code.py" <<'PY'
# code.py cloud|colab DIR : asks for the code of that sign-in link and trades it. The two links are
# fixed (link() below), so they can be sent in a chat: the phone app cuts a long link it prints itself.
import base64, glob, hashlib, json, os, re, sys, urllib.error, urllib.parse, urllib.request
which, W = sys.argv[1:3]; B = 'https://www.googleapis.com/auth/'; V = 'tripmaker-reels-on-colab-one-time-phone-sign-in'
def out(s): print(s, file=sys.stderr, flush=True)
def client():
    if which == 'colab':
        c = json.load(open(glob.glob(W + '/v/lib/python3*/site-packages/colab_cli/oauth_config.json')[0]))['installed']
        return c['client_id'], c['client_secret'], 'https://sdk.cloud.google.com/applicationdefaultauthcode.html', B + 'colaboratory'
    t = open(os.environ['SDK'] + '/lib/googlecloudsdk/core/config.py').read()
    f = lambda k: re.search(k + r"\s*=\s*\(?\s*'([^']+)'", t).group(1)
    return f('CLOUDSDK_CLIENT_ID'), f('CLOUDSDK_CLIENT_NOTSOSECRET'), 'https://sdk.cloud.google.com/authcode.html', B + 'cloud-platform'
ID, SECRET, BACK, SCOPE = client()
def link():
    q = dict(client_id=ID, redirect_uri=BACK, response_type='code', scope='email ' + SCOPE, prompt='consent', token_usage='remote', code_challenge_method='S256',
             code_challenge=base64.urlsafe_b64encode(hashlib.sha256(V.encode()).digest()).rstrip(b'=').decode())
    if which == 'colab': q['access_type'] = 'offline'
    return 'https://accounts.google.com/o/oauth2/auth?' + urllib.parse.urlencode(q)
if len(sys.argv) > 3: print(link()); sys.exit()
name = 'CODE 1 (Google Cloud)' if which == 'cloud' else 'CODE 2 (Colab)'
tty = open('/dev/tty', 'r+b', buffering=0)
for _ in range(5):
    print('\n' + name + ' - paste it and press Enter: ', end='', file=sys.stderr, flush=True)
    code = re.sub(r'\s', '', tty.readline().decode(errors='ignore'))
    if not code: continue
    try:
        r = json.load(urllib.request.urlopen('https://oauth2.googleapis.com/token', urllib.parse.urlencode(dict(code=code, client_id=ID, client_secret=SECRET,
            redirect_uri=BACK, grant_type='authorization_code', code_verifier=V)).encode(), timeout=60))
    except urllib.error.HTTPError as e:
        out('Google did not accept it (%s). Open the same link again for a fresh code.' % json.load(e).get('error')); continue
    got = set(r.get('scope', '').split())
    if SCOPE not in got: out('The permission line was not ticked, or this is the code of the other link. Open the link again.'); continue
    if which == 'colab' and any('cloud-platform' in s or 'drive' in s for s in got): out('More than Colab was approved, so this key is not kept. Open the link again.'); continue
    print(r['access_token'] if which == 'cloud' else json.dumps(dict(refresh_token=r['refresh_token'])), end=''); sys.exit(0)
sys.exit(1)
PY
export SDK=$(gcloud info --format='value(installation.sdk_root)' 2>/dev/null)
python3 -m venv "$W/v" && "$W/v/bin/pip" install -q --disable-pip-version-check --no-deps google-colab-cli==0.8.1 >/dev/null
if [ -n "${LINKS:-}" ]; then python3 "$W/code.py" cloud "$W" link; python3 "$W/code.py" colab "$W" link; exit 0; fi
# The Google Cloud phone app opens a shell that is not signed in. Then the first code gives this run,
# and only it, an hour of access; nothing of it is saved. Never revoke it: that would sign out gcloud on his PC too.
IN=""
if ! gcloud auth print-access-token >/dev/null 2>&1; then
  IN=$(python3 "$W/code.py" cloud "$W") || { say "Not signed in. Run the same line again."; exit 1; }
  export CLOUDSDK_AUTH_ACCESS_TOKEN="$IN"
  say "Good, code 1 works."
fi
say "Getting ready (about a minute)..."
P=""
for X in $(gcloud projects list --format='value(projectId)'); do
  if gcloud services list --enabled --project "$X" --format='value(config.name)' 2>/dev/null | grep -qx colaboratory.googleapis.com; then P=$X; break; fi
done
[ -n "$P" ] || { say "No project with the Colab API turned on was found."; exit 1; }
SEO=$(gcloud projects list --filter='name:seo-bot' --format='value(projectId)' --limit=1)
[ -n "$SEO" ] || { say "seo-bot not found: run tools/seo/google-setup.sh first"; exit 1; }
SA="seo-bot@$SEO.iam.gserviceaccount.com"
gcloud services enable secretmanager.googleapis.com --project "$P" -q
python3 "$W/code.py" colab "$W" > "$W/key" || { say "Nothing was saved. Run the same line again."; exit 1; }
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
say "COLAB_KEY_OK - done, you can close this window."
}
main
