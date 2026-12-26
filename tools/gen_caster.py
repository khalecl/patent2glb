"""Generator for examples/ladle-caster.json: after tapping, a twin ladle furnace, a twin-tank vacuum degasser and a
4-strand billet caster with the cooling bed. Edit here, not in the JSON. Run: python3 tools/gen_caster.py

Reference configuration: publicly reported data for a US special-bar-quality mini-mill (Gerdau Special Steel North
America, Monroe, Michigan): 110 t twin ladle furnace, twin-tank vacuum degasser with steam ejectors, 4-strand billet
caster with a 10 m radius, 152 mm billets later 210 mm. Not Plant Q. Layout and sizes are illustrative.

Layout (metres, +y up): ladle furnace stations at x = -16 (station 1) and -8 (station 2), cars on rails along z
(the EAF is off the model at +z); degasser tanks at x = 4 and 11; caster turret at x = 22 (axis z = 5), tundish over
the four moulds at z = -2.25 … 2.25, strands curve down from x = 22 to the runout at x = 32 and are cut at x = 40.
Cycle 60 s, one heat: 0-4 car in | 5-20 arcs on at station 1 | 22-25 car out | 25-34.5 crane to the degasser |
36.5-45 vacuum | 47-55.5 crane to the turret | 57-60 turret turns the new ladle over the tundish.
"""
import math
from gen_common import prop, part, pipe, box, mark, route, keys, save

CUT = 100
XA, XB = -16.0, -8.0             # ladle furnace station 1 (our heat) and station 2
XP, ZP = -12.0, -4.5             # electrode gantry swivel post (one set of electrodes for both roofs)
XV, XV2 = 4.0, 11.0              # vacuum tanks 1 (our heat) and 2
XT, ZT = 22.0, 5.0               # caster turret axis
YC = 0.9                         # ladle bottom on a car
ZS = [-2.25, -0.75, 0.75, 2.25]  # strands
R = 10.0                         # caster radius (reference plant: 10 m)
YM = 11.0                        # mould bottom: the strand leaves the mould vertically here
LADLE = [[0, 1.6, 0], [0.35, 1.65, 0], [0.36, 1.65, 1.4], [1.1, 1.72, 1.48], [1.12, 1.8, 1.48], [1.3, 1.8, 1.48], [1.32, 1.74, 1.5],
         [2.6, 1.86, 1.62], [2.62, 1.94, 1.62], [2.8, 1.94, 1.62], [2.82, 1.88, 1.64], [3.8, 1.95, 1.72], [4.0, 2.05, 1.72]]


def path3(base, wps):
    """way points [(t, (x, y, z)), ...] -> three move tracks relative to base (the part rests at base at t = 0)"""
    out = []
    for k, ax in enumerate('xyz'):
        kk = [[t, round(p[k] - base[k], 3)] for t, p in wps]
        if any(abs(v) > 1e-6 for _, v in kk): out.append(keys(move='+' + ax, keys=kk))
    return out


def ladle(id, label, ref, pos, motion=None, parent=None, steel=1.0, steel_keys=None, explode=None):
    prm = {'axis': 'y', 'cutaway': CUT, 'stations': LADLE}
    if motion: prm['motion'] = motion
    if parent: prm['parent'] = parent
    part(id, 'revolve', label, ref, [], pos, prm, 'carbon_steel', explode or [0, 0, 0])
    x, y, z = pos
    sp = {'axis': 'y', 'cutaway': CUT + 6, 'stations': [[0.36, 1.4, 0], [0.36 + 3.0 * steel, 1.4 + 0.27 * steel, 0]], 'parent': id, 'explode': None}
    if steel_keys: sp['motion'] = keys(scale='y', keys=steel_keys)
    part(id + 'st', 'revolve', 'Liquid steel' if ref else '', '', [], (x, y, z), sp, 'molten_steel')
    for k, s in ((1, 1), (2, -1)):
        part(f'{id}tr{k}', 'revolve', 'Trunnions (the crane lifts the ladle by them)' if (ref and k == 1) else '', '', [], (x, y + 3.0, z + s * 1.9),
             {'axis': 'z', 'stations': [[0, 0.22, 0], [s * 0.35, 0.22, 0], [s * 0.35, 0.34, 0], [s * 0.5, 0.34, 0]], 'parent': id, 'explode': None}, 'carbon_steel')
    part(id + 'sg', 'box', 'Slide gate (opens to let steel out at the caster)' if ref else '', '', [0.7, 0.25, 0.5], (x + 0.7, y - 0.1, z), {'plain': True, 'parent': id, 'explode': None}, 'painted_grey')


# =========================================================== 1. twin ladle furnace ==========================================
for k, x in enumerate((XA, XB)):
    for s in (-1, 1):
        box(f'rail{k+1}{"ab"[s > 0]}', 'Ladle car rails (from the EAF tapping position)' if (k == 0 and s < 0) else '', '', [0.2, 0.15, 24], (x + s * 1.3, 0.075, 7.0), 'carbon_steel', [0, -0.4, 0])
CARK = keys(move='+z', keys=[[0, 0], [4, -14], [22, -14], [25, -6], [30, -6], [36, 0], [60, 0]])
box('car1', 'Ladle transfer car: brings the ladle from the EAF', '1', [4.0, 0.9, 3.4], (XA, 0.45, 14.0), 'safety_yellow', [0, -0.6, 0], motion=CARK)
box('car2', '', '', [4.0, 0.9, 3.4], (XB, 0.45, 0), 'safety_yellow', [0, -0.6, 0])

# our heat: the ladle travels car -> LF -> crane -> vacuum tank -> crane -> turret
LW = [(0, (XA, YC, 14)), (4, (XA, YC, 0)), (22, (XA, YC, 0)), (25, (XA, YC, 8)), (26.5, (XA, YC, 8)), (28.5, (XA, 8.5, 8)), (32.5, (XV, 8.5, 0)),
      (34.5, (XV, 0.4, 0)), (47, (XV, 0.4, 0)), (50, (XV, 15.5, 0)), (54, (XT, 15.5, 10)), (55.5, (XT, 14.6, 10)), (60, (XT, 14.6, 10))]
