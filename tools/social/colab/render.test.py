"""python render.test.py : render.py against a make-believe Colab on this machine (no key, no network)."""
import contextlib, io, json, os, subprocess, sys, tempfile, threading, types
from http.server import BaseHTTPRequestHandler, HTTPServer
H = os.path.dirname(os.path.abspath(__file__)); W = tempfile.mkdtemp(); C = W + '/content'; os.makedirs(C); LOG = []; ns = {}; quota = [2]; full = [0]; put = [0]; nosess = [0]; up = []; older = [0]
class S(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        if '/runs' in self.path: older[0] -= 1; self.send_response(200); self.end_headers(); self.wfile.write(json.dumps(dict(workflow_runs=[dict(id=i, display_title='colab-render a:b') for i in ([76, 77, 78] if older[0] >= 0 else [77, 78])])).encode()); return
        if 'ccu-info' not in self.path: self.send_response(404); self.end_headers(); return
        self.send_response(200); self.end_headers(); self.wfile.write(b")]}'\n" + json.dumps(dict(currentBalance=390.5, consumptionRateHourly=1.5 * len(up), assignmentsCount=len(up))).encode())
    def do_PUT(self):
        j = json.loads(self.rfile.read(int(self.headers['content-length'])))
        if put[0]: open(C + '/in.b64', 'w').write(j['content'])
        self.send_response(201 if put[0] else 403); self.end_headers()
    def do_POST(self):
        p = json.loads(self.rfile.read(int(self.headers['content-length'])))['params']; n, a = p['name'], p['arguments']; LOG.append((n, a.get('runtime', {}).get('runtimeSpec', {}).get('accelerator') if n == 'create_runtime' else ''))
        err = lambda m: dict(isError=True, content=[dict(type='text', text=m)])
        if n == 'create_runtime': 
            if LOG[-1][1] == 'L4' or full[0] or len(up) >= 3: full[0] = max(0, full[0] - 1); r = err('Precondition check failed.')
            else: up.append('runtimes/' + a['runtimeId']); r = dict(structuredContent=dict(name=up[-1]))
        elif n == 'list_runtimes': r = dict(structuredContent=dict(runtimes=[dict(name=x, runtimeSpec=dict(variant='VARIANT_GPU')) for x in up]))
        elif n == 'delete_runtime': up.remove(a['name']); r = dict(structuredContent={}, content=[])
        elif n == 'create_session' and nosess[0]: nosess[0] -= 1; r = err('The service is currently unavailable.')
        elif n == 'create_session': r = dict(structuredContent=dict(name='runtimes/x/sessions/y'))
        elif n == 'get_runtime': r = dict(structuredContent=dict(connectionInfo=dict(url='http://127.0.0.1:%d/nope' % self.server.server_port, token='t')))
        elif n == 'execute_code':
            if quota[0] and len(LOG) > 5: quota[0] -= 1; r = err("Quota exceeded for quota metric of consumer 'project_number:123456789012'.")
            else:
                o, e, x = io.StringIO(), io.StringIO(), None
                try:
                    with contextlib.redirect_stdout(o), contextlib.redirect_stderr(e): exec(a['code'].replace('/content', C), ns)
                except BaseException as ex: x = dict(name=type(ex).__name__, value=str(ex))
                r = dict(structuredContent=dict(stdout=o.getvalue(), stderr=e.getvalue(), **(dict(executionError=x) if x else {})))
        else: r = dict(structuredContent={}, content=[])
        b = ('data: ' + json.dumps(dict(result=r)) + '\n').encode(); self.send_response(200); self.send_header('content-type', 'text/event-stream'); self.end_headers(); self.wfile.write(b)
srv = HTTPServer(('127.0.0.1', 0), S); threading.Thread(target=srv.serve_forever, daemon=True).start()
os.environ.update(RUN_ID='77', GITHUB_REPOSITORY='o/r', GITHUB_API_URL='http://127.0.0.1:%d' % srv.server_port, COLAB_API='http://127.0.0.1:%d' % srv.server_port, COLAB_SITE='http://127.0.0.1:%d' % srv.server_port, COLAB_PROJECT='secret-project', COLAB_KEY='{"refresh_token":"r"}', SKIP_INSTALL='1', JOB=C + '/job', RES=C + '/res.tar', no_proxy='127.0.0.1', NO_PROXY='127.0.0.1')
sys.path.insert(0, H); sys.dont_write_bytecode = True; import render as R
R.token = lambda: 'tok'; R.time = types.SimpleNamespace(time=R.time.time, sleep=lambda s: None)
def job(sh, extra=0):
    d = tempfile.mkdtemp(); open(d + '/run.sh', 'w').write(sh); open(d + '/big', 'wb').write(os.urandom(extra)); return d
def run(j, o):
    for f in ('done', 'log', 'res.tar'): (os.path.exists(C + '/' + f) and os.remove(C + '/' + f))
    LOG.clear(); b = io.StringIO()
    try:
        with contextlib.redirect_stdout(b): R.main(j, o)
        why = ''
    except SystemExit as e: why = str(e)
    return b.getvalue(), why
o = W + '/o'; out, why = run(job('echo frame 1; cp big out/video.mp4', 3_000_000), o)
assert not why, why + out
assert os.path.getsize(o + '/video.mp4') == 3_000_000 and 'frame 1' in out, out
assert [x for x in LOG if x[0] == 'create_runtime'] == [('create_runtime', 'L4'), ('create_runtime', 'T4')]
assert LOG[-1][0] == 'delete_runtime' and 'machine deleted' in out
assert 'secret-project' not in out and '123456789012' not in out
out, why = run(job('echo boom; echo half > out/half; exit 3'), W + '/o2')
assert 'failed on the machine' in why and 'boom' in out and LOG[-1][0] == 'delete_runtime' and open(W + '/o2/half').read() == 'half\n', (out, why)
R.MAX_MIN = 0.02; out, why = run(job('echo a > out/a; sleep 20'), W + '/o4'); R.MAX_MIN = 120
assert 'out of time' in why and os.path.exists(W + '/o4/a'), (out, why)
# in line: an older run first, then Google has nothing twice, then it renders; the direct upload is used where it works
nosess[0] = 2; full[0] = 2; put[0] = 1; older[0] = 1; out, why = run(job('echo hi > out/p'), W + '/o3')
assert not why and '1 runs are ahead' in out and open(W + '/o3/p').read() == 'hi\n' and 'direct PUT 201' in out and out.count('no session yet') == 2, (out, why)
assert sum(x[0] == 'create_runtime' for x in LOG) == 4 and not up, LOG
up[:] = ['runtimes/gh-5-t4-1']; R.FIRST = True; assert 'taken' in R.ahead(); up.clear(); older[0] = 1; R.FIRST = True; assert R.ahead() == ''; R.FIRST = False; older[0] = 1; assert R.ahead()
# close removes this run's machines only
up[:] = ['runtimes/gh-77-t4-1', 'runtimes/gh-771-t4-1', 'runtimes/other']; R.close(); assert up == ['runtimes/gh-771-t4-1', 'runtimes/other'], up
b = io.StringIO()
with contextlib.redirect_stdout(b): R.probe(4)
assert 'machine 1 T4 ready' in b.getvalue() and 'machine 2 T4 Precondition' in b.getvalue() and up == ['runtimes/gh-771-t4-1', 'runtimes/other'], b.getvalue()
up.clear(); [os.remove(C + '/' + f) for f in ('done', 'log', 'res.tar') if os.path.exists(C + '/' + f)]; b = io.StringIO()
with contextlib.redirect_stdout(b): R.bench(job('echo ok > out/a'), W + '/o5', 'T4')
assert 'BENCH round 1 T4 given' in b.getvalue() and 'BENCH T4 1.50 units' in b.getvalue() and os.path.exists(W + '/o5/T4/a') and not up, b.getvalue()
print('render.test: ok')
