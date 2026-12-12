#!/usr/bin/env python3
"""Cut צפי out of its flat magenta background (tools/site-art/draw.js, set tzafi) and
write a small transparent webp for the site.

  python3 tools/site-art/cutout.py <in.png> <out-name> [--size 320] [--face]

Writes public/img/tzafi/<out-name>-<hash8>.webp and prints its name. --face crops the
top of the character (needle and face) square, for the chat avatar.
Needs Pillow and numpy.
"""
import hashlib, io, os, sys
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
OUT = os.path.join(ROOT, 'public', 'img', 'tzafi')


def key_out(im):
    a = np.asarray(im.convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    # how pink/magenta a pixel is: red and blue both above green. The drawings come on a
    # pink studio backdrop (36..100 here); brass, mint, navy and the white gloves are <= ~5
    m = np.minimum(r, b) - g
    alpha = 1.0 - np.clip((m - 8.0) / 24.0, 0.0, 1.0)
    # take the backdrop's own colour off the half-covered edge pixels (unpremultiply)
    bgmask = m > 32
    bg = np.median(a[bgmask], axis=0) if bgmask.any() else np.array([255, 0, 255], np.float32)
    part = (alpha > 0.02) & (alpha < 0.98)
    al = alpha[..., None]
    fixed = np.clip((a - (1.0 - al) * bg) / np.maximum(al, 0.02), 0, 255)
    out = np.where(part[..., None], fixed, a)
    rgba = np.dstack([out, alpha * 255]).astype(np.uint8)
    img = Image.fromarray(rgba, 'RGBA')
    # soften the edge by a hair
    img.putalpha(img.getchannel('A').filter(ImageFilter.GaussianBlur(0.5)))
    return img


def main():
    args = sys.argv[1:]
    if len(args) < 2:
        sys.exit(__doc__)
    src, name = args[0], args[1]
    size = int(args[args.index('--size') + 1]) if '--size' in args else 320
    img = key_out(Image.open(src))
    box = img.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
    img = img.crop(box)
    w, h = img.size
    if '--face' in args:
        img = img.crop((0, 0, w, min(h, w)))
        w, h = img.size
    side = int(max(w, h) * 1.06)
    sq = Image.new('RGBA', (side, side), (0, 0, 0, 0))
    sq.paste(img, ((side - w) // 2, side - h - (side - h) // 2 if '--face' in args else side - h - int(side * 0.03)))
    sq = sq.resize((size, size), Image.LANCZOS)
    buf = io.BytesIO()
    sq.save(buf, 'WEBP', quality=82, method=6)
    data = buf.getvalue()
    fn = f"{name}-{hashlib.sha256(data).hexdigest()[:8]}.webp"
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, fn), 'wb') as f:
        f.write(data)
    print(fn, len(data))


if __name__ == '__main__':
    main()