ladle('ladle', 'Steel ladle (tap ladle) with this heat, about 110 t', '2', (XA, YC, 14), path3((XA, YC, 14), LW) + [keys(scale='xyz', keys=[[0, 1], [56.8, 1], [56.9, 0.0001], [60, 0.0001]])], explode=[0, 0, 2.0])
ladle('ladle2', 'Second ladle (being treated at station 2)', '', (XB, YC, 0), explode=[0, 0, 2.0])

# water-cooled roofs (station 1 lifts so the car can move; station 2 stays down)
ROOF = [[0, 2.25, 2.05], [0.35, 2.15, 0.6], [0.7, 0.7, 0.6]]
part('roof1', 'revolve', 'Water-cooled roof (lifts for the car to move)', '3', [], (XA, 5.1, 0), {'axis': 'y', 'cutaway': CUT, 'stations': ROOF, 'motion': keys(move='+y', keys=[[0, 1.2], [4, 1.2], [5, 0], [21, 0], [22, 1.2], [60, 1.2]])}, 'water_cooled', [0, 1.4, 0])
part('roof2', 'revolve', 'Roof, station 2', '', [], (XB, 5.1, 0), {'axis': 'y', 'cutaway': CUT, 'stations': ROOF}, 'water_cooled', [0, 1.4, 0])
for k, (x, prn) in enumerate(((XA, 'roof1'), (XB, 'roof2'))):
    pipe(f'fume{k+1}', 'Fume extraction (to the bag filter)' if k == 0 else '', '', 0.6, [(x + 1.3, 5.6, -0.9), (x + 1.3, 7.2, -0.9), (x + 1.3, 7.2, -3.4)], 'carbon_steel', [0, 1.4, 0], parent=prn)

# one set of electrodes on a swivelling gantry: it treats station 1, then swings to station 2 (twin ladle furnace)
TURN = round(2 * math.degrees(math.atan2(XP - XA, -ZP)), 2)     # turn about +y from station 1 to station 2
part('post', 'revolve', 'Gantry swivel post', '', [], (XP, 0, ZP), {'axis': 'y', 'stations': [[0, 0.55, 0], [11.6, 0.45, 0]]}, 'painted_grey', [0, 0, -1.0])
box('gantry', '', '', [0.02, 0.02, 0.02], (XP, 11.0, ZP), None, None, motion=keys(turn='y', pivot=[0, 0, 0], keys=[[0, 0], [22, 0], [24, TURN], [57, TURN], [59, 0], [60, 0]]))
dx, dz = XA - XP, 0 - ZP
part('arm', 'box', 'Electrode gantry arm: swings one set of electrodes between the two roofs', '4', [math.hypot(dx, dz) + 1.4, 0.8, 0.9], ((XP + XA) / 2, 11.0, ZP / 2),
     {'plain': True, 'parent': 'gantry'}, 'painted_grey', [0, 1.0, 0], rot=[0, round(math.degrees(math.atan2(-dz, dx)), 2), 0])
ELK = keys(move='+y', keys=[[0, 2.4], [5, 2.4], [6, 0], [20, 0], [21, 2.4], [24.5, 2.4], [25.5, 0], [55, 0], [56, 2.4], [60, 2.4]])
ARC = keys(scale='xyz', keys=[[0, 0], [5.9, 0], [6.2, 1], [20, 1], [20.2, 0], [25.4, 0], [25.7, 1], [54.8, 1], [55, 0], [60, 0]])
for i, a in enumerate((90, 210, 330)):
    x, z = XA + 0.55 * math.cos(math.radians(a)), 0.55 * math.sin(math.radians(a))
    part(f'el{i+1}', 'revolve', 'Graphite electrodes (three-phase AC)' if i == 0 else '', '5' if i == 0 else '', [], (x, 4.5, z),
         {'axis': 'y', 'stations': [[0, 0.2, 0], [6.0, 0.2, 0]], 'parent': 'gantry', 'motion': ELK}, 'graphite', [0, 1.0, 0])
    box(f'holder{i+1}', 'Copper electrode holders' if i == 0 else '', '', [0.55, 0.4, 0.55], (x, 9.9, z), 'copper', [0, 1.0, 0], parent=f'el{i+1}')
    part(f'arc{i+1}', 'flame', 'Arc (heats the steel through the slag)' if i == 0 else '', '', [0.35, 0.4], (x, 4.5, z), {'dir': '-y', 'fuel': 'arc', 'sparks': 3, 'explode': None, 'parent': f'el{i+1}', 'motion': ARC})
part('lftx', 'transformer', 'Ladle furnace transformer (typically 10–40 MVA; the reference plant’s rating is not published)', '6', [2.8, 3.2, 2.6], (XP - 0.5, 1.6, -10.5), {'kva': 25000}, None, [0, 0, -1.4], rot=[0, 180, 0])
pipe('lfbus', 'Flexible cables and bus to the electrode arms', '', 0.25, [(XP - 0.5, 3.3, -9.0), (XP - 0.5, 10.6, -9.0), (XP, 10.6, ZP - 0.7)], 'copper', [0, 0, -1.0], flanges=False)
box('alloybin', 'Alloy and lime bunkers with weigh hopper', '7', [2.4, 2.6, 2.4], (XA - 3.2, 9.6, -3.4), 'painted_grey', [-1.0, 1.0, 0])
pipe('alloychute', 'Alloy chute through the roof', '', 0.3, [(XA - 3.2, 8.3, -3.4), (XA - 3.2, 7.4, -3.4), (XA - 0.9, 6.0, -0.9)], 'carbon_steel', [-0.6, 1.0, 0], flanges=False)
pipe('argon1', 'Argon to the porous plug in the ladle bottom', '', 0.05, [(XA + 3.2, 0.2, -2.6), (XA + 0.9, 0.2, -2.6), (XA + 0.9, 0.8, -1.2)], 'painted_green', [0, -0.6, 0], flanges=False, color='#7ad1a6', open=['start', 'end'])
mark('lfon1', 'Station 1 treating (marker)', (XA, 4, 0), [[0, 0], [4.5, 0], [5, 1], [21, 1], [21.5, 0]])
mark('lfon2', 'Station 2 treating (marker)', (XB, 4, 0), [[0, 1], [22, 1], [22.5, 0], [24.5, 0], [25, 1], [60, 1]])
mark('alloy', 'Alloy addition (marker)', (XA, 7, -1), [[0, 0], [10, 0], [10.3, 1], [13, 1], [13.3, 0]])
mark('power', 'Power on (marker)', (XP, 12, ZP), [[0, 0], [5.9, 0], [6.2, 1], [20, 1], [20.2, 0], [25.4, 0], [25.7, 1], [54.8, 1], [55, 0]])

