"""Generator for examples/dri-plant.json — a generic MIDREX-type gas-based direct reduction (DR) module.
Edit here, not in the JSON. Run: python3 tools/gen_dri.py

Layout (metres, +y up, cut-aways face +z):
  shaft furnace on the y axis at x = z = 0, inside a steel tower
  reformer along +x (x 14-38), energy recovery (x 41-51), hot fan and stack (x 58)
  top gas scrubber and cooling gas loop on -x, compressors and air blower in front (+z)
  product: cold DRI conveyor to a silo at -z, hot DRI option conveyor to a melt shop at +z
"""
import json, math, os
P = []
def part(id, type, label, ref='', size=None, pos=(0, 0, 0), params=None, finish=None, explode=None, rot=None, **kw):
    d = {'id': id, 'type': type, 'label': label, 'ref': ref, 'size': size or [], 'pos': [round(v, 3) for v in pos], 'connections': [], 'params': params or {}}
    if rot: d['rot'] = list(rot)
    if finish: d['finish'] = finish
    d['explode'] = list(explode) if explode else [0, 0, 0]
    d.update(kw); P.append(d); return d
def pipe(id, label, ref, dia, pts, finish='carbon_steel', explode=None, **q):
    prm = {'points': [[round(v, 3) for v in p] for p in pts], 'material': 'steel', 'bendRadius': q.pop('bend', max(0.6, dia * 1.2))}
    prm.update(q)
    return part(id, 'pipe', label, ref, [dia], (0, 0, 0), prm, finish, explode)
def incline(id, label, ref, a, b, w, h, finish, explode=None, **kw):
    """box from point a to point b (in the x-y or z-y plane)"""
    dx, dy, dz = b[0] - a[0], b[1] - a[1], b[2] - a[2]
    mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
    if abs(dz) > abs(dx):   # along z
        L = math.hypot(dz, dy); ang = math.degrees(math.atan2(dy, -dz))
        return part(id, 'box', label, ref, [w, h, round(L, 2)], mid, {'plain': True}, finish, explode, rot=[round(ang, 2), 0, 0], **kw)
    L = math.hypot(dx, dy); ang = math.degrees(math.atan2(dy, dx))
    return part(id, 'box', label, ref, [round(L, 2), h, w], mid, {'plain': True}, finish, explode, rot=[0, 0, round(ang, 2)], **kw)

def conv(id, label, ref, a, b, W, explode=None, **params):
    """real belt conveyor (type conveyor) from the feed point a to the discharge point b; carried by the plant structure (no legs)"""
    dx, dy, dz = b[0] - a[0], b[1] - a[1], b[2] - a[2]; hz = math.hypot(dx, dz)
    L = math.hypot(hz, dy); inc = math.degrees(math.atan2(dy, hz)); yaw = math.degrees(math.atan2(-dz, dx))
    pr = {'load': 'bulk', 'legs': False, 'incline': round(inc, 2)}; pr.update(params)
    return part(id, 'conveyor', label, ref, [round(L, 2), W, 1.0], ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.3, (a[2] + b[2]) / 2), pr, None, explode, rot=[0, round(yaw, 2), 0] if abs(yaw) > 0.01 else None)

CUT = 100          # cut-away (degrees) facing the viewer (+z)
Y0 = 10.0          # shaft bottom (discharge) level
RI, RO = 2.75, 3.15   # shaft inner radius (5.5 m class), outer shell radius
YB = 28.5          # bustle (reducing gas inlet) level

# ---------- shaft furnace ----------
SHELL = [[0, 0.85, 0.55], [2.0, 0.85, 0.55], [2.2, 1.2, 0.85], [14, RO, RI], [31, RO, RI], [33.5, 1.4, 1.1], [34.5, 1.4, 1.1]]
part('shaft', 'revolve', 'Shaft furnace (reduction furnace)', '1', [], (0, Y0, 0), {'axis': 'y', 'cutaway': CUT, 'stations': SHELL, 'segments': 64}, 'carbon_steel', [0, 0, 0])
part('lining', 'revolve', 'Refractory lining (upper shaft)', '2', [], (0, 24, 0), {'axis': 'y', 'cutaway': CUT, 'stations': [[0, RI + 0.02, RI - 0.22], [17, RI + 0.02, RI - 0.22]], 'segments': 64}, 'refractory', [0, 0, 0])
ri = RI - 0.24
part('burden_pre', 'revolve', 'Iron oxide pellets (charged cold at the top)', '3', [], (0, Y0, 0),
     {'axis': 'y', 'cutaway': CUT + 6, 'closed': True, 'segments': 48, 'profile': [[0, 27.0], [ri, 27.0], [ri, 30.6], [1.8, 31.4], [0, 31.7]]}, 'iron_oxide', [0, 3.0, 0])
