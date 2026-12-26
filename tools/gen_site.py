"""Generator for examples/plant-q-site.json — Plant Q site overview with energy meters (teaching layout, not the real plot plan).
Edit here, not in the JSON. Run: python3 tools/gen_site.py

Layout (metres, +y up, site compressed): substation and gas station on -x, DR plant left of centre, melt shop (EAF, LF, caster) in
the middle, billet yard on +x, oxygen plant behind (-z), compressed air and cooling water in front (+z), control room with the
energy management system (EnMS) on -x. Energy and material flows run all the time; meter data pulses to the EnMS.
"""
from gen_common import prop, part, pipe, box, mark, route, keys, save, P3, conv

ELEC, GAS, OXY, DRI, STEEL, BILL, WATER, DATA = '#d7b4ff', '#d9b23a', '#cfefff', '#5a5d63', '#ff7410', '#b0b8c0', '#2f80ff', '#5ff0c8'
BLD = '#9aa7b4'

def building(id, label, ref, size, pos, explode=(0, 0, 0)):
    part(id, 'box', label, ref, list(size), pos, {'plain': True}, None, list(explode), color=BLD, opacity=0.16)

def meter(id, label, ref, pos):
    """a meter: a small cabinet with a bright face"""
    x, y, z = pos
    part(id, 'box', label.split(' ', 1)[1], ref, [2.2, 3.2, 1.4], (x, 1.6, z), {'plain': True}, None, [0, 3.0, 0], color='#ffe14d')

# ---------- ground ----------
box('ground', 'Site (teaching layout, not the real plot plan)', '', [130, 0.2, 90], (0, -0.1, 0), None, [0, 0, 0], color='#5f6a75')

# ---------- 1. incoming energy ----------
building('substation', 'Main substation (grid supply)', '1', [12, 6, 10], (-55, 3, -28))
for k in range(2):
    part(f'gridtx{k+1}', 'transformer', 'Main power transformers' if k == 0 else '', '', [4, 4.5, 3.5], (-58 + 6 * k, 2.25, -28), {'kva': 40000}, None, [0, 0, 0])
meter('M1', 'M1 Main electricity meter (utility revenue meter)', 'M1', (-48.5, 0.9, -24))
building('gasstation', 'Natural gas receiving station (pressure reduction)', '2', [10, 4, 8], (-55, 2, 26))
meter('G1', 'G1 Natural gas fiscal meter (whole site)', 'G1', (-48.5, 0.9, 23))

# ---------- 2. DR plant ----------
building('drplant', 'DR plant area', '3', [34, 1, 24], (-22, 0.5, -6))
part('drtower', 'revolve', 'DR shaft furnace tower', '4', [], (-26, 0, -6), {'axis': 'y', 'stations': [[0, 2.5, 0], [6, 2.5, 0], [6.5, 3.2, 0], [26, 3.2, 0], [28, 1.6, 0], [30, 1.6, 0]]}, 'painted_grey', [0, 2.0, 0])
box('reformer', 'Reformer (burns natural gas and top gas)', '5', [16, 8, 6], (-15, 4, -12), 'painted_red', [0, 1.0, -1.0])
part('drstack', 'revolve', 'Reformer stack', '', [], (-6, 0, -12), {'axis': 'y', 'stations': [[0, 1.2, 0], [24, 1.0, 0]]}, 'carbon_steel', [0, 1.0, -1.0])
meter('M4', 'M4 DR plant electricity sub-meter', 'M4', (-31, 0.9, 4))
meter('G2', 'G2 Natural gas to the DR plant', 'G2', (-12, 0.9, 6))
meter('D1', 'D1 DRI weigh scale (tonnes of DRI to the melt shop)', 'D1', (-6, 0.9, 1.8))

