"""python3 tools/social/voice/speak.test.py : busy is asked again, a used up day is not, "or" goes on to the next model. No network."""
import json, os, sys, tempfile, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import speak
DAY = {'fail': '429 RESOURCE_EXHAUSTED [] Quota exceeded, limit: 20, model: a, Generate content requests per day limit exceeded'}
BUSY = {'fail': '503 UNAVAILABLE [] high demand'}; OK = {'candidates': []}
def run(x, answers):
    calls, naps = [], []
    r = speak.tries(x, ask=lambda q: (calls.append(q['model']), answers[q['model']].pop(0))[1], sleep=naps.append)
    speak.LAST.clear(); return r, calls, naps
r, c, _ = run({'name': 'a', 'model': 'a'}, {'a': [BUSY, BUSY, OK]}); assert r is OK and c == ['a'] * 3, c
r, c, _ = run({'name': 'b', 'model': 'a'}, {'a': [BUSY] * 9}); assert r['fail'].startswith('503') and len(c) == 3, c
r, c, _ = run({'name': 'c', 'model': 'a', 'or': ['b']}, {'a': [DAY], 'b': [OK]}); assert r is OK and c == ['a', 'b'], c
r, c, _ = run({'name': 'd', 'model': 'a'}, {'a': []}); assert 'skipped' in r['fail'] and c == [], c
r, c, _ = run({'name': 'e', 'model': 'z'}, {'z': [{'fail': '404 NOT_FOUND [] '}] * 3}); assert len(c) == 1, c
r, c, _ = run({'name': 'f', 'model': 'z'}, {'z': [{'fail': '429 RESOURCE_EXHAUSTED [] per minute'}]}); assert len(c) == 1 and 'z' not in speak.SPENT
speak.LAST['q'] = time.time(); r, c, n = speak.tries({'name': 'g', 'model': 'q'}, ask=lambda q: OK, sleep=(N := []).append), 0, 0; assert 19 < N[0] <= 21, N
# speech: never another model, and the last readings of the day only for a final take
say = {'turns': [{'text': 'x'}]}
r, c, _ = run({'name': 'h', 'model': 's', 'or': ['b'], **say}, {'s': [DAY], 'b': [OK]}); assert r['fail'].startswith('429') and c == ['s'], c
n = speak.DAY - speak.KEEP
for k in range(n): assert run({'name': 'i', 'model': 't', **say}, {'t': [OK]})[0] is OK
r, c, _ = run({'name': 'i', 'model': 't', **say}, {'t': [OK]}); assert r['fail'].startswith('kept') and c == [], r
r, c, _ = run({'name': 'i', 'model': 't', 'final': True, **say}, {'t': [OK]}); assert r is OK and speak.MINE['t'] == n + 1
with tempfile.TemporaryDirectory() as d:
    json.dump({'used': {'u': 6}, 'spent': []}, open(d + '/1.json', 'w')); json.dump({'used': {'u': 2}, 'spent': ['w']}, open(d + '/2.json', 'w')); speak.count(d)
assert speak.left('u') == 2 and speak.left('w') == 0
assert speak.key({'turns': [1], 'voice': 'voice_1'}, 'm') != 'm' == speak.key({'turns': [1], 'voice': 'Puck'}, 'm')
print('speak.test: ok')