# =========================================================== 2. twin-tank vacuum degasser =====================================
TANK = [[0, 2.8, 0], [0.3, 2.8, 0], [0.3, 2.8, 2.55], [5.3, 2.8, 2.55], [5.3, 3.1, 2.55], [5.6, 3.1, 2.55]]
part('tank1', 'revolve', 'Vacuum tank 1: the ladle sits inside, the lid closes, the pressure drops to about 1 mbar', '8', [], (XV, 0, 0), {'axis': 'y', 'cutaway': CUT, 'stations': TANK}, 'painted_grey', [0, 0, -1.6])
part('tank2', 'revolve', 'Vacuum tank 2 (twin tank: one is under vacuum while the other is loaded)', '', [], (XV2, 0, 0), {'axis': 'y', 'cutaway': CUT, 'stations': TANK}, 'painted_grey', [0, 0, -1.6])
LIDK = keys(move='+x', keys=[[0, 0], [35.5, 0], [36.5, XV - XV2], [45, XV - XV2], [46, 0], [60, 0]])
part('lid', 'revolve', 'Vacuum lid on a lid car (one lid serves both tanks)', '9', [], (XV2, 5.6, 0), {'axis': 'y', 'stations': [[0, 3.2, 2.9], [0.4, 3.1, 1.0], [1.3, 1.0, 0]], 'motion': LIDK}, 'painted_grey', [0, 1.6, 0])
box('lidcar', '', '', [3.6, 0.5, 7.6], (XV2, 7.3, 0), 'safety_yellow', [0, 1.6, 0], parent='lid')
for s in (-1, 1):
    box(f'lidrail{"ab"[s > 0]}', 'Lid car runway' if s < 0 else '', '', [12.0, 0.4, 0.4], ((XV + XV2) / 2, 6.85, s * 3.6), 'painted_grey', [0, 1.2, 0])
    for x in (XV - 3.2, XV2 + 3.2):
        box(f'lidcol{"ab"[s > 0]}{int(x)}', '', '', [0.4, 6.65, 0.4], (x, 3.325, s * 3.6), 'painted_grey', [0, 0, 0])
pipe('vacline', 'Vacuum line (gas pulled out of the tank)', '', 0.9, [(XV, 4.5, -2.8), (XV, 4.5, -7.0), (XV + 1.0, 4.5, -8.0), (XV + 1.0, 8.6, -8.0), (XV + 2.0, 8.6, -8.0)], 'carbon_steel', [0, 0, -1.2])
pipe('vacline2', '', '', 0.9, [(XV2, 4.5, -2.8), (XV2, 4.5, -7.0), (XV + 1.4, 4.5, -8.0)], 'carbon_steel', [0, 0, -1.2])
for k in range(3):
    part(f'ej{k+1}', 'revolve', 'Steam ejector pumps: high-speed steam drags the gas out (a steam user)' if k == 0 else '', '10' if k == 0 else '', [],
         (XV + 2.0 + 2.2 * k, 8.6 + 0.5 * k, -8.0), {'axis': 'x', 'stations': [[0, 0.5, 0.36], [0.06, 0.5, 0.36], [0.07, 0.4, 0.36], [0.3, 0.4, 0.36], [0.75, 0.2, 0.15], [1.0, 0.2, 0.15], [1.75, 0.4, 0.36], [1.76, 0.5, 0.36], [1.82, 0.5, 0.36]]}, 'stainless', [0, 0.6, -1.2])
for k in range(2):
    pipe(f'ejlink{k+1}', '', '', 0.6, [(XV + 3.82 + 2.2 * k, 8.6 + 0.5 * k, -8.0), (XV + 4.2 + 2.2 * k, 9.1 + 0.5 * k, -8.0)], 'stainless', [0, 0.6, -1.2], flanges=False, bend=0.05)
part('cond', 'surface_condenser', 'Condenser: cools the steam and gas, the water goes to treatment (a water-ring pump takes the last gas out)', '11', [3.2], (XV + 10.2, 6.8, -8.0), {}, None, [0, 0, -1.2])
pipe('ejcond', '', '', 0.7, [(XV + 8.2, 9.6, -8.0), (XV + 10.2, 9.6, -8.21), (XV + 10.2, 9.11, -8.21)], 'stainless', [0, 0.3, -1.2], bend=0.4)
part('condfr', 'structure', '', '', [4.4, 6.7, 2.2], (XV + 10.2, 3.35, -8.2), {'kind': 'frame', 'bays': [1, 1], 'levels': 2, 'member': 0.2, 'deck': True}, None, [0, 0, -1.2])
pipe('ejsteam', 'Motive steam to the ejectors (from the plant steam main: can be recovered steam)', '12', 0.25, [(XV + 13.5, 11.0, -8.0), (XV + 2.18, 11.0, -8.0), (XV + 2.18, 9.0, -8.0)], 'insulation', [0, 0.8, -1.2], color='#e9eef2', open='start')
pipe('argon2', 'Argon through the tank wall to the ladle plug', '', 0.05, [(XV + 3.6, 0.2, 1.6), (XV + 2.0, 0.2, 1.6), (XV + 0.9, 0.35, 0.6)], 'painted_green', [0, -0.6, 0], flanges=False, color='#7ad1a6', open=['start', 'end'])
mark('vac', 'Under vacuum (marker)', (XV, 6, 0), [[0, 0], [36.5, 0], [37, 1], [44.6, 1], [45, 0]])

