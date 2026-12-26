"""Generator for examples/compressed-air.json — a compressed air system with leaks (supply side, header, users).
Edit here, not in the JSON. Run: python3 tools/gen_air.py

Layout (metres, +y up): compressor house on -x (x -13 to -2), overhead header at y 4.5 along +x to x 22, four drops to users.
Cycle 24 s: production 0-14 s (users take air), no production 14-24 s (users stop; the leaks and the timer drain still blow:
this is the after-hours leak test of the Energy Management Handbook §22.6.3).
"""
from gen_common import prop, part, pipe, box, mark, route, keys, save

HY = 4.5            # header height
AIR, USE, LEAK, COND = '#9ed8ff', '#5fb3ff', '#ff4d4d', '#7fd3c8'
PROD = [[0, 1], [13.5, 1], [14, 0], [23.5, 0], [24, 1]]

# ---------- compressor house (supply side) ----------
box('slab', 'Compressor house floor', '', [12, 0.2, 9], (-7.5, -0.1, 0), 'concrete', [0, 0, 0])
part('house', 'box', 'Compressor house (walls drawn see-through)', '', [12, 6, 9], (-7.5, 3, 0), {'plain': True}, None, [0, 0, 0], color='#9aa7b4', opacity=0.12)
for k, z in enumerate((-2.2, 1.6)):
    n = k + 1
    part(f'comp{n}', 'screw_compressor', f'Rotary screw compressor {n} (enclosed package, load/unload control)', '1' if k == 0 else '', [2.6, 2.0, 1.8], (-11.0, 1.0, z), {'kw': 55}, None, [0, 0, -1.6 if k == 0 else 1.6])
    part(f'cfan{n}', 'fan', f'Package cooling fan {n}', '', [1.0], (-11.4, 2.05, z), {'axis': 'y', 'blades': 5}, None, [0, 0.6, -1.6 if k == 0 else 1.6])
    pipe(f'cdis{n}', 'Compressor discharge (after the built-in aftercooler)' if k == 0 else '', '', 0.16, [(-9.7, 1.6, z), (-8.8, 1.6, z), (-8.8, 2.6, z), (-8.8, 2.6, -0.6), (-8.04, 2.6, -0.6)], 'carbon_steel', [0, 0, -0.8 if k == 0 else 0.8])
RXO = [(-6.158, 2.8, -0.6), (-5.6, 2.8, -0.6), (-5.6, 2.8, 0.9), (-6.6, 2.8, 0.9), (-6.6, 1.26, 0.9), (-5.86, 1.26, 0.9)]          # receiver -> dryer inlet
DRO = [(-5.86, 1.11, 0.66), (-6.2, 1.11, 0.66), (-6.2, 1.11, 0.25), (-3.0, 1.11, 0.25), (-3.0, 1.11, 0.9), (-3.0, HY, 0.9), (-2.5, HY, 0)]   # dryer outlet -> filter -> header
part('wetrx', 'tank', 'Wet air receiver (storage, first water drop-out)', '3', [1.5, 2.4], (-7.1, 2.15, -0.6), {'kind': 'receiver', 'legs': 0.95, 'cutaway': 'half', 'level': 0.06, 'nozzles': [{'name': 'air_in', 'y': 0.375, 'angle': 180, 'd': 0.16}, {'name': 'air_out', 'y': 0.5417, 'angle': 0, 'd': 0.16}]}, 'painted_grey', [0, 0, -1.2])
part('drain', 'valve', 'Timer drain valve (opens every few minutes, loses air each time)', 'L4', [0.025], (-7.1, 0.3, -0.6), {'kind': 'ball', 'operator': 'motor', 'open': 0}, None, [0, -0.4, -1.2])
pipe('rxout', 'Receiver outlet', '', 0.16, RXO, 'carbon_steel', [0, 0, 0])
part('dryer', 'air_dryer', 'Refrigerated air dryer (cools the air to about 3 °C; the water drops out)', '4', [1.5], (-4.7, 0, 0.9), {'kind': 'refrigerated'}, None, [0, 0, 1.2])
part('filter', 'revolve', 'Line filter', '5', [], (-3.0, 2.2, 0.9), {'axis': 'y', 'stations': [[0, 0.05, 0], [0.03, 0.11, 0], [0.12, 0.15, 0], [0.5, 0.155, 0], [0.51, 0.21, 0], [0.56, 0.21, 0], [0.57, 0.17, 0], [0.68, 0.16, 0], [0.74, 0.09, 0]]}, 'stainless', [0, 0, 1.2])
pipe('dryout', 'Dry air to the header', '', 0.16, DRO, 'carbon_steel', [0, 0, 0])
part('pg1', 'sensor', 'Pressure gauge at the compressors (discharge pressure)', 'P1', [0.5, 0.06], (-3.0, HY + 0.25, 0.9), {'axis': 'y'}, None, [0, 0.4, 0])
box('seq', 'Central sequencer (stages the compressors on one pressure signal)', '6', [0.6, 1.0, 0.3], (-9.0, 1.4, 4.2), 'painted_grey', [0, 0, 0.8])

