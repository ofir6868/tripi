#!/usr/bin/env bash
# One-off research run (art providers). Prints facts only; never prints a secret.
set -u
OUT="${1:-probe-out}"; mkdir -p "$OUT"
echo "== Cloudflare usage (GraphQL) =="
python3 - <<'PY'
import os, json, urllib.request, datetime
acc, tok = os.environ.get('CF_ACCOUNT_ID',''), os.environ.get('CF_AI_TOKEN','')
def post(url, body):
    r = urllib.request.Request(url, data=json.dumps(body).encode(), headers={'Authorization':'Bearer '+tok,'Content-Type':'application/json'})
    try:
        with urllib.request.urlopen(r, timeout=60) as f: return f.status, f.read().decode()
    except urllib.error.HTTPError as e: return e.code, e.read().decode()
start = (datetime.date.today()-datetime.timedelta(days=3)).isoformat()
q = '''query($a:String!,$s:Date!){viewer{accounts(filter:{accountTag:$a}){aiInferenceAdaptiveGroups(limit:200,filter:{date_geq:$s},orderBy:[date_ASC]){count sum{totalNeurons} dimensions{date modelId}}}}}'''
st, b = post('https://api.cloudflare.com/client/v4/graphql', {'query':q,'variables':{'a':acc,'s':start}})
print('graphql', st, b[:3000])
q2 = '''query($a:String!,$s:Time!){viewer{accounts(filter:{accountTag:$a}){aiInferenceAdaptiveGroups(limit:500,filter:{datetime_geq:$s},orderBy:[datetimeHour_ASC]){count sum{totalNeurons} dimensions{datetimeHour modelId}}}}}'''
st, b = post('https://api.cloudflare.com/client/v4/graphql', {'query':q2,'variables':{'a':acc,'s':start+'T00:00:00Z'}})
print('graphql-hourly', st, b[:6000])
# a 1-step 256px schnell call costs ~15 neurons: tells whether ANY model runs right now
st, b = post(f'https://api.cloudflare.com/client/v4/accounts/{acc}/ai/run/@cf/black-forest-labs/flux-1-schnell', {'prompt':'a red apple','steps':1})
print('schnell', st, b[:300] if st!=200 else 'ok')
PY
echo "== Pollinations keyless =="
curl -s -m 60 https://image.pollinations.ai/models | head -c 1500; echo
curl -s -m 60 https://gen.pollinations.ai/image/models | head -c 3000; echo
P=$(python3 -c "import urllib.parse;print(urllib.parse.quote('a cute round brass compass mascot with big eyes and an orange needle on top, white gloves, mint sneakers, 3D Pixar style, on a flat magenta background'))")
for m in "" "&model=flux" "&model=kontext"; do
  curl -s -m 180 -o "$OUT/poll$m.jpg" -w "pollinations $m %{http_code} %{content_type} %{size_download}\n" "https://image.pollinations.ai/prompt/$P?width=768&height=768&seed=7&nologo=true$m"
  sleep 50
done
echo "== HF spaces =="
for s in "FLUX.2-klein" "flux-2-klein" "FLUX.2" "klein"; do
  curl -s -m 60 "https://huggingface.co/api/spaces?search=$s&sort=likes&limit=12&full=true" | python3 -c "
import json,sys
for x in json.load(sys.stdin):
  r=x.get('runtime') or {}
  print(x['id'], x.get('likes'), x.get('sdk'), r.get('stage'), (r.get('hardware') or {}).get('current'))" 2>&1 | head -12
done
echo "== HF model files =="
for m in leejet/FLUX.2-klein-4B-GGUF unsloth/Qwen3-4B-GGUF Comfy-Org/flux2-klein-4B black-forest-labs/FLUX.2-small-decoder black-forest-labs/FLUX.2-klein-4B; do
  curl -s -m 60 "https://huggingface.co/api/models/$m?blobs=true" | python3 -c "
import json,sys
x=json.load(sys.stdin); print('$m gated=',x.get('gated'))
for f in x.get('siblings',[]):
  if any(f['rfilename'].endswith(e) for e in ('.gguf','.safetensors')): print('  ',f['rfilename'], round((f.get('size') or 0)/1e9,2),'GB')" 2>&1 | head -30
done
echo "== sd.cpp release =="
curl -s -H "Authorization: Bearer $GH_TOKEN" https://api.github.com/repos/leejet/stable-diffusion.cpp/releases/latest | python3 -c "
import json,sys; x=json.load(sys.stdin); print(x.get('tag_name')); [print(' ',a['name'],a['browser_download_url']) for a in x.get('assets',[]) if 'inux' in a['name'] or 'ubuntu' in a['name'].lower()]"
lscpu | grep -iE "model name|^CPU\(s\)|avx512f|Flags" | cut -c1-200