part('burden_red', 'revolve', 'Pellets being reduced (oxygen removed by H2 and CO)', '4', [], (0, Y0, 0),
     {'axis': 'y', 'cutaway': CUT + 6, 'closed': True, 'segments': 48, 'profile': [[0, 18.5], [ri, 18.5], [ri, 27.0], [0, 27.0]]}, None, [0, 1.5, 0], color='#5b5049')
part('burden_dri', 'revolve', 'Direct reduced iron (DRI) moving down', '5', [], (0, Y0, 0),
     {'axis': 'y', 'cutaway': CUT + 6, 'closed': True, 'segments': 48, 'profile': [[0, 1.0], [0.5, 1.0], [0.5, 2.0], [0.8, 2.2], [RI - 0.05, 14.0], [ri, 14.0], [ri, 18.5], [0, 18.5]]}, 'dri', [0, 0, 0])
# zone bands painted on the outside of the shell (they carry the zone labels)
ZONES = [('zone_pre', 'Pre-heat zone: cold pellets meet the hot gas', '6', 39.0, '#c9653a'),
         ('zone_red', 'Reduction zone: H2 and CO take the oxygen out', '7', 33.0, '#d23a2c'),
         ('zone_tr', 'Transition zone (below the bustle)', '8', 25.0, '#a08a6a'),
         ('zone_cool', 'Cooling zone: cooling gas cools the DRI (cold DRI plants)', '9', 17.5, '#3fb6e6')]
for zid, zl, zr, y, col in ZONES:
    rr = RO + 0.06 if y > 24 else RI + 0.06 - (24 - y) / 12 * (RI - 1.2) + 0.4
    part(zid, 'revolve', zl, zr, [], (0, y, 0), {'axis': 'y', 'cutaway': CUT, 'stations': [[0, rr + 0.12, rr - 0.02], [0.5, rr + 0.12, rr - 0.02]], 'segments': 64}, None, [0, 0, 0], color=col)
part('bustle', 'revolve', 'Bustle pipe (ring main: reducing gas enters the shaft here)', '10', [], (0, YB - 0.7, 0),
     {'axis': 'y', 'cutaway': CUT, 'stations': [[0, 4.6, RO], [1.4, 4.6, RO]], 'segments': 64}, 'refractory', [3.0, 0, 0])
part('feeder', 'box', 'Burden feeder (controls how fast the bed moves down)', '11', [1.8, 1.3, 1.8], (0, Y0 - 1.0, 0), {'plain': True}, 'painted_grey', [0, -1.5, 0])
# top: feed pipe, proportioning hopper, charging conveyor
part('feedleg', 'revolve', 'Feed pipe with gas seal', '12', [], (0, 44.5, 0), {'axis': 'y', 'stations': [[0, 0.55, 0.4], [3.0, 0.55, 0.4]]}, 'carbon_steel', [0, 4.0, 0])
part('hopper', 'revolve', 'Proportioning hopper (pellets in)', '13', [], (0, 47.5, 0), {'axis': 'y', 'stations': [[0, 0.6, 0.45], [1.2, 2.2, 2.0], [3.6, 2.2, 2.0]]}, 'painted_grey', [0, 5.0, 0])
conv('chargeconv', 'Pellet charging conveyor (shortened)', '14', (-62, 4, 0), (-2.5, 51.6, 0), 1.4, [-3, 5, 0], color='#9c3f1c', kw=75)
part('tower', 'structure', 'Shaft furnace tower (steel structure)', '15', [13, 52, 13], (0, 26, 0),
     {'kind': 'frame', 'bays': [1, 1], 'levels': 9, 'member': 0.35}, 'painted_blue', [-9, 0, -9])