# =========================================================== 3. crane (synchronised with the ladle) ===========================
for s, z in ((-1, -9.0), (1, 13.0)):
    box(f'runway{"ab"[s > 0]}', 'Crane runway beams (switch on “Hall” to see the building)' if s < 0 else '', '', [62.0, 1.0, 0.6], (4.0, 26.4, z), 'painted_grey', [0, 1.0, 0])
BRK = keys(move='+x', keys=[[0, 0], [28.5, 0], [32.5, XV - XA], [50, XV - XA], [54, XT - XA], [56.5, XT - XA], [60, 0]])
TRK = keys(move='+z', keys=[[0, 0], [28.5, 0], [32.5, -8], [50, -8], [54, 2], [56.5, 2], [60, 0]])
HY = [(0, 22), (25, 22), (26.5, YC + 5.2), (28.5, 8.5 + 5.2), (32.5, 8.5 + 5.2), (34.5, 0.4 + 5.2), (35.5, 22), (46, 22), (47, 0.4 + 5.2), (50, 15.5 + 5.2), (54, 15.5 + 5.2), (55.5, 14.6 + 5.2), (56.5, 22), (60, 22)]
box('bridge', 'Ladle crane: bridge (travels along the bay)', '13', [1.6, 1.6, 23.0], (XA, 27.2, 2.0), 'safety_yellow', [0, 1.6, 0], motion=BRK)
box('trolley', 'Crab (trolley) with the hoist', '', [3.0, 1.2, 3.0], (XA, 28.6, 8.0), 'safety_yellow', [0, 2.0, 0], parent='bridge', motion=TRK)
box('ropes', 'Hoist ropes', '', [0.12, 5.6, 0.6], (XA, 25.2, 8.0), 'carbon_steel', [0, 2.0, 0], parent='trolley',
    motion=[keys(move='+y', keys=[[t, round((y - 22) / 2, 3)] for t, y in HY]), keys(scale='y', keys=[[t, round((27.6 - y) / 5.6, 4)] for t, y in HY])])
box('hook', 'Hook block and lifting beam with two ladle hooks', '', [1.0, 0.8, 0.6], (XA, 22.0, 8.0), 'safety_yellow', [0, 2.0, 0], parent='trolley', motion=keys(move='+y', keys=[[t, round(y - 22, 3)] for t, y in HY]))
box('beam', '', '', [0.6, 0.5, 4.6], (XA, 21.2, 8.0), 'safety_yellow', [0, 2.0, 0], parent='hook')
for s in (-1, 1):
    box(f'lhook{"ab"[s > 0]}', '', '', [0.25, 1.6, 0.25], (XA, 20.2, 8.0 + s * 2.2), 'carbon_steel', [0, 2.0, 0], parent='hook')

# =========================================================== 4. caster ===========================================================
part('column', 'revolve', 'Ladle turret column', '14', [], (XT, 0, ZT), {'axis': 'y', 'stations': [[0, 1.4, 0], [13.4, 1.0, 0], [13.9, 1.7, 0]]}, 'painted_grey', [0, 0, 1.5])
part('turret', 'box', 'Ladle turret arms: one ladle casts, the next waits; the turret turns 180° to change ladles without stopping', '15', [1.4, 0.7, 12.6], (XT, 14.25, ZT),
     {'plain': True, 'motion': keys(turn='y', pivot=[0, 0, 0], keys=[[0, 0], [57, 0], [60, 180]])}, 'painted_grey', [0, 1.6, 1.5])
ladle('castladle', 'Casting ladle (the previous heat, emptying)', '', (XT, 14.6, 0), parent='turret', steel_keys=[[0, 1], [56.5, 0.12], [60, 0.12]], explode=[0, 1.6, 1.5])
ladle('newladle', '', '', (XT, 14.6, 2 * ZT), parent='turret', explode=[0, 1.6, 1.5], motion=keys(scale='xyz', keys=[[0, 0.0001], [56.85, 0.0001], [56.9, 1], [60, 1]]))
pipe('shroud', 'Ladle shroud (steel flows protected from air: ladle to tundish)', '16', 0.16, [(XT, 14.5, 0), (XT, 13.45, 0)], 'refractory', [0, 0.8, 0], flanges=False, parent='castladle')
box('tundish', 'Tundish: a small buffer that shares the steel among the four strands', '17', [1.6, 1.1, 7.4], (XT, 12.95, 0), 'refractory', [0, 0.9, 0])
box('tundlid', '', '', [1.8, 0.15, 7.6], (XT, 13.58, 0), 'painted_grey', [0, 0.9, 0])
for i, z in enumerate(ZS):
    part(f'sen{i+1}', 'revolve', 'Submerged entry nozzles' if i == 0 else '', '', [], (XT, 11.55, z), {'axis': 'y', 'stations': [[0, 0.07, 0], [0.85, 0.07, 0]]}, 'refractory', [0, 0.6, 0])
    box(f'mould{i+1}', 'Water-cooled copper moulds (the shell freezes here)' if i == 0 else '', '18' if i == 0 else '', [0.8, 0.95, 0.8], (XT, YM + 0.48, z), 'copper', [0, 0.3, 0])
    pts = [(round(XT + R * (1 - math.cos(math.radians(a))), 3), round(YM - R * math.sin(math.radians(a)), 3), z) for a in range(0, 91, 6)] + [(XT + 18.6, YM - R, z)]
    pipe(f'strand{i+1}', f'Strands (4): {R:.0f} m radius, 210 mm square billets (drawn round)' if i == 0 else '', '19' if i == 0 else '', 0.21, pts, 'carbon_steel', [0, 0, 0], flanges=False, bend=0.4, color='#c8521f')