# ---------- distribution header ----------
pipe('header', 'Main header (overhead ring main, drawn straight)', '7', 0.2, [(-2.5, HY, 0), (22.5, HY, 0)], 'painted_blue', [0, 0.8, 0])
for k, x in enumerate((0, 6, 12, 18)):
    part(f'support{k+1}', 'revolve', 'Pipe rack column' if k == 0 else '', '', [], (x + 1.5, 0, -0.5), {'axis': 'y', 'stations': [[0, 0.12, 0], [HY + 0.3, 0.12, 0]]}, 'painted_grey', [0, 0, 0])
part('pg2', 'sensor', 'Pressure gauge at the far end (end-use pressure)', 'P2', [0.5, 0.06], (22.5, HY + 0.25, 0), {'axis': 'y'}, None, [0, 0.4, 0])

# drops: tee off the TOP of the header (keeps water out of the users), down to each user
DROPS = [(2.0, 'Bag filter pulse-jet cleaning (EAF fume plant)'), (8.0, 'Pneumatic valve actuators (DRI plant)'), (14.0, 'Workshop tools (hose reel)'), (20.0, 'Open blow-off tube (cleaning)')]
for k, (x, lab) in enumerate(DROPS):
    n = k + 1
    pipe(f'drop{n}', 'Drop to the user (from the top of the header)' if k == 0 else '', '', 0.1, [(x, HY + 0.1, 0), (x, HY + 0.45, 0), (x, HY + 0.45, 1.2), (x, 1.6, 1.2)], 'carbon_steel', [0, 0, 0.6])
    part(f'frl{n}', 'array', 'Filter-regulator-lubricator (FRL) set' if k == 0 else f'FRL set ({n})', '8' if k == 0 else '', [], (x - 0.13, 1.35, 1.2),
         {'of': {'type': 'revolve', 'params': {'axis': 'y', 'stations': [[-0.25, 0.02, 0], [-0.23, 0.05, 0], [-0.02, 0.055, 0], [-0.01, 0.068, 0], [0.1, 0.068, 0], [0.11, 0.04, 0], [0.22, 0.04, 0], [0.24, 0.02, 0]]}}, 'count': 3, 'step': [0.13, 0, 0]}, 'painted_grey', [0, 0, 0.6])
# users
part('bagfilter', 'baghouse', DROPS[0][1], '9', [2.4, 3.4, 1.6], (2.0, 0, 3.2), {}, None, [0, 0, 1.4])
PULSE = [(2.0, 1.1, 1.2), (2.0, 0.8, 1.2), (0.45, 0.8, 1.2), (0.45, 3.03, 1.2), (0.45, 3.03, 2.064), (0.776, 3.03, 2.064)]
pipe('u1line', '', '', 0.08, PULSE, 'carbon_steel', [0, 0, 1.0])
part('valvebody', 'valve', DROPS[1][1] + ': process valve with a pneumatic actuator', '10', [0.15], (8.0, 0.62, 2.6), {'kind': 'butterfly', 'operator': 'actuator'}, None, [0, 0, 1.4])
pipe('u2line', '', '', 0.06, [(8.0, 1.1, 1.2), (8.0, 1.0, 2.0), (8.0, 1.1, 2.6)], 'carbon_steel', [0, 0, 1.0], flanges=False)
pipe('hose', DROPS[2][1] + ': rubber hose', '11', 0.06, [(14.0, 1.1, 1.2), (14.0, 0.5, 1.6), (14.8, 0.3, 2.6), (15.6, 0.9, 3.2)], 'rubber', [0, 0, 1.2], flanges=False, bend=0.4)
prop('tool', 'impact_wrench', (15.65, 0.995, 3.22), 200, 'Impact wrench')
prop('bench', 'steel_table', (15.8, 0, 3.6), 0, 'Workbench')
pipe('blowtube', DROPS[3][1] + ': open copper tube blowing all the time', '12', 0.03, [(20.0, 1.1, 1.2), (20.0, 1.0, 1.9), (20.0, 0.8, 2.6)], 'copper', [0, 0, 1.2], flanges=False)

