"""Runs inside Colab. python run_job.py plan.json : passes of (name, w, h, spp, env, parallel, tasks)."""
import json, os, subprocess, sys, time
P = json.load(open(sys.argv[1])); PY = sys.executable; os.makedirs('/tmp/a', exist_ok=True); os.makedirs('out', exist_ok=True)
S = {}
for p in P:
    n = p['name']; d = 'out/'+n; os.makedirs(d, exist_ok=True); times = os.path.abspath(d+'/times.jsonl'); t0 = time.time(); q = list(p['tasks']); live = []
    env = dict(os.environ, TIMES=times, THR=str(p.get('thr', 2)), **p.get('env', {}))
    while q or live:
        while q and len(live) < p['parallel']:
            shot, what = q.pop(0); live.append(subprocess.Popen([PY, 'gpu_run.py', p.get('device', 'GPU'), 'src/shots.py', shot, d, str(p['w']), str(p['h']), str(p['spp']), what], env=env, stdout=open(f'{d}/log_{shot}', 'w'), stderr=subprocess.STDOUT))
        for x in live[:]:
            if x.poll() is not None:
                live.remove(x)
                if x.returncode: print('FAILED', x.args, open(f'{d}/log_{x.args[4]}').read()[-1500:], flush=True)
        time.sleep(.2)
    R = [json.loads(l) for l in open(times)] if os.path.exists(times) else []
    if not R: print(n, 'NO FRAMES'); continue
    warm = [r['total'] for i, r in enumerate(R) if r['total'] < 1.8*sorted(x['total'] for x in R)[len(R)//2]]
    S[n] = dict(device=R[0]['device'], frames=len(R), wall=round(time.time()-t0, 1), warm_frame=round(sum(warm)/len(warm), 2), warm_throughput=round(sum(warm)/len(warm)/p['parallel'], 2), size=f"{p['w']}x{p['h']}", spp=p['spp'], parallel=p['parallel'])
    print(n, json.dumps(S[n]), flush=True)
json.dump(S, open('out/summary.json', 'w'), indent=1)
