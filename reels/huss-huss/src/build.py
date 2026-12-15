#!/usr/bin/env python3
"""Assemble the huss-huss reel. usage: build.py <wan_video.mp4> <outdir>"""
import sys, os, subprocess, wave, json
import numpy as np
from PIL import Image, ImageDraw, ImageFont
get_display = lambda s: s  # Pillow (raqm) already lays out RTL
SRC, OUT = sys.argv[1], sys.argv[2]
W = os.path.dirname(os.path.abspath(__file__))
T = os.path.join(OUT, ".tmp"); os.makedirs(T, exist_ok=True); os.makedirs(OUT, exist_ok=True)
FONT = os.path.join(W, "Heebo-Black.ttf"); ICON = os.path.join(W, "icon-512.png")
SR = 44100; DUR = 12.0; CARD = 8.8
def sh(*a): subprocess.run(["ffmpeg","-v","error","-y",*a], check=True)
def dur(p): return float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",p]))

# --- voice: trim silence, lower pitch a bit (deadpan guy), speed up slightly
VF = "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,asetrate=24000*0.84,aresample=44100,atempo=%s"
for n, tempo in (("vo1a", 1.38), ("vo1b", 1.3), ("vo2", 1.5)):
    sh("-i", f"{W}/{n}.mp3", "-af", VF % tempo, "-ac", "1", f"{T}/{n}.wav")
d1a, d1b, d2 = dur(f"{T}/vo1a.wav"), dur(f"{T}/vo1b.wav"), dur(f"{T}/vo2.wav")
t1a = 0.35; t1b = t1a + d1a + 0.45; th = t1b + d1b + 0.55
HSTEP = 60/104  # huss on the beat
huss = [th + i*HSTEP for i in range(3)]

# --- captions (1-2 words at a time), timing proportional to letters
chunks = ["בעיר הזאת", "כולם", "מתכננים", "טיול", "חודש שלם"]
tot = sum(len(c.replace(" ", "")) for c in chunks); caps = []; t = t1a
for c in chunks:
    d = d1a * len(c.replace(" ", "")) / tot; caps.append((c, t, t + d, False)); t += d
caps[-1] = (caps[-1][0], caps[-1][1], t1b - 0.05, False)
caps.append(("חוץ ממני", t1b, th - 0.05, True))
for i, h in enumerate(huss): caps.append(("האס", h, h + HSTEP - 0.06, True))

def text_png(path, text, size, fill, stroke=14, w=1080, h=420):
    im = Image.new("RGBA", (w, h), (0,0,0,0)); d = ImageDraw.Draw(im); f = ImageFont.truetype(FONT, size)
    s = get_display(text)
    d.text((w/2+6, h/2+8), s, font=f, anchor="mm", fill=(0,0,0,150), stroke_width=stroke, stroke_fill=(0,0,0,150))
    d.text((w/2, h/2), s, font=f, anchor="mm", fill=fill, stroke_width=stroke, stroke_fill=(10,21,18,255))
    im.save(path)
for i, (c, a, b, hot) in enumerate(caps):
    text_png(f"{T}/cap{i}.png", c, 230 if c == "האס" else (170 if len(c) < 9 else 150), (255,180,95,255) if hot else (255,255,255,255))

# --- end card
card = Image.new("RGB", (1080,1920), (10,21,18)); d = ImageDraw.Draw(card)
for y in range(1920):
    k = y/1920; d.line([(0,y),(1080,y)], fill=(int(22-12*k), int(48-27*k), int(42-24*k)))
ic = Image.open(ICON).convert("RGBA").resize((300,300), Image.LANCZOS); card.paste(ic, (390, 470), ic)
f1 = ImageFont.truetype(FONT, 132); f2 = ImageFont.truetype(FONT, 70); f3 = ImageFont.truetype(FONT, 84)
d.text((540, 930), get_display("טיול שלם"), font=f1, anchor="mm", fill=(255,255,255))
d.text((540, 1080), get_display("במשפט אחד"), font=f1, anchor="mm", fill=(255,180,95))
d.rounded_rectangle([200,1290,880,1430], radius=70, fill=(255,180,95))
d.text((540, 1356), "tripmaker.co.il", font=f2, anchor="mm", fill=(10,21,18))
d.text((540, 1560), "TripMaker", font=f3, anchor="mm", fill=(125,190,172))
card.save(f"{T}/card.png")

# --- funky beat, 104 bpm, synthesized from scratch
n = int(DUR*SR); mix = np.zeros(n); rng = np.random.default_rng(7); S = 60/104/4
def add(buf, t0, sig):
    i = int(t0*SR)
    if i < n: buf[i:i+len(sig)] += sig[:max(0, n-i)]
def kick():
    t = np.arange(int(.28*SR))/SR; return np.sin(2*np.pi*(45*t + 55*(1-np.exp(-t*28))/28*4))*np.exp(-t*11)
