"""Generator for examples/plant-substation.json: plant electrical system of an EAF steel plant, drawn as a single-line
layout (three phases drawn as one conductor). Grid connection and main transformers, 33 kV switchboard, EAF and ladle
furnace feeders, static var compensator (SVC) with harmonic filters, variable-speed drives on big motors, and the
low-voltage network with its power-factor correction bank. Edit here, not in the JSON. Run: python3 tools/gen_substation.py

Typical industry configuration, not Plant Q: voltages and ratings are ranges from public industry examples.
Layout (metres, +y up): HV yard on -x, switch room at x -10 … 6, field equipment on +x.
Cycle 40 s, the EAF pattern of the other models: arcs on 3-31 s, off 31-40 s. The SVC follows the arc.
"""
from gen_common import prop, part, pipe, box, mark, route, keys, save

ON = [[0, 0], [3, 0], [3.4, 1], [30.6, 1], [31, 0]]
EL, REACT, AIR = '#ffd23f', '#c08cff', '#9fb3c8'
ZB = (-6.0, 6.0)                          # the two transformer bays
PX = [-7.5 + k for k in range(12)]        # switchgear panel centres (1 m each), front +z
NAMES = ['Incomer 1', 'EAF', 'Ladle furnace', 'SVC (TCR)', 'Harmonic filters', 'Bus coupler', 'Fume fan drive', 'Pump drive', 'Compressors', 'LV transformer', 'DRI plant / mill', 'Incomer 2']


def insulator(id, label, ref, x, z, h, top=None, explode=None):
    """porcelain post insulator on a steel support: support to h-1.6, sheds above"""
    st = [[0, 0.18, 0], [h - 1.6, 0.18, 0]]
    sh = [[h - 1.6, 0.14, 0]]
    for k in range(7):
        y = h - 1.6 + 0.2 * k
        sh += [[y + 0.03, 0.14, 0], [y + 0.05, 0.28, 0], [y + 0.12, 0.28, 0], [y + 0.14, 0.14, 0]]
    sh.append([h, 0.14, 0])
    part(id, 'revolve', label, ref, [], (x, 0, z), {'axis': 'y', 'stations': st}, 'galvanized', explode or [0, 0, 0])
    part(id + 'p', 'revolve', '', '', [], (x, 0, z), {'axis': 'y', 'stations': sh}, None, explode or [0, 0, 0], color='#7a4a2f')
    if top: box(id + 't', '', '', top, (x, h + top[1] / 2, z), 'galvanized', explode or [0, 0, 0])


def coil(id, label, ref, x, y, z, r=0.9, h=1.6, explode=None, color='#3d6b8f'):
    """air-core reactor: a wound cylinder on insulators"""
    part(id, 'revolve', label, ref, [], (x, y, z), {'axis': 'y', 'stations': [[0, r, r * 0.55], [h, r, r * 0.55]]}, None, explode or [0, 0, 0], color=color)
    for k, (dx, dz) in enumerate(((0.5, 0), (-0.25, 0.43), (-0.25, -0.43))):
        part(f'{id}i{k}', 'revolve', '', '', [], (x + dx * r, 0, z + dz * r), {'axis': 'y', 'stations': [[0, 0.1, 0], [y, 0.1, 0]]}, None, explode or [0, 0, 0], color='#7a4a2f')


# =========================================================== 1. grid connection and main transformers ==========================
for s in (-1, 1):
    box(f'gcol{"ab"[s > 0]}', 'Line entry gantry' if s < 0 else '', '', [0.5, 12.0, 0.5], (-40.0, 6.0, s * 4.0), 'galvanized', [0, 0, 0])