# ---------- reformer ----------
RX0, RX1 = 14.0, 38.0
part('reformer', 'casing', 'MIDREX-type reformer (catalyst tubes, burners in the floor)', '16', [24, 9, 6], (26, 6.5, 0), {'wall': 0.25}, None, [0, 0, 7])
for k, z in enumerate((-1.5, 0.0, 1.5)):
    part(f'tubes{k+1}', 'array', 'Reformer tubes filled with nickel catalyst' if k == 0 else f'Reformer tubes ({k+1})', '17' if k == 0 else '', [], (RX0 + 1.0, 2.2, z),
         {'of': {'type': 'pipe', 'size': [0.26], 'params': {'points': [[0, 0, 0], [0, 9.0, 0]], 'material': 'steel', 'flanges': False}}, 'count': 16, 'step': [1.47, 0, 0]}, 'stainless', [0, 0, 7])
for k, z in enumerate((-0.75, 0.75)):
    part(f'burners{k+1}', 'array', 'Reformer burners (top gas fuel + natural gas, preheated air)' if k == 0 else f'Reformer burners ({k+1})', '18' if k == 0 else '', [], (RX0 + 1.7, 2.15, z),
         {'of': {'type': 'flame', 'size': [2.6, 0.55], 'params': {'dir': '+y', 'fuel': 'gas', 'sparks': 0}}, 'count': 8, 'step': [2.94, 0, 0]}, None, [0, 0, 7])
pipe('feedhdr', 'Feed gas header (into the tubes)', '19', 0.9, [(RX0 + 0.6, 1.6, 0), (RX1 + 2.0, 1.6, 0)], 'insulation', [0, -1.0, 7], open='end')
pipe('outhdr', 'Reformed gas header (hot reducing gas out)', '20', 1.1, [(RX1 - 0.4, 11.7, 0), (RX0 - 0.5, 11.7, 0)], 'insulation', [0, 1.0, 7])
pipe('rgmain', 'Reducing gas main to the bustle (refractory lined)', '21', 1.6, [(RX0 - 0.5, 11.7, 0), (8.0, 11.7, 0), (8.0, YB, 0), (4.6, YB, 0)], 'insulation', [2.0, 0, 0], bend=2.0)
pipe('ngenrich', 'Natural gas (and optional oxygen) added to the reducing gas', '22', 0.4, [(16, 0.8, 17), (10.5, 0.8, 17), (10.5, 20, 0.0), (8.8, 20, 0.0)], 'safety_yellow', [1.0, 0, 2.0])

# ---------- energy recovery, hot fan, stack ----------
part('flueduct', 'box', 'Flue gas duct (reformer to energy recovery)', '23', [4.0, 3.0, 4.2], (39.6, 12.4, 0), {'plain': True}, 'refractory', [2.0, 1.0, 5])
part('hr', 'casing', 'Energy recovery unit (flue gas heats air and feed gas)', '24', [10, 10, 8], (46, 9, 0), {'wall': 0.2}, None, [4, 0, 6])
part('airpre', 'finned_coil', 'Combustion air preheater (air to about 675 °C)', '25', [8.6, 2.6, 5.0], (46, 11.6, 0),
     {'passes': 6, 'circuits': 3, 'tubeOD': 0.16, 'finOD': 0.3, 'finPitch': 0.35}, None, [4, 1.5, 6])
part('feedpre', 'finned_coil', 'Feed gas preheater (feed gas to about 540 °C)', '26', [8.6, 2.6, 5.0], (46, 6.6, 0),
     {'passes': 6, 'circuits': 3, 'tubeOD': 0.16, 'finOD': 0.3, 'finPitch': 0.35}, None, [4, -1.5, 6])
pipe('stackduct', 'Cooled flue gas duct', '', 2.2, [(51.2, 5.5, 0), (57.8, 5.5, 0)], 'carbon_steel', [6, 0, 0])
part('hotfan', 'blower', 'Hot fan (ejector) pulling the flue gas', '27', [3.0, 1.4], (54.5, 3.2, 1.8), {'axis': 'z', 'base': 3.2}, 'painted_grey', [6, 0, 3])
part('stack', 'revolve', 'Stack (cooled flue gas out)', '28', [], (58, 0, 0), {'axis': 'y', 'stations': [[0, 2.3, 1.9], [46, 1.6, 1.3]]}, 'galvanized', [8, 0, 0])

