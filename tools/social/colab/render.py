"""Render a job on a GPU machine of Google Colab and bring the result back.
   python render.py JOB_DIR OUT_DIR [ACCELERATORS, first that Google gives: L4,T4]
   python render.py bench JOB_DIR OUT_DIR G4,A100,L4   (the same job on each kind Google gives, one after the other)
   python render.py check | close | probe N    (key works? | delete this run's machines | how many machines at once)
   python render.py probe limits L4,A100,...   (ask once for each kind, next to whatever runs; Google's own words for each no; what is given goes back at once)
JOB_DIR holds run.sh, which runs on the machine inside the job folder and leaves its result in out/.
bpy 5.3.1 and numpy, scipy and pillow are ready there as $PY. Env: COLAB_KEY (json with refresh_token), COLAB_PROJECT.
RUN_ID names this run's machine, so runs never touch each other's.
Google gives this account one GPU at a time, so a run waits in line: oldest first, by GitHub's list of runs (GH_TOKEN). A job that fails or runs out of time (120 minutes) still brings back what out/ holds. The machine is always deleted at the end. Nothing of the key, the project or the account is printed."""
import base64, io, json, os, random, re, sys, tarfile, time, urllib.parse, uuid
import requests
HERE = os.path.dirname(os.path.abspath(__file__)); T0 = time.time()
API = os.environ.get('COLAB_API', 'https://colaboratory.googleapis.com/mcp'); SITE = os.environ.get('COLAB_SITE', 'https://colab.research.google.com'); GITHUB = os.environ.get('GITHUB_API_URL', 'https://api.github.com')
RATE = {'T4': 1.32, 'L4': 2.73}  # units an hour, read 2026-12-26; an A100 took 5.33 for 33 minutes on 2026-12-28, and was 4 times faster than an L4 on lip sync
MAX_MIN = int(os.environ.get('MAX_MINUTES', '120')); WAIT_MIN = int(os.environ.get('WAIT_MINUTES', '200'))
RUN = 'gh-' + (os.environ.get('RUN_ID') or uuid.uuid4().hex[:10]); GPUS = 1  # that Google gives at once, whatever the kind; tried 2026-12-26 and 2026-12-28 (a TPU does come beside it)
FIRST = os.environ.get('FIRST') == 'true'  # next in line, whoever came before
BUSY = ('recondition', 'xhausted', 'EXHAUSTED', 'too many', 'uota', 'unavailable')
_tok = {'t': '', 'end': 0}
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
    for n in range(12):
        try:
            r = requests.post(API, headers={'authorization': 'Bearer ' + token(), 'content-type': 'application/json', 'accept': 'application/json, text/event-stream',
                              'x-goog-user-project': os.environ['COLAB_PROJECT']}, json=dict(jsonrpc='2.0', id=1, method='tools/call', params=dict(name=tool, arguments=args)), timeout=290)
            t = r.text
            if 'event-stream' in r.headers.get('content-type', ''): t = [l[5:] for l in t.splitlines() if l.startswith('data:')][-1]
            j = json.loads(t); res = j.get('result', j)
        except (requests.RequestException, ValueError, IndexError) as e: res = {'isError': True, 'content': [{'text': type(e).__name__}]}
        msg = ' '.join(c.get('text', '') for c in res.get('content', []) or []) if res.get('isError') else ''
        if msg and any(k in msg for k in ('Quota exceeded', 'DEADLINE', 'UNAVAILABLE', 'Timeout', 'ConnectionError', 'JSONDecodeError')): time.sleep(15 + 15 * random.random()); continue
        break
    if res.get('isError') or res.get('error'): return {'fail': safe(msg or res.get('error', {}).get('message', 'error'))}
    return res.get('structuredContent') or {}
def safe(s, n=300):
    for x in (os.environ.get('COLAB_PROJECT'), _tok['t']): s = s.replace(x, '***') if x else s
    return re.sub(r'\d{9,}', '<n>', re.sub(r'\S+@\S+', '<mail>', s))[:n]

def units():
    """what the account spends now: {left, rate an hour, machines}, or {} when Colab does not say"""
    try:
        r = requests.get(SITE + '/tun/m/ccu-info', params={'authuser': '0'}, headers={'authorization': 'Bearer ' + token(), 'accept': 'application/json', 'x-colab-client-agent': 'colab-cli'}, timeout=60)
        j = json.loads(r.text.removeprefix(")]}'").strip()); return dict(left=j['currentBalance'], rate=j['consumptionRateHourly'], machines=j['assignmentsCount'])
    except Exception as e: return {}