box('gbeam', '', '', [0.6, 0.6, 8.6], (-40.0, 12.0, 0), 'galvanized', [0, 0, 0])
pipe('line', 'HV grid line (three phases drawn as one). industry examples: 115–345 kV', '1', 0.12, [(-54.0, 11.3, 0), (-40.0, 11.3, 0), (-36.0, 8.0, 0)], 'aluminium', [0, 0, 0], flanges=False, color='#c9ced3', open='start')
insulator('ctvt', 'Instrument transformers (CT and VT) for the revenue meter', '2', -36.0, 0, 7.2, top=[0.9, 0.8, 0.9])
part('meter', 'box', 'Revenue meter and power-quality analyser at the point of common coupling (PCC)', '3', [1.2, 1.8, 0.8], (-36.0, 0.9, 3.6), {'dial': True}, None, [0, 0, 1.0])
pipe('hvbus', 'HV busbar', '', 0.16, [(-36.0, 8.0, 0), (-32.0, 8.0, 0), (-32.0, 8.0, -6.0)], 'aluminium', [0, 0, 0], flanges=False, color='#c9ced3')
pipe('hvbus2', '', '', 0.16, [(-32.0, 8.0, 0), (-32.0, 8.0, 6.0)], 'aluminium', [0, 0, 0], flanges=False, color='#c9ced3')
for k, z in enumerate(ZB):
    part(f'ds{k+1}', 'disconnector', 'Disconnector (isolates the bay for work)' if k == 0 else '', '4' if k == 0 else '', [], (-30.0, 0, z), {'kv': 230, 'poles': 1}, None, [0, 0, 0])
    part(f'cb{k+1}', 'sf6_breaker', 'HV circuit breaker (SF6)' if k == 0 else '', '5' if k == 0 else '', [], (-26.5, 0, z), {'kv': 230, 'poles': 1}, None, [0, 0, 0])
    part(f'mtx{k+1}', 'transformer', 'Main transformers, HV to 33 kV (industry examples: 80–150 MVA each)' if k == 0 else '', '6' if k == 0 else '', [5.0, 4.5, 4.0], (-19.0, 2.25, z),
         {'kva': 120000}, None, [0, 0, z * 0.2], rot=[0, -90, 0])
    pipe(f'hvdrop{k+1}', '', '', 0.12, [], 'aluminium', [0, 0, 0], flanges=False, color='#c9ced3', **{'from': [-26.11, 7.47, z], 'to': f'mtx{k+1}'})
    pipe(f'hvspan{k+1}', '', '', 0.12, [(-32.0, 8.0, z), (-31.86, 5.21, z)], 'aluminium', [0, 0, 0], flanges=False, color='#c9ced3', bend=0.05)
    pipe(f'hvlink{k+1}', '', '', 0.12, [(-28.14, 5.21, z), (-27.12, 5.21, z)], 'aluminium', [0, 0, 0], flanges=False, color='#c9ced3')
CAB = {}
for k, (z, px) in enumerate(zip(ZB, (PX[0], PX[11]))):
    CAB[k] = [(-15.6, 3.8, z), (-14.6, 3.8, z), (-14.6, 0.15, z), (-11.0, 0.15, z), (-11.0, 0.15, -0.5), (px, 0.15, -0.5), (px, 0.5, -0.5)]
    pipe(f'inc{k+1}', 'Incoming cables, 33 kV, in a cable trench' if k == 0 else '', '', 0.2, CAB[k], 'copper', [0, -0.4, 0], flanges=False, color='#2b2b2b', open='start')