# ---------- 3. melt shop: EAF -> LF -> caster ----------
building('meltshop', 'Melt shop building (EAF, ladle furnace, caster)', '6', [44, 20, 18], (20, 10, 0), (0, 2.0, 0))
part('eaf', 'revolve', 'Electric arc furnace (EAF)', '7', [], (6, 1, 0), {'axis': 'y', 'stations': [[0, 2.6, 0], [1.0, 3.5, 0], [4.2, 3.5, 0], [5.0, 1.2, 0]]}, 'water_cooled', [0, 0, 0])
part('lf', 'revolve', 'Ladle furnace (LF): reheats and trims the steel', '8', [], (20, 1, 0), {'axis': 'y', 'stations': [[0, 1.8, 0], [3.8, 2.0, 0], [4.4, 1.4, 0]]}, 'carbon_steel', [0, 0, 0])
box('ccm', 'Continuous caster (billets)', '9', [12, 5, 6], (34, 2.5, 0), 'painted_grey', [0, 0, 0])
meter('M2', 'M2 EAF transformer sub-meter (the biggest load)', 'M2', (2, 0.9, -6.5))
meter('M3', 'M3 Ladle furnace sub-meter', 'M3', (17, 0.9, -6.5))
meter('O1', 'O1 Oxygen flow meter to the EAF', 'O1', (8.5, 0.9, -7.5))
meter('G3', 'G3 Natural gas to the melt shop (ladle preheaters, burners)', 'G3', (26, 0.9, 7.5))

# ---------- 4. product ----------
part('billets', 'array', 'Billet yard (product)', '10', [], (50, 0.4, -4), {'of': {'type': 'box', 'size': [12, 0.75, 0.75], 'params': {'plain': True}}, 'count': 8, 'step': [0, 0, 1.0]}, 'carbon_steel', [1.6, 0, 0])
meter('T1', 'T1 Billet weighing (tonnes of good product: the bottom line of every kWh/t)', 'T1', (43, 0.9, 6))

# ---------- 5. utilities ----------
building('asu', 'Oxygen plant (air separation unit)', '11', [14, 6, 10], (8, 3, -34))
box('coldbox', 'Cold box', '', [3, 18, 3], (12, 9, -34), 'painted_grey', [0, 0, 0])
building('airhouse', 'Compressed air house', '12', [10, 5, 8], (-6, 2.5, 34))
for k in range(2):
    part(f'aircomp{k+1}', 'screw_compressor', 'Air compressors' if k == 0 else '', '', [2.6, 2.0, 1.8], (-8.6, 1.0, 32.4 + 3.2 * k), {'kw': 90}, None, [0, 0, 0])
part('airrx', 'tank', 'Air receiver', '', [1.5, 2.4], (-5.2, 2.15, 34), {'kind': 'receiver', 'legs': 0.95}, 'painted_blue', [0, 0, 0])
part('airdry', 'air_dryer', 'Air dryer', '', [1.5], (-3.0, 0, 34), {'kind': 'refrigerated'}, None, [0, 0, 0])
for k, x in enumerate((24, 33)):
    part(f'ctower{k+1}', 'cooling_tower', 'Cooling towers (EAF and caster cooling water)' if k == 0 else '', '13' if k == 0 else '', [7, 7, 8], (x, 0.25, 34), {}, None, [0, 0, 1.0])
building('pumphouse', 'Water treatment and pump house', '', [8, 4, 6], (12, 2, 34))
for k in range(3):
    part(f'wpump{k+1}', 'pump', 'Cooling-water pumps' if k == 0 else '', '', [], (10.2, 0.8, 32.2 + 1.8 * k), {'kind': 'end_suction', 'impeller': 0.6}, None, [0, 0, 0])
    part(f'wmot{k+1}', 'motor', '', '', [], (12.3, 0.8, 32.2 + 1.8 * k), {'kw': 75}, None, [0, 0, 0], rot=[0, 180, 0])
meter('M5', 'M5 Utilities electricity sub-meter (oxygen, air, water)', 'M5', (0, 0.9, 24))
meter('W1', 'W1 Make-up water meter', 'W1', (16.5, 0.9, 29))

