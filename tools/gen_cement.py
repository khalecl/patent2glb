"""Generator for examples/cement-plant.json: a dry-process cement plant from the quarry to loaded trucks (#ex=cem).
Edit here, not in the JSON. Run: python3 tools/gen_cement.py && python3 tools/build.py

Layout (metres, +y up, openings face +z). Real machine sizes; the distances between the areas are shortened.
  back line, material goes to +x (z = 0): quarry -190..-110, crusher -106, blending pile -58, bins -10..5, raw mill 20,
     raw meal silo 35, preheater tower 62, kiln 75..135, cooler 137..159, clinker silo 176
  behind it (z = -24): filters, fans, stacks, coal mill
  front line, material goes to -x (z = 55..62): clinker and gypsum bins 176..166, ball mill 130, separator 110, filter 96, cement silos 62 and 46,
     packer 29, robot 15, truck loader -6
One story = 60 s (style.cycle)."""
import math
from gen_common import part, conv as conv0, pipe, box, prop, route, save, P, W

CLK, LIME, MEAL, CEM, GAS, AIR, COAL, CO2 = '#ff7a1c', '#c9b98f', '#dcc497', '#8d9494', '#ff8a3a', '#7fc4ff', '#2b2c2e', '#9aa3ab'
T = 60.0
def conv(*a, **k): return conv0(*a, labels=False, **k)
def duct(id, label, ref, dia, pts, finish='galvanized', **k): return pipe(id, label, ref, dia, pts, finish, k.pop('explode', None), bend=k.pop('bend', dia), open=['start', 'end'], flanges=False, **k)

# ================================================= ground and roads =================================================
box('ground', 'Plant ground', '', [392, 0.1, 150], (0, -0.06, 33), None, color='#77746a')
box('road1', 'Truck lane', '', [5.6, 0.04, 100], (-6, 0.01, 70), None, color='#45484b')
box('road2', 'Bulk truck lane', '', [5.0, 0.04, 74], (62, 0.01, 83), None, color='#45484b')
box('road3', 'Plant road', '', [180, 0.04, 6.0], (84, 0.012, 37), None, color='#45484b')