# ---------- real objects around the machines ----------
prop('o_ear', 'sign_hearing', (-5.4, 1.7, 4.5)); prop('o_ppe', 'sign_ppe', (-4.9, 1.7, 4.5))
prop('o_ext', 'fire_extinguisher', (-2.6, 0, 4.0))
prop('o_vise', 'bench_vise', (15.15, 0.995, 3.7)); prop('o_box', 'toolbox', (16.35, 0.995, 3.7)); prop('o_cart', 'tool_cart', (13.2, 0, 4.0), 15); prop('o_chest', 'tool_chest', (17.6, 0, 3.2), -20)
prop('o_leak', 'leak_detector', (15.95, 0.995, 3.4), 60, 'Leak detector'); prop('o_lad', 'step_ladder', (4.6, 0, -2.6), 0, 'Step ladder for the header'); prop('o_spill', 'spill_kit', (-2.6, 0, 3.2))
# hall around it (switch "Hall"): four pieces, 40 x 10 m
prop('hall1', 'hall_corner', (-10, -0.02, 0), 90); prop('hall2', 'hall_wall', (0, -0.02, 0)); prop('hall3', 'hall_wall', (10, -0.02, 0)); prop('hall4', 'hall_corner', (20, -0.02, 0))
prop('o_cone1', 'traffic_cone', (19.3, 0, 4.6)); prop('o_cone2', 'traffic_cone', (20.8, 0, 4.6))
prop('o_small', 'air_compressor', (22.6, 0, 3.4), 0, 'Small workshop compressor (stand-by)')

# ---------- leaks ----------
LEAKS = [('L1', 'Leak L1: flange gasket on the header', (4.4, HY, 0), [(4.4, HY - 0.12, 0.05), (4.5, HY - 0.6, 0.3), (4.7, HY - 1.4, 0.6)]),
         ('L2', 'Leak L2: worn FRL bowl seal', (8.0, 1.35, 1.2), [(8.15, 1.3, 1.25), (8.6, 1.1, 1.5), (9.2, 0.8, 1.8)]),
         ('L3', 'Leak L3: quick-disconnect coupling on the hose', (14.0, 1.1, 1.25), [(14.05, 1.05, 1.3), (14.4, 0.95, 1.7), (14.9, 0.8, 2.1)])]
for ref, lab, pos, pts in LEAKS:
    part(f'leak{ref}', 'revolve', lab, ref, [], pos, {'axis': 'x', 'stations': [[-0.1, 0.16, 0.12], [0.1, 0.16, 0.12]]}, None, [0, 0, 0], color='#e2332b')

# ---------- markers ----------
mark('prod', 'Production running (marker)', (6, 0.2, 1), PROD)
mark('drainopen', 'Drain open (marker)', (-7.1, 0.2, -0.6), [[0, 0], [2.0, 0], [2.2, 1], [3.0, 1], [3.2, 0], [10.0, 0], [10.2, 1], [11.0, 1], [11.2, 0], [18.0, 0], [18.2, 1], [19.0, 1], [19.2, 0]])

# ---------- flows ----------
for k, z in enumerate((-2.2, 1.6)):
    route(f'air from compressor {k+1}', 'air', [(-11.5, 1.6, z), (-9.7, 1.6, z), (-8.8, 1.6, z), (-8.8, 2.6, z), (-8.8, 2.6, -0.6), (-8.04, 2.6, -0.6), (-7.1, 2.6, -0.6)], AIR, radius=0.09, spacing=0.45)