box('spray', 'Secondary cooling chamber: water sprays in cooling zones finish the freezing', '20', [7.5, 8.4, 6.8], (XT + 3.3, 6.8, 0), None, [0, 0, -1.8], color='#9fc6e8', opacity=0.16)
for k, x in enumerate((XT + 11.4, XT + 13.2)):
    box(f'wsu{k+1}', 'Withdrawal and straightening units (pull the strands at casting speed)' if k == 0 else '', '21' if k == 0 else '', [1.1, 1.5, 6.4], (x, 1.3, 0), 'painted_blue', [0, 1.2, 0])
box('torch', 'Torch cutting machine: oxy-gas torches cut the moving strands to length', '22', [1.6, 0.5, 6.6], (XT + 18.0, 2.2, 0), 'painted_grey', [0, 1.2, 0])
for i, z in enumerate(ZS):
    part(f'cutflame{i+1}', 'flame', 'Cutting flame' if i == 0 else '', '', [0.45, 0.14], (XT + 18.0, 1.85, z), {'dir': '-y', 'fuel': 'gas', 'sparks': 6, 'explode': None})
box('runout', 'Runout roller table', '23', [12.0, 0.5, 6.4], (XT + 24.5, 0.55, 0), 'painted_grey', [0, -0.4, 0])
part('rollers', 'array', '', '', [], (XT + 19.0, 0.86, 0), {'of': {'type': 'revolve', 'params': {'axis': 'z', 'stations': [[-3.1, 0.12, 0], [3.1, 0.12, 0]]}}, 'count': 12, 'step': [1.0, 0, 0]}, 'carbon_steel', [0, -0.4, 0])
# moving billets: one per strand, cut, run out, pushed sideways onto the cooling bed, walked across it
for i, (z, t0) in enumerate(zip(ZS, (1, 16, 31, 46))):
    kx = keys(move='+x', keys=[[0, 0], [t0, 0], [t0 + 5, 5.5], [t0 + 13, 5.5], [60, 5.5]])
    kz = keys(move='+z', keys=[[0, 0], [t0 + 5, 0], [t0 + 7, 4.6 - z], [t0 + 13, 13.0 - z], [60, 13.0 - z]])
    ks = keys(scale='xyz', keys=[[0, 0.0001], [t0 - 0.05, 0.0001], [t0, 1], [t0 + 13, 1], [t0 + 13.05, 0.0001], [60, 0.0001]])
    box(f'billet{i+1}', 'Billets, cut to length (still red hot)' if i == 0 else '', '24' if i == 0 else '', [6.0, 0.21, 0.21], (XT + 21.6, 0.99, z), None, [0, 0, 0], color='#e0662a', motion=[kx, kz, ks])
box('bed', 'Cooling bed: billets cool in air before storage (the reference plant does this)', '25', [7.0, 0.6, 9.8], (XT + 27.1, 0.6, 9.1), 'painted_grey', [0, -0.4, 1.4])
part('bedbillets', 'array', 'Billets cooling on the bed (their heat goes to the air)', '', [], (XT + 27.1, 1.0, 5.6), {'of': {'type': 'box', 'size': [6.0, 0.21, 0.21], 'params': {'plain': True}}, 'count': 9, 'step': [0, 0, 0.95]}, None, [0, -0.4, 1.4], color='#6e5146')
box('yard', 'Billet yard (cold storage)', '26', [7.0, 2.0, 6.0], (XT + 38.0, 1.0, 9.1), None, [1.4, 0, 0], color='#9aa7b4', opacity=0.22)
box('reheat', 'Walking-beam reheat furnace at the rolling mill (gas-fired): billets back up to about 1,200 °C', '27', [9.0, 4.0, 6.0], (XT + 38.0, 2.0, -2.0), None, [1.4, 0, 0], color='#c77b4a', opacity=0.22)
mark('casting', 'Casting from the ladle (marker)', (XT, 14, 0), [[0, 1], [56.5, 1], [56.7, 0], [59.8, 0], [60, 1]])

# =========================================================== 5. building and surroundings (true size; the button "Hall" shows the building) ====
def hall(d): d['params']['hall'] = True; return d
box('floor', 'Shop floor', '', [96, 0.04, 36], (19.0, -0.05, 3.5), None, [0, 0, 0], color='#6f757a')
COLS = (-28.0, -20.0, -4.0, 8.0, 20.0, 34.0)
for i, x in enumerate(COLS):
    for s, z in ((-1, -10.0), (1, 14.0)):
        k = f'{i}{"ab"[s > 0]}'
        hall(box(f'hc{k}', 'Building columns (they carry the crane runway and the roof)' if i + s == -1 else '', '', [0.7, 30.6, 1.0], (x, 15.3, z), 'painted_grey', [0, 0, 0]))
        hall(box(f'hb{k}', '', '', [0.7, 0.7, 1.5], (x, 25.55, z - s * 0.9), 'painted_grey', [0, 0, 0]))
        hall(box(f'hw{k}', '', '', [0.76, 1.6, 1.06], (x, 0.8, z), 'safety_yellow', [0, 0, 0]))
    zs = [-10.0 + 2.4 * j for j in range(11)]
    hall(pipe(f'tt{i}', 'Roof trusses (the roof sheets are left out, so you can look in)' if i == 0 else '', '', 0.26, [(x, 33.2, -10.5), (x, 34.4, 2.0), (x, 33.2, 14.5)], 'painted_grey', [0, 0, 0], flanges=False, bend=0.3))
    hall(pipe(f'tb{i}', '', '', 0.26, [(x, 30.7, -10.5), (x, 30.7, 14.5)], 'painted_grey', [0, 0, 0], flanges=False))
    hall(pipe(f'td{i}', '', '', 0.13, [(x, 30.7 if j % 2 == 0 else 33.2 + 1.2 * (1 - abs(z - 2.0) / 12.5), z) for j, z in enumerate(zs)], 'painted_grey', [0, 0, 0], flanges=False, bend=0.1))