# =========================================================== 2. switch room ====================================================
box('room', 'Switch room (air-conditioned: switchgear and drives)', '7', [16.0, 5.0, 12.0], (-2.0, 2.5, 0), None, [0, 0, 0], color='#9aa7b4', opacity=0.12)
# real objects: signs at the switch room, protection for the electrician
prop('o_hv', 'sign_high_voltage', (3.6, 1.7, 6.0)); prop('o_room', 'sign_electrical_room', (4.05, 1.7, 6.0)); prop('o_nosm', 'sign_no_smoking', (4.5, 1.7, 6.0))
prop('o_ext', 'fire_extinguisher', (5.4, 0, 5.5)); prop('o_aid', 'first_aid_cabinet', (5.1, 1.6, 6.0))
prop('o_desk', 'steel_table', (-8.6, 0, 4.6), 180); prop('o_mon', 'monitor', (-8.6, 0.995, 4.8), 180); prop('o_kb', 'keyboard', (-8.6, 0.995, 4.4), 180); prop('o_chair', 'office_chair', (-8.6, 0, 3.6)); prop('o_osc', 'oscilloscope', (-7.95, 0.995, 4.6), 180); prop('o_clamp', 'clamp_meter', (-9.2, 0.995, 4.5), 180)
prop('o_hvf', 'sign_high_voltage', (13.6, 1.6, 14.6)); prop('o_c1', 'traffic_cone', (12.4, 0, 15.4)); prop('o_c2', 'traffic_cone', (15.4, 0, 15.4))
part('mvsg', 'switchgear', '33 kV switchboard, two bus sections with a bus coupler', '8', [12.0, 2.3, 1.6], (-2.0, 1.15, 0), {'panels': 12, 'kind': 'mv', 'names': NAMES, 'open': 1}, None, [0, 0, 1.4])
for k, (x, lab) in enumerate(((-6.5, 'Variable-speed drive: fume fan'), (-4.5, 'Variable-speed drive: cooling-water pump'), (-2.5, 'Variable-speed drive: compressor'))):
    part(f'vfd{k+1}', 'vsd', lab, '9' if k == 0 else '', [0.8], (x, 0.15, -4.8), {'waves': False}, None, [0, 0, -1.2])
part('lvtx', 'transformer', 'LV transformer 33 kV / 400 V (dry type)', '10', [2.0, 2.2, 1.4], (1.5, 1.1, -4.4), {'kva': 2500, 'kind': 'dry'}, None, [0, 0, -1.2])
part('lvsg', 'switchgear', 'LV switchboard (400 V): lighting, small motors, offices', '11', [3.0, 2.2, 0.8], (-2.5, 1.1, 4.2), {'panels': 3, 'kind': 'lv', 'names': ['Incomer (ACB)', 'Feeders 1', 'Feeders 2']}, None, [0, 0, 1.2])
part('apfc', 'capacitor_bank', 'Power-factor correction bank on the 400 V network (background correction)', '12', [0.8, 2.0, 0.6], (0.4, 1.0, 4.2), {'steps': 6, 'kvar': 100}, None, [0, 0, 1.2])
pipe('lvcab', '', '', 0.12, [(PX[9], 0.5, -0.5), (PX[9], 0.15, -0.5), (PX[9], 0.15, -3.4), (1.5, 0.15, -3.4), (1.5, 0.4, -3.6)], 'copper', [0, -0.4, 0], flanges=False, color='#2b2b2b')
pipe('lvcab2', '', '', 0.12, [(2.3, 0.4, -4.4), (3.6, 0.4, -4.4), (3.6, 0.15, -4.4), (3.6, 0.15, 4.2), (-1.0, 0.15, 4.2), (-1.0, 0.4, 4.2)], 'copper', [0, -0.4, 0], flanges=False, color='#2b2b2b')

