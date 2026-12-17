# A made-up office floor with its own small substation, drawn the way a CAD office does it: two DXF files with the same origin.
# python3 tools/gen_office_dxf.py outdir   (needs: pip install ezdxf). Invented for this project: not a real building.
import ezdxf, sys, math, os
OUT = sys.argv[1]; K = 1000.0
def new(layers):
    d = ezdxf.new('R2010'); d.header['$INSUNITS'] = 4
    for n in layers: d.layers.add(n)
    return d, d.modelspace()
A, a = new('A-WALL A-DOOR A-GLAZ S-COLUMN A-ROOM-NAME M-DUCT-SUPPLY M-DUCT-RETURN M-DUCT-EXHAUST M-DUCT-TEXT M-SUPPLY-DIFFUSER M-RETURN-GRILLE M-EQPM M-DAMPER'.split())
E, e = new('E-POWR-PANEL E-POWR-TRAY E-POWR-SOCKET E-LITE-FITTING E-LITE-SWITCH E-LITE-CIRCUIT E-LITE-EMERGENCY-CIRCUIT E-FIRE-ALARM E-TEXT'.split())
def L(m, p, q, l): m.add_line((p[0]*K, p[1]*K), (q[0]*K, q[1]*K), dxfattribs={'layer': l})
def strip(m, x0, y0, x1, y1, w, l, ends=False):
    n = math.hypot(x1-x0, y1-y0); nx, ny = -(y1-y0)/n*w/2, (x1-x0)/n*w/2
    for s in (1, -1): L(m, (x0+s*nx, y0+s*ny), (x1+s*nx, y1+s*ny), l)
    if ends:
        for x, y in ((x0, y0), (x1, y1)): L(m, (x+nx, y+ny), (x-nx, y-ny), l)
def wall(x0, y0, x1, y1, t, gaps=(), l='A-WALL'):   # gaps: (distance from the start to the middle, width)
    n = math.hypot(x1-x0, y1-y0); ux, uy = (x1-x0)/n, (y1-y0)/n; p = 0
    for c, w in sorted(gaps)+[(n+9, 18)]:
        b = min(n, c-w/2)
        if b-p > .05: strip(a, x0+ux*p, y0+uy*p, x0+ux*b, y0+uy*b, t, l, True)
        p = c+w/2
        if w < 1.3 or 2 < w < 2.5:   # a door leaf with its swing: one leaf, or two in a wide opening
            for s in ((1,) if w < 1.3 else (1, -1)):
                r = w if w < 1.3 else w/2; h = c-s*w/2; hx, hy = x0+ux*h, y0+uy*h; ang = math.degrees(math.atan2(uy*s, ux*s)); L(a, (hx, hy), (hx-uy*r, hy+ux*r), 'A-DOOR')
                a0, a1 = (ang, ang+90) if s > 0 else (ang-90, ang); a.add_arc((hx*K, hy*K), r*K, a0, a1, dxfattribs={'layer': 'A-DOOR'})
def T(m, s, x, y, l, h=.25): m.add_text(s, height=h*K, dxfattribs={'layer': l, 'insert': (x*K, y*K)})
def blk(d, n, f):
    b = d.blocks.new(n)
    for q in f:
        if q[0] == 'r': b.add_lwpolyline([(q[1]*K, q[2]*K), (q[3]*K, q[2]*K), (q[3]*K, q[4]*K), (q[1]*K, q[4]*K)], close=True, dxfattribs={'layer': '0'})
        elif q[0] == 'l': b.add_line((q[1]*K, q[2]*K), (q[3]*K, q[4]*K), dxfattribs={'layer': '0'})
        else: b.add_circle((q[1]*K, q[2]*K), q[3]*K, dxfattribs={'layer': '0'})
def I(m, n, x, y, l, r=0): m.add_blockref(n, (x*K, y*K), dxfattribs={'layer': l, 'rotation': r})
R = lambda w, d: ('r', -w/2, -d/2, w/2, d/2)
# ---------------------------------------------------------------- architecture
X, Y = 48, 24
for x in [0, 9, 15.5, 22, 28.5, 35, 41.5, 48]:
    for y in (0, 24):
        w = .4; a.add_lwpolyline([((x+i*w/2)*K, (y+j*w/2)*K) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))], close=True, dxfattribs={'layer': 'S-COLUMN'})