for j, (y, z) in enumerate(((33.2, -10.5), (34.4, 2.0), (33.2, 14.5), (12.0, 14.0), (20.0, 14.0))):
    hall(pipe(f'pur{j}', '', '', 0.2, [(COLS[0], y, z), (COLS[-1], y, z)], 'painted_grey', [0, 0, 0], flanges=False))
hall(box('wallb', 'Wall sheets', '', [63.0, 24.0, 0.12], (3.0, 12.0, -13.4), None, [0, 0, 0], color='#aeb8c0'))
hall(box('wallb2', 'Light band (lets daylight in)', '', [63.0, 2.2, 0.1], (3.0, 25.1, -13.4), None, [0, 0, 0], color='#dcebf5', opacity=0.45))
hall(box('wallb3', '', '', [63.0, 7.0, 0.12], (3.0, 29.7, -13.4), None, [0, 0, 0], color='#aeb8c0'))
hall(box('wallbb', '', '', [63.0, 1.1, 0.14], (3.0, 0.55, -13.33), None, [0, 0, 0], color='#3f7fb5'))
hall(box('walll', '', '', [0.12, 33.2, 27.9], (-28.5, 16.6, 0.5), None, [0, 0, 0], color='#a3adb6'))
# low bay over the runout, the cooling bed and the yard: real 10 m hall pieces
for i, x in enumerate((39.5, 49.5, 59.5)):
    prop(f'lb{i}', 'hall_wall', (x, -0.012, -1.25)); prop(f'lf{i}', 'hall_middle', (x, -0.012, 8.75))
# truck lane in front of the bay, away from the way of the hot ladle
prop('o_fork', 'forklift', (3.0, 0, 17.0), 90); prop('o_pal', 'pallet', (6.6, 0, 17.0)); prop('o_crate', 'wood_crate', (6.6, 0.121, 17.0))
prop('o_stk', 'stacker', (27.0, 0, 16.8), 75); prop('o_pt', 'pallet_truck', (15.0, 0, 17.6), -70); prop('o_fork2', 'forklift', (58.0, 0, 17.0), -90)
for i, x in enumerate((-1.9, 1.0, 3.9)): prop(f'o_gr{i}', 'guard_rail', (x, 0, 14.6))
for i, x in enumerate((10.2, 13.1, 16.0)): prop(f'o_gs{i}', 'guard_rail', (x, 0, 14.6))
for i, (x, z) in enumerate(((-18.6, 15.0), (-18.6, 18.4), (-5.4, 15.0), (-5.4, 18.4))): prop(f'o_co{i}', 'traffic_cone', (x, 0, z))
prop('o_ppe', 'sign_ppe', (-4.0, 1.9, 14.55)); prop('o_ear', 'sign_hearing', (8.0, 1.9, 14.55)); prop('o_hv', 'sign_high_voltage', (-20.0, 1.9, 14.55))
prop('o_ex1', 'extinguisher_stand', (-2.6, 0, 13.6)); prop('o_ex2', 'extinguisher_stand', (32.4, 0, 13.6)); prop('o_sh', 'emergency_shower', (30.6, 0, 14.4), 180)
prop('o_bench', 'workbench', (12.0, 0, 13.0), 180); prop('o_chest', 'tool_chest', (14.2, 0, 13.0), 180); prop('o_steps', 'platform_steps', (15.8, 0, 4.4), -60)
prop('o_desk', 'steel_table', (27.6, 0, 12.6), 180, 'Operator desk at the caster'); prop('o_m1', 'monitor', (27.3, 0.995, 12.8), 175); prop('o_m2', 'monitor', (27.95, 0.995, 12.8), 190); prop('o_kb', 'keyboard', (27.6, 0.995, 12.35), 180); prop('o_ch', 'office_chair', (27.6, 0, 11.6))
for i in range(3): prop(f'o_fe{i}', 'fence_panel', (26.2 + 1.32 * i, 0, 10.6))

# =========================================================== flows ==============================================================
STEEL, AR, ALLOY, ELEC, VAC, STEAM, HOTB, COLDB = '#ff7410', '#7ad1a6', '#8f8f8f', '#ffd23f', '#9fb3c8', '#e9eef2', '#ff9a3d', '#6e5146'
route('current to the electrodes', 'electric_current', [(XP - 0.5, 3.3, -9.0), (XP - 0.5, 10.6, -9.0), (XP, 10.6, ZP - 0.7), (XP, 11.0, ZP)], ELEC, follow='power', radius=0.1, spacing=0.6)
route('argon stirring, station 1', 'process_gas', [(XA + 0.9, 0.8, -1.2), (XA + 0.6, 1.4, -0.4), (XA + 0.5, 4.2, -0.2)], AR, follow='lfon1', radius=0.07, spacing=0.25)
route('argon stirring, station 2', 'process_gas', [(XB + 0.6, 1.4, -0.4), (XB + 0.5, 4.2, -0.2)], AR, follow='lfon2', radius=0.07, spacing=0.25)
route('alloys and lime into the ladle', 'burden', [(XA - 3.2, 8.3, -3.4), (XA - 3.2, 7.4, -3.4), (XA - 0.9, 6.0, -0.9), (XA - 0.4, 4.6, -0.4)], ALLOY, follow='alloy', radius=0.1, spacing=0.3)
route('argon stirring under vacuum', 'process_gas', [(XV + 0.9, 0.35, 0.6), (XV + 0.6, 0.9, 0.4), (XV + 0.5, 3.7, 0.2)], AR, follow='vac', radius=0.07, spacing=0.25)
route('gas pulled out of the tank', 'process_gas', [(XV, 4.5, -1.6), (XV, 4.5, -7.0), (XV + 1.0, 4.5, -8.0), (XV + 1.0, 8.6, -8.0), (XV + 2.0, 8.6, -8.0), (XV + 8.2, 9.6, -8.0), (XV + 10.2, 9.6, -8.2), (XV + 10.2, 9.1, -8.2)], VAC, follow='vac', radius=0.14, spacing=0.6)
route('motive steam', 'steam', [(XV + 13.5, 11.0, -8.0), (XV + 2.18, 11.0, -8.0), (XV + 2.18, 8.6, -8.0), (XV + 8.2, 9.6, -8.0)], STEAM, follow='vac', radius=0.12, spacing=0.5)
route('steel from the ladle into the tundish', 'molten_steel', [(XT, 14.5, 0), (XT, 13.0, 0)], STEEL, follow='casting', radius=0.08, spacing=0.15)
for i, z in enumerate(ZS):
    route(f'steel into mould {i+1}', 'molten_steel', [(XT, 12.6, z * 0.4), (XT, 12.4, z), (XT, 11.6, z), (XT, YM + 0.1, z)], STEEL, follow='casting', radius=0.06, spacing=0.15)
    pts = [(round(XT + R * (1 - math.cos(math.radians(a))), 3), round(YM - R * math.sin(math.radians(a)), 3) + 0.12, z) for a in range(0, 91, 6)] + [(XT + 18.0, YM - R + 0.12, z)]
    route(f'strand {i+1} moving out', 'burden', pts, '#ffcf80', '#b2401a', radius=0.06, spacing=1.0)