# =========================================================== 3. EAF and ladle furnace feeders ==================================
coil('srx', 'Series reactor (steadies the arc current)', '13', 13.0, 2.2, -12.0, r=1.0, h=1.8)
part('ftx', 'transformer', 'EAF furnace transformer (industry examples: 60–200+ MVA; see the detailed EAF model)', '14', [4.5, 4.5, 4.0], (20.0, 2.25, -12.0), {'kva': 150000}, None, [1.4, 0, -1.0], rot=[0, -90, 0])
pipe('tofurn', 'Secondary bus to the EAF electrodes (very high current, low voltage)', '', 0.4, [(22.6, 3.6, -12.0), (27.0, 3.6, -12.0), (29.0, 6.0, -12.0)], 'copper', [1.4, 0, -1.0], flanges=False, open='end')
part('lftx', 'transformer', 'Ladle furnace transformer (industry examples: 10–40 MVA)', '15', [3.2, 3.5, 3.0], (20.0, 1.75, -5.5), {'kva': 25000}, None, [1.4, 0, 0], rot=[0, -90, 0])
pipe('tolf', 'To the ladle furnace electrodes', '', 0.3, [(21.9, 2.8, -5.5), (26.0, 2.8, -5.5)], 'copper', [1.4, 0, 0], flanges=False, open='end')
FEED = {
    'eaf': [(PX[1], 0.5, -0.5), (PX[1], 0.15, -0.5), (PX[1], 0.15, -7.0), (8.0, 0.15, -12.0), (12.0, 0.15, -12.0), (12.0, 2.0, -12.0)],
    'eaf2': [(14.0, 3.6, -12.0), (17.4, 3.6, -12.0)],
    'lf': [(PX[2], 0.5, -0.5), (PX[2], 0.15, -0.5), (PX[2], 0.15, -6.5), (8.0, 0.15, -5.5), (17.0, 0.15, -5.5), (17.0, 2.6, -5.5), (18.4, 2.6, -5.5)],
}
pipe('feaf', 'EAF feeder cable', '', 0.24, FEED['eaf'], 'copper', [0, -0.4, 0], flanges=False, color='#2b2b2b')
pipe('feaf2', '', '', 0.24, FEED['eaf2'], 'copper', [1.4, 0, -1.0], flanges=False, color='#b87333')
pipe('flf', 'Ladle furnace feeder cable', '', 0.2, FEED['lf'], 'copper', [0, -0.4, 0], flanges=False, color='#2b2b2b')

# =========================================================== 4. static var compensator (SVC) and harmonic filters =============
box('svcfence', 'SVC compound (fenced: live parts in the open)', '16', [20.0, 0.05, 11.0], (19.0, 0.025, 9.0), None, [0, 0, 0], color='#7d8a96', opacity=0.5)
for k, x in enumerate((11.0, 14.0, 17.0)):
    coil(f'tcr{k+1}', 'Thyristor-controlled reactors (TCR): absorb reactive power, fast' if k == 0 else '', '17' if k == 0 else '', x, 2.4, 6.0, r=0.9, h=1.7, explode=[0, 0.8, 0])
box('valve', 'Thyristor valve house: switches the reactor current every half cycle to follow the arc', '18', [4.0, 3.2, 3.0], (14.0, 1.6, 12.0), 'painted_grey', [0, 0, 1.2])
for k, (x, lab) in enumerate(((21.0, '2nd harmonic'), (24.5, '3rd harmonic'), (28.0, '4th/5th harmonic'))):
    for t, y in enumerate((1.3, 2.1)):
        part(f'cap{k+1}{t}', 'array', 'Harmonic filter capacitor racks (tuned with a reactor; also give the reactive power)' if (k == 0 and t == 0) else '',
             '19' if (k == 0 and t == 0) else '', [], (x - 1.0, y, 5.0), {'of': {'type': 'box', 'size': [0.36, 0.6, 0.22], 'params': {'plain': True}}, 'count': 6, 'step': [0.42, 0, 0]}, None, [0, 0.6, 0], color='#d6dbe0')
    box(f'rack{k+1}', '', '', [2.8, 0.12, 0.8], (x, 0.95, 5.0), 'galvanized', [0, 0.6, 0])
    coil(f'frx{k+1}', f'Filter reactors (one per branch: {lab}, …)' if k == 0 else '', '' if k else '20', x, 1.6, 10.0, r=0.6, h=1.0, explode=[0, 0.6, 0], color='#5b7f9e')
