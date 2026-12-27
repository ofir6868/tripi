"""The clock of "הלובר סגור" (seconds). Everything reads it: scene, picture, sound."""
import json, os
T = dict(slam=.27, bump=.40, sign=1.42, cal=3.10, stamp0=4.55, flips=[5.62, 5.86, 6.10], calout=6.86, phin=6.75, scroll=8.05, pop=8.95, chip=9.75, grab=11.55, drop=12.15, wed=12.22, back=12.55, openchip=12.95, phout=13.95, doors=13.98, roll=14.25, end=15.25, title=15.35, link=15.95, N=18.6)
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cut_louvre.json')
if os.path.exists(p): T.update(json.load(open(p)))
