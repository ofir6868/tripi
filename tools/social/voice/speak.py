"""Hebrew speech for Reels from Google's Gemini TTS, on the free tier.
   python speak.py lines.json OUT_DIR     (KEY = the Gemini key from tools/gcp/voice-key.sh)
lines.json: [{"name": "a", "model": "gemini-3.8-flash-tts", "voice": "Puck", "turns": [{"text": "...", "style": "...", "speaker": "A"}],
              "speakers": {"A": "Puck", "B": "Leda"}}]   speakers only for a two-person dialogue (two at most).
The free tier gives about 10 requests a day per model, so one request should hold a whole scene.
Voice library and designed voices (3.8 only; they speak through the interactions API):
  {"name": "he", "list": {"language_code": "he-IL", "page_size": 100}}          writes he.json, no speech, not a TTS request
  {"name": "v1", "design": {"display_name": "...", "gender": "female", "language_code": "he-IL", "input": "who she is, 1-2 sentences"}}
                                                                                 writes v1.json (its id) and v1.wav (a sample)
  {"name": "a", "model": "gemini-3.8-flash-tts", "voice": "voice_...", "turns": [...]}
A second pair of ears: Gemini listens to takes and answers in text (its own free quota):
  {"name": "models", "models": 1}                                                writes models.txt: the names Google serves
  {"name": "j", "model": "...", "listen": ["a.mp3", "b.mp3"], "ask": "..."}       files next to lines.json (.mp3, .wav, or .mp4 to have it watch a film, under 14 MB); writes j.txt
  {"name": "w", "model": "...", "watch": ["https://www.youtube.com/watch?v=..."], "ask": "..."}   Gemini watches a public YouTube video by its link; writes w.txt
Free quotas are per model and come back at 10:00 Israel time. A busy Google (503, no answer) is asked again twice; once a model says its day is
used up, its other requests in the file are skipped. Any request may carry "or": ["model", ...], models to ask next when its own can't answer
(for listening and watching; for speech only where another model may read the line). The model that answered is printed.
Prints states only: no key, no account."""
import base64, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request

ROOT = 'https://generativelanguage.googleapis.com/v1beta/'; API = ROOT + 'models/'

def body(x):
    parts = []
    for t in x['turns']:
        meta = {k: t[k] for k in ('style', 'speaker') if t.get(k)}
        parts.append({'text': t['text'], **({'speech_metadata': meta} if meta else {})})
    v = lambda name: {'prebuiltVoiceConfig': {'voiceName': name}}
    speech = ({'multiSpeakerVoiceConfig': {'speakerVoiceConfigs': [{'speaker': s, 'voiceConfig': v(n)} for s, n in x['speakers'].items()]}}
              if x.get('speakers') else {'voiceConfig': v(x['voice'])})
    return {'contents': [{'role': 'user', 'parts': parts}], 'generationConfig': {'responseModalities': ['AUDIO'], 'speechConfig': speech}}

def safe(s): return re.sub(r'\d{9,}', '<n>', re.sub(r'https?://\S+', '<link>', s))[:400]

def inter(x):
    c = [{'type': 'text', 'text': t['text'], **({'annotations': [{'type': 'speech_metadata', 'style': t['style']}]} if t.get('style') else {})} for t in x['turns']]
    return {'model': x['model'], 'input': [{'type': 'user_input', 'content': c}], 'response_format': {'type': 'audio'}, 'generation_config': {'speech_config': [{'voice': x['voice']}]}}