SVCF = [(PX[3], 0.5, -0.5), (PX[3], 0.15, -0.5), (PX[3], 0.15, -1.6), (8.0, 0.15, 3.0), (8.0, 0.15, 6.0), (11.0, 0.15, 6.0), (11.0, 2.4, 6.0)]
FILT = [(PX[4], 0.5, -0.5), (PX[4], 0.15, -0.5), (PX[4], 0.15, -1.2), (9.0, 0.15, 3.0), (20.0, 0.15, 3.0), (20.0, 0.15, 5.0), (20.0, 0.9, 5.0)]
pipe('fsvc', 'SVC feeder (reactors)', '', 0.2, SVCF, 'copper', [0, -0.4, 0], flanges=False, color='#2b2b2b')
pipe('ffilt', 'Filter feeder', '', 0.2, FILT, 'copper', [0, -0.4, 0], flanges=False, color='#2b2b2b')

# =========================================================== 5. big motors with variable-speed drives ==========================
part('idfan', 'blower', 'Fume extraction ID fan (the biggest motor in a melt shop; several MW)', '21', [3.0, 1.4], (32.0, 3.0, 1.0), {'axis': 'z', 'turn': 90, 'motor': False, 'base': 3.0}, 'painted_grey', [1.0, 0, 0])
part('fanmotor', 'motor', 'Fan motor (on a variable-speed drive)', '22', [], (32.0, 3.0, 4.2), {'kw': 2500}, None, [1.0, 0, 1.0], rot=[0, 90, 0])
pipe('fanduct', 'Duct from the bag filter (the gas the fan pulls)', '', 1.6, [(32.0, 3.0, -9.0), (32.0, 3.0, 0.28)], 'carbon_steel', [1.0, 0, -1.0], open='start')
part('damper', 'valve', 'Inlet damper: the old way to turn the flow down (throttles, wastes energy); left fully open with a drive', '23', [1.5], (32.0, 3.0, -5.0), {'kind': 'butterfly', 'operator': 'actuator'}, None, [1.4, 0, -1.0], rot=[0, 90, 0])
pipe('stack', 'To the stack', '', 1.2, [(31.13, 5.18, 1.0), (31.13, 14.0, 1.0)], 'carbon_steel', [1.0, 1.0, 0], open='end')
part('cwpump', 'pump', 'Cooling-water pump (on a variable-speed drive)', '24', [], (32.0, 1.0, -13.0), {'kind': 'split_case', 'impeller': 0.6}, None, [1.0, 0, 0])
part('cwmotor', 'motor', 'Pump motor', '', [], (34.6, 1.0, -13.0), {'kw': 400}, None, [1.6, 0, 0], rot=[0, 180, 0])
part('comp', 'screw_compressor', 'Plant air compressor (on a variable-speed drive)', '25', [2.6, 2.0, 1.8], (26.0, 1.0, 1.5), {'kw': 250}, None, [0, 0, 1.4])
MOT = {
    'fan': [(PX[6], 0.5, -0.5), (PX[6], 0.15, -0.5), (PX[6], 0.15, -5.4), (-6.5, 0.15, -5.4), (-6.5, 0.5, -5.0)],
    'fan2': [(-6.5, 2.0, -5.0), (-6.5, 4.6, -5.0), (7.0, 4.6, -1.5), (30.0, 4.6, 4.2), (31.0, 3.6, 4.2)],
    'pump': [(PX[7], 0.5, -0.5), (PX[7], 0.15, -0.5), (PX[7], 0.15, -5.6), (-4.5, 0.15, -5.6), (-4.5, 0.5, -5.0)],
    'pump2': [(-4.5, 2.0, -5.0), (-4.5, 4.4, -5.0), (7.0, 4.4, -2.5), (30.0, 4.4, -15.0), (35.6, 4.4, -15.0), (35.6, 1.6, -13.0)],
    'comp': [(PX[8], 0.5, -0.5), (PX[8], 0.15, -0.5), (PX[8], 0.15, -5.8), (-2.5, 0.15, -5.8), (-2.5, 0.5, -5.0)],
    'comp2': [(-2.5, 2.0, -5.0), (-2.5, 4.2, -5.0), (7.0, 4.2, -0.5), (24.0, 4.2, 1.5), (24.6, 1.8, 1.5)],
}
for k, lab in (('fan', 'Drive cables (in the cable trench, then on a cable tray)'), ('pump', ''), ('comp', '')):
    pipe(f'm{k}', lab, '', 0.1, MOT[k], 'copper', [0, -0.4, 0], flanges=False, color='#2b2b2b')
    pipe(f'm{k}2', '', '', 0.1, MOT[k + '2'], 'copper', [0, 0, 0], flanges=False, color='#2b2b2b', open='end')
