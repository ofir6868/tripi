"""Render a job on a GPU machine of Google Colab and bring the result back.
   python render.py JOB_DIR OUT_DIR [ACCELERATORS, first that Google gives: L4,T4]
JOB_DIR holds run.sh, which runs on the machine inside the job folder and leaves its result in out/.
bpy 5.3.1 and numpy, scipy and pillow are ready there as $PY. Env: COLAB_KEY (json with refresh_token), COLAB_PROJECT.
The machine is always deleted at the end. Nothing of the key, the project or the account is printed."""
import base64, io, json, os, shlex, sys, tarfile, time, urllib.parse, uuid
import requests
HERE = os.path.dirname(os.path.abspath(__file__)); T0 = time.time()
API = os.environ.get('COLAB_API', 'https://colaboratory.googleapis.com/mcp')
MAX_MIN = int(os.environ.get('MAX_MINUTES', '90')); _tok = {'t': '', 'end': 0}
def log(*a): print('%5.0f' % (time.time() - T0), *a, flush=True)

def token():
    if time.time() > _tok['end'] - 120:
        import importlib.util
        d = list(importlib.util.find_spec('colab_cli').submodule_search_locations)[0]; c = json.load(open(d + '/oauth_config.json'))['installed']
        r = requests.post(c['token_uri'], data=dict(client_id=c['client_id'], client_secret=c['client_secret'], grant_type='refresh_token',
                          refresh_token=json.loads(os.environ['COLAB_KEY'])['refresh_token']), timeout=60)
        if r.status_code != 200: raise SystemExit('KEY_REFUSED by Google (%s): run tools/gcp/colab-key.sh again in Cloud Shell' % r.json().get('error'))
        _tok.update(t=r.json()['access_token'], end=time.time() + r.json()['expires_in'])
    return _tok['t']

def call(tool, **args):
    for n in range(5):
        try:
            r = requests.post(API, headers={'authorization': 'Bearer ' + token(), 'content-type': 'application/json', 'accept': 'application/json, text/event-stream',
                              'x-goog-user-project': os.environ['COLAB_PROJECT']}, json=dict(jsonrpc='2.0', id=1, method='tools/call', params=dict(name=tool, arguments=args)), timeout=290)
            t = r.text
            if 'event-stream' in r.headers.get('content-type', ''): t = [l[5:] for l in t.splitlines() if l.startswith('data:')][-1]
            j = json.loads(t); res = j.get('result', j)
        except (requests.RequestException, ValueError, IndexError) as e: res = {'isError': True, 'content': [{'text': type(e).__name__}]}
        msg = ' '.join(c.get('text', '') for c in res.get('content', []) or []) if res.get('isError') else ''
        if msg and any(k in msg for k in ('Quota exceeded', 'DEADLINE', 'UNAVAILABLE', 'Timeout', 'ConnectionError', 'JSONDecodeError')): time.sleep(20); continue
        break
    if res.get('isError') or res.get('error'): return {'fail': safe(msg or res.get('error', {}).get('message', 'error'))}
    return res.get('structuredContent') or {}
def safe(s):
    for x in (os.environ.get('COLAB_PROJECT'), _tok['t']): s = s.replace(x, '***') if x else s
    import re; return re.sub(r'\d{9,}', '<n>', s)[:300]

def main(job, out, accs='L4,T4'):
    assert os.path.exists(job + '/run.sh'), 'the job has no run.sh'
    rt = None
    for acc in accs.split(','):
        r = call('create_runtime', requestId=str(uuid.uuid4()), runtime=dict(runtimeSpec=dict(variant='VARIANT_GPU', accelerator=acc, shape='SHAPE_STANDARD')))
        log(acc, r.get('fail', 'ready'))
        if 'fail' not in r: rt = r; break
    if not rt: raise SystemExit('Google gave no GPU machine')
    name = rt['name']
    try: work(name, job, out)
    finally:
        for _ in range(4):
            r = call('delete_runtime', name=name, allowMissing=True)
            if 'fail' not in r: break
            time.sleep(10)
        log('machine deleted' if 'fail' not in r else 'MACHINE NOT DELETED: ' + r['fail'])