for y in (8.3, 15.7):
    a.add_lwpolyline([((41.5+i*.2)*K, (y+j*.2)*K) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))], close=True, dxfattribs={'layer': 'S-COLUMN'})
wall(0, 0, 0, 24, .2, [(19.8, 2.4)]); wall(0, 0, 9, 0, .2); wall(0, 24, 9, 24, .2)             # plant end: solid, door for the transformer
for y in (0, 24):
    for x0, x1 in zip([9, 15.5, 22, 28.5, 35, 41.5], [15.5, 22, 28.5, 35, 41.5, 48]): strip(a, x0+.2, y, x1-.2, y, .08, 'A-GLAZ', True)
for y0, y1 in ((.2, 8), (8, 16), (16, 23.8)): strip(a, 48, y0, 48, y1, .08, 'A-GLAZ', True)
wall(9, 0, 9, 24, .2, [(7.4, 1.0), (12.6, .95), (16.2, 1.1)]); wall(0, 9.5, 9, 9.5, .2); wall(0, 15.7, 9, 15.7, .2)
for x in (15.5, 22, 28.5): wall(x, 0, x, 6.5, .1)
wall(35, 0, 35, 6.5, .1); wall(9, 6.5, 35, 6.5, .1, [(5.5, .95), (12, .95), (18.5, .95), (25, .95)])
for x in (17, 25): wall(x, 17.5, x, 24, .1)
wall(35, 17.5, 35, 24, .1); wall(9, 17.5, 35, 17.5, .1, [(6.8, .95), (14.8, .95), (24.5, .95)])
wall(12, 8.3, 35, 8.3, .25, [(2, 1), (20.5, 1.2)]); wall(12, 15.7, 35, 15.7, .25, [(6.5, 2.6), (11.5, .95), (16, .95)]); wall(12, 8.3, 12, 15.7, .25); wall(35, 8.3, 35, 15.7, .25)
for x in (16, 21, 25.7, 30.3): wall(x, 8.3, x, 15.7, .2)
for s, x, y in (('AHU ROOM', 1, 2), ('UPS AND IT ROOM', 1, 14.8), ('ELECTRICAL ROOM', 1, 23), ('OFFICE 1', 11, 2), ('OFFICE 2', 17.5, 2), ('OFFICE 3', 24, 2), ('OFFICE 4', 30.5, 2), ('MEETING ROOM 1', 11, 21.5), ('MEETING ROOM 2', 19, 21.5), ('TRAINING ROOM', 28, 21.5), ('OPEN OFFICE', 41, 12), ('STAIR', 13.3, 12), ('LIFTS', 17.8, 12), ('TOILETS M', 22.2, 13.5), ('TOILETS F', 27, 13.5), ('PANTRY', 31.8, 13.5), ('CORRIDOR', 20, 7.2), ('LOBBY', 18, 16.5)): T(a, s, x, y, 'A-ROOM-NAME', .3)
# ---------------------------------------------------------------- HVAC
S, RT, EX, TX = 'M-DUCT-SUPPLY', 'M-DUCT-RETURN', 'M-DUCT-EXHAUST', 'M-DUCT-TEXT'
sd = [R(.6, .6), R(.4, .4), R(.2, .2), ('l', -.3, -.3, .3, .3), ('l', -.3, .3, .3, -.3)]
blk(A, 'SD-600x600', sd); blk(A, 'RG-600x600', [R(.6, .6)]+[('l', -.3, i*.06, .3, i*.06) for i in range(-4, 5)]); blk(A, 'EG-300x300', [R(.3, .3)]+[('l', -.15, i*.05, .15, i*.05) for i in range(-2, 3)])
blk(A, 'LSD-1200', [R(1.2, .12), R(1.2, .04)]); blk(A, 'AHU-01', [R(5.2, 1.5)]+[('l', x, -.75, x, .75) for x in (-1.7, -1.3, -.5, .4, 1.2)]); blk(A, 'FCU-01', [R(1.2, .56)]); blk(A, 'VCD', [('l', -.12, -.12, .12, .12)]); blk(A, 'FD', [R(.2, .4)])
D = 'M-SUPPLY-DIFFUSER'; G = 'M-RETURN-GRILLE'; diff = []
def sup(x, y, n='SD-600x600', r=0): I(a, n, x, y, D, r); diff.append((x, y))
def ret(x, y, n='RG-600x600'): I(a, n, x, y, G); diff.append((x, y))
I(a, 'AHU-01', 3.9, 7.4, 'M-EQPM')
def duct(x0, y0, x1, y1, w, l, tag=None, dx=.1, dy=.1):
    strip(a, x0, y0, x1, y1, w, l, True)
    if tag: T(a, tag, (x0+x1)/2+dx, (y0+y1)/2+dy, TX, .2)