mark('eafon', 'Arcs burning (marker)', (20, 8, -12), ON)

# =========================================================== flows =============================================================
for k, z in enumerate(ZB):
    route(f'grid power, bay {k+1}', 'electric_current', [(-54.0, 11.3, 0), (-40.0, 11.3, 0), (-36.0, 8.0, 0), (-32.0, 8.0, 0), (-32.0, 8.0, z), (-31.86, 5.25, z), (-28.14, 5.25, z), (-27.12, 5.25, z), (-26.3, 7.5, z), (-22.6, 6.2, z), (-19.0, 4.6, z), (-15.6, 3.8, z)] + CAB[k][1:], EL, radius=0.14, spacing=1.0)
route('EAF feeder (only while the arcs burn)', 'electric_current', FEED['eaf'] + FEED['eaf2'] + [(20.0, 4.6, -12.0), (22.6, 3.6, -12.0), (27.0, 3.6, -12.0), (29.0, 6.0, -12.0)], EL, follow='eafon', radius=0.16, spacing=0.8)
route('ladle furnace feeder', 'electric_current', FEED['lf'] + [(21.9, 2.8, -5.5), (26.0, 2.8, -5.5)], EL, radius=0.12, spacing=1.0)
route('reactive power from the SVC (follows the arc)', 'electric_current', list(reversed(SVCF)), REACT, follow='eafon', radius=0.14, spacing=0.8)
route('reactive power from the filters (always)', 'electric_current', list(reversed(FILT)), REACT, radius=0.12, spacing=1.0)
for k in ('fan', 'pump', 'comp'):
    route(f'drive power: {k}', 'electric_current', MOT[k] + MOT[k + '2'], EL, radius=0.08, spacing=0.9)
route('LV network', 'electric_current', [(PX[9], 0.5, -0.5), (PX[9], 0.15, -0.5), (PX[9], 0.15, -3.4), (1.5, 0.15, -3.4), (1.5, 0.4, -3.6), (2.3, 0.4, -4.4), (3.6, 0.4, -4.4), (3.6, 0.15, -4.4), (3.6, 0.15, 4.2), (-1.0, 0.15, 4.2), (-1.0, 0.4, 4.2)], EL, radius=0.07, spacing=0.8)
route('fume gas through the fan', 'off_gas', [(32.0, 3.0, -9.0), (32.0, 3.0, 0.3), (32.0, 3.0, 1.0), (31.13, 4.6, 1.0), (31.13, 14.0, 1.0)], AIR, radius=0.3, spacing=1.2)