# ---------- top gas: offtake, scrubber, compressors, fuel ----------
SX, SZ = -18.0, 9.0
pipe('topgas', 'Top gas offtake (gas leaves the shaft at about 350–400 °C)', '29', 1.8,
     [(-1.6, 42.4, 0), (-7, 42.4, 0), (-7, 42.4, SZ), (-22.8, 42.4, SZ), (-22.8, 5.86, SZ), (SX - 2.53, 5.86, SZ)], 'carbon_steel', [-3, 2, 2], bend=2.0)
part('scrubber', 'packed_column', 'Top gas scrubber (water washes out dust and steam)', '30', [3.8, 16.0], (SX, 0, SZ), {'packing': 'random', 'beds': 1}, None, [-6, 0, 3])
pipe('cleangas', 'Clean top gas header', '31', 1.6, [(SX, 16.63, SZ), (SX, 18.5, SZ), (SX, 18.5, 14.5), (2.0, 18.5, 14.5), (2.0, 2.2, 14.5)], 'carbon_steel', [-3, 2, 4], bend=1.8)
part('comps', 'array', 'Process gas compressors (about 2/3 of the top gas)', '32', [], (5.0, 1.7, 14.5),
     {'of': {'type': 'blower', 'size': [2.6, 1.2], 'params': {'axis': 'z', 'base': 1.7}}, 'count': 3, 'step': [3.6, 0, 0]}, 'painted_grey', [0, 0, 5])
pipe('procgas', 'Process gas line (to natural gas mixing)', '33', 1.3, [(2.0, 2.2, 14.5), (13.5, 2.2, 14.5), (13.5, 3.6, 12.4), (49.0, 3.6, 12.4), (49.0, 3.6, 5.0)], 'carbon_steel', [0, 0, 5], open='end')
pipe('fuelgas', 'Top gas fuel to the reformer burners (about 1/3)', '34', 0.9, [(2.0, 18.5, 14.5), (12.5, 18.5, 14.5), (12.5, 1.55, 2.4), (RX1 - 1.0, 1.55, 2.4)], 'painted_green', [0, 0, 6], bend=1.2)
pipe('ngline', 'Natural gas supply', '35', 0.5, [(62, 0.8, 17), (16, 0.8, 17)], 'safety_yellow', [0, 0, 3], open='start')
pipe('ngmix', 'Natural gas mixed into the process gas (= feed gas)', '', 0.4, [(30, 0.8, 17), (30, 3.6, 12.4)], 'safety_yellow', [0, 0, 3])
pipe('feedhot', 'Hot feed gas to the reformer', '36', 1.1, [(42.0, 6.6, -4.6), (40.0, 6.6, -4.6), (40.0, 1.6, -4.6), (RX1 + 2.0, 1.6, 0)], 'insulation', [2, 0, -3])
part('airblower', 'blower', 'Main air blower (combustion air)', '37', [2.6, 1.2], (55.0, 1.6, 10.0), {'axis': 'z', 'base': 1.6}, 'painted_grey', [5, 0, 3])
pipe('airin', 'Combustion air duct to the preheater', '', 1.4, [(56.88, 2.35, 10.0), (62.0, 2.35, 10.0), (62.0, 2.35, -6.0), (49.0, 2.35, -6.0), (49.0, 11.6, -6.0), (49.0, 11.6, -4.2)], 'galvanized', [5, 0, -3])
pipe('airhot', 'Hot combustion air to the burners', '38', 1.4, [(41.6, 11.6, -3.8), (40.6, 11.6, -6.2), (40.6, 1.55, -6.2), (RX1 - 1.0, 1.55, -2.4), (RX0 + 1.0, 1.55, -2.4)], 'insulation', [2, 0, -4], bend=1.4)