route('air through the receiver, dryer and filter', 'air', [(-7.1, 2.6, -0.6)] + RXO + [(-4.7, 1.2, 0.9)] + DRO, AIR, radius=0.09, spacing=0.45)
route('air along the header', 'air', [(-2.5, HY, 0), (22.5, HY, 0)], AIR, radius=0.1, spacing=0.5)
for k, (x, lab) in enumerate(DROPS):
    route(f'air to user {k+1}', 'air', [(x, HY + 0.1, 0), (x, HY + 0.45, 0), (x, HY + 0.45, 1.2), (x, 1.1, 1.2)], USE, follow='prod' if k < 3 else None, radius=0.07, spacing=0.35)
W_last = route('blow-off tube (blows all the time)', 'air', [(20.0, 1.1, 1.2), (20.0, 1.0, 1.9), (20.0, 0.8, 2.6), (20.0, 0.5, 3.6), (20.0, 0.3, 4.4)], USE, radius=0.07, spacing=0.3)
route('pulse-jet air', 'air', PULSE + [(3.2, 3.03, 2.064)], USE, follow='prod', radius=0.07, spacing=0.35)
route('air to the valve actuator', 'air', [(8.0, 1.1, 1.2), (8.0, 1.0, 2.0), (8.0, 1.1, 2.6)], USE, follow='prod', radius=0.06, spacing=0.3)
route('air to the tool', 'air', [(14.0, 1.1, 1.2), (14.0, 0.5, 1.6), (14.8, 0.3, 2.6), (15.6, 0.9, 3.2)], USE, follow='prod', radius=0.06, spacing=0.3)
for ref, lab, pos, pts in LEAKS:
    route(f'leak {ref}', 'air', pts, LEAK, radius=0.07, spacing=0.12, speed=2)
route('timer drain blowing air with the water', 'air', [(-7.1, 0.25, -0.6), (-7.1, 0.05, -0.6), (-6.4, 0.05, -0.2), (-5.6, 0.08, 0.4)], LEAK, follow='drainopen', radius=0.08, spacing=0.12, speed=2)

KEY = [[AIR, 'Compressed air made in the compressor house'], [USE, 'Air used by the plant (pulse-jet cleaning, valves, tools) — stops when production stops'],
       [LEAK, 'Air lost: leaks L1–L3 and the timer drain L4 — they never stop'], ['#e2332b', 'Red rings mark the leak points']]