KEY = [[EL, 'Electric power (three phases drawn as one line)'], [REACT, 'Reactive power supplied by the SVC and the filters'], [AIR, 'Fume gas pulled by the ID fan']]
GRID = ['gcola', 'gcolb', 'gbeam', 'line', 'ctvt', 'ctvtp', 'ctvtt', 'meter', 'hvbus', 'hvbus2'] + [f'{a}{k}{b}' for k in (1, 2) for a, b in (('ds', ''), ('cb', ''), ('hvlink', ''), ('mtx', ''), ('hvdrop', ''), ('inc', ''))]
TOPICS = [
    {'id': 'grid', 'name': 'Grid connection and main transformers',
     'note': 'Power comes from the grid at high voltage. The utility meters it at the point of common coupling (PCC), where its power-quality limits apply. Breakers and disconnectors protect and isolate each bay, and two main transformers step the voltage down to the plant’s 33 kV bus. Industry examples collected for this course: incoming lines of 115–345 kV in North America (132 kV at InfraBuild Sydney); main transformers of 80–150 MVA each; Nucor Steel Indiana has two 345 kV feeds and six transformers to 34.5 kV, with one bus kept for the EAF and ladle furnace. The bill is read here. Besides energy (kWh), many tariffs charge for peak demand (kW) and some for reactive demand (kVAR) (Energy Management Handbook (2018), utility rates chapter, p. 622).',
     'parts': GRID + ['hvspan1', 'hvspan2'], 'see': ['room', 'mvsg'], 'flows': ['grid power, bay 1', 'grid power, bay 2'],
     'explode': {'mtx1': [0, 0, -1.4], 'mtx2': [0, 0, 1.4], 'meter': [0, 0, 1.2]}, 'key': KEY[:1]},
    {'id': 'bus', 'name': '33 kV switchboard and feeders',
     'note': 'The switchboard has two bus sections, each fed by one main transformer, with a bus coupler between them. Each panel is a breaker for one feeder: the EAF, the ladle furnace, the SVC and filters, the big drives, the LV transformers and the rest of the plant. In industry examples the medium voltage is usually 33–34.5 kV, sometimes 26.4, 20 or 13.8 kV, and the EAF and ladle furnace often have their own bus section so their flicker stays off the other loads. Each feeder is a natural place for a sub-meter: this is how a plant splits its electricity bill by area (see the site model, meters M1–M4).',
     'parts': ['room', 'mvsg', 'inc1', 'inc2', 'feaf', 'flf', 'fsvc', 'ffilt', 'mfan', 'mpump', 'mcomp', 'lvcab', 'vfd1', 'vfd2', 'vfd3', 'lvtx', 'lvsg', 'apfc', 'lvcab2'],
     'see': ['mtx1', 'mtx2', 'ftx', 'lftx'], 'flows': ['EAF feeder (only while the arcs burn)', 'ladle furnace feeder', 'LV network'] + [f'drive power: {k}' for k in ('fan', 'pump', 'comp')],
     'explode': {'mvsg': [0, 0, 1.6], 'lvsg': [0, 0, 1.2], 'apfc': [0, 0, 1.2]}, 'key': KEY[:1]},
    {'id': 'pq', 'name': 'EAF power quality: SVC and harmonic filters',
     'note': 'The arc is an unsteady load. It makes the voltage flicker, it draws large and changing reactive power, and it creates harmonics. A static var compensator (SVC) answers within each half cycle: thyristors switch the reactors (TCR) so that, together with the fixed filter capacitors, the reactive power the grid sees stays steady. The filter branches are tuned to the main harmonics (here 2nd, 3rd and 4th/5th) and also supply reactive power. A STATCOM does the same job faster, with power electronics instead of switched reactors. Industry examples: SVC ratings of 50–150+ MVAr; Standard Steel: 80 MVAr TCR with 80 MVAr of filters; Metalfer (Serbia): a −49 to +121 MVAr STATCOM replaced an SVC. Why it matters for energy: a better power factor means less current for the same work. Handbook example: a 1.5 kW load at power factor 0.625 draws 2.4 kVA; cancelling 90% of its kVAR raises the power factor to 0.99 and the load falls to 1.52 kVA, so 1.52 / 2.4 = 0.63, which is 37% less current. Lower current means lower losses in cables and transformers, more spare capacity, a steadier voltage and fewer penalty charges (Energy Management Handbook (2018) §11.6, pp. 307–308, and App. IV, p. 870). Plain capacitors are only for steady loads: harmonics can make them fail within a few years, so arc furnaces and drives need tuned filters (same handbook, p. 309, IEEE 519).',
     'parts': ['svcfence', 'tcr1', 'tcr2', 'tcr3', 'valve', 'fsvc', 'ffilt', 'srx', 'ftx', 'tofurn', 'feaf', 'feaf2', 'apfc', 'eafon'] + [f'tcr{k}i{j}' for k in (1, 2, 3) for j in range(3)] + [f'srxi{j}' for j in range(3)]
              + [f'cap{k}{t}' for k in (1, 2, 3) for t in (0, 1)] + [f'rack{k}' for k in (1, 2, 3)] + [f'frx{k}' for k in (1, 2, 3)] + [f'frx{k}i{j}' for k in (1, 2, 3) for j in range(3)],
     'see': ['mvsg', 'room', 'lftx'], 'flows': ['EAF feeder (only while the arcs burn)', 'reactive power from the SVC (follows the arc)', 'reactive power from the filters (always)'],
     'explode': {'valve': [0, 0, 1.4]}, 'key': KEY[:2]},
    {'id': 'vfd', 'name': 'Variable-speed drives on big motors',
     'note': 'The biggest motors in a melt shop drive the fume extraction fans, then the cooling-water pumps and the compressors. Old practice runs the fan at full speed and closes a damper to cut the flow; the motor still works against the damper. A variable-speed drive (VFD) slows the motor instead. Fans and pumps follow the affinity laws: flow ∝ speed, pressure ∝ speed², power ∝ speed³ (Energy Management Handbook (2018) §11.16, p. 315). Worked example (teaching scenario: a 2,000 kW fan run at 80% flow): by the cube law the power is 2,000 × 0.8³ = 2,000 × 0.512 = 1,024 kW. The handbook advises a safer square law for estimates, 2,000 × 0.8² = 1,280 kW, then a risk margin of at least 10%, and no savings below 40% speed (same handbook, pp. 319–320). Even the safe estimate is 2,000 − 1,280 = 720 kW less than full speed. A drive adds harmonics of its own, so check them against IEEE 519 (p. 309). Industry reports for fume fans converted from damper to drive control: 20–40% savings.',
     'parts': ['idfan', 'fanmotor', 'fanduct', 'damper', 'stack', 'cwpump', 'cwmotor', 'comp', 'vfd1', 'vfd2', 'vfd3', 'mfan', 'mfan2', 'mpump', 'mpump2', 'mcomp', 'mcomp2'],
     'see': ['room', 'mvsg'], 'flows': ['fume gas through the fan'] + [f'drive power: {k}' for k in ('fan', 'pump', 'comp')],
     'explode': {'fanmotor': [0, 0, 1.4], 'damper': [0, 1.2, 0], 'cwmotor': [1.6, 0, 0]}, 'key': [KEY[0], KEY[2]]},
]