# ---------- cooling gas loop (cold DRI) ----------
CX, CZ = -11.0, -9.0
pipe('coolout', 'Cooling gas out of the cone', '39', 1.0, [(-2.3, 20.5, 0), (-7.5, 20.5, 0), (-7.5, 20.5, CZ), (-14.6, 20.5, CZ), (-14.6, 4.01, CZ), (CX - 1.73, 4.01, CZ)], 'carbon_steel', [-3, 0, -3], bend=1.2)
part('coolscrub', 'packed_column', 'Cooling gas scrubber', '40', [2.6, 11.5], (CX, 0, CZ), {'packing': 'random', 'beds': 1}, None, [-5, 0, -4])
part('coolcomp', 'blower', 'Cooling gas compressor', '41', [2.2, 1.0], (-4.5, 1.5, -12.0), {'axis': 'z', 'base': 1.5}, 'painted_grey', [-2, 0, -5])
pipe('coolin', 'Cooling gas back into the cone (with some natural gas)', '42', 0.8, [(CX, 11.93, CZ), (CX, 13.0, CZ), (-4.5, 13.0, CZ), (-4.5, 13.0, -2.6), (-1.0, 13.0, -0.6)], 'carbon_steel', [-2, 0, -4], bend=1.0)

# ---------- products ----------
conv('cdriconv', 'Cold DRI (CDRI) conveyor', '43', (0, 7.4, -2.0), (0, 27.6, -40.0), 1.2, [0, -1, -4], color='#45484d', kw=37)
part('silo', 'revolve', 'Cold DRI storage silo (kept cool and inert)', '44', [], (0, 0, -44), {'axis': 'y', 'stations': [[0, 4.2, 4.0], [22, 4.2, 4.0], [25, 1.0, 0.8]]}, 'concrete', [0, 0, -6])
conv('hotconv', 'Hot DRI transport conveyor (option: hot DRI at about 600 °C+ to the EAF, distances under 200 m)', '45', (0, 7.4, 2.2), (0, 9.0, 30.0), 1.2, [0, -1, 5], color='#ff7a2a', glow=True, cover='solid', kw=30)
part('meltshop', 'box', 'Melt shop with the EAF (hot DRI charging)', '46', [18, 14, 12], (0, 7, 37), {'plain': True}, None, [0, 0, 8], color='#9aa7b4', opacity=0.25)

# ---------- flows (routes with points; all play in the gas / solids flow animation) ----------
W = []
def route(name, kind, pts, color=None, colorOut=None, **kw):
    r = {'name': name, 'kind': kind, 'points': [[round(v, 3) for v in p] for p in pts]}
    if color: r['color'] = color
    if colorOut: r['colorOut'] = colorOut
    if colorOut: r['bands'] = 3   # fewer colour steps keep the file small
    r.update(kw); W.append(r)
RED, TOP, PROC, FUEL, NG, AIR, AIRH, FLUE, FLUEC, COOL, COOLW, OX, DRI, HOT = '#e2332b', '#c27b2e', '#3d7be0', '#d9b23a', '#b6e34a', '#9ed8ff', '#ff9a4a', '#ff4d00', '#8a8a8a', '#4fd1ff', '#ffa860', '#9a4322', '#3e4146', '#ff8a3a'
route('reducing gas', 'reducing_gas', [(RX1 - 0.4, 11.7, 0), (RX0 - 0.5, 11.7, 0), (8.0, 11.7, 0), (8.0, YB, 0), (4.4, YB, 0), (3.9, YB, 2.0), (2.6, YB, 3.4)], RED, radius=0.32, spacing=1.6)
for k, (x0, z0) in enumerate(((2.3, 3.2), (0.0, 3.0), (-2.3, 3.2))):
    route(f'gas rising through the pellets {k+1}', 'reducing_gas', [(x0 * 1.05, YB, z0 * 1.05), (x0 * 0.75, YB + 0.8, z0 * 0.85), (x0 * 0.55, 35, z0 * 0.7), (x0 * 0.35, 41.0, z0 * 0.55), (-0.6, 42.4, 0.3), (-1.6, 42.4, 0)], RED, TOP, radius=0.15, spacing=1.4)
