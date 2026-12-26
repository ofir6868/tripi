"""Hawaiian print: hibiscus + palm fronds on a flat tile, projected on the shirt from the front (box projection)."""
import math, numpy as np
from PIL import Image, ImageDraw
S = 2; N = 1400
def blob(d, pts, fill): d.polygon([(x*S, y*S) for x, y in pts], fill=fill)
def frond(d, x, y, ang, L, col, dark, bend=.5, n=9):
    a = math.radians(ang); P = [(x, y)]; A = [a]
    for i in range(n): a += bend/n; P.append((P[-1][0]+L/n*math.cos(a), P[-1][1]+L/n*math.sin(a))); A.append(a)
    for i in range(1, n+1):
        q = i/n; l = L*.46*math.sin(math.pi*(.18+.80*q))**.8; w = L*.040
        for s in (-1, 1):
            b = A[i]+s*(1.05-.55*q); px, py = P[i]; ux, uy = math.cos(b), math.sin(b); vx, vy = -uy, ux
            blob(d, [(px+ux*l*t+vx*w*k*math.sin(math.pi*min(1, t*.92+.08))**.7, py+uy*l*t+vy*w*k*math.sin(math.pi*min(1, t*.92+.08))**.7) for k, T in ((1, np.linspace(0, 1, 12)), (-1, np.linspace(1, 0, 12))) for t in T], col)
    d.line([(p[0]*S, p[1]*S) for p in P], fill=dark, width=int(L*.022*S), joint='curve')
def hibiscus(d, x, y, r, rot, col, mid, edge):
    for k in range(5):
        a = math.radians(rot+72*k); pts = []
        for t in np.linspace(-1, 1, 40):
            b = a+t*.72; rr = r*(math.cos(t*1.25)**.45)*(1+.045*math.cos(t*17)); pts.append((x+rr*math.cos(b), y+rr*math.sin(b)))
        blob(d, [(x, y)]+[(x+(p-x)*1.05, y+(q-y)*1.05) for p, q in pts], edge); blob(d, [(x, y)]+pts, col)
        for t in (-.3, 0, .3): d.line([(x*S, y*S), ((x+r*.72*math.cos(a+t))*S, (y+r*.72*math.sin(a+t))*S)], fill=edge, width=int(r*.03*S))
    for k in range(5): a = math.radians(rot+72*k); blob(d, [(x+r*.36*math.cos(a+t)*(1 if abs(t) < .1 else .55), y+r*.36*math.sin(a+t)*(1 if abs(t) < .1 else .55)) for t in np.linspace(-.6, .6, 9)]+[(x, y)], mid)
    a = math.radians(rot+20); d.line([(x*S, y*S), ((x+r*.62*math.cos(a))*S, (y+r*.62*math.sin(a))*S)], fill='#ffd23f', width=int(r*.10*S))
    for k in range(6): q = .40+.05*k; s = (-1)**k; d.ellipse([((x+r*q*math.cos(a)-s*r*.07*math.sin(a))-r*.045)*S, ((y+r*q*math.sin(a)+s*r*.07*math.cos(a))-r*.045)*S, ((x+r*q*math.cos(a)-s*r*.07*math.sin(a))+r*.045)*S, ((y+r*q*math.sin(a)+s*r*.07*math.cos(a))+r*.045)*S], fill='#ffb300')
def make(p, bg='#e8432e'):
    im = Image.new('RGB', (N*S, N*S), bg); d = ImageDraw.Draw(im); G, D = '#1f8a5b', '#0f5f3d'; T, U = '#2fb58a', '#157a5c'
    def wrap(f, x, y, *a, **k):
        for ox in (-N, 0, N):
            for oy in (-N, 0, N): f(d, x+ox, y+oy, *a, **k)
    for x, y, a, L, c in [(330, 640, -150, 430, 0), (420, 560, -60, 400, 1), (1010, 900, 20, 430, 0), (930, 990, 120, 400, 1), (1080, 330, -30, 380, 0), (980, 300, -140, 360, 1), (300, 1180, 160, 400, 1), (420, 1230, 50, 380, 0), (700, 700, 85, 300, 0)]: wrap(frond, x, y, a, L, *((G, D) if c == 0 else (T, U)), bend=.6 if a > 0 else -.6)
    for x, y, r, a, c in [(400, 610, 165, 10, 0), (985, 915, 170, 40, 0), (1030, 330, 150, 70, 1), (350, 1200, 150, 25, 1), (690, 1310, 110, 0, 0), (700, 300, 105, 50, 1), (690, 860, 95, 20, 1)]: wrap(hibiscus, x, y, r, a, *(('#fff6e6', '#f06a9b', '#f4d9c4') if c == 0 else ('#ffc94a', '#e8432e', '#f0a52c')))
    im.resize((N, N), Image.LANCZOS).save(p)
if __name__ == '__main__': make('/tmp/a/shirt.png')