duct(6.9, 7.4, 20, 7.4, .8, S, '800x450'); duct(20.4, 7.4, 36.1, 7.4, .65, S, '650x400')
duct(36.5, 7.85, 36.5, 16.1, .6, S, '600x350'); duct(36.9, 7.4, 45.8, 7.4, .4, S, '400x300')
duct(36.15, 16.5, 10, 16.5, .5, S, '500x300')
for x, n in ((12.2, 1), (18.7, 2), (25.2, 3), (31.7, 4)):
    w = .8 if x < 20 else .65; duct(x, 7.4-w/2, x, 2.6, .3, S, '300x250', .2, -.6); I(a, 'VCD', x, 6.8, 'M-DAMPER')
    for d in (-1.6, 1.6): sup(x+d, 3.2)
    ret(x+2.4, 5.0); duct(x+2.4, 5.45, x+2.4, 5.05, .3, RT)
duct(8.2, 5.8, 34.4, 5.8, .6, RT, '600x300 RAD', 1.2, -.45)
for x in (13, 21, 30):
    duct(x, 16.75, x, 21.6, .3, S, '300x250', .2, 0); I(a, 'VCD', x, 17.2, 'M-DAMPER')
    for d in (-1.7, 1.7): sup(x+d, 20.2)
for x in (38.9, 42.3, 45.2):
    for y in (9.8, 4.9): duct(x, 7.4+(.2 if y > 7 else -.2), x, y, .25, S, '250x200' if y > 7 else None, .15, 0); sup(x, y+(.65 if y > 7 else -.65))
duct(36.8, 14, 45.6, 14, .35, S, '350x250')
for x in (39.5, 43.8): duct(x, 14.18, x, 18.6, .25, S); sup(x, 19.3)
for x in (40.5, 44.5): ret(x, 12.4)
duct(22.4, 11, 29.4, 11, .3, EX, '300x200 EAD')
for x in (23.3, 24.7, 27.2, 28.8): I(a, 'EG-300x300', x, 11.7, G); diff.append((x, 11.7))
I(a, 'FCU-01', 7.0, 13.8, 'M-EQPM'); duct(7.0, 13.5, 7.0, 12.2, .4, S, '400x200'); sup(7.0, 11.8, 'LSD-1200')
for y in (11.5,): I(a, 'FD', 9, 7.4, 'M-DAMPER')
# ---------------------------------------------------------------- electrical
P = 'E-POWR-PANEL'
blk(E, 'TRANSFORMER', [R(1.9, 1.2), ('c', -.2, 0, .3), ('c', .2, 0, .3)]); blk(E, 'RMU 13.8kV', [R(1.5, 1.0), ('l', -.5, -.5, -.5, .5), ('l', .0, -.5, 0, .5)]); blk(E, 'MDB', [R(3.5, .8)]+[('l', -1.75+.7*i, -.4, -1.75+.7*i, .4) for i in range(1, 5)])
blk(E, 'CAPACITOR BANK', [R(.8, .6)]); blk(E, 'UPS', [R(2.6, .85)]); blk(E, 'DB', [R(.6, .16), ('l', -.3, -.08, .3, .08)]); blk(E, 'BMS PANEL', [R(.8, .3)]); blk(E, 'FACP', [R(.6, .25)]); blk(E, 'VFD', [R(.35, .3)])
I(e, 'TRANSFORMER', 2.6, 19.8, P, 90); T(e, 'TR-01 1000 kVA', 1.2, 18.1, 'E-TEXT'); I(e, 'RMU 13.8kV', 2.4, 22.9, P); T(e, 'RMU-01', 2, 22.1, 'E-TEXT')
I(e, 'MDB', 6.3, 22.9, P); T(e, 'MDB-01', 5.8, 22.2, 'E-TEXT'); I(e, 'CAPACITOR BANK', 7.9, 19.3, P, 90); T(e, 'PFC-01', 6.7, 18.9, 'E-TEXT')
I(e, 'UPS', 3.2, 10.15, P); T(e, 'UPS-01', 2.8, 10.8, 'E-TEXT'); I(e, 'DB', 7.2, 15.5, P); T(e, 'DB-UPS-1', 6.6, 15.0, 'E-TEXT'); I(e, 'BMS PANEL', 5.2, 15.42, P); T(e, 'BMS-01', 4.9, 14.9, 'E-TEXT'); I(e, 'VFD', 2.3, 9.2, P); T(e, 'VFD-01 AHU FAN', 1.6, 8.7, 'E-TEXT')
I(e, 'DB', 5.2, 9.3, P); T(e, 'DB-M-1', 4.8, 8.8, 'E-TEXT')
for x, y, n in ((14.2, 15.9, 'DB-L-1'), (28.5, 15.9, 'DB-P-1'), (24, 8.1, 'DB-L-2'), (29.4, 8.1, 'DB-P-2')): I(e, 'DB', x, y, P); T(e, n, x-.4, y+(.3 if y > 12 else -.5), 'E-TEXT')
I(e, 'DB', 35.2, 11, P, 90); T(e, 'DB-P-3', 35.5, 10.9, 'E-TEXT'); I(e, 'FACP', 31.2, 15.95, P); T(e, 'FACP-01', 30.9, 16.2, 'E-TEXT')
TR = 'E-POWR-TRAY'
for q in ((5.0, 17.1, 46.8, 17.1, .4), (5.0, 17.1, 5.0, 22.6, .4), (35.75, 16.9, 35.75, 8.0, .3), (35.9, 8.0, 13.5, 8.0, .25), (7.2, 16.9, 7.2, 10.0, .3)): strip(e, *q, TR, True)
blk(E, 'LED PANEL 600x600', [R(.6, .6), ('l', -.3, 0, .3, 0)]); blk(E, 'DOWNLIGHT', [('c', 0, 0, .085)]); blk(E, 'BATTEN LIGHT 1200', [R(1.2, .1)]); blk(E, 'EXIT SIGN', [R(.35, .06)])
LF = 'E-LITE-FITTING'; C = 'E-LITE-CIRCUIT'; lights = []
def lamp(n, x, y, r=0):
    if any(abs(x-p) < .65 and abs(y-q) < .65 for p, q in diff): return False
    I(e, n, x, y, LF, r); return True