route('top gas', 'top_gas', [(-1.6, 42.4, 0), (-7, 42.4, 0), (-7, 42.4, SZ), (-22.8, 42.4, SZ), (-22.8, 5.86, SZ), (SX - 1.0, 5.86, SZ), (SX, 7.0, SZ), (SX, 15.8, SZ)], TOP, PROC, radius=0.34, spacing=1.9)
route('process gas', 'process_gas', [(SX, 16.63, SZ), (SX, 18.5, SZ), (SX, 18.5, 14.5), (2.0, 18.5, 14.5), (2.0, 2.2, 14.5), (13.5, 2.2, 14.5), (13.5, 3.6, 12.4), (49.0, 3.6, 12.4), (49.0, 3.6, 4.4), (49.0, 6.6, 0), (43.0, 6.6, 0), (42.0, 6.6, -4.6), (40.0, 6.6, -4.6), (40.0, 1.6, -4.6), (RX1 + 2.0, 1.6, 0), (RX0 + 1.0, 1.6, 0)], PROC, radius=0.3, spacing=2.8)
for k, x in enumerate((RX0 + 1.0 + 1.47 * 2, RX0 + 1.0 + 1.47 * 7, RX0 + 1.0 + 1.47 * 12)):
    route(f'reforming in a catalyst tube {k+1}', 'process_gas', [(x, 2.2, 1.5), (x, 11.2, 1.5), (x, 11.7, 0.6)], PROC, RED, radius=0.16, spacing=0.9)
route('top gas fuel', 'fuel_gas', [(2.0, 18.5, 14.5), (12.5, 18.5, 14.5), (12.5, 1.55, 2.4), (RX1 - 1.0, 1.55, 2.4)], FUEL, radius=0.26, spacing=2.2)
route('natural gas', 'fuel_gas', [(62, 0.8, 17), (30, 0.8, 17), (30, 3.6, 12.4)], NG, radius=0.22, spacing=2.0)
route('natural gas enrichment', 'fuel_gas', [(30, 0.8, 17), (10.5, 0.8, 17), (10.5, 20, 0.0), (8.8, 20, 0.0)], NG, radius=0.2, spacing=2.0)
route('combustion air', 'air', [(55.0, 1.6, 9.0), (55.0, 1.9, 10.0), (56.88, 2.35, 10.0), (62.0, 2.35, 10.0), (62.0, 2.35, -6.0), (49.0, 2.35, -6.0), (49.0, 11.6, -6.0), (49.0, 11.6, 0), (43.0, 11.6, 0), (42.0, 11.6, -4.6), (40.6, 11.6, -6.2), (40.6, 1.55, -6.2), (RX1 - 1.0, 1.55, -2.4), (RX0 + 1.0, 1.55, -2.4)], AIR, AIRH, radius=0.3, spacing=2.3)
route('reformer flue gas', 'exhaust', [(RX0 + 2, 4.5, 1.5), (26, 8.5, 1.5), (RX1 - 1, 10.0, 1.0), (39.6, 12.4, 0), (42.5, 13.2, 0), (46, 12.8, 1.2), (48.5, 9.0, 1.2), (50.2, 5.5, 0.6), (54, 5.5, 0), (58, 5.5, 0), (58, 46, 0)], FLUE, FLUEC, radius=0.42, spacing=2.0)
route('cooling gas loop', 'cooling_gas', [(-1.0, 13.0, -0.6), (-0.6, 15, 1.0), (-1.2, 18.5, 1.6), (-2.3, 20.5, 0), (-7.5, 20.5, 0), (-7.5, 20.5, CZ), (-14.6, 20.5, CZ), (-14.6, 4.01, CZ), (CX - 0.8, 4.01, CZ), (CX, 5, CZ), (CX, 11.93, CZ), (CX, 13.0, CZ), (-4.5, 13.0, CZ), (-4.5, 13.0, -2.6), (-1.0, 13.0, -0.6)], COOL, COOLW, radius=0.2, spacing=1.7)
for k, xo in enumerate((-0.9, 0.9)):
    route(f'pellets moving down {k+1}', 'burden', [(xo * 0.3, 50.5, 0), (xo * 0.3, 44.8, 0.2), (xo, 41.2, 1.9), (xo, 30, 2.2), (xo * 0.8, 24, 2.0), (xo * 0.3, 14, 0.5), (0, 11, 0), (0, 9.2, 0)], OX, DRI, radius=0.14, spacing=1.1)
route('cold DRI to storage', 'burden', [(0, 9.2, 0), (0, 8.2, -2.0), (0, 28.3, -40.0), (0, 25.5, -43.0)], DRI, radius=0.22, spacing=1.7)
route('hot DRI option to the melt shop', 'burden', [(0, 9.2, 0), (0, 8.2, 2.2), (0, 9.8, 30.0), (0, 8.0, 32.5)], HOT, radius=0.22, spacing=1.6)