# ---------- 6. energy management system ----------
building('control', 'Control room: energy management system (EnMS) and dashboards', '14', [10, 5, 8], (-42, 2.5, 0))
# real objects at true size: they show how big the plant is
prop('o_fork1', 'forklift', (48.5, 0, 12.5), -60); prop('o_stk', 'stacker', (44.0, 0, 13.2), 120); prop('o_bars', 'steel_bars', (53.5, 0, 13.5), 0); prop('o_fork2', 'forklift', (-9, 0, 27.5), 60); prop('o_skip', 'scrap_hopper', (2.2, 0, 13.5), 20); prop('o_skip2', 'scrap_hopper', (5.2, 0, 13.8), 10)
prop('o_ibc1', 'ibc_tank', (18.0, 0, 34.5)); prop('o_ibc2', 'ibc_tank', (19.4, 0, 34.5)); prop('o_shower', 'emergency_shower', (17.0, 0, 32.4))
prop('o_flam', 'sign_flammable', (-52.5, 1.7, 30.0)); prop('o_nosm', 'sign_no_smoking', (-52.0, 1.7, 30.0)); prop('o_hv', 'sign_high_voltage', (-51.0, 1.7, -23.0)); prop('o_ear', 'sign_hearing', (-3.0, 1.7, 38.0))
for k in range(3): prop(f'o_rail{k}', 'guard_rail', (46.0 + 2.9 * k, 0, 9.6))
box('server', 'EnMS server and historian', '15', [0.8, 2.0, 1.0], (-44.6, 1.0, -2.6), 'painted_black', [0, 0, 0])
for k, x in enumerate((-43.4, -41.0)):
    prop(f'o_desk{k}', 'steel_table', (x, 0, 0), 180); prop(f'o_chair{k}', 'office_chair', (x, 0, -1.0))
    for q, dx in enumerate((-0.32, 0.32)): prop(f'o_mon{k}{q}', 'monitor', (x + dx, 0.995, 0.25), 180)
    prop(f'o_kb{k}', 'keyboard', (x, 0.995, -0.2), 180)
prop('o_wall', 'wall_screen', (-42, 2.6, 3.9), 180, 'Large screen with the energy dashboard')

# ---------- overhead lines and pipe racks (drawn as simple pipes) ----------
pipe('hvline', 'Power cables to the plant (on a cable rack)', '', 0.35, [(-50, 6, -24), (-34, 6, -24), (-34, 6, -16), (6, 6, -16), (6, 6, -10)], 'painted_grey', [0, 0, 0], flanges=False, color='#8a5cd6')
pipe('gasmain', 'Natural gas main (on a pipe rack)', '', 0.5, [(-50, 4, 22), (-12, 4, 22), (-12, 4, 6), (-12, 4, -8)], 'painted_green', [0, 0, 0], color=GAS)
pipe('gasms', '', '', 0.35, [(-12, 4, 22), (26, 4, 22), (26, 4, 9)], 'painted_green', [0, 0, 0], color=GAS)
pipe('o2line', 'Oxygen pipeline', '', 0.35, [(8, 5, -29), (8, 5, -10)], 'stainless', [0, 0, 0], color='#9fd6ff')
part('driconv', 'conveyor', 'DRI conveyor to the melt shop', '16', [16, 1.2, 6.3], (-4, 6.3, -2), {'load': 'bulk', 'color': '#45484d', 'legSpacing': 4, 'kw': 22}, None, [0, 0, 0])