route('billets: cooling bed → yard → reheat furnace (the reference plant)', 'burden', [(XT + 27.1, 1.4, 13.5), (XT + 34.5, 1.4, 13.5), (XT + 38.0, 1.4, 9.1), (XT + 38.0, 1.4, 1.0)], COLDB, radius=0.12, spacing=1.2)
route('hot charging (an option): billets straight from the caster to the furnace', 'burden', [(XT + 30.6, 1.3, 0), (XT + 33.5, 1.3, -2.0)], HOTB, radius=0.12, spacing=0.8)

KEY = [[STEEL, 'Liquid steel'], [AR, 'Argon bubbles from the porous plug (stirring)'], [ALLOY, 'Alloys and lime'], [ELEC, 'Electric current to the arcs (only while the arcs burn)'],
       [VAC, 'Gas pulled out under vacuum'], [STEAM, 'Motive steam for the ejectors'], ['#ffcf80', 'Strand moving out of the caster (cools from orange to dark red)'],
       [COLDB, 'Cold billet path: bed, yard, reheat furnace'], [HOTB, 'Hot charging option: billets go to the furnace still hot']]

LFPARTS = ['car1', 'car2', 'rail1a', 'rail1b', 'rail2a', 'rail2b', 'ladle', 'ladlest', 'ladletr1', 'ladletr2', 'ladlesg', 'ladle2', 'ladle2st', 'ladle2tr1', 'ladle2tr2', 'ladle2sg',
           'roof1', 'roof2', 'fume1', 'fume2', 'post', 'gantry', 'arm', 'el1', 'el2', 'el3', 'holder1', 'holder2', 'holder3', 'arc1', 'arc2', 'arc3', 'lftx', 'lfbus', 'alloybin', 'alloychute', 'argon1',
           'lfon1', 'lfon2', 'alloy', 'power']
VDPARTS = ['tank1', 'tank2', 'lid', 'lidcar', 'lidraila', 'lidrailb', 'vacline', 'vacline2', 'ej1', 'ej2', 'ej3', 'cond', 'ejcond', 'ejlink1', 'ejlink2', 'condfr', 'ejsteam', 'argon2', 'vac', 'ladle', 'ladlest', 'ladletr1', 'ladletr2', 'ladlesg',
           'bridge', 'trolley', 'ropes', 'hook', 'beam', 'lhooka', 'lhookb']
CPARTS = ['column', 'turret', 'castladle', 'castladlest', 'castladletr1', 'castladletr2', 'castladlesg', 'newladle', 'newladlest', 'newladletr1', 'newladletr2', 'newladlesg', 'shroud', 'tundish', 'tundlid',
          'spray', 'wsu1', 'wsu2', 'torch', 'runout', 'rollers', 'casting'] + [f'{a}{i+1}' for a in ('sen', 'mould', 'strand', 'cutflame', 'billet') for i in range(4)]