KEY = [[RED, 'Hot reducing gas, H₂ + CO, about 900–950 °C: reformer → bustle → up through the pellets'],
       [TOP, 'Top gas leaving the shaft (about 350–400 °C, dusty) → cleaned and cooled in the scrubber'],
       [PROC, 'Process gas (2/3 of the top gas) + natural gas = feed gas → preheated → reformed in the tubes (blue → red)'],
       [FUEL, 'Top gas fuel (1/3 of the top gas) to the reformer burners'],
       [NG, 'Natural gas: into the feed gas, and to enrich the reducing gas'],
       [AIR, 'Combustion air, preheated by the flue gas (light blue → orange)'],
       [FLUE, 'Reformer flue gas: gives its heat to air and feed gas, then leaves by the stack (orange → grey)'],
       [COOL, 'Cooling gas loop in the lower cone (cold DRI plants only)'],
       [OX, 'Iron oxide pellets moving down and turning into DRI (red-brown → dark grey)'],
       [HOT, 'Hot DRI option: carried hot to the EAF (saves about 20–30% of EAF electricity)']]

data = {'meta': {
    'title': 'Direct reduction (DRI) plant — MIDREX-type gas loop and shaft furnace',
    'source': 'Generic gas-based shaft furnace DR module of the MIDREX type, drawn from published descriptions: Kobelco Technology Review No. 29 (MIDREX process, shaft sizes); Primetals Metals Magazine 2019 (7.15 m shaft, 18–20 reformer bays); Midrex "Direct From Midrex" Q1 2026 (top gas 350–400 °C); US patents 6,524,356 and 10,604,815 (bustle gas about 900–930 °C; top gas split about 2/3 process gas, 1/3 fuel); Energy Management Handbook and the course manual (heat recovery temperatures); Kieush et al., Metals 2024, 14, 873 (hot DRI, 20–30% saving). Not a specific plant and not Midrex drawings.',
    'units': 'm',
    'notes': 'Shaft 5.5 m inside diameter (a 1 Mt/y class; MIDREX shafts are built at 5.0, 5.5, 6.5, 7.15 and 7.5 m). Upper shaft about 15 m high. Real reformers have several hundred catalyst tubes; 48 are drawn. Tower, stack and conveyor lengths are illustrative and shortened. The model shows both product routes: a real module either cools the DRI in the lower cone (cold DRI) or discharges it hot (hot DRI or HBI). Temperatures in the key are typical published values, not plant data.',
    'key': KEY},
    'parts': P,
    'flows': {'gas': [], 'water': W},
    'style': {}}
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'examples', 'dri-plant.json')
# ---------- real objects at true size around the machine (props/) ----------
import os as _os, sys as _sys; _sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
from gen_common import prop, P as _GP
prop('o_fork', 'forklift', (15.0, 0, 21.0), 100); prop('o_fork2', 'forklift', (-12.0, 0, 27.0), 40)
for i in range(4): prop(f'o_gr{i}', 'guard_rail', (4.6 + 2.9 * i, 0, 18.4))
for i in range(5): prop(f'o_fe{i}', 'fence_panel', (27.4 + 1.32 * i, 0, 18.8))
prop('o_fl', 'sign_flammable', (28.8, 1.15, 18.86)); prop('o_ns', 'sign_no_smoking', (31.4, 1.15, 18.86))
prop('o_e1', 'extinguisher_stand', (2.4, 0, 18.4)); prop('o_e2', 'extinguisher_stand', (35.0, 0, 19.0)); prop('o_sh', 'emergency_shower', (-16.4, 0, 18.4))
prop('o_i1', 'ibc_tank', (-23.0, 0, 7.4)); prop('o_i2', 'ibc_tank', (-23.0, 0, 9.0)); prop('o_cart', 'tool_cart', (57.6, 0, 13.8), 30); prop('o_lad', 'step_ladder', (52.4, 0, 13.4), 20)
P.extend(_GP)
json.dump(data, open(out, 'w'), indent=1, ensure_ascii=False)
print(len(P), 'parts,', len(W), 'routes ->', os.path.normpath(out))