def create(acc, n):
    return call('create_runtime', requestId=str(uuid.uuid4()), runtimeId=f'{RUN}-{acc.lower()}-{n}', runtime=dict(runtimeSpec=dict(variant='VARIANT_CPU' if acc == 'CPU' else 'VARIANT_GPU', accelerator='NONE' if acc == 'CPU' else acc, shape='SHAPE_STANDARD')))
def delete(name):
    for _ in range(4):
        r = call('delete_runtime', name=name, allowMissing=True)
        if 'fail' not in r: break
        time.sleep(10)
    log('machine deleted' if 'fail' not in r else 'MACHINE NOT DELETED: ' + r['fail'])
def close():
    """delete whatever this run left behind (it was cancelled, or lost an answer); nobody else's machines"""
    for r in call('list_runtimes').get('runtimes', []):
        if r['name'].startswith(f'runtimes/{RUN}-'): delete(r['name'])

def ahead():
    """why it is not our turn yet, or '' : a GPU of ours is taken, or an older run is waiting too"""
    L = [r['name'] for r in call('list_runtimes').get('runtimes', []) if r.get('runtimeSpec', {}).get('variant') == 'VARIANT_GPU']
    if len(L) >= GPUS: return 'the GPU is taken by another run'
    me = os.environ.get('RUN_ID', ''); repo = os.environ.get('GITHUB_REPOSITORY')
    if not (repo and me.isdigit()): return ''
    try:
        J = requests.get(GITHUB + f'/repos/{repo}/actions/workflows/colab-render.yml/runs', params=dict(status='in_progress', per_page=50), headers={'authorization': 'Bearer ' + os.environ.get('GH_TOKEN', '')}, timeout=60); J = J.json()['workflow_runs'] if J.ok else log('GitHub did not say who is in line:', J.status_code) or []
    except Exception as e: log('GitHub did not say who is in line:', type(e).__name__); return ''
    J = [r for r in J if ':' in r['display_title'] and 'probe:' not in r['display_title'] and r['id'] != int(me)]
    old = [r for r in J if ('FIRST' in r['display_title'], -r['id']) > (FIRST, -int(me))]
    return '%d runs are ahead in line' % len(old) if old else ''

def machine(accs):
    n = 0; said = -99
    while True:
        why = ahead()
        if not why: n += 1
        for acc in accs.split(',') if not why else []:
            r = create(acc, n)
            if 'fail' not in r: log(acc, 'ready'); return acc, r
            if not any(k in r['fail'] for k in BUSY): raise SystemExit(f'Google refused {acc}: ' + r['fail'])
            if n == 1: log(acc, r['fail'])
        u = units()
        if u and u['left'] < 1: raise SystemExit('NO_UNITS: the Colab units of this month are used up')
        m = (time.time() - T0) / 60
        if m > WAIT_MIN: raise SystemExit('Google gave no GPU machine for %d minutes' % m)
        if m - said >= 10: said = m; log('WAITING, looking again every minute:', why or 'Google has no GPU to give right now')
        time.sleep(15 if FIRST else 45 + 30 * random.random())

def main(job, out, accs='L4,T4'):
    assert os.path.exists(job + '/run.sh'), 'the job has no run.sh'
    acc, rt = machine(accs); t = time.time(); rate = RATE.get(acc) or units().get('rate')
    try: work(rt['name'], job, out, t)
    finally:
        delete(rt['name']); m = (time.time() - t) / 60
        log('%s for %.1f min' % (acc, m) + (', about %.2f units' % (rate * m / 60) if rate else ''))

def bench(job, out, accs):
    """the same short job on every kind of GPU we can get, one after the other, with what each one costs"""
    while True:
        why = ahead()
        if not why: break
        if time.time() - T0 > WAIT_MIN * 60: raise SystemExit('never our turn')
        time.sleep(7)
    S = call('list_runtime_specs').get('runtimeSpecs', [])
    log('listed for this account:', ', '.join('%s %s %s' % (s['key']['accelerator'], s['key']['shape'][6:], 'yes' if s.get('eligible') else 'no') for s in S if s['key']['variant'] == 'VARIANT_GPU'))
    todo = accs.split(','); n = 0; end = time.time() + 360  # a slot that was just given back can be refused for a while, so ask in rounds
    while todo and (n == 0 or time.time() < end):
        n += 1; got = None
        for acc in todo:
            r = create(acc, n); t = time.time(); log('BENCH round', n, acc, r.get('fail', 'given'))
            if 'fail' not in r: got = acc; break
        if not got: time.sleep(15); continue
        todo.remove(got)
        try: work(r['name'], job, out + '/' + acc, t); u = units(); log('BENCH', acc, '%.2f units an hour with %s machines' % (u.get('rate', -1), u.get('machines', '?')))
        except SystemExit as e: log('BENCH', acc, 'stopped:', e)
        finally: delete(r['name']); log('BENCH', acc, '%.1f min' % ((time.time() - t) / 60))

