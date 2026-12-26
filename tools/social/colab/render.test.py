"""python render.test.py : render.py against a make-believe Colab on this machine (no key, no network)."""
import contextlib, io, json, os, subprocess, sys, tempfile, threading, types
from http.server import BaseHTTPRequestHandler, HTTPServer
H = os.path.dirname(os.path.abspath(__file__)); W = tempfile.mkdtemp(); C = W + '/content'; os.makedirs(C); LOG = []; ns = {}; quota = [2]
class S(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self): self.send_response(404); self.end_headers()
    def do_POST(self):
        p = json.loads(self.rfile.read(int(self.headers['content-length'])))['params']; n, a = p['name'], p['arguments']; LOG.append((n, a.get('runtime', {}).get('runtimeSpec', {}).get('accelerator') if n == 'create_runtime' else ''))
        err = lambda m: dict(isError=True, content=[dict(type='text', text=m)])
        if n == 'create_runtime': r = err('Precondition check failed.') if LOG[-1][1] == 'L4' else dict(structuredContent=dict(name='runtimes/x'))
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
os.environ.update(COLAB_API='http://127.0.0.1:%d' % srv.server_port, COLAB_PROJECT='secret-project', COLAB_KEY='{"refresh_token":"r"}', SKIP_INSTALL='1', JOB=C + '/job', RES=C + '/res.tar', no_proxy='127.0.0.1', NO_PROXY='127.0.0.1')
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
out, why = run(job('echo boom; exit 3'), W + '/o2')
assert 'failed on the machine' in why and 'boom' in out and LOG[-1][0] == 'delete_runtime', (out, why)
print('render.test: ok')