def work(name, job, out):
    s = call('create_session', parent=name, session={}, sessionId='r' + uuid.uuid4().hex[:8])
    if 'fail' in s: raise SystemExit('no session: ' + s['fail'])
    def ex(code):
        r = call('execute_code', session=s['name'], executionId=str(uuid.uuid4()), code=code)
        if r.get('executionError'): raise SystemExit('on the machine: ' + str(r['executionError'].get('value'))[:500])
        return r
    b = io.BytesIO()
    with tarfile.open(fileobj=b, mode='w:xz') as t:
        t.add(job, 'job', filter=lambda i: None if '__pycache__' in i.name or i.name.startswith('job/.git') else i); t.add(HERE + '/machine.sh', 'machine.sh')
    B = base64.b64encode(b.getvalue()).decode(); k = 700_000; parts = [B[i:i + k] for i in range(0, len(B), k)]
    for i, p in enumerate(parts): must(ex(f"open('/content/in.b64','{'a' if i else 'w'}').write('{p}'); print('ok')"))
    must(ex("import base64,io,os,shutil,subprocess,tarfile\nshutil.rmtree('/content/job',ignore_errors=True)\ntarfile.open(fileobj=io.BytesIO(base64.b64decode(open('/content/in.b64').read())),mode='r:xz').extractall('/content',filter='data')\n"
            "subprocess.Popen('bash /content/machine.sh > /content/log 2>&1; echo $? > /content/done', shell=True, start_new_session=True)\nprint('ok')"))
    log('job sent, %.1f MB' % (len(b.getvalue()) / 1e6)); seen = 0; bad = 0
    while True:
        r = ex(f"import os,time\nt=time.time()\nwhile time.time()-t<25 and not os.path.exists('/content/done'): time.sleep(1)\ns=open('/content/log',errors='replace').read()\nprint(s[{seen}:][-6000:],end='')\nprint('\\n@@',len(s),open('/content/done').read().strip() if os.path.exists('/content/done') else '-')")
        txt, sep, tail = r.get('stdout', '').rpartition('\n@@ ')
        if not sep:
            bad += 1; log('no answer', r.get('fail', ''))
            if bad > 8: raise SystemExit('lost the machine')
            time.sleep(10); continue
        bad = 0; n, d = tail.split()[:2]; seen = int(n)
        if txt.strip(): log(txt.strip())
        if d != '-': break
        if time.time() - T0 > MAX_MIN * 60: raise SystemExit('stopped after %d minutes' % MAX_MIN)
    if d != '0': raise SystemExit('the job failed on the machine')
    n = int(must(ex("import os\nprint(os.path.getsize('/content/res.tar'),'ok')")).split()[0]); D = direct(name, n) or slow(ex, n)
    os.makedirs(out, exist_ok=True); tarfile.open(fileobj=io.BytesIO(D)).extractall(out, filter='data'); log('result back, %.1f MB' % (n / 1e6))

def must(r):
    if 'ok' not in r.get('stdout', ''): raise SystemExit('step failed: ' + r.get('fail', json.dumps(r)[:200]))
    return r['stdout']
def direct(name, n):
    """straight from the machine's own address: seconds instead of minutes, where the network allows it"""
    c = call('get_runtime', name=name).get('connectionInfo') or {}
    if not c.get('url'): return None
    try:
        r = requests.get(c['url'].rstrip('/') + '/api/contents/content/res.tar', params={'authuser': '0', 'colab-runtime-proxy-token': c['token'], 'content': '1'}, timeout=(20, 300))
        D = base64.b64decode(r.json()['content']) if r.status_code == 200 else b''
    except Exception as e: log('direct download failed:', type(e).__name__); return None
    log('direct download', r.status_code, len(D)); return D if len(D) == n else None
def slow(ex, n):
    D = b''; k = 700_000; bad = 0
    while len(D) < n:
        r = ex(f"import base64,sys\nf=open('/content/res.tar','rb');f.seek({len(D)})\nprint(base64.b64encode(f.read({k})).decode())\nprint(base64.b64encode(f.read({k})).decode(),file=sys.stderr)")
        if r.get('outputTruncated') or not r.get('stdout', '').strip():
            bad += 1; k = k * 2 // 3 if r.get('outputTruncated') else k; time.sleep(3)
            if bad > 20: raise SystemExit('could not bring the result back')
            continue
        D += base64.b64decode(r['stdout']) + base64.b64decode(r.get('stderr', '') or '')
    return D
if __name__ == '__main__':
    if sys.argv[1] == 'check':
        s = call('get_subscription'); log('Colab answers: ' + s.get('fail', s.get('tier', '?'))); sys.exit('fail' in s)
    main(*sys.argv[1:4])