TOPICS = [
    {'id': 'leaks', 'name': 'Leaks and the no-production test',
     'note': 'Plants without a leak programme commonly lose about 20% of their compressed air output to leaks (Energy Management Handbook §22.6.3 and §22.9.1). Watch the cycle: from 14 s production stops and the users take no air, but the leaks and the timer drain keep blowing, so the compressors keep running. The output in such a quiet period is the leak rate. In the handbook example, 700 scfm of leaks at 0.19 kW/scfm, 8,760 h/year and $0.12/kWh cost about $139,810 per year. Find leaks by ear or, better, with an ultrasonic detector; tag them and repair them. Replace timer drains with no-loss drains.',
     'parts': ['header', 'drop1', 'drop2', 'drop3', 'frl1', 'frl2', 'frl3', 'hose', 'leakL1', 'leakL2', 'leakL3', 'drain', 'wetrx', 'comp1', 'comp2', 'prod', 'drainopen'],
     'see': ['header', 'wetrx', 'comp1', 'comp2'],
     'flows': ['leak L1', 'leak L2', 'leak L3', 'timer drain blowing air with the water', 'air along the header'],
     'explode': {'leakL1': [0, 1.2, 0], 'leakL2': [0, 0, 1.2], 'leakL3': [0, 0, 1.2], 'drain': [0, -0.8, 0]},
     'key': [[LEAK, 'Air lost through leaks and the timer drain (never stops)'], [AIR, 'Air the compressors must still make to feed the leaks']]},
    {'id': 'supply', 'name': 'Supply side: compressors, receiver, dryer',
     'note': 'Industrial compressors at full load use about 0.17–0.24 kW per scfm at 100 psig; at part load the kW per scfm gets worse (Energy Management Handbook §22.6.1). Load/unload control with enough storage, and a central sequencer that runs the compressors as one system, keep the machines near full load. Set the discharge pressure only as high as the users need: if the compressors are more than 10 psi above the end-use pressure, look for savings. A rule of thumb from the handbook: storage of less than about 3 US gallons per scfm of compressor capacity is a saving opportunity.',
     'parts': ['comp1', 'comp2', 'cfan1', 'cfan2', 'cdis1', 'cdis2', 'wetrx', 'drain', 'rxout', 'dryer', 'filter', 'dryout', 'pg1', 'seq'],
     'flows': ['air from compressor 1', 'air from compressor 2', 'air through the receiver, dryer and filter'],
     'explode': {'comp1': [0, 0, -1.6], 'comp2': [0, 0, 1.6], 'cfan1': [0, 1.0, -1.6], 'cfan2': [0, 1.0, 1.6], 'wetrx': [0, 0, -1.4], 'dryer': [0, 0, 1.4], 'filter': [0, 0, 1.4], 'seq': [0, 0, 1.0]},
     'key': [[AIR, 'Compressed air: compressors → receiver → dryer → filter → header']]},
    {'id': 'demand', 'name': 'Demand side: users and wasteful uses',
     'note': 'Reduce the demand first: every scfm not used saves compressor power, and a smaller demand may need fewer compressors. Open tubes waste air; a 1/8-inch open tube at 100 psig uses about 26 scfm, and an air-saver nozzle on it about 9 scfm (Energy Management Handbook §22.9.2). Shut air off automatically (solenoid valves) when a line stops. Each drop leaves from the top of the header so water in the main does not run into the tools.',
     'parts': ['header', 'drop1', 'drop2', 'drop3', 'drop4', 'frl1', 'frl2', 'frl3', 'frl4', 'bagfilter', 'u1line', 'valvebody', 'u2line', 'hose', 'tool', 'bench', 'blowtube', 'pg2', 'prod'],
     'see': ['header'],
     'flows': ['air to user 1', 'air to user 2', 'air to user 3', 'air to user 4', 'blow-off tube (blows all the time)', 'pulse-jet air', 'air to the valve actuator', 'air to the tool'],
     'explode': {'bagfilter': [0, 0, 1.6], 'valvebody': [0, 0, 1.6], 'tool': [0, 0, 1.4], 'bench': [0, 0, 1.4], 'hose': [0, 0, 1.2], 'blowtube': [0, 0, 1.2]},
     'key': [[USE, 'Air used by the plant (stops at 14 s, when production stops) — except the open blow-off tube, which never stops']]},
]

save('compressed-air.json', {
    'title': 'Compressed air system with leaks',
    'source': 'Generic plant compressed air system, not Plant Q. Figures and practice from the Energy Management Handbook (Fairmont Press, 2018), ch. 22 Compressed Air Systems (§22.6 operating characteristics and leaks, §22.8 assessment, §22.9 demand-side savings).',
    'units': 'm',
    'notes': 'The cycle is 24 s: production 0–14 s, then a no-production period when only the leaks and the drain take air. Sizes are illustrative. Leak rings are drawn large so they can be seen; real leaks are often too small to see and are found by sound or with an ultrasonic detector. Figures in the notes are the handbook’s US units (scfm, psig) and its own example, not Plant Q data.',
    'exNote': 'Compressed air: two screw compressors, a receiver, a dryer and a header feeding four users. Red rings and red dots are leaks: they keep blowing when production stops at 14 s, which is how a plant measures its leak rate. Use “Show only” for the leaks, the supply side or the demand side.',
    'tour': [
        {'part': 'comp2', 'say': 'This is a screw compressor. It takes in room air and presses it to a high pressure. Two machines feed the system.'},
        {'part': 'wetrx', 'say': 'The receiver stores the air. Here the air slows down and the first water falls to the bottom.'},
        {'part': 'dryer', 'say': 'The dryer cools the air to about 3 °C, so the remaining water drops out. Dry air protects the tools.'},
        {'part': 'leakL2', 'act': 'find_leak', 'say': 'Listen here: this seal leaks. When production stops, the leak still blows, and we still pay for that air.'},
        {'part': 'leakL3', 'act': 'find_leak', 'say': 'Another leak, at the hose coupling. Mark it, repair it, then measure again.'}],
    'key': KEY,
    'cycle': [['0–14 s', 'production: users take air, leaks blow'], ['14–24 s', 'no production: users stop, the leaks and the timer drain still take air'], ['2, 10, 18 s', 'timer drain opens and blows air with the water']]},
    TOPICS, cycle=24)