def row(n, xs, y, feed=None):
    pts = [(x, y) for x in xs if lamp(n, x, y)]
    for p, q in zip(pts, pts[1:]): L(e, p, q, C)
    return pts
def wire(*p, l=C):
    for u, v in zip(p, p[1:]): L(e, u, v, l)
pan = 'LED PANEL 600x600'
for x0 in (9, 15.5, 22, 28.5):
    ys = [row(pan, [x0+1.15, x0+3.25, x0+5.35], y) for y in (1.5, 4.2)]; wire((x0+3.25, 1.5), (x0+3.25, 4.2), (x0+3.25, 6.9))
wire((12.25, 6.9), (31.75, 6.9)); wire((24, 6.9), (24, 8.1))
for x0, x1 in ((9, 17), (17, 25), (25, 35)):
    n = 4 if x1-x0 < 9 else 5; xs = [x0+(x1-x0)*(i+.5)/n for i in range(n)]
    for y in (18.9, 22.3): row(pan, xs, y)
    wire((xs[1], 22.3), (xs[1], 17.9))
wire((12, 17.9), (31, 17.9)); wire((14.2, 17.9), (14.2, 15.9))
for y in (1.6, 6.2, 8.9, 11.2, 13, 16, 17.9, 21.6): row(pan, [37.6, 40.4, 43.1, 46.3], y)
wire((37.6, 1.6), (37.6, 21.6)); wire((37.6, 11.2), (35.2, 11.0))
for y in (7.9, 16.0): row('DOWNLIGHT', [10+2.1*i for i in range(12)], y)
for x in (22.2, 23.7, 25.0, 27, 28.4, 29.7): lamp('DOWNLIGHT', x, 9.8); lamp('DOWNLIGHT', x, 13)
for x, y in ((31.6, 10), (33.8, 10), (31.6, 13), (33.8, 13)): lamp(pan, x, y)
for x, y in ((14, 10.3), (14, 13.8), (18.5, 10.3), (18.5, 13.8), (2.2, 2.2), (6.8, 2.2), (2.2, 5), (6.8, 5), (2.2, 12.8), (5.2, 12.8), (2.4, 18.2), (6.4, 18.2), (4.4, 21.4), (7.4, 21.4)): lamp('BATTEN LIGHT 1200', x, y)
em = 'E-LITE-EMERGENCY-CIRCUIT'
for x, y, r in ((14, 8.05, 0), (9.3, 7.4, 90), (18.5, 15.95, 0), (34.2, 16.6, 90), (34.2, 7.4, 90), (47.6, 12, 90), (8.75, 19, 90)): I(e, 'EXIT SIGN', x, y, LF, r)
wire((9.3, 7.4), (14, 7.6), (34.2, 7.6), (47.6, 7.6), (47.6, 12), l=em); wire((8.75, 19), (9.6, 16.3), (18.5, 16.3), (34.2, 16.3), l=em)
SW = 'E-LITE-SWITCH'; SK = 'E-POWR-SOCKET'; FA = 'E-FIRE-ALARM'
for n, g in (('SWITCH 1 GANG', 1), ('SWITCH 2 GANG', 2), ('SWITCH 3 GANG', 3)): blk(E, n, [('c', 0, 0, .06), ('l', 0, .06, .1, .16)])
blk(E, 'SOCKET TWIN', [('c', 0, 0, .09), ('l', -.09, 0, .09, 0)]); blk(E, 'DATA OUTLET', [('l', -.08, 0, .08, 0), ('l', .08, 0, 0, .12), ('l', 0, .12, -.08, 0)]); blk(E, 'FLOOR BOX', [R(.26, .26), R(.16, .16)])
blk(E, 'SMOKE DETECTOR', [('c', 0, 0, .1), ('l', -.05, 0, .05, 0)]); blk(E, 'CALL POINT', [R(.1, .1), ('c', 0, 0, .03)])
for x0 in (9, 15.5, 22, 28.5):
    I(e, 'SWITCH 2 GANG', x0+4.75, 6.35, SW)
    for x, y in ((x0+.15, 2), (x0+.15, 4.4), (x0+6.35, 2), (x0+6.35, 4.4)): I(e, 'SOCKET TWIN', x, y, SK)
    I(e, 'DATA OUTLET', x0+.15, 2.4, SK); I(e, 'DATA OUTLET', x0+6.35, 2.4, SK); I(e, 'SMOKE DETECTOR', x0+3.25, 2.3, FA)