# ---------- flows ----------
route('electricity to the EAF', 'electric_current', [(-55, 5, -28), (-50, 6, -24), (-34, 6, -24), (-34, 6, -16), (6, 6, -16), (6, 6, -10), (6, 5, -2)], ELEC, radius=0.6, spacing=3.0)
route('electricity to the DR plant', 'electric_current', [(-34, 6, -16), (-34, 6, -6), (-29, 6, -6)], ELEC, radius=0.55, spacing=3.0)
route('electricity to the ladle furnace', 'electric_current', [(6, 6, -16), (20, 6, -16), (20, 5.5, -4)], ELEC, radius=0.55, spacing=3.0)
route('electricity to the utilities', 'electric_current', [(-34, 6, -16), (-44, 6, -16), (-44, 6, 30), (-11, 4, 34), (12, 4, 34)], ELEC, radius=0.55, spacing=3.0)
route('electricity to the oxygen plant', 'electric_current', [(6, 6, -16), (8, 6, -29)], ELEC, radius=0.55, spacing=3.0)
route('natural gas to the DR plant', 'fuel_gas', [(-55, 2, 26), (-50, 4, 22), (-12, 4, 22), (-12, 4, 6), (-12, 4, -8), (-15, 3, -10)], GAS, radius=0.6, spacing=3.0)
route('natural gas to the melt shop', 'fuel_gas', [(-12, 4, 22), (26, 4, 22), (26, 4, 9), (26, 2, 5)], GAS, radius=0.55, spacing=3.0)
route('oxygen to the EAF', 'air', [(8, 6, -34), (8, 5, -29), (8, 5, -10), (7, 4, -3)], OXY, radius=0.3, spacing=2.0)
route('DRI to the EAF', 'burden', [(-26, 3, -6), (-12, 6.6, -2), (4, 6.6, -2), (6, 5, 0)], DRI, radius=0.4, spacing=1.6)
route('liquid steel: EAF → ladle furnace → caster', 'molten_steel', [(6, 2.5, 3.5), (13, 2.5, 3.5), (20, 3, 2.2), (27, 3, 2.2), (31, 4.5, 0)], STEEL, radius=0.4, spacing=1.6)
route('billets to the yard', 'burden', [(40, 1.5, 0), (44, 1.0, -0.5), (50, 1.0, -0.5)], BILL, radius=0.35, spacing=1.4)
route('cooling water to the melt shop and back', 'cold_water', [(24, 1, 30), (24, 1, 14), (10, 1, 9), (6, 1, 4), (13, 1, 9), (33, 1, 14), (33, 1, 30)], WATER, '#e8893a', radius=0.3, spacing=2.0)
# meter data to the EnMS: every meter sends readings up to a data bus at y 16 and along it to the control room
MET = [('M1', (-48.5, 0.9, -24)), ('G1', (-48.5, 0.9, 23)), ('M4', (-31, 0.9, 4)), ('G2', (-12, 0.9, 6)), ('D1', (-6, 0.9, 1.8)), ('M2', (2, 0.9, -6.5)), ('O1', (8.5, 0.9, -7.5)),
       ('M3', (17, 0.9, -6.5)), ('G3', (26, 0.9, 7.5)), ('T1', (43, 0.9, 6)), ('M5', (0, 0.9, 24)), ('W1', (16.5, 0.9, 29))]
for ref, (x, y, z) in MET:
    route(f'data from {ref}', 'cold_water', [(x, 3.3, z), (x, 22, z), (-42, 22, z * 0.15), (-42, 5.0, 0)], DATA, radius=0.45, spacing=7.0, speed=2)

KEY = [[ELEC, 'Electricity: grid → main meter M1 → EAF, ladle furnace, DR plant, utilities'], [GAS, 'Natural gas: fiscal meter G1 → DR plant (G2) and melt shop (G3)'],
       [OXY, 'Oxygen from the air separation unit to the EAF (O1)'], [DRI, 'DRI from the DR plant to the EAF (weighed at D1)'],
       [STEEL, 'Liquid steel: EAF → ladle furnace → caster'], [BILL, 'Billets to the yard (weighed at T1)'], [WATER, 'Cooling water'],
       [DATA, 'Meter readings sent to the energy management system (EnMS)'], ['#ffe14d', 'Yellow cabinets: meters (M electricity, G gas, O oxygen, W water, D and T tonnes)']]