def snare():
    t = np.arange(int(.2*SR))/SR; return (rng.standard_normal(len(t))*np.exp(-t*24)*.6 + np.sin(2*np.pi*190*t)*np.exp(-t*30)*.4)
def hat(l=.05):
    t = np.arange(int(l*SR))/SR; x = rng.standard_normal(len(t))*np.exp(-t*90); return np.diff(x, prepend=0)*.5
def bass(f, l):
    t = np.arange(int(l*SR))/SR; x = np.sign(np.sin(2*np.pi*f*t))*.35 + np.sin(2*np.pi*f*t)*.65
    k = np.exp(-t*6); y = np.zeros_like(x); a = 0  # crude lowpass w/ envelope = "wah"
    for i in range(len(x)):
        a += (0.04 + 0.25*k[i])*(x[i]-a); y[i] = a
    return y*np.minimum(1, t*200)*np.exp(-t*3)
E1 = 41.2
pat_k = [0, 3, 6, 10]; pat_s = [4, 12]; pat_b = [(0,1,2),(3,1,1),(6,1.5,1),(7,1.5,1),(10,1,2),(13,2**(7/12),1),(14,2**(10/12),1),(15,2,1)]
bars = int(DUR/(16*S)) + 1
for b in range(bars):
    o = b*16*S
    for s in pat_k: add(mix, o+s*S, kick()*.95)
    for s in pat_s: add(mix, o+s*S, snare()*.55)
    for s in range(16): add(mix, o+s*S + (S*.18 if s % 2 else 0), hat(.09 if s % 4 == 2 else .04)*(.32 if s % 2 == 0 else .18))
    for s, m, l in pat_b: add(mix, o+s*S, bass(E1*2*m, l*S*.95)*.6)
mix /= np.abs(mix).max(); fade = np.ones(n); k = int(.6*SR); fade[-k:] = np.linspace(1, 0, k); mix *= fade*.9
with wave.open(f"{T}/beat.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype(np.int16).tobytes())

# --- video: forward + reverse loop, fill 1080x1920, slow extra push-in, punch on each huss
punch = "+".join(f"0.07*between(t,{h:.3f},{h+0.16:.3f})" for h in huss)
fc = [f"[0:v]fps=30,scale=1080:1920:force_original_aspect_ratio=increase:flags=lanczos,crop=1080:1920,split[f][r0];[r0]reverse[r];[f][r]concat=n=2:v=1,loop=-1:size=32767,trim=0:{CARD},setpts=PTS-STARTPTS,"
      f"scale=w='2*trunc(540*(1+0.006*t+{punch}))':h=-2:eval=frame:flags=bilinear,crop=1080:1920,setsar=1[v0]"]
inputs = ["-i", SRC]; last = "v0"
for i, (c, a, b, hot) in enumerate(caps):
    inputs += ["-i", f"{T}/cap{i}.png"]
    fc.append(f"[{last}][{i+1}:v]overlay=0:1130:enable='between(t,{a:.3f},{b:.3f})'[c{i}]"); last = f"c{i}"
ci = len(caps) + 1; inputs += ["-loop", "1", "-t", f"{DUR-CARD}", "-r", "30", "-i", f"{T}/card.png"]
fc.append(f"[{ci}:v]format=yuv420p,fade=in:st=0:d=0.2,setsar=1[card];[{last}]format=yuv420p[main];[main][card]concat=n=2:v=1[v]")
a0 = ci + 1
inputs += ["-i", f"{T}/beat.wav", "-i", f"{T}/vo1a.wav", "-i", f"{T}/vo1b.wav", "-i", f"{T}/vo2.wav"]
ms = lambda t: int(t*1000)
fc.append(f"[{a0}:a]volume=0.42[b];[{a0+1}:a]adelay={ms(t1a)}[x1];[{a0+2}:a]adelay={ms(t1b)}[x2];[{a0+3}:a]asplit=3[h0][h1][h2];"
          + "".join(f"[h{i}]adelay={ms(h)}[y{i}];" for i, h in enumerate(huss))
          + f"[x1][x2][y0][y1][y2]amix=inputs=5:normalize=0,volume=2.2[vo];[b][vo]amix=inputs=2:normalize=0,alimiter=limit=0.95,apad,atrim=0:{DUR}[a]")
sh(*inputs, "-filter_complex", ";".join(fc), "-map", "[v]", "-map", "[a]", "-t", f"{DUR}", "-r", "30",
   "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-ar", "44100", "-movflags", "+faststart", f"{OUT}/tripmaker-huss-huss.mp4")
sh("-ss", f"{t1b+0.3:.2f}", "-i", f"{OUT}/tripmaker-huss-huss.mp4", "-frames:v", "1", "-q:v", "2", f"{OUT}/cover.jpg")
print(json.dumps({"t1a": t1a, "t1b": t1b, "huss": huss, "caps": [(a, b) for _, a, b, _ in caps]}))