def probe(most, accs='L4,T4'):
    """take GPU machines one by one until Google says no, print what they cost, give them all back"""
    u = units(); log('before:', u.get('machines', '?'), 'machines running, %.2f units an hour, %.2f of 400 used' % (u.get('rate', -1), 400 - u.get('left', 400))); mine = []
    try:
        for n in range(1, most + 1):
            for acc in accs.split(','):
                r = create(acc, n); log('machine', n, acc, r.get('fail', 'ready'))
                if 'fail' not in r: mine.append(r['name']); break
            else: break
            v = units(); log('   now', v.get('machines', '?'), 'running, %.2f units an hour' % v.get('rate', -1))
    finally:
        for x in mine: delete(x)
    time.sleep(20); v = units(); log('after:', v.get('machines', '?'), 'machines running, %.2f units an hour, %.2f of 400 used' % (v.get('rate', -1), 400 - v.get('left', 400)))

def limits(accs):
    """which kinds Google gives this account right now, with the exact answer for each; keeps nothing"""
    say = lambda t: safe(re.sub(r'\s+', ' ', re.sub(r'<[^>]*>', ' ', t)), 700)
    log('plan:', call('get_subscription').get('tier', '?'), '| units:', json.dumps(units()))
    for s in call('list_runtime_specs').get('runtimeSpecs', []): log('listed', *(str(v) for v in s.get('key', {}).values()), '| eligible', s.get('eligible'), '|', say(json.dumps({k: v for k, v in s.items() if k not in ('key', 'eligible')})))
    log('running now:', ', '.join(r.get('runtimeSpec', {}).get('accelerator', '?') for r in call('list_runtimes').get('runtimes', [])) or 'nothing')
    H = lambda: {'authorization': 'Bearer ' + token(), 'accept': 'application/json', 'x-colab-client-agent': 'colab-cli'}
    for n, acc in enumerate(accs.split(',')):
        kind = 'TPU' if acc.startswith('V') else 'GPU'; name = f'{RUN}-{acc.lower()}-{n}'
        r = requests.post(API, headers={**H(), 'content-type': 'application/json', 'accept': 'application/json, text/event-stream', 'x-goog-user-project': os.environ['COLAB_PROJECT']}, json=dict(jsonrpc='2.0', id=1, method='tools/call', params=dict(name='create_runtime', arguments=dict(
            requestId=str(uuid.uuid4()), runtimeId=name, runtime=dict(runtimeSpec=dict(variant='VARIANT_' + kind, accelerator=acc, shape='SHAPE_STANDARD'))))), timeout=290)
        given = 'isError":true' not in r.text.replace(' ', '') and '"error"' not in r.text
        log(acc, 'API', r.status_code, 'GIVEN' if given else say(r.text))
        if given: log('   units an hour with it:', json.dumps(units()))
        if given or r.status_code != 200: delete('runtimes/' + name)
        q = dict(authuser='0', nbh=str(uuid.uuid4()).replace('-', '_') + '.' * 8, variant=kind, accelerator=acc); u = SITE + '/tun/m/assign'
        g = requests.get(u, params=q, headers=H(), timeout=120)
        try: t = json.loads(g.text.removeprefix(")]}'").strip())
        except ValueError: log(acc, 'site', g.status_code, say(g.text)); continue
        if not t.get('token'): log(acc, 'site', g.status_code, 'no token', list(t)); continue
        r = requests.post(u, params=q, headers={**H(), 'x-goog-colab-token': t['token']}, data=b'{}', timeout=290)
        try: e = json.loads(r.text.removeprefix(")]}'").strip()).get('endpoint') if r.ok else None
        except ValueError: e = None
        log(acc, 'site', r.status_code, 'GIVEN' if e else say(r.text))
        if e:
            log('   units an hour with it:', json.dumps(units())); u = SITE + '/tun/m/unassign/' + e
            for _ in range(5):
                try:
                    t = json.loads(requests.get(u, params=dict(authuser='0'), headers=H(), timeout=60).text.removeprefix(")]}'").strip())
                    x = requests.post(u, params=dict(authuser='0'), headers={**H(), 'x-goog-colab-token': t['token']}, data=b'{}', timeout=60).status_code
                except Exception as ex: x = type(ex).__name__
                log('   given back:', x)
                if x in (200, 204): break
                time.sleep(5)
        time.sleep(3)
    log('after:', json.dumps(units()))