def ask(x):
    if x.get('list') is not None: url, b = ROOT + 'voices?' + urllib.parse.urlencode(x['list'], doseq=True), None
    elif x.get('models'): url, b = ROOT + 'models?pageSize=200', None
    elif x.get('listen'):
        parts = [{'text': x['ask']}]
        for f in x['listen']: parts += [{'text': 'FILE ' + os.path.basename(f)}, {'inlineData': {'mimeType': 'audio/mp3' if f.endswith('.mp3') else 'video/mp4' if f.endswith('.mp4') else 'audio/wav', 'data': base64.b64encode(open(os.path.join(x['_dir'], f), 'rb').read()).decode()}}]
        url, b = API + x['model'] + ':generateContent', {'contents': [{'role': 'user', 'parts': parts}], 'generationConfig': {'temperature': .2, **x.get('config', {})}}
    elif x.get('watch'):
        parts = [{'fileData': {'fileUri': u}} for u in x['watch']] + [{'text': x['ask']}]
        url, b = API + x['model'] + ':generateContent', {'contents': [{'role': 'user', 'parts': parts}], 'generationConfig': {'temperature': .2, **x.get('config', {})}}
    elif x.get('design'):
        d = dict(x['design']); url, b = ROOT + 'voices', {'store': True, 'voice': {'type': 'prompted', 'prompted': {'input': d.pop('input')}, **d}}
    elif str(x.get('voice', '')).startswith('voice_') or x.get('api') == 'interactions': url, b = ROOT + 'interactions', inter(x)
    else: url, b = API + x['model'] + ':generateContent', body(x)
    r = urllib.request.Request(url, json.dumps(b).encode() if b else None, {'x-goog-api-key': os.environ['KEY'], 'Content-Type': 'application/json'})
    try: return json.load(urllib.request.urlopen(r, timeout=180))
    except (TimeoutError, urllib.error.URLError) as e:
        if not isinstance(e, urllib.error.HTTPError): return {'fail': 'no answer: ' + type(e).__name__}
        try: j = json.load(e)['error']
        except ValueError: j = {}
        why = [d.get('reason') for d in j.get('details', []) if d.get('reason')]
        return {'fail': '%s %s %s %s' % (e.code, j.get('status'), why, safe(j.get('message', '')))}

LAST, SPENT, T0 = {}, set(), time.time()
def tries(x, ask=ask, sleep=time.sleep):
    """ask, at most 3 a minute per model (the free tier), again when Google is busy, never again a model whose day is used up"""
    r = {'fail': 'no model'}
    for m in [x.get('model')] + x.get('or', []):
        for n in range(3):
            if m in SPENT: r = {'fail': '429 skipped: %s has used up its day' % m}; break
            if m or x.get('design'): sleep(max(0, LAST.get(m, 0) + 21 - time.time()))
            LAST[m] = time.time(); r = ask({**x, 'model': m}); f = r.get('fail') or ''
            if not f:
                if x.get('or'): print(x['name'], 'answered by', m, flush=True)
                return r
            if f.startswith('429') and 'per day' in f: SPENT.add(m)
            if not re.match(r'5\d\d |no answer', f) or n == 2 or time.time() - T0 > 720: break   # the job has 20 minutes
            print(x['name'], 'busy, again:', f[:40], flush=True); sleep(20 * (n + 1))
    return r

def main(src, out):
    os.makedirs(out, exist_ok=True); bad = 0
    for x in json.load(open(src)):
        x['_dir'] = os.path.dirname(os.path.abspath(src)); r = tries(x)
        if (x.get('models') or x.get('listen') or x.get('watch')) and not r.get('fail'):
            t = '\n'.join(m['name'][7:] for m in r['models']) if x.get('models') else ''.join(p.get('text', '') for c in r.get('candidates', []) for p in c.get('content', {}).get('parts', []) if not p.get('thought'))
            open(os.path.join(out, x['name'] + '.txt'), 'w').write(t); print(x['name'], 'ok', len(t), flush=True); continue
        if x.get('list') is not None or x.get('design'):
            if r.get('fail'): bad += 1; print(x['name'], r['fail'], flush=True); continue
            a = (r.get('sample_audio') or {}).pop('data', None)
            if a: open(os.path.join(out, x['name'] + '.wav'), 'wb').write(base64.b64decode(a))
            json.dump(r, open(os.path.join(out, x['name'] + '.json'), 'w'), ensure_ascii=False, indent=1); print(x['name'], 'ok', len(r.get('voices', [])) or 'sample' if a else 'no sample', flush=True); continue
        for st in r.get('steps', []):   # the interactions API answers in steps
            for c in st.get('content') or []:
                if c.get('type') == 'audio': r = {'candidates': [{'content': {'parts': [{'inlineData': {'data': c['data'], 'mimeType': c.get('mime_type')}}]}}]}
        p = next((p for c in r.get('candidates', []) for p in c.get('content', {}).get('parts', []) if 'inlineData' in p), None)
        if not p: bad += 1; print(x['name'], r.get('fail') or 'no audio: ' + safe(json.dumps(r)), flush=True); continue
        d = base64.b64decode(p['inlineData']['data']); wav = d[:4] == b'RIFF'
        open(os.path.join(out, x['name'] + ('.wav' if wav else '.pcm')), 'wb').write(d); print(x['name'], 'ok', len(d), p['inlineData'].get('mimeType'), flush=True)
    return bad

if __name__ == '__main__': sys.exit(1 if main(*sys.argv[1:3]) else 0)