TOPICS = [
    {'id': 'meters', 'name': 'Meters and the energy management system',
     'note': 'You cannot manage what you do not measure. The main meters (M1 electricity, G1 gas) give the site total for the energy bill and the energy review; sub-meters split it by area (M2 EAF, M3 ladle furnace, M4 DR plant, M5 utilities; G2 and G3 for gas). Production scales (D1 DRI, T1 billets) give the tonnes, so each area gets an energy performance indicator such as kWh/t. An energy management system collects the readings to set normal use and to alarm abnormal use (Energy Management Handbook ch. 12). The same meter data feed ISO 50001 energy reviews and CBAM monitoring of embedded emissions. Check: the sub-meters should add up to the main meter (M2 + M3 + M4 + M5 + losses = M1).',
     'parts': ['M1', 'M2', 'M3', 'M4', 'M5', 'G1', 'G2', 'G3', 'O1', 'W1', 'D1', 'T1', 'control', 'server'],
     'see': ['control'],
     'flows': [f'data from {r}' for r, _ in MET],
     'explode': {},
     'key': [[DATA, 'Meter readings to the EnMS'], ['#ffe14d', 'Meters: M electricity, G natural gas, O oxygen, W water, D and T production tonnes']]},
    {'id': 'elec', 'name': 'Electricity',
     'note': 'In a gas DRI-EAF plant electricity goes mostly to the EAF (M2); the ladle furnace, the DR plant (compressors and fans) and the utilities (oxygen, compressed air, water pumps) take the rest. Compare each area’s share with its own production to find where kWh/t can fall.',
     'parts': ['substation', 'gridtx1', 'gridtx2', 'M1', 'M2', 'M3', 'M4', 'M5', 'hvline', 'eaf', 'lf', 'drtower', 'asu', 'airhouse', 'pumphouse', 'aircomp1', 'aircomp2', 'airrx', 'airdry', 'wpump1', 'wpump2', 'wpump3', 'wmot1', 'wmot2', 'wmot3'],
     'see': ['substation', 'asu', 'airhouse', 'pumphouse'],
     'flows': ['electricity to the EAF', 'electricity to the DR plant', 'electricity to the ladle furnace', 'electricity to the utilities', 'electricity to the oxygen plant'],
     'explode': {}, 'key': [KEY[0]]},
    {'id': 'gas', 'name': 'Natural gas, oxygen and materials',
     'note': 'Natural gas is the DR plant’s main energy and reducing agent (G2); the melt shop uses some for ladle preheaters and burners (G3). Oxygen (O1) goes to the EAF lances. DRI is weighed (D1) on its way to the EAF, and the billets (T1) are the product that every intensity figure is divided by.',
     'parts': ['gasstation', 'G1', 'G2', 'G3', 'O1', 'D1', 'T1', 'gasmain', 'gasms', 'o2line', 'driconv', 'drtower', 'reformer', 'eaf', 'lf', 'ccm', 'billets', 'asu', 'coldbox'],
     'see': ['gasstation', 'asu'],
     'flows': ['natural gas to the DR plant', 'natural gas to the melt shop', 'oxygen to the EAF', 'DRI to the EAF', 'liquid steel: EAF → ladle furnace → caster', 'billets to the yard'],
     'explode': {}, 'key': KEY[1:6]},
]

save('plant-q-site.json', {
    'title': 'Plant Q site overview with energy meters',
    'source': 'Teaching layout for the course plant "Plant Q" (a 220 kt/y gas DRI-EAF plant), not the real plot plan. Metering practice: Energy Management Handbook (2018) ch. 12 (monitoring key energy streams with meters and sub-meters); ISO 50001 energy review; CBAM implementing guidance (monitoring of embedded emissions).',
    'units': 'm',
    'notes': 'Distances are compressed and building sizes are illustrative. The meter list is a typical set for a DRI-EAF site.',
    'exNote': 'Plant Q site overview (teaching layout): where electricity, natural gas, oxygen, water and materials go, and where each one is metered. Cyan pulses carry meter readings to the energy management system. Use “Show only” for the meters, for electricity, or for gas, oxygen and materials.',
    'key': KEY},
    TOPICS)
