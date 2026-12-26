"""Hebrew speech for Reels from Google's Gemini TTS, on the free tier, with no key kept anywhere.
   python speak.py lines.json OUT_DIR     (TOKEN = access token of the keyless seo-bot)
lines.json: [{"name": "a", "model": "gemini-3.8-flash-tts", "voice": "Puck", "turns": [{"text": "...", "style": "...", "speaker": "A"}],
              "speakers": {"A": "Puck", "B": "Leda"}}]   speakers only for a two-person dialogue (two at most).
The free tier gives about 10 requests a day per model, so one request should hold a whole scene.
Prints states only: no token, no account."""
import base64, json, os, re, sys, time, urllib.error, urllib.request

API = 'https://generativelanguage.googleapis.com/v1beta/models/'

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

def ask(x):
    r = urllib.request.Request(API + x['model'] + ':generateContent', json.dumps(body(x)).encode(),
                               {'Authorization': 'Bearer ' + os.environ['TOKEN'], 'Content-Type': 'application/json'})
    try: return json.load(urllib.request.urlopen(r, timeout=180))
    except urllib.error.HTTPError as e:
        try: j = json.load(e)['error']
        except ValueError: j = {}
        why = [d.get('reason') for d in j.get('details', []) if d.get('reason')]
        return {'fail': '%s %s %s %s' % (e.code, j.get('status'), why, safe(j.get('message', '')))}

def main(src, out):
    os.makedirs(out, exist_ok=True); bad = 0
    for i, x in enumerate(json.load(open(src))):
        if i: time.sleep(21)   # the free tier allows 3 requests a minute
        r = ask(x); p = next((p for c in r.get('candidates', []) for p in c.get('content', {}).get('parts', []) if 'inlineData' in p), None)
        if not p: bad += 1; print(x['name'], r.get('fail') or 'no audio: ' + safe(json.dumps(r)), flush=True); continue
        d = base64.b64decode(p['inlineData']['data']); wav = d[:4] == b'RIFF'
        open(os.path.join(out, x['name'] + ('.wav' if wav else '.pcm')), 'wb').write(d); print(x['name'], 'ok', len(d), p['inlineData'].get('mimeType'), flush=True)
    return bad

if __name__ == '__main__': sys.exit(1 if main(*sys.argv[1:3]) else 0)
