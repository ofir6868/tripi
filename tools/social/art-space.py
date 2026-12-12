"""The second provider of the drawing chain (tools/social/ai-art.js): Black Forest Labs'
own public Hugging Face Spaces for their FLUX models, called anonymously through the
Gradio API. Free GPU time (ZeroGPU) with a small daily quota per caller (a few
pictures a day anonymously); no account, no key. Spaces are tried in order; one that is
out of quota or down is skipped.

Called by ai-art.js with: ART_PROMPT_FILE ART_OUT ART_W ART_H ART_SEED ART_MODEL
ART_REFS (one reference path per line). ART_SPACES (comma list) overrides the order.
Prints "engine: <space>" on success. Exit 75 = no Space can draw now.
"""
import inspect
import os
import subprocess
import sys

try:
    from gradio_client import Client, handle_file
    from PIL import Image, ImageOps
except ImportError:
    if os.environ.get('ART_SPACE_INSTALLED'):
        raise
    # first use on this machine: install into a private folder, then start again
    # (a folder made after start-up isn't on this interpreter's path)
    lib = os.path.join(os.path.expanduser('~'), '.cache', 'tripmaker-art-space')
    subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', '--target', lib, 'gradio_client', 'pillow'],
                   check=True, stdout=subprocess.DEVNULL)
    env = dict(os.environ, ART_SPACE_INSTALLED='1', PYTHONPATH=lib + os.pathsep + os.environ.get('PYTHONPATH', ''))
    os.execve(sys.executable, [sys.executable] + sys.argv, env)

# name -> (api_name, longest side it draws, steps, mode)
SPACES = {
    'black-forest-labs/FLUX.2-klein-9B': ('/generate', 1024, 4, 'Distilled (4 steps)'),
    'black-forest-labs/FLUX.2-klein-4B': ('/infer', 1024, 4, 'Distilled (4 steps)'),
    'black-forest-labs/flux-3-image-klein': ('/generate', 2048, 16, 'Distilled (16 steps)'),
}
# FLUX.3 [klein] first: in the Dec 12 2026 comparison it drew the sharpest צפי and the
# richest scenes, and it draws at full size (up to 2048 px), so nothing is upscaled.
DEFAULT = ['black-forest-labs/flux-3-image-klein', 'black-forest-labs/FLUX.2-klein-9B',
           'black-forest-labs/FLUX.2-klein-4B']
QUOTA = ('quota', 'exceeded', 'zerogpu', 'gpu task aborted', 'no gpu', 'sleeping', 'paused',
         'runtime error', 'build error', 'queue is full', 'too many requests', '429', '503')



def connect(name):
    """Open a Space. A free HF_TOKEN, when set, raises the GPU quota; gradio_client
    calls the argument token in new versions and hf_token in old ones."""
    tok = os.environ.get('HF_TOKEN') or None
    params = inspect.signature(Client.__init__).parameters
    if tok and 'token' in params:
        return Client(name, verbose=False, token=tok)
    if tok and 'hf_token' in params:
        return Client(name, verbose=False, hf_token=tok)
    return Client(name, verbose=False)

def size_for(w, h, longest):
    s = min(1.0, longest / max(w, h))
    return max(256, round(w * s / 16) * 16), max(256, round(h * s / 16) * 16)


def main():
    prompt = open(os.environ['ART_PROMPT_FILE'], encoding='utf-8').read()
    w, h, seed = int(os.environ['ART_W']), int(os.environ['ART_H']), int(os.environ['ART_SEED'])
    refs = [r for r in os.environ.get('ART_REFS', '').split('\n') if r.strip()]
    order = [x.strip() for x in os.environ.get('ART_SPACES', '').split(',') if x.strip()] or DEFAULT
    said = []
    for name in order:
        api, longest, steps, mode = SPACES[name]
        gw, gh = size_for(w, h, longest)
        try:
            # HF_TOKEN (optional, a free account's read token) raises the daily GPU quota
            client = connect(name)
            res = client.predict(
                prompt=prompt,
                input_images=[{'image': handle_file(r), 'caption': None} for r in refs],
                mode_choice=mode, seed=seed, randomize_seed=False, width=gw, height=gh,
                num_inference_steps=steps, guidance_scale=1.0, prompt_upsampling=False,
                api_name=api)
        except Exception as e:  # noqa: BLE001 — any refusal: say it and try the next Space
            msg = f'{type(e).__name__}: {e}'.replace('\n', ' ')[:200]
            said.append(f'{name}: {msg}')
            print(f'space {name}: {msg}', file=sys.stderr)
            continue
        out = res[0]
        path = out.get('path') if isinstance(out, dict) else out
        img = Image.open(path).convert('RGB')
        if img.size != (w, h):  # the Space draws at most `longest` px: fit to the asked size
            img = ImageOps.fit(img, (w, h), Image.LANCZOS)
        img.save(os.environ['ART_OUT'], 'PNG')
        print(f'engine: {name} ({gw}x{gh}{"" if (gw, gh) == (w, h) else f" -> {w}x{h}"})')
        return 0
    quota = all(any(q in s.lower() for q in QUOTA) for s in said)
    print('no Space drew it: ' + ' | '.join(said), file=sys.stderr)
    return 75 if quota or not said else 1


if __name__ == '__main__':
    sys.exit(main())