# ================================================= 1 quarry =================================================
QX, QZ, QY = -150.0, -16.0, 8.0
part('quarry', 'quarry', 'Limestone quarry with benches', '1', [80, 60], (QX, 0, QZ), {'benches': 3, 'bench_height': 10, 'base': QY})
part('drill', 'drill_rig', 'Blast-hole drill: a row of deep holes behind the edge', '2', [9], (-152.23, 18.02, -21.2), {})
part('digger', 'excavator', 'Excavator loads the blasted stone, three buckets', '3', [6.4], (-158, QY, -8), {'dig': -208, 'dump': -49, 'passes': 3, 'until': 0.3})
def ez(t): return t * t * (3 - 2 * t)
def drive(t0, t1, pts):
    """[(x, z, heading)] -> keys with soft start and stop"""
    d = [0.0]
    for a, b in zip(pts, pts[1:]): d.append(d[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    out, n = [], 40
    for i in range(n + 1):
        s = d[-1] * ez(i / n); k = 1
        while k < len(d) - 1 and d[k] < s: k += 1
        f = (s - d[k - 1]) / max(1e-9, d[k] - d[k - 1]); a, b = pts[k - 1], pts[k]
        out.append([round((t0 + (t1 - t0) * i / n) / T, 5)] + [round(a[j] + (b[j] - a[j]) * f, 3) for j in range(3)])
    return out
TX, TZ, R = -152.0, -2.0, 8.0; A = [math.radians(a) for a in range(0, 91, 9)]
go = [(TX, TZ, 0), (-140, 0, 0)] + [(-137 + R * math.sin(a), R * (1 - math.cos(a)), -math.degrees(a)) for a in A] + [(-129 + R * (1 - math.cos(a)), 8 - R * math.sin(a), -90 - math.degrees(a)) for a in A[1:]] + [(-113.4, 0, -180)]
back = [(-113.4, 0, -180), (-133, 0, -180)] + [(-133 - R * math.sin(a), R * (1 - math.cos(a)), -180 + math.degrees(a)) for a in A[1:]] + [(-141 - R * (1 - math.cos(a)), 8 - R * math.sin(a), -90 + math.degrees(a)) for a in A[1:]] + [(TX, TZ, 0)]
rel = lambda ks: [[k[0], round(k[1] - TX, 3), round(k[2] - TZ, 3), k[3]] for k in ks]
part('dumper', 'truck', 'Dump truck: stone to the crusher', '4', [9.6], (TX, QY, TZ), {'kind': 'dump', 'passes': 3, 'fill': [0.066, 0.366], 'tip': [34 / T, 42 / T], 'path': rel([[0, TX, TZ, 0]] + drive(18.4, 33, go) + drive(42, 56.5, back) + [[1, TX, TZ, 0]])})

# ================================================= 2 crusher and blending =================================================
CX = -105.7
part('crusher', 'impact_crusher', 'Tipping hopper, plate feeder and impact crusher: 1 m blocks to under 8 cm', '5', [8], (CX, 0, 0), {})
part('crushbag', 'baghouse', 'Dust filter of the crusher', '', [4, 7, 3], (-96, 0, -9), {'duct': 0.8, 'inletY': 3.4, 'rows': 5, 'bags': 3, 'labels': False})
duct('crushduct', 'Dust suction', '', 0.7, [(-96.8, 6.6, -1.0), (-96.8, 8.4, -1.0), (-99.4, 8.4, -5.0), (-99.4, 3.4, -9), (-98.4, 3.4, -9)])
PX, PZ = -58.0, 3.0
conv('belt1', 'Belt conveyor to the stacker', '6', (-97.1, 0.6, 0), (-84.0, 2.0, PZ - 13.2), 1.0, kw=55, color='#6d7176')
part('pile', 'blending_pile', 'Blending pile: stacker lays layers, reclaimer cuts across', '7', [46, 20, 8], (PX, 0, PZ), {})
conv('belt2', 'Belt conveyor to the limestone bin', '', (-33.4, 0.6, PZ + 12.4), (-10.6, 8.9, 0.6), 1.0, kw=55, color='#6d7176', cover=True)

# ================================================= 3 raw meal =================================================
for i, (x, c, n, lab) in enumerate(((-10, 'limestone', 'limestone', 'Limestone bin'), (-5, 'clay', 'clay', 'Clay bin'), (0, 'sand', 'sand', 'Sand bin'), (5, 'iron', 'iron ore', 'Iron ore bin'))):
    part(f'bin{i+1}', 'feed_bin', lab + ' with weigh-belt feeder', str(8) if i == 0 else '', [3.6, 8], (x, 0, 0), {'content': c, 'name': n})
conv('belt3', 'Collecting belt: the weighed raw mix', '', (-9.5, 0.45, 0), (10.3, 1.6, 0), 0.8, kw=15, color='#6d7176')
part('elev1', 'bucket_elevator', 'Bucket elevator to the raw mill', '', [14], (11.6, 0, 0), {'labels': False, 'content': 'meal'})
MX = 20.0
part('rawmill', 'roller_mill', 'Vertical roller mill: dries and grinds the raw mix', '9', [4.6], (MX, 0, 0), {})
duct('rmfeed', 'Feed chute', '', 0.6, [(13.4, 12.8, 0), (14.6, 10.3, -0.9)], 'carbon_steel')
duct('rmgas', 'Gas with raw meal to the filter', '10', 2.2, [(MX, 14.6, 0), (MX, 18.5, 0), (MX, 18.5, -24), (13.2, 18.5, -24), (13.2, 6.5, -24), (15.6, 6.5, -24)], bend=2.2)
part('rmfilter', 'baghouse', 'Main bag filter: catches the raw meal and cleans the kiln gas', '11', [14, 15, 8], (24, 0, -24), {'duct': 2.4, 'inletY': 6.5, 'rows': 9, 'bags': 4})
duct('rmgas2', 'Clean gas', '', 2.0, [(32.0, 13.5, -24), (34, 13.5, -24), (34, 13.5, -28), (37, 13.5, -28), (37, 2.4, -28), (37, 2.4, -25.1)], bend=1.8)
part('rmfan', 'blower', 'Filter fan', '', [3.2, 1.7], (37, 2.4, -24), {'axis': 'z', 'base': 2.4}, 'painted_grey')
duct('rmgas3', 'Clean gas to the stack', '', 1.9, [(39.3, 3.33, -24), (45.0, 3.33, -24)])
part('stack1', 'revolve', 'Main stack', '12', [], (46.5, 0, -24), {'axis': 'y', 'stations': [[0, 2.2, 1.9], [70, 1.5, 1.3]]}, 'concrete')
conv('belt4', 'Raw meal to the silo elevator', '', (24, 0.5, -23.0), (27.7, 1.6, -10), 0.7, kw=11, color='#6d7176', cover='solid')
part('elev2', 'bucket_elevator', 'Bucket elevator to the raw meal silo', '', [38], (29, 0, -10), {'labels': False, 'content': 'meal'})
duct('slide1', 'Air slide into the silo', '', 0.6, [(30.8, 36.8, -10), (33.6, 36.4, -4), (35, 35.6, -0.35)], 'carbon_steel')
part('mealsilo', 'silo', 'Raw meal silo: air mixes the meal once more', '13', [11, 34], (35, 0, 0), {'content': 'meal', 'level': 0.7})
conv('belt5', 'Raw meal to the kiln feed elevator', '', (36.5, 0.5, 6.4), (44.4, 1.7, 2.2), 0.7, kw=11, color='#6d7176', cover='solid')
part('elev3', 'bucket_elevator', 'Kiln feed elevator: 65 m up', '14', [67.5], (46, 0, 1.6), {'labels': False, 'content': 'meal'})

# ================================================= 4 clinker =================================================
TWX = 62.0
part('tower', 'preheater_tower', 'Preheater tower: 5 cyclone stages and calciner', '15', [], (TWX, 0, 0), {'stages': 5})
duct('idgas1', 'Gas from the preheater, about 310 °C', '16', 2.2, [(51.4, 9.1, -2.4), (51.4, 6.0, -2.4), (51.4, 6.0, -8.6), (48, 6.0, -8.6), (48, 2.7, -8.6), (48, 2.7, -11.9)], 'insulation', bend=1.6)
part('idfan', 'blower', 'Kiln gas fan (the biggest fan of the plant)', '17', [3.4, 1.8], (48, 2.7, -13), {'axis': 'z', 'base': 2.7}, 'painted_grey', rot=[0, 180, 0])
duct('idgas2', 'Kiln gas dries the raw mix in the mill', '18', 2.0, [(45.5, 3.69, -13), (29.4, 3.69, -13), (29.4, 3.25, -3.9), (24.4, 3.25, -3.9)], 'insulation', bend=2.0)
KX, KL = 74.7, 60.0
part('kiln', 'rotary_kiln', 'Rotary kiln 4.2 × 60 m', '19', [4.2, KL], (KX, 0, 0), {'height': 14.1, 'slope': 3.5, 'turns': 4})
CLX = 136.6
part('cooler', 'grate_cooler', 'Kiln hood and grate cooler: the air takes the heat back to the kiln', '20', [22, 4], (CLX, 0, 0), {'kiln_y': 12.0, 'kiln_d': 4.2})
duct('tad', 'Tertiary air duct: hot air for the calciner, about 1050 °C', '21', 1.9, [(138.2, 13.2, -3.6), (138.2, 13.2, -8.2), (138.2, 17.6, -8.2), (73, 19.9, -8.2), (73, 19.6, -4.2)], 'insulation', bend=2.0)
for i, x in enumerate((88, 104, 120, 134)): box(f'tads{i}', 'Duct support', '', [0.6, 17.0, 0.6], (x, 8.5, -8.2), 'concrete')
part('burnplat', 'structure', 'Burner platform', '', [8.5, 1.1, 5.5], (146.0, 10.2, 0), {'kind': 'platform', 'legs': 0, 'rails': ['back', 'right', 'front']})
for i, (x, z) in enumerate(((149.9, -2.5), (149.9, 2.5), (142.4, -2.9), (142.4, 2.9))): box(f'burnleg{i}', 'Platform column', '', [0.25, 2.6 if i > 1 else 10.2, 0.25], (x, 8.9 if i > 1 else 5.1, z), 'painted_grey')
box('burncar', 'Burner trolley', '22', [2.4, 1.0, 1.4], (143.7, 11.0, 0.15), 'painted_blue')
# cooler exhaust
duct('exh1', 'Warm air from the cooler, about 285 °C', '', 2.0, [(152.0, 9.3, 0), (152.0, 17, 0), (152.0, 17, -24), (143.2, 17, -24), (143.2, 5.6, -24), (145.2, 5.6, -24)], bend=2.0)
part('coolbag', 'baghouse', 'Filter of the cooler air', '23', [12, 13, 7], (152.4, 0, -24), {'duct': 2.2, 'inletY': 5.6, 'rows': 7, 'bags': 4, 'labels': False})
duct('exh2', 'Clean air', '', 1.8, [(159.4, 11.7, -24), (161, 11.7, -24), (161, 11.7, -27.6), (163.5, 11.7, -27.6), (163.5, 2.2, -27.6), (163.5, 2.2, -25)], bend=1.6)
part('exhfan', 'blower', 'Cooler exhaust fan', '', [2.9, 1.5], (163.5, 2.2, -24), {'axis': 'z', 'base': 2.2}, 'painted_grey')
duct('exh3', 'Clean air to the stack', '', 1.7, [(165.6, 3.04, -24), (170.6, 3.04, -24)])
part('stack2', 'revolve', 'Stack of the cooler', '', [], (172, 0, -24), {'axis': 'y', 'stations': [[0, 1.9, 1.6], [42, 1.3, 1.1]]}, 'galvanized')
# fuel
part('coalbin', 'feed_bin', 'Raw coal bin', '24', [3.6, 8], (95, 0, -26), {'content': 'coal', 'name': 'raw coal'})
conv('belt6', 'Coal to the mill elevator', '', (96.9, 0.5, -26), (99.8, 1.5, -26), 0.6, kw=5.5, color='#6d7176')
part('elev4', 'bucket_elevator', 'Coal elevator', '', [8.4], (101.2, 0, -26), {'labels': False, 'content': 'clinker'})
part('coalmill', 'roller_mill', 'Coal mill: dries and grinds the fuel', '25', [2.6], (108, 0, -26), {'fuel': True})
duct('coalfeed', 'Coal chute', '', 0.4, [(103.0, 7.2, -26), (104.9, 5.9, -26.5)], 'carbon_steel')
duct('coalgas', 'Gas with coal dust', '', 0.9, [(108, 8.2, -26), (108, 10.2, -26), (113.6, 10.2, -26), (113.6, 3.4, -26), (115.0, 3.4, -26)])
part('coalbag', 'baghouse', 'Coal dust filter (explosion protected)', '', [5, 8, 4], (118, 0, -26), {'duct': 1.0, 'inletY': 3.4, 'rows': 5, 'bags': 3, 'labels': False})
duct('coalvent', 'Clean gas out', '', 0.8, [(120.9, 7.2, -26), (122.2, 7.2, -26), (122.2, 7.2, -30), (122.2, 16, -30)])
part('coalsilo', 'silo', 'Fine coal silo', '26', [5, 13], (128, 0, -26), {'content': 'coal', 'level': 0.6, 'stairs': False, 'name': 'fine coal'})
duct('coaltr', 'Coal dust to the silo', '', 0.25, [(118, 0.6, -25.2), (123.6, 0.6, -25.2), (123.6, 15.2, -25.2), (128, 15.2, -26.3), (128, 14.4, -26.3)], 'painted_red', bend=0.5)
duct('fuel1', 'Fuel to the kiln burner (38 %)', '27', 0.25, [(128, 0.4, -23.3), (128, 0.4, -14), (147, 0.4, -14), (147, 11.6, -14), (147, 11.6, -3.4), (147, 11.6, 0.15), (143.2, 12.1, 0.15)], 'painted_red', bend=0.6)
duct('fuel2', 'Fuel to the calciner (62 %)', '28', 0.25, [(128, 0.4, -23.3), (128, 0.4, -18), (80, 0.4, -18), (80, 21, -18), (80, 21, 0), (75.6, 21, 0)], 'painted_red', bend=0.6)
duct('coalair', 'Warm air dries the coal', '', 0.9, [(152.0, 14.0, -1.0), (152.0, 14.0, -31.4), (112.4, 14.0, -31.4), (112.4, 1.84, -31.4), (112.4, 1.84, -28.2), (110.5, 1.84, -28.2)], bend=1.0)
# clinker silo
conv('clkconv', 'Deep-bucket conveyor: clinker to the silo', '29', (157.6, 0.9, 0.6), (175.4, 25.2, 13.4), 1.2, color='#5a5550', kw=45)
part('clksilo', 'silo', 'Clinker silo', '30', [16, 24], (176, 0, 14), {'content': 'clinker', 'level': 0.62})

# ================================================= 5 cement grinding =================================================
Z2 = 55.0
conv('belt7', 'Clinker to the mill bins', '', (176, 0.6, 22.8), (176, 9.3, 53.6), 1.0, color='#6d7176', kw=30, cover=True)
for i, (x, c, n, lab) in enumerate(((176, 'clinker', 'clinker', 'Clinker bin'), (171, 'gypsum', 'gypsum', 'Gypsum bin'), (166, 'limestone', 'limestone', 'Limestone bin (cement additive)'))):
    part(f'cbin{i+1}', 'feed_bin', lab + ' with weigh-belt feeder', '31' if i == 0 else '', [3.6, 8], (x, 0, Z2), {'content': c, 'name': n})
conv('belt8', 'Weighed mix', '', (179.4, 0.45, Z2), (163, 0.9, Z2), 0.8, color='#6d7176', kw=11)
conv('belt9', 'Belt to the cement mill', '', (163.4, 0.35, Z2), (140.6, 7.3, Z2), 0.8, color='#6d7176', kw=22)
part('cmill', 'ball_mill', 'Cement ball mill 4.2 × 13 m', '32', [4.2, 13], (130, 0, Z2), {'height': 5.0, 'open': 'back'}, rot=[0, 180, 0])
duct('cm1', 'Air slide to the elevator', '', 0.5, [(120.9, 2.25, Z2), (118.2, 1.8, Z2)], 'carbon_steel')
part('elev5', 'bucket_elevator', 'Bucket elevator to the separator', '', [24], (117, 0, Z2), {'labels': False, 'content': 'cement', 'dir': -1})
duct('cm2', 'Feed to the separator', '', 0.5, [(115.2, 22.7, Z2), (109.0, 19.3, Z2 - 0.3)], 'carbon_steel')
part('sepframe', 'structure', 'Separator building', '', [8.5, 12, 7], (110, 6, Z2), {'kind': 'frame', 'bays': [1, 1], 'levels': 2, 'member': 0.35, 'deck': True}, 'painted_grey')
part('sepa', 'dynamic_separator', 'Separator: fine cement goes on, coarse grains go back', '33', [2.6], (110, 12, Z2), {})
duct('cm3', 'Coarse grains back to the mill', '34', 0.5, [(110, 12.0, Z2), (110, 11.3, Z2 - 2), (138.6, 8.3, Z2 - 2), (139.9, 7.6, Z2 - 0.3)], 'safety_yellow', bend=0.8)
duct('cm4', 'Air with fine cement', '35', 1.1, [(113.0, 14.3, Z2 - 0.1), (114.2, 14.3, Z2 - 0.1), (114.2, 14.3, Z2 - 5), (88.4, 14.3, Z2 - 5), (88.4, 5.2, Z2 - 5), (88.4, 5.2, Z2), (90.0, 5.2, Z2)], bend=1.0)
part('cfilter', 'baghouse', 'Cement filter: here the finished cement is collected', '36', [10, 12, 6], (96, 0, Z2), {'duct': 1.4, 'inletY': 5.2, 'rows': 7, 'bags': 4, 'labels': False})
duct('cm5', 'Clean air', '', 1.1, [(101.7, 10.8, Z2), (103.5, 10.8, Z2), (103.5, 10.8, Z2 - 3.8), (103.5, 1.8, Z2 - 3.8), (103.5, 1.8, Z2 - 7.1)], bend=1.0)
part('cfan', 'blower', 'Mill fan', '', [2.2, 1.2], (103.5, 1.8, Z2 - 8), {'axis': 'z', 'base': 1.8}, 'painted_grey', rot=[0, 180, 0])
duct('cm6', 'Clean air to the stack', '', 1.0, [(101.9, 2.44, Z2 - 8), (97.6, 2.44, Z2 - 8)])
part('stack3', 'revolve', 'Stack of the cement mill', '', [], (97, 0, Z2 - 8), {'axis': 'y', 'stations': [[0, 0.9, 0.7], [27, 0.7, 0.55]]}, 'galvanized')
part('ppump', 'tank', 'Pressure vessel: blows the cement to the silos', '', [1.8, 1.7], (85, 1.9, Z2 + 2), {'legs': 1.0}, 'painted_blue')
duct('cm7', 'Cement to the pressure vessel', '', 0.4, [(96, 1.0, Z2 + 0.4), (92, 3.6, Z2 + 2), (85, 3.6, Z2 + 2), (85, 3.2, Z2 + 2)], 'carbon_steel', bend=0.6)
duct('cpipe', 'Cement pipe to the silos (pushed by compressed air)', '37', 0.3, [(85, 0.95, Z2 + 2), (76, 0.95, Z2 + 2), (76, 0.95, Z2 - 9), (76, 37.6, Z2 - 9), (62, 37.6, Z2 - 0.35), (46, 37.6, Z2 - 0.35), (46, 35.5, Z2 - 0.35)], 'safety_yellow', bend=0.9)
part('cpipe2', 'pipe', 'Cement pipe, silo 1', '', [0.3], (0, 0, 0), {'points': [[62, 37.6, Z2 - 0.35], [62, 35.5, Z2 - 0.35]], 'open': ['start', 'end'], 'flanges': False}, 'safety_yellow')
part('csilo1', 'silo', 'Cement silo 1 with bulk loading below', '38', [13, 34], (62, 0, Z2), {'content': 'cement', 'level': 0.66, 'raised': 5.2, 'name': 'cement silo 1'})
part('csilo2', 'silo', 'Cement silo 2', '', [13, 34], (46, 0, Z2), {'content': 'cement', 'level': 0.45, 'raised': 5.2, 'name': 'cement silo 2'})
part('tanker', 'truck', 'Bulk tanker: loose cement for ready-mix plants', '39', [16.5], (62, 0, 57.0), {'kind': 'tanker'}, rot=[0, -90, 0])

# ================================================= 6 bags and trucks =================================================
Z3 = 62.0
duct('ps1', 'Air slide to the packing plant', '', 0.5, [(44, 5.0, Z3 - 0.4), (40.2, 4.4, Z3), (37.1, 1.9, Z3)], 'carbon_steel', bend=0.6)
part('elev6', 'bucket_elevator', 'Bucket elevator of the packing plant', '', [12], (36, 0, Z3), {'labels': False, 'content': 'cement', 'dir': -1})
part('pbin', 'revolve', 'Bin above the packer', '', [], (29, 5.0, Z3), {'axis': 'y', 'stations': [[0, 0.35, 0.3], [1.6, 1.5, 1.44], [4.2, 1.5, 1.44]], 'cutaway': 0}, 'painted_grey')
part('pbinfr', 'structure', 'Frame of the bin', '', [4.4, 7, 4.4], (29, 3.5, Z3), {'kind': 'frame', 'bays': [1, 1], 'levels': 1, 'member': 0.2, 'braces': False}, 'painted_grey')
duct('ps2', 'Cement to the packer bin', '', 0.45, [(34.2, 10.7, Z3), (31.0, 9.9, Z3), (29, 9.0, Z3)], 'carbon_steel', bend=0.5)
part('packer', 'rotary_packer', 'Rotary packer with 8 spouts: 40 bags a minute', '40', [], (29, 0, Z3), {'spouts': 8, 'turns': 5}, rot=[0, 180, 0])
part('bb1', 'bag_belt', 'Belt for full bags', '41', [0.65], (0, 0, 0), {'points': [[26.6, 0.92, Z3], [20.2, 0.92, Z3]], 'bags': 40})
part('bb2', 'bag_belt', 'Belt to the truck loader', '', [0.65], (0, 0, 0), {'points': [[20.2, 0.92, Z3], [13.5, 0.92, Z3], [-1.6, 6.25, Z3], [-6, 6.25, Z3]], 'bags': 30, 'legs': 2})
part('bb3', 'bag_belt', 'Belt to the palletising robot', '', [0.65], (0, 0, 0), {'points': [[20.2, 0.92, Z3 + 0.5], [20.2, 0.92, 72], [16.1, 0.92, 72]], 'bags': 10})
part('robot', 'palletizer', 'Palletising robot', '42', [], (14.3, 0, 72), {'layers': 4, 'pick_height': 0.99})
FILL = [0.03, 0.66]
lane = lambda t0, t1, a, b: [[round((t0 + (t1 - t0) * i / 16) / T, 5), round(a + (b - a) * f(i / 16), 3), 0, 0, 1] for i in range(17)]
f = lambda u: u * u
out = lane(43, 50, 0, 46); f = lambda u: 1 - (1 - u) ** 2; inn = lane(52, 58.5, -40, 0)
part('btruck', 'truck', 'Flatbed truck: 600 bags, 30 t', '43', [16.5], (-6, 0, 68), {'kind': 'flatbed', 'layers': 6, 'fill': FILL + [0.845], 'path': [[0, 0, 0, 0, 1]] + out + [[50.05 / T, 46, 0, 0, 0], [51.9 / T, -40, 0, 0, 0]] + inn + [[1, 0, 0, 0, 1]]}, rot=[0, -90, 0])
part('loader', 'truck_loader', 'Automatic truck loader', '44', [17], (-6, 0, 68), {'fill': FILL}, rot=[0, -90, 0])
for i, (x, z) in enumerate(((9.0, 84), (11.0, 84), (13.0, 84), (15.0, 84), (9.0, 86.4), (11.0, 86.4), (13.0, 86.4))): part(f'stock{i}', 'bag_pallet', 'Pallets of cement ready for sale' if i == 0 else 'Pallet of cement', '45' if i == 0 else '', [], (x, 0, z), {'layers': 8})

# ================================================= real objects at true size (SimReady) and people =================================================
prop('o_fork', 'forklift', (17.6, 0, 80.2), 130); prop('o_pt', 'pallet_truck', (18.2, 0, 85.6), 40)
for i in range(3): prop(f'o_pal{i}', 'pallet', (20.6, 0.145 * i, 76.6), 0)
for i in range(4): prop(f'o_fa{i}', 'fence_panel', (11.6, 0, 70.4 + 1.32 * i), 90)
for i in range(3): prop(f'o_fb{i}', 'fence_panel', (12.3 + 1.32 * i, 0, 69.7))
prop('o_ppe', 'sign_ppe', (13.6, 1.15, 69.76)); prop('o_ear', 'sign_hearing', (11.66, 1.15, 72.4), 90)
for i, z in enumerate((57.4, 60, 78, 81)): prop(f'o_co{i}', 'traffic_cone', (-2.2, 0, z)); prop(f'o_cp{i}', 'traffic_cone', (-9.8, 0, z))
for i in range(4): prop(f'o_gr{i}', 'guard_rail', (52.0 + 2.9 * i if i < 2 else 66.0 + 2.9 * (i - 2), 0, 66.5))
prop('o_e1', 'extinguisher_stand', (25.4, 0, 65.4)); prop('o_e2', 'extinguisher_stand', (114, 0, -22)); prop('o_e3', 'extinguisher_stand', (148.8, 10.23, -2.1)); prop('o_sh', 'emergency_shower', (33.6, 0, 66), 180)
prop('o_flam', 'sign_flammable', (106.0, 1.4, -21.6)); prop('o_smoke', 'sign_no_smoking', (109.0, 1.4, -21.6)); [box(f'o_sp{i}', 'Sign post', '', [0.08, 1.8, 0.08], (x, 0.9, -21.66), 'galvanized') for i, x in enumerate((106.0, 109.0))]
prop('o_desk', 'steel_table', (24.2, 0, 67.4), 180, 'Weighbridge desk'); prop('o_m1', 'monitor', (24.2, 0.995, 67.6), 180); prop('o_kb', 'keyboard', (24.2, 0.995, 67.2), 180); prop('o_ch', 'office_chair', (24.2, 0, 66.4))
prop('o_cart', 'tool_cart', (126.5, 0, 60.4), 20); prop('o_lad', 'step_ladder', (134.6, 0, 60.2), 30)
prop('o_gen', 'site_generator', (-138, QY, 9.5), 0); [prop(f'o_qc{i}', 'traffic_cone', (-146 + 6 * i, 18.02, -18.6)) for i in range(4)]
prop('o_drum1', 'steel_drum', (93.0, 0, 6.0)); prop('o_drum2', 'steel_drum', (93.8, 0, 6.0)); prop('o_ibc', 'ibc_tank', (95.6, 0, 6.2)); prop('o_spill', 'spill_kit', (97.4, 0, 6.0))
part('man1', 'worker', 'Kiln burner operator', '', [1.75], (146.6, 10.23, 1.5), {'action': 'tablet'}, rot=[0, -60, 0])
part('man2', 'worker', 'Loading supervisor', '', [1.75], (0.6, 0, 76.5), {'action': 'radio', 'seed': 5}, rot=[0, -110, 0])

# ================================================= flows (long pipes; the machines carry their own) =================================================
route('kiln gas to the raw mill', 'flue_gas', [(51.4, 9.1, -2.4), (51.4, 6.0, -2.4), (51.4, 6.0, -8.6), (48, 6.0, -8.6), (48, 2.7, -8.6), (48, 2.7, -12.6), (45.5, 3.69, -13), (29.4, 3.69, -13), (29.4, 3.25, -3.9), (23, 3.25, -3.9)], GAS, '#ffc58a', radius=1.02, spacing=2.6)
route('raw meal flies to the filter', 'smoke', [(MX, 14.6, 0), (MX, 18.5, 0), (MX, 18.5, -24), (13.2, 18.5, -24), (13.2, 6.5, -24), (17.0, 6.5, -24)], MEAL, radius=1.1, spacing=2.6)
route('clean gas to the main stack', 'smoke', [(31.8, 13.5, -24), (34, 13.5, -24), (34, 13.5, -28), (37, 13.5, -28), (37, 2.4, -28), (37, 2.4, -24.5), (39.3, 3.33, -24), (46.5, 3.33, -24), (46.5, 80, -24)], CO2, radius=1.0, spacing=3.2)
route('tertiary air to the calciner', 'hot_air', [(138.2, 13.2, -3.6), (138.2, 13.2, -8.2), (138.2, 17.6, -8.2), (73, 19.9, -8.2), (73, 19.6, -3.6)], '#ff6a1c', radius=1.0, spacing=2.6)
route('warm air leaves the cooler', 'hot_air', [(152.0, 9.3, 0), (152.0, 17, 0), (152.0, 17, -24), (143.2, 17, -24), (143.2, 5.6, -24), (146, 5.6, -24)], '#ffb27a', radius=1.05, spacing=2.6)
route('clean air to the cooler stack', 'air', [(159, 11.7, -24), (161, 11.7, -24), (161, 11.7, -27.6), (163.5, 11.7, -27.6), (163.5, 2.2, -27.6), (163.5, 2.2, -24.5), (165.6, 3.04, -24), (172, 3.04, -24), (172, 50, -24)], '#cfe3f0', radius=0.95, spacing=3.0)
route('coal dust to the kiln burner', 'slurry', [(128, 0.4, -23.3), (128, 0.4, -14), (147, 0.4, -14), (147, 11.6, -14), (147, 11.6, 0.15), (143.2, 12.1, 0.15)], COAL, radius=0.17, spacing=1.2)
route('coal dust to the calciner', 'slurry', [(128, 0.4, -23.3), (128, 0.4, -18), (80, 0.4, -18), (80, 21, -18), (80, 21, 0), (75.6, 21, 0)], COAL, radius=0.17, spacing=1.4)
route('warm air dries the coal', 'hot_air', [(152.0, 14.0, -1.0), (152.0, 14.0, -31.4), (112.4, 14.0, -31.4), (112.4, 1.84, -31.4), (112.4, 1.84, -28.2), (110.5, 1.84, -28.2)], '#ffb27a', radius=0.5, spacing=2.4)
route('fine cement flies to the filter', 'smoke', [(113.0, 14.3, Z2 - 0.1), (114.2, 14.3, Z2 - 0.1), (114.2, 14.3, Z2 - 5), (88.4, 14.3, Z2 - 5), (88.4, 5.2, Z2 - 5), (88.4, 5.2, Z2), (91.4, 5.2, Z2)], CEM, radius=0.58, spacing=1.8)
route('coarse grains back to the mill', 'slurry', [(110, 12.0, Z2), (110, 11.3, Z2 - 2), (138.6, 8.3, Z2 - 2), (139.9, 7.6, Z2 - 0.3)], '#4b4c4a', radius=0.28, spacing=1.2)
route('cement to the silos', 'slurry', [(85, 0.95, Z2 + 2), (76, 0.95, Z2 + 2), (76, 0.95, Z2 - 9), (76, 37.6, Z2 - 9), (62, 37.6, Z2 - 0.35), (46, 37.6, Z2 - 0.35), (46, 35, Z2 - 0.35)], CEM, radius=0.2, spacing=1.4)

KEY = [[LIME, 'Limestone and raw mix'], [MEAL, 'Raw meal: fine powder, 1.6 t for 1 t of clinker'], [GAS, 'Hot gas: kiln, preheater, then it dries the raw mix'], ['#ff6a1c', 'Hot air from the cooler back to the kiln and the calciner'],
       [CLK, 'Clinker: glowing in the kiln, grey after the cooler'], [COAL, 'Fine coal: 38 % to the kiln burner, 62 % to the calciner'], [CEM, 'Cement'], [CO2, 'Clean gas from the stack (it still carries the CO₂)']]
ids = lambda *k: [p['id'] for p in P if p['id'] in k or any(x.endswith('*') and p['id'].startswith(x[:-1]) for x in k)]
fl = lambda *k: [w['name'] for w in W if any(x in w['name'] for x in k)]
G0 = ['ground']
TOPICS = [
    {'id': 'quarry', 'name': '1 Quarry: get the stone out', 'note': 'Limestone is drilled, blasted and loaded. The drill makes a row of deep holes behind the edge of a bench; after the blast the broken stone lies at the foot of the face. The excavator fills the dump truck with three buckets, and the truck tips the stone into the hopper of the crusher. The quarry is close to the plant because about 1.6 tonnes of raw material are needed for 1 tonne of clinker.',
     'parts': ids('quarry', 'drill', 'digger', 'dumper', 'crusher', 'o_gen', 'o_qc*'), 'flows': [], 'key': KEY[:1]},
    {'id': 'crush', 'name': '2 Crushing and blending', 'note': 'The impact crusher throws the stone against steel aprons until it is small enough for the belt. The stacker runs to and fro and lays hundreds of thin layers. The reclaimer cuts through all layers at once, so the mix is even. An even mix lets the kiln burn steadily, and a steady kiln needs less fuel.',
     'parts': ids('crusher', 'crushbag', 'crushduct', 'belt1', 'pile', 'belt2', 'bin1') + G0, 'flows': [], 'key': KEY[:1]},
    {'id': 'raw', 'name': '3 Raw meal: weigh, dry, grind, store', 'note': 'Weigh belts set the recipe of limestone, clay, sand and iron ore. The roller mill presses the mix under four rollers. Kiln gas of about 310 °C goes through the mill: it dries the material and lifts the fine powder to the filter. This is heat that would otherwise be lost. The raw meal is mixed once more with air in the silo.',
     'parts': ids('bin*', 'belt2', 'belt3', 'elev1', 'rawmill', 'rmfeed', 'rmgas*', 'rmfilter', 'rmfan', 'stack1', 'belt4', 'elev2', 'slide1', 'mealsilo', 'belt5', 'idgas1', 'idgas2', 'idfan') + G0, 'flows': fl('raw mill', 'raw meal', 'main stack'), 'key': [KEY[0], KEY[1], KEY[2], KEY[7]]},
    {'id': 'burn', 'name': '4 Preheater, kiln and cooler', 'note': 'The meal falls down through five cyclones while hot gas goes up, so it is already hot when it reaches the calciner. There most of the limestone gives off its CO₂. In the kiln the material reaches about 1450 °C and becomes clinker. The grate cooler blows air through the clinker: the hot air burns the fuel in the kiln (secondary air) and in the calciner (tertiary air). A good plant of this type needs about 3.1 to 3.2 GJ of fuel for 1 tonne of clinker. About 0.85 t of CO₂ leaves for each tonne of clinker, more than half of it from the limestone itself.',
     'parts': ids('elev3', 'tower', 'idgas1', 'idfan', 'kiln', 'cooler', 'tad*', 'burn*', 'exh*', 'coolbag', 'stack2', 'fuel*', 'clkconv', 'clksilo', 'man1', 'o_e3') + G0, 'flows': fl('kiln gas', 'tertiary', 'cooler', 'coal dust'), 'key': KEY[1:6]},
    {'id': 'fuel', 'name': '5 Fuel: coal mill', 'note': 'The coal is dried and ground to dust in a small roller mill with warm air from the cooler. Coal dust can explode: mill, filter and silo need low oxygen, temperature and CO monitoring, and explosion vents. 62 % of the fuel burns in the calciner, 38 % at the kiln burner. Many plants replace part of the coal with waste fuels.',
     'parts': ids('coal*', 'belt6', 'elev4', 'fuel*', 'burn*', 'o_flam', 'o_smoke', 'o_sp*', 'o_e2', 'exh1') + G0, 'flows': fl('coal', 'leaves the cooler'), 'key': [KEY[5], KEY[3]]},
    {'id': 'cement', 'name': '6 Cement grinding', 'note': 'Clinker, about 5 % gypsum and other additives go into the ball mill. Big balls break the clinker, small balls grind it fine. The separator sends the fine cement to the filter and the coarse grains back to the mill. Gypsum controls how fast the cement sets. Grinding is the largest electricity user of the plant; the whole plant needs about 97 kWh for 1 tonne of cement. Less clinker in the cement (here 74 %) means less fuel and less CO₂.',
     'parts': ids('clksilo', 'belt7', 'cbin*', 'belt8', 'belt9', 'cmill', 'cm1', 'cm2', 'cm3', 'cm4', 'cm5', 'cm6', 'cm7', 'elev5', 'sepframe', 'sepa', 'cfilter', 'cfan', 'stack3', 'ppump', 'cpipe', 'cpipe2', 'csilo*', 'o_cart', 'o_lad') + G0, 'flows': fl('cement', 'coarse'), 'key': [KEY[4], KEY[6]]},
    {'id': 'pack', 'name': '7 Bags, pallets and trucks', 'note': 'The packer turns with eight spouts. Each spout fills one 50 kg paper bag while it travels round, weighs it and drops it on the belt: 40 bags a minute, 120 tonnes an hour. Bags go straight onto a flatbed truck with the automatic loader, or onto pallets with the robot. Loose cement goes into a tanker below the silo, without any bags.',
     'parts': ids('csilo*', 'tanker', 'ps1', 'ps2', 'elev6', 'pbin*', 'packer', 'bb*', 'robot', 'btruck', 'loader', 'stock*', 'road1', 'road2', 'man2', 'o_fork*', 'o_pt', 'o_pal*', 'o_fa*', 'o_fb*', 'o_ppe', 'o_ear', 'o_co*', 'o_cp*', 'o_gr*', 'o_e1', 'o_sh', 'o_desk', 'o_m1', 'o_kb', 'o_ch') + G0, 'flows': [], 'key': [KEY[6]]},
]
save('cement-plant.json', {
    'title': 'Cement plant: from the quarry to the loaded truck',
    'source': 'Teaching model of a dry-process plant with 5-stage preheater and calciner, about 3000 t of clinker a day; not a real plant. Process figures (capacity, raw meal factor 1.6, clinker share 0.737, 3.1–3.2 GJ/t clinker, 97 kWh/t cement, fuel split 62/38, gas temperatures, CO₂): CEMCAP deliverable D4.1, reference cement plant without CO₂ capture (EU Horizon 2020, agreement 641185), based on the European BREF document. Machine shapes: usual textbook construction and proportions, not one maker. Kiln 4.2 × 60 m, mill, silo and packer sizes are typical values chosen for this capacity. Trucks, tools, fences and signs: forklifts, pallets, fences, signs and tools from NVIDIA SimReady Assets, CC BY 4.0, changed.',
    'units': 'm', 'view': [-6, 128, 306, 0, 2, 22],
    'notes': 'Machines are at real size; the distances between the areas are shortened. The story runs 60 s: the dump truck makes one trip, the kiln turns four times (4 rounds a minute), the packer turns five times and fills 40 bags. The bag truck is loaded much faster than in reality. Parts of the kiln shell, mills and silos are opened to look inside; the opened pieces of kiln and mill shell do not turn.',
    'exNote': 'Cement plant from the quarry to bags and trucks: 45 numbered machines. Use “Show only” for one step at a time and “Operation” to run the trucks, kiln and packer. Click a part to go to it. Real objects (forklifts, pallets, fences, signs) come from NVIDIA SimReady. Twelve films about the process, step by step: khalecl.github.io/patent2glb/cement/',
    'key': KEY,
    'cycle': [['0–18 s', 'excavator fills the dump truck with three buckets'], ['18–33 s', 'the truck drives to the crusher and backs up'], ['34–42 s', 'it tips the stone into the hopper'], ['42–56 s', 'it drives back to the face'],
              ['2–40 s', 'the loader stacks bags on the flatbed truck'], ['43–50 s', 'the loaded truck leaves'], ['52–58 s', 'the next empty truck comes'], ['all the time', 'kiln, mills, elevators, packer and robot run']]},
    TOPICS, cycle=T)