def work(name, job, out, t0):
    for n in range(8):  # a new machine can answer "currently unavailable" for a moment: twice on 2026-12-28 that cost a whole run
        s = call('create_session', parent=name, session={}, sessionId='r' + uuid.uuid4().hex[:8])
        if 'fail' not in s: break
        log('no session yet:', s['fail']); time.sleep(15)
    if 'fail' in s: raise SystemExit('no session: ' + s['fail'])
    def ex(code):
        r = call('execute_code', session=s['name'], executionId=str(uuid.uuid4()), code=code)
        if r.get('executionError'): raise SystemExit('on the machine: ' + str(r['executionError'].get('value'))[:500])
        return r
    b = io.BytesIO()
    with tarfile.open(fileobj=b, mode='w:xz') as t:
        t.add(job, 'job', filter=lambda i: None if '__pycache__' in i.name or i.name.startswith('job/.git') else i); t.add(HERE + '/machine.sh', 'machine.sh')
    B = base64.b64encode(b.getvalue()).decode(); k = 700_000; parts = [] if send(name, B) else [B[i:i + k] for i in range(0, len(B), k)]
    for i, p in enumerate(parts): must(ex(f"open('/content/in.b64','{'a' if i else 'w'}').write('{p}'); print('ok')"))
    must(ex("import base64,io,os,shutil,subprocess,tarfile\nshutil.rmtree('/content/job',ignore_errors=True)\ntarfile.open(fileobj=io.BytesIO(base64.b64decode(open('/content/in.b64').read())),mode='r:xz').extractall('/content',filter='data')\n"
            "subprocess.Popen('LIMIT=" + str(MAX_MIN) + " bash /content/machine.sh > /content/log 2>&1; echo $? > /content/done', shell=True, start_new_session=True)\nprint('ok')"))
    log('job sent, %.1f MB' % (len(b.getvalue()) / 1e6)); seen = 0; bad = 0
    while True:
        r = ex(f"import os,time\nt=time.time()\nwhile time.time()-t<45 and not os.path.exists('/content/done'): time.sleep(1)\ns=open('/content/log',errors='replace').read()\nprint(s[{seen}:][-6000:],end='')\nprint('\\n@@',len(s),open('/content/done').read().strip() if os.path.exists('/content/done') else '-')")
        txt, sep, tail = r.get('stdout', '').rpartition('\n@@ ')
        if not sep:
            bad += 1; log('no answer', r.get('fail', ''))
            if bad > 8: raise SystemExit('lost the machine')
            time.sleep(10); continue
        bad = 0; n, d = tail.split()[:2]; seen = int(n)
        if txt.strip(): log(txt.strip())
        if d != '-': break
        if time.time() - t0 > (MAX_MIN + 15) * 60: raise SystemExit('stopped after %d minutes' % MAX_MIN)
    n = int(must(ex("import os\nprint(os.path.getsize('/content/res.tar') if os.path.exists('/content/res.tar') else 0,'ok')")).split()[0])
    if not n: raise SystemExit('the job failed on the machine, nothing to bring back')
    D = direct(name, n) or slow(ex, n)
    os.makedirs(out, exist_ok=True); tarfile.open(fileobj=io.BytesIO(D)).extractall(out, filter='data'); log('result back, %.1f MB' % (n / 1e6))
    if d != '0': raise SystemExit('PARTIAL: ' + ('out of time after %d minutes' % MAX_MIN if d == '124' else 'the job failed on the machine') + ', what it had is in the result')

def must(r):
    if 'ok' not in r.get('stdout', ''): raise SystemExit('step failed: ' + r.get('fail', json.dumps(r)[:200]))
    return r['stdout']
def own(name, method, file, **kw):
    """the machine's own address: seconds instead of minutes, where the network allows it"""
    c = call('get_runtime', name=name).get('connectionInfo') or {}
    if not c.get('url'): return None
    try: r = requests.request(method, c['url'].rstrip('/') + '/api/contents/content/' + file, params={'authuser': '0', 'colab-runtime-proxy-token': c['token'], 'content': '1'}, timeout=(20, 300), **kw)
    except Exception as e: log('direct', method, 'failed:', type(e).__name__); return None
    log('direct', method, r.status_code); return r if r.status_code in (200, 201) else None
def send(name, B):
    return own(name, 'PUT', 'in.b64', json=dict(name='in.b64', path='content/in.b64', type='file', format='text', content=B, chunk=1)) is not None
def direct(name, n):
    r = own(name, 'GET', 'res.tar')
    try: D = base64.b64decode(r.json()['content']) if r else b''
    except (ValueError, KeyError): D = b''
    return D if len(D) == n else None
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
    if sys.argv[1] == 'close': close()
    elif sys.argv[1] == 'bench': bench(*sys.argv[2:5])
    elif sys.argv[1:3] == ['probe', 'limits']: limits(sys.argv[3])
    elif sys.argv[1] == 'probe': probe(int(sys.argv[2]), *sys.argv[3:4])
    else: main(*sys.argv[1:4])
