"""Time of day and the cut of "מחר קמים לזריחה"."""
import numpy as np
FPS = 24
def suntime(H): return float(np.interp(H, (4.5, 5, 6, 7, 8, 9.5, 12, 15, 17.5, 18.3), (-11, -7.5, 2, 12, 21, 42, 74, 40, 11, 1))), float(np.interp(H, (5, 7, 8, 12, 17.5), (188, 188, 192, 262, 332)))
A, B, C, D = 2.12, 3.72, 5.35, 5.95                                      # z1: five o'clock until A, runs until noon at B, noon until C, runs until half past five at D
def hour(t): return 5.0                                              # z1 stays in the dark: nobody can tell how long he waits
E2 = (1.4, 318)                                                      # z2: sun height and compass: a pink light that could be either end of the day
SIT = A+.80                                                          # z1: he gives up standing
S4 = dict(wow=.35, say=2.55, end=4.55)                               # z4: the three lines
SUN = .8
def sun4(t): return float(np.interp(t, (0, 3.78, 4.05, 4.45, 4.9), (SUN, SUN, -.4, -4.8, -9.)))      # it stands still until he has said it, then drops
OPEN = 2.1                                                           # z0: seconds before this are the closing line, after it the opening line
EDIT = [('z0', 2.1, 5.75), ('z1', 0, 6.05), ('z2', 0, 2.75), ('z3', 0, 1.0), ('z4', 0, 2.5), ('z6', 2.5, 3.6), ('z4', 3.6, 5.7), ('z5', 0, 3.0833), ('z0', 0, 2.1)]
EDIT = [(s, round(a*FPS), round(b*FPS)) for s, a, b in EDIT]; ST = []; _n = 0
for s, a, b in EDIT: ST.append(_n); _n += b-a
N = _n; DUR = N/FPS
def find(f):
    for i in range(len(EDIT)-1, -1, -1):
        if f >= ST[i]: return i, EDIT[i][0], EDIT[i][1]+f-ST[i]
# words on screen: edit item, from, to (shot time), lines, sizes, y, colour
Y, W_ = (255, 214, 74), (255, 255, 255)
TEXT = [(0, 2.0, 3.90, ['מחר בחמש', 'קמים לזריחה.'], [140, 140], 330, W_), (0, 3.90, 4.84, ['מי שלא קם,', 'נשאר.'], [130, 150], 330, W_), (0, 4.84, 9, ['סגור!'], [210], 390, Y),
        (1, .30, 2.12, ['עוד חמש דקות.'], [124], 800, Y), (1, B+.25, C, ['אמרתי', 'חמש דקות!'], [120, 130], 665, Y),
        (2, .84, 1.79, ['נו, מה', 'אתה יושב?'], [130, 140], 330, Y), (2, 1.79, 9, ['נפספס', 'את הזריחה!'], [130, 140], 330, Y),
        (4, .30, 1.95, ['וואו,', 'איזו זריחה.'], [130, 140], 340, Y), (5, 2.62, 9, ['זאת שקיעה.'], [150], 400, W_), (6, 4.5, 9, ['העיקר שקמנו.'], [138], 400, Y),
        (7, .15, 9, ['TripMaker מתכנן', 'לכם כל יום בטיול.'], [104, 104], 290, W_), (8, 0, 2.1, ['להעיר אותם', 'זה עליכם.'], [130, 140], 330, W_)]
CLOCK = [(1, 0, A)]