TOPICS = [
    {'id': 'lf', 'name': 'Twin ladle furnace',
     'note': 'After tapping, the ladle goes to the ladle furnace. Here the steel is reheated by three arcs under a slag cover, stirred with argon from a porous plug in the ladle bottom, and given its alloys. One set of electrodes on a swivelling gantry serves two roofs: while one ladle is heated, the other is stirred, sampled or exchanged (Primetals, secondary metallurgy portfolio). Electric power is the largest operating cost of a ladle furnace, ahead of electrodes and refractory (Fruehan §11.3.1). Liquid steel needs 0.22 kWh per tonne for each °C. In a 45 t ladle furnace only 20–30% of the electricity ends up as steel temperature; larger heats do better (Fruehan Fig. 11.43, p. 704). Worked example with 25%: every 10 °C lost on the way from the EAF costs 0.22 × 10 / 0.25 = 8.8 kWh per tonne at the ladle furnace. This is why a hot, well-preheated ladle (see the ladle preheater model) and a short wait save electricity here. Reference plant: 110 t twin ladle furnace (Primetals). Station 2 is drawn treating another heat.',
     'parts': LFPARTS, 'see': ['tank1', 'tank2', 'column'],
     'flows': ['current to the electrodes', 'argon stirring, station 1', 'argon stirring, station 2', 'alloys and lime into the ladle'],
     'explode': {'roof1': [0, 1.6, 0], 'roof2': [0, 1.6, 0], 'arm': [0, 1.2, 0], 'lftx': [0, 0, -1.6], 'alloybin': [-1.2, 1.2, 0]},
     'key': KEY[:4]},
    {'id': 'vtd', 'name': 'Twin-tank vacuum degasser',
     'note': 'The crane lifts the ladle into a vacuum tank and the lid car closes it. The pressure falls to about 1 mbar and argon stirs the steel, so hydrogen and nitrogen leave it (Fruehan §11.5, tank degassing). With two tanks and one lid, one heat is under vacuum while the next ladle is placed in the other tank. The reference plant’s twin-tank degasser uses steam ejectors with a water-ring pump, or full steam ejectors (Danieli, as reported by New Equipment Digest, 2014). That makes the degasser a large steam user: steam recovered from the EAF off-gas (see the heat recovery model) can drive it. The alternative is a dry mechanical vacuum pump that runs on electricity, as in a 230 t degasser that Primetals is installing at JSW Steel USA. Choosing between steam and electricity here is an energy decision.',
     'parts': VDPARTS, 'see': ['roof1', 'column'],
     'flows': ['argon stirring under vacuum', 'gas pulled out of the tank', 'motive steam'],
     'explode': {'lid': [0, 2.0, 0], 'lidcar': [0, 2.0, 0], 'ej1': [0, 0.8, -1.4], 'ej2': [0, 0.8, -1.4], 'ej3': [0, 0.8, -1.4], 'cond': [0, 0, -1.6]},
     'key': [KEY[0], KEY[1], KEY[4], KEY[5]]},
    {'id': 'cast', 'name': 'Continuous billet caster',
     'note': 'The ladle turret holds two ladles: one casts while the next waits, and a 180° turn changes them without stopping the caster. Steel runs through a shroud into the tundish, which shares it among four strands. In each water-cooled copper mould a solid shell forms; water sprays in the cooling zones below finish the freezing while the strand bends round a 10 m radius. Withdrawal and straightening units pull the strand out, and torches cut it into billets. Reference plant: a Danieli four-strand billet caster with a 10 m radius, four cooling zones and full shrouding from ladle to mould; it cast 152 mm billets from 2013 and was revamped for 210 mm (Gerdau capital-expenditure sheet; New Equipment Digest).',
     'parts': CPARTS, 'see': ['tank1', 'tank2', 'bed'],
     'flows': ['steel from the ladle into the tundish'] + [f'steel into mould {i+1}' for i in range(4)] + [f'strand {i+1} moving out' for i in range(4)],
     'explode': {'turret': [0, 1.6, 1.5], 'tundish': [0, 1.0, 0], 'tundlid': [0, 1.4, 0], 'spray': [0, 0, -2.0], 'torch': [0, 1.2, 0]},
     'key': [KEY[0], KEY[6]]},
    {'id': 'billets', 'name': 'Billets: cool down or charge hot?',
     'note': 'At the reference plant the billets cool on the cooling bed, are stored, and are later reheated in a walking-beam furnace at the rolling mill (Monroe plant permit documents). All the heat the billets lose on the bed must be put back with gas in the reheat furnace. Hot charging, sending billets to the furnace while still hot, or direct rolling without reheating, uses less energy (Fruehan §6.6.3.2.10, p. 378: direct rolling without reheating is more energy efficient). It needs the caster and the rolling mill to run in step, and it limits surface inspection of the billets. How much hot charging saves depends on how hot the billets are when they reach the furnace.',
     'parts': ['billet1', 'billet2', 'billet3', 'billet4', 'runout', 'rollers', 'bed', 'bedbillets', 'yard', 'reheat', 'torch', 'cutflame1', 'cutflame2', 'cutflame3', 'cutflame4', 'strand1', 'strand2', 'strand3', 'strand4'],
     'see': ['wsu1', 'wsu2', 'spray'],
     'flows': ['billets: cooling bed → yard → reheat furnace (the reference plant)', 'hot charging (an option): billets straight from the caster to the furnace'] + [f'strand {i+1} moving out' for i in range(4)],
     'explode': {'bed': [0, -0.4, 1.4], 'bedbillets': [0, 0.4, 1.4], 'yard': [1.4, 0, 0], 'reheat': [1.4, 0, 0]},
     'key': KEY[6:]},
]

save('ladle-caster.json', {
    'title': 'After the EAF: twin ladle furnace, vacuum degasser and billet caster',
    'source': 'Reference configuration from public data for Gerdau Special Steel North America, Monroe, Michigan, USA: 110 t twin ladle furnace (Primetals Technologies press releases 2018 and 2022; AIST 2022); twin-tank vacuum degasser with steam ejectors and a four-strand billet caster, both by Danieli (New Equipment Digest 2013 and 2014; Gerdau capital-expenditure sheet: 10 m radius, four cooling zones, full shrouding); 152 mm then 210 mm billets (New Equipment Digest). Twin ladle furnace arrangement: Primetals secondary metallurgy portfolio. Ladle furnace and degassing physics: Fruehan, The Making, Shaping and Treating of Steel (1998), ch. 11. Billet cooling and reheating at the reference plant: plant permit documents. Not Plant Q; layout and sizes are illustrative.',
    'units': 'm',
    'notes': 'One heat in 60 s: the car brings the ladle from the EAF (off the model at +z), the arcs reheat it at station 1, the crane lifts it into the vacuum tank, then onto the caster turret, which turns it over the tundish. The caster casts the previous heat all the time. Station 2 of the ladle furnace and the second vacuum tank stand for the other heats in the shop. Ladle furnace transformer rating: typical range only, the reference plant’s value is not published.',
    'exNote': 'After the EAF: the ladle goes through a twin ladle furnace and a twin-tank vacuum degasser to a four-strand billet caster; billets cool on the bed. Use “Show only” for each step. The trucks, tools and signs are at their real size and show how big the plant is; “Hall” switches the building on.',
    'key': KEY,
    'cycle': [['0–4 s', 'ladle car brings the ladle from the EAF'], ['5–20 s', 'arcs reheat the steel at station 1; alloys added 10–13 s'], ['22–25 s', 'electrodes swing to station 2; car moves out'],
              ['25–34.5 s', 'crane lifts the ladle into vacuum tank 1'], ['36.5–45 s', 'vacuum: lid closed, argon stirring, steam ejectors running'], ['47–55.5 s', 'crane lifts the ladle onto the caster turret'],
              ['57–60 s', 'turret turns: the new ladle goes over the tundish'], ['all the time', 'caster casts the previous heat; billets are cut and pushed onto the cooling bed']]},
    TOPICS, cycle=60)