for x0, x1, d in ((9, 17, 15.8), (17, 25, 23.8), (25, 35, 33.5)):
    I(e, 'SWITCH 3 GANG', d+.75, 17.65, SW); I(e, 'SMOKE DETECTOR', (x0+x1)/2+.6, 21.2, FA); I(e, 'FLOOR BOX', (x0+x1)/2, 20.8, SK)
    for x, y in ((x0+.15, 19.5), (x0+.15, 22.5), (x1-.15, 19.5), (x1-.15, 22.5)): I(e, 'SOCKET TWIN', x, y, SK)
for x in (38.2, 41.2, 44.2, 46.4):
    for y in (2.6, 6, 10.3, 14.9, 18.2, 21.4): I(e, 'FLOOR BOX', x, y, SK)
for x, y in ((38.5, 3.2), (44.5, 3.2), (39, 11.8), (45.8, 11.0), (39, 20.4), (45, 20.6), (12, 7.0), (21, 7.9), (31, 7.8), (11, 16.0), (24, 16.1), (33, 16.0), (4.5, 3.5), (4.5, 12), (5.5, 20.2), (32.6, 11.5), (24, 10.4), (28, 10.4), (14, 12)): I(e, 'SMOKE DETECTOR', x, y, FA)
for x, y in ((13.1, 8.12), (9.15, 8.2), (20.2, 15.88), (34.8, 18.2), (8.85, 17.0)): I(e, 'CALL POINT', x, y, FA)
for x, y in ((1.5, .15), (6, .15), (8.85, 11), (8.85, 21.5), (30.5, 9.2), (30.5, 11), (34.8, 10), (12, 6.6+1.55), (22, 15.88), (33.5, 15.88)): I(e, 'SOCKET TWIN', x, y, SK)
for x, y in ((8.85, 6.5), (8.85, 13.3), (8.85, 15.3), (21.15, 14.6), (25.85, 14.6), (33.4, 8.48)): I(e, 'SWITCH 1 GANG', x, y, SW)
I(e, 'SWITCH 3 GANG', 35.15, 9.6, SW)
A.saveas(os.path.join(OUT, 'office-floor-hvac.dxf')); E.saveas(os.path.join(OUT, 'office-floor-electrical.dxf'))
