import urllib.request, os, sys, re, json, concurrent.futures as cf, urllib.parse
R = 'https://raw.githubusercontent.com/sgossner/VSCO-2-CE/'
def get(u, p):
    if os.path.exists(p) and os.path.getsize(p) > 1000: return 1
    os.makedirs(os.path.dirname(p), exist_ok=True)
    try: d = urllib.request.urlopen(u, timeout=60).read(); open(p, 'wb').write(d); return 1
    except Exception as e: return str(e)[:60]
K = {}; J = []
for f in ('Marimba', 'Xylophone', 'ContrabassPizz', 'GM-StylePerc', 'Harp', 'ViolinEnsPizz'):
    s = open(f+'.sfz').read(); dp = (re.search(r'default_path=(.*)', s) or [0, ''])[1].strip().replace('\\', '/'); L = []
    for b in re.split(r'<region>', s)[1:]:
        q = dict(re.findall(r'(\w+)=([^\n]*?)(?=\s+\w+=|\n|$)', b))
        if 'sample' in q: L.append((dp+q['sample'].strip().replace('\\', '/'), q.get('pitch_keycenter')))
    if f == 'GM-StylePerc': L = [x for x in L if re.search(r'BDrumNew|Conga|Quinto|Tumba|Cowbell|Snare2-Hit|Tamb1|Claves|LogDrum|cymbal|susCymb|Ratchet|Guiro|Triangle6-Hit_|Shaker|Maraca', x[0])]
    K[f] = L; J += [(p, 'vsco/'+p) for p, _ in L]
json.dump(K, open('keys.json', 'w'), indent=0)
def g(j):
    p, o = j; q = urllib.parse.quote(p); r = get(R+'SFZ/'+q, o); return r if r == 1 else (p, r, get(R+'master/'+q, o))
fs = '427390 385913 414541 362283 200333 320139 336541 325254 135447 425542 81472 81471 81479 232702 397317 414213 402238 402204 402203 395342 388478 180686 422651 332667 332668 400663 429130 418229 390801 390800 432913 431448 402402 90988 91148 334061 344415 393454 104026 411581 404477 401620'.split()
with cf.ThreadPoolExecutor(12) as ex:
    r = list(ex.map(g, J)); print(len(J), [x for x in r if x != 1][:4], {k: len(v) for k, v in K.items()})
    def h(i):
        for sp in ('dev', 'eval'):
            if get(f'https://huggingface.co/datasets/Fhrozen/FSD50k/resolve/main/clips/{sp}/{i}.wav', f'fs/{i}.wav') == 1: return 1
        return i
    print('missing', [x for x in ex.map(h, fs) if x != 1])