save('plant-substation.json', {
    'title': 'Plant electrical system: grid, 33 kV switchboard, SVC and variable-speed drives',
    'source': 'Typical configuration for an EAF steel plant, drawn as a single line (three phases as one). Ranges and examples from public industry sources collected for the course (Nucor Steel Indiana; InfraBuild Sydney; Merus Power and GE Vernova STATCOM projects; Standard Steel SVC; Tata Steel fume-fan drives; EPRI study on baghouse fan drives). Power factor, capacitors, harmonics and affinity laws: Energy Management Handbook (2018) ch. 11 and App. IV. Not Plant Q; ratings are illustrative.',
    'units': 'm',
    'notes': 'Three-phase equipment is drawn as one conductor (a single-line view). The cycle is 40 s, like the EAF models: arcs on 3–31 s. The EAF feeder and the SVC carry current only while the arcs burn; the filters supply reactive power all the time.',
    'exNote': 'Plant electrical system: grid connection, 33 kV switchboard, EAF and ladle furnace feeders, SVC with harmonic filters, and variable-speed drives. Use “Show only” for each topic.',
    'key': KEY,
    'cycle': [['0–3 s', 'arcs off: the EAF feeder and the SVC are idle'], ['3–31 s', 'arcs on: EAF feeder loaded; the SVC follows the arc'], ['31–40 s', 'arcs off (tapping)']]},
    TOPICS, cycle=40)
