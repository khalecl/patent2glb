"""Generator for examples/eaf-heat-recovery.json — EAF off-gas heat recovery (evaporative cooling + waste heat boiler + steam
accumulator) and hot DRI charging from the DR plant.
Edit here, not in the JSON. Run: python3 tools/gen_whr.py

Layout (metres, +y up): EAF at the origin (simplified), off-gas line along +x at z = -1.25, steam drum above the boiler,
steam accumulator and users on +x/-z; DR plant (ghost) on -x, hot DRI conveyor up to a hot surge bin over the 5th roof hole.
Cycle 40 s: power on 3-31 s (off-gas, steam making, hot DRI feeding); power off 31-40 s (tapping and turnaround, not drawn).
The accumulator keeps sending steam to the users the whole time.
"""
import math
from gen_common import prop, part, pipe, box, mark, route, keys, save, P3, conv

CUT = 100
OZ = -1.25                    # off-gas line plane
ON = [[0, 0], [3, 0], [3.6, 1], [30.5, 1], [31, 0]]
HX, HZ = -1.45, 1.0           # 5th roof hole

# ---------- simplified EAF ----------
part('shell', 'revolve', 'EAF shell with water-cooled panels (simplified)', '1', [], (0, 0.8, 0), {'axis': 'y', 'cutaway': CUT, 'stations': [[0, 2.6, 2.3], [0.9, 3.3, 3.0], [1.0, 3.5, 3.2], [4.0, 3.5, 3.2]]}, 'water_cooled', [0, 0, 0])
part('bath', 'revolve', 'Molten steel bath', '', [], (0, 1.0, 0), {'axis': 'y', 'cutaway': CUT + 6, 'closed': True, 'profile': [[0, 0.6], [2.4, 0.98], [3.12, 1.6], [3.12, 2.1], [0, 2.1]]}, 'molten_steel', [0, -0.6, 0])
part('roof', 'revolve', 'Water-cooled roof', '2', [], (0, 4.8, 0), {'axis': 'y', 'cutaway': CUT, 'stations': [[0, 3.5, 3.3], [0.4, 3.4, 0.9], [0.8, 1.1, 0.95]]}, 'water_cooled', [0, 1.0, 0])
for i, a in enumerate((90, 210, 330)):
    x, _, z = P3(0.75, 0, a)
    part(f'elec{i+1}', 'revolve', 'Graphite electrodes' if i == 0 else '', '3' if i == 0 else '', [], (x, 3.3, z), {'axis': 'y', 'stations': [[0, 0.3, 0], [7.0, 0.3, 0]]}, 'graphite', [0, 2.0, 0])
    part(f'arc{i+1}', 'flame', 'Electric arc' if i == 0 else '', '', [0.7, 0.6], (x, 3.3, z), {'dir': '-y', 'fuel': 'arc', 'sparks': 4, 'explode': None, 'motion': keys(scale='xyz', keys=ON)})
pipe('elbow', 'Water-cooled elbow (4th hole)', '4', 1.1, [(1.95, 5.2, OZ), (1.95, 6.4, OZ), (3.6, 7.2, OZ)], 'water_cooled', [0.8, 0.8, 0], bend=0.9, ribs=0.16)

# ---------- 1. evaporative cooling section (radiant) ----------
pipe('ecs', 'Evaporative cooling duct (ECS): the duct walls are boiler tubes, water boils inside them', '5', 1.6, [(4.3, 7.2, OZ), (11.5, 7.2, OZ), (13.0, 7.2, OZ), (13.0, 13.0, OZ), (15.0, 15.0, OZ)], 'water_cooled', [2.0, 0, 0], bend=1.4, ribs=0.2)

# ---------- 2. waste heat boiler (convective) ----------
WX = 17.5
box('whb', 'Waste heat boiler (WHB): gas flows down past tube banks', '6', [4.0, 12.0, 3.4], (WX, 9.0, OZ), None, [3.0, 0, 0], color='#a7b4c2', opacity=0.28)
for k, y in enumerate((12.5, 9.5, 6.5)):
    part(f'bank{k+1}', 'finned_coil', 'Tube banks (evaporator, then economizer)' if k == 0 else '', '7' if k == 0 else '', [3.4, 2.0, 2.6], (WX, y, OZ), {'passes': 6, 'circuits': 3, 'tubeOD': 0.09, 'finOD': 0.16, 'finPitch': 0.2}, 'carbon_steel', [3.0, 0, 0])
pipe('whbin', '', '', 1.6, [(15.0, 15.0, OZ), (WX, 15.0, OZ)], 'water_cooled', [2.4, 0, 0], flanges=False)
pipe('whbout', 'Off-gas to the bag filter (about 200 °C)', '8', 1.4, [(WX, 3.0, OZ), (WX, 1.6, OZ), (WX + 4.0, 1.6, OZ), (24.6, 1.6, OZ), (24.6, 3.43, OZ), (26.87, 3.43, OZ)], 'carbon_steel', [3.8, 0, 0])
part('bagf', 'baghouse', 'Bag filter (pulse-jet)', '', [5, 7, 4], (30.0, 0, OZ), {'duct': 1.4}, None, [4.2, 0, 0])

# ---------- 3. steam drum, circulation, feedwater ----------
DY = 19.0
part('drum', 'boiler', 'Steam drum (water and steam separate here)', '9', [1.6, 6.0], (15.5, DY, OZ), {'axis': 'x', 'kind': 'drum'}, None, [0, 2.0, 0])
for k, (x0, y0) in enumerate(((10.0, 7.9), (13.0, 10.0), (WX - 0.8, 15.0), (WX + 0.8, 13.0))):
    pipe(f'riser{k+1}', 'Risers (steam-water mixture up to the drum)' if k == 0 else '', '10' if k == 0 else '', 0.22, [(x0, y0, OZ + 0.95), (x0, DY - 0.5, OZ + 0.95), (min(max(x0, 12.8), 18.2), DY - 0.5, OZ + 0.5)], 'carbon_steel', [0, 1.4, 0.6], flanges=False, color='#e8893a')
pipe('downcomer', 'Downcomer (water from the drum to the pumps)', '11', 0.3, [(13.42, DY - 0.96, OZ), (13.42, DY - 1.7, OZ), (11.0, DY - 1.7, OZ - 0.6), (11.0, 0.9, OZ - 0.6), (11.0, 0.9, 3.0)], 'carbon_steel', [0, 0, 1.2], color='#2f6fd6')
part('circp', 'pump', 'Forced circulation pump', '12', [], (11.0, 0.7, 3.6), {'kind': 'end_suction', 'impeller': 0.4}, None, [0, 0, 1.4])
pipe('circout', 'Pump to the boiler tubes (inlet headers)', '', 0.26, [(11.6, 1.2, 3.6), (12.4, 1.2, 3.6), (12.4, 1.2, OZ + 1.0), (12.4, 6.2, OZ + 1.0)], 'carbon_steel', [0, 0, 1.0], color='#2f6fd6')
part('fwtank', 'deaerator', 'Feedwater tank and deaerator (steam boils the oxygen out of the water)', '13', [1.8, 5.0], (21.0, 0, 5.0), {}, None, [0, 0, 1.4])
FWL = [(22.0, 0.81, 5.0), (22.0, 0.35, 5.0), (22.0, 0.35, 6.3), (16.0, 0.35, 6.3), (16.0, 0.35, OZ + 1.6), (16.0, DY + 1.4, OZ + 1.6), (15.62, DY + 1.4, OZ), (15.62, DY + 0.96, OZ)]
pipe('fwline', 'Feedwater to the drum', '', 0.16, FWL, 'carbon_steel', [0, 0, 1.0], color='#2f6fd6')

# ---------- 4. steam accumulator and users ----------
AZ = -7.0
ST1 = [(17.32, DY + 0.96, OZ), (17.32, DY + 1.6, OZ), (19.5, DY + 1.6, OZ), (19.5, DY + 1.6, AZ - 0.32), (19.5, 6.8, AZ - 0.32), (23.6, 6.8, AZ - 0.32), (23.6, 5.12, AZ - 0.32)]   # drum -> accumulator
pipe('steam1', 'Saturated steam to the accumulator', '14', 0.35, ST1, 'insulation', [0, 0, -1.4], color='#e9eef2')
part('accu', 'boiler', 'Steam accumulator (Ruths type): stores steam as hot water under pressure, evens out the peaks', '15', [3.2, 12.0], (27.5, 3.2, AZ), {'axis': 'x', 'kind': 'accumulator', 'cutaway': 'half'}, None, [0, 0, -2.2])
for k, x in enumerate((24.0, 31.0)):
    box(f'saddle{k+1}', 'Saddles' if k == 0 else '', '', [0.8, 1.6, 2.6], (x, 0.8, AZ), 'concrete', [0, 0, -2.2])
pipe('steam2', 'Steady steam to the users (steam main)', '16', 0.3, [(31.4, 5.12, AZ - 0.32), (31.4, 6.4, AZ - 0.32), (36.0, 6.4, AZ), (36.0, 3.2, AZ), (36.0, 3.2, AZ + 3.0), (47.5, 3.2, AZ + 3.0)], 'insulation', [0, 0, -1.4], color='#e9eef2')
box('users', 'Other steam users: vacuum degasser, building heating, or a steam turbine-generator', '17', [5, 5, 5], (50.0, 2.5, AZ + 3.0), None, [1.4, 0, -1.4], color='#9aa7b4', opacity=0.22)

# ---------- 4b. one steam user in detail: steam heater, steam traps, condensate return ----------
UZ = AZ + 3.0
part('stmcv', 'valve', 'Steam control valve (sets the heater output)', '25', [0.1], (39.8, 2.75, UZ + 0.9), {'kind': 'control'}, None, [0, 0.6, 0.8])
pipe('hxsteam1', 'Steam branch to the heater', '', 0.1, [], 'insulation', [0, 0.6, 0.8], color='#e9eef2', **{'from': [39.0, 3.2, UZ], 'to': 'stmcv.in'}, open='start')
pipe('hxsteam2', '', '', 0.1, [], 'insulation', [0, 0.6, 0.8], color='#e9eef2', **{'from': 'stmcv.out', 'to': 'stmhx.shell_in'})
part('stmhx', 'heat_exchanger', 'Steam heater (shell-and-tube): steam condenses on the shell side and heats water in the tubes', '26', [4.0, 0.9], (42.0, 1.7, UZ),
     {'passes': 2, 'baffles': 6, 'shellColor': '#e9eef2', 'shellColorOut': '#2f6fd6', 'tubeColor': '#38b6ff', 'tubeColorOut': '#ff9a3d'}, None, [0, 0.8, 0])
for k, x in enumerate((41.2, 43.3)):
    box(f'hxped{k+1}', 'Concrete pedestals' if k == 0 else '', '', [0.5, 0.93, 1.0], (x, 0.465, UZ), 'concrete', [0, 0, 0])
pipe('pwin', 'Process water in (cold)', '', 0.08, [], 'carbon_steel', [0, 0.8, 0], color='#38b6ff', **{'from': [38.5, 0.6, UZ + 1.5], 'to': 'stmhx.tube_in'}, open='start')
pipe('pwout', 'Process water out (hot) to the user', '', 0.08, [], 'carbon_steel', [0, 0.8, 0], color='#ff9a3d', **{'from': 'stmhx.tube_out', 'to': [38.5, 2.6, UZ + 1.5]}, open='end')
part('trap1', 'steam_trap', 'Float and thermostatic steam trap: lets condensate out, keeps steam in (air vent on top)', '27', [0.05], (44.2, 0.45, UZ), {'kind': 'float'}, None, [0, 0, 0.8])
pipe('cond1', 'Condensate from the heater', '', 0.05, [], 'carbon_steel', [0, 0, 0.8], color='#2f6fd6', **{'from': 'stmhx.shell_out', 'to': 'trap1.in'})
part('driptrap', 'steam_trap', 'Thermodynamic (disc) trap on the drip leg: drains water that collects in the steam main', '28', [0.025], (46.9, 0.6, UZ - 0.6), {'kind': 'thermodynamic'}, None, [0, 0, -0.8])
pipe('drip', 'Drip leg: a pocket at the end of the steam main where condensate collects', '', 0.08, [], 'insulation', [0, 0, -0.8], color='#e9eef2', **{'from': [46.8, 3.2, UZ], 'to': 'driptrap.in'}, open='start')
part('condp', 'pump', 'Condensate pump (from a small collecting tank, not drawn)', '29', [], (46.5, 0.55, UZ + 2.5), {'kind': 'end_suction', 'impeller': 0.18}, None, [0, 0, 0.8])
pipe('cond2', 'Condensate to the pump', '', 0.05, [], 'carbon_steel', [0, 0, 0.8], color='#2f6fd6', **{'from': 'trap1.out', 'to': 'condp.suction'})
pipe('dripout', '', '', 0.04, [], 'carbon_steel', [0, 0, -0.8], color='#2f6fd6', **{'from': 'driptrap.out', 'to': 'condp.suction'})
pipe('condret', 'Condensate return to the feedwater tank (hot, clean water: saves fuel, water and treatment chemicals)', '30', 0.08, [], 'insulation', [0, 0.6, 0], color='#5aa0ff',
     **{'from': 'condp.discharge', 'to': [21.41, 4.76, 4.91], 'via': [[47.4, 5.4, 5.0], [21.41, 5.4, 4.91]]})

# ---------- 5. hot DRI charging ----------
DX = -30.0
part('drishaft', 'revolve', 'DR plant shaft furnace (bottom part only)', '18', [], (DX, 4.0, 0), {'axis': 'y', 'cutaway': CUT, 'stations': [[0, 0.8, 0.5], [2.0, 0.8, 0.5], [2.2, 1.2, 0.85], [9.0, 3.15, 2.75], [14.0, 3.15, 2.75]]}, None, [0, 0, 0], color='#9aa7b4', opacity=0.3)
pipe('hotdis', 'Hot discharge (no cooling gas loop: DRI leaves at about 700 °C)', '19', 0.7, [(DX, 4.0, 0), (DX, 2.0, 0), (DX + 2.0, 1.6, 0)], 'insulation', [0, -0.6, 0], flanges=False)
L1, L2 = (DX + 2.0, 1.6, 0), (-6.5, 19.5, 0)
dx, dy = L2[0] - L1[0], L2[1] - L1[1]; LEN = math.hypot(dx, dy); ANG = math.degrees(math.atan2(dy, dx))
conv('hotconv', 'Hot DRI conveyor in an insulated, inerted housing', '20', L1, L2, 1.0, [0, 1.0, 0], color='#ff7a2a', glow=True, cover='solid', kw=30)
part('hotbin', 'revolve', 'Hot DRI surge bin (insulated, nitrogen-blanketed; a short buffer, not storage)', '21', [], (HX - 2.0, 15.0, HZ),
     {'axis': 'y', 'cutaway': CUT, 'stations': [[0, 0.3, 0.2], [1.2, 1.4, 1.25], [4.5, 1.4, 1.25], [4.6, 1.4, 0]]}, 'insulation', [-0.8, 1.8, 0])
pipe('n2', 'Nitrogen to the bin (keeps air out so hot DRI cannot re-oxidise)', '22', 0.08, [(-14.0, 0.5, 4.0), (-14.0, 19.0, 4.0), (HX - 2.0, 19.0, 4.0), (HX - 2.0, 19.0, HZ + 0.6), (HX - 2.0, 19.65, HZ + 0.6)], 'painted_green', [0, 1.8, 0.6], flanges=False, color='#7ad1a6', open='start')
conv('feeder', 'Feeder: short belt that sets the DRI feed rate to the furnace power', '23', (HX - 2.6, 14.5, HZ), (HX - 1.4, 14.5, HZ), 0.7, [-0.8, 1.6, 0], color='#ff7a2a', glow=True, kw=2.2)
pipe('chute', 'Insulated chute to the 5th roof hole', '24', 0.5, [(HX - 2.0, 14.3, HZ), (HX - 2.0, 12.0, HZ), (HX, 7.0, HZ), (HX, 5.3, HZ)], 'insulation', [-0.6, 1.2, 0], flanges=False)

# ---------- markers ----------
mark('on', 'Power on (marker)', (0, 9, 0), ON)

# ---------- flows ----------
OFF, OFFC, STEAM, WATER, WARM, HOT, N2 = '#ff7a1a', '#8a8a8a', '#e9eef2', '#2f6fd6', '#e8893a', '#ff8a3a', '#7ad1a6'
route('off-gas through the ECS and the boiler', 'off_gas', [(0.6, 3.0, -0.3), (1.95, 5.2, OZ), (1.95, 6.4, OZ), (3.6, 7.2, OZ), (11.5, 7.2, OZ), (13.0, 7.2, OZ), (13.0, 13.0, OZ), (15.0, 15.0, OZ), (WX, 15.0, OZ), (WX, 11.0, OZ - 0.4), (WX, 8.0, OZ + 0.4), (WX, 3.0, OZ), (WX, 1.6, OZ), (27.0, 1.6, OZ)],
      OFF, OFFC, follow='on', radius=0.3, spacing=1.0)
for k, (x0, y0) in enumerate(((10.0, 7.9), (13.0, 10.0), (WX - 0.8, 15.0), (WX + 0.8, 13.0))):
    route(f'steam-water mixture rising {k+1}', 'steam', [(x0, y0, OZ + 0.95), (x0, DY - 0.5, OZ + 0.95), (min(max(x0, 12.8), 18.2), DY - 0.5, OZ + 0.5)], WARM, STEAM, follow='on', radius=0.09, spacing=0.5)
route('boiler water circulating', 'water', [(13.42, DY - 0.96, OZ), (13.42, DY - 1.7, OZ), (11.0, DY - 1.7, OZ - 0.6), (11.0, 0.9, OZ - 0.6), (11.0, 0.9, 3.0), (11.0, 0.9, 3.6), (11.6, 1.2, 3.6), (12.4, 1.2, 3.6), (12.4, 1.2, OZ + 1.0), (12.4, 6.2, OZ + 1.0)], WATER, radius=0.11, spacing=0.6)
route('feedwater', 'water', FWL, WATER, radius=0.07, spacing=0.6)
route('steam into the accumulator (only while the furnace runs)', 'steam', ST1 + [(23.6, 2.6, AZ)], STEAM, follow='on', radius=0.14, spacing=0.7)
route('steady steam to the users', 'steam', [(31.4, 5.12, AZ - 0.32), (31.4, 6.4, AZ - 0.32), (36.0, 6.4, AZ), (36.0, 3.2, AZ), (36.0, 3.2, AZ + 3.0), (47.5, 3.2, AZ + 3.0), (48.5, 3.2, AZ + 3.0)], STEAM, radius=0.12, spacing=0.7)


def proute(name, kind, ids, color, colorOut=None, **kw):
    r = route(name, kind, [], color, colorOut, **kw); r.pop('points'); r['parts'] = ids; return r


COND, PW = '#2f6fd6', '#38b6ff'
proute('steam to the heater, condensing in the shell', 'steam', ['hxsteam1', 'stmcv', 'hxsteam2', 'stmhx'], STEAM, COND, side='shell', radius=0.06, spacing=0.4)
proute('process water heated in the tubes', 'water', ['pwin', 'stmhx', 'pwout'], PW, '#ff9a3d', side='tube', radius=0.05, spacing=0.4)
proute('condensate through the float trap to the pump', 'water', ['cond1', 'trap1', 'cond2', 'condp', 'condret'], COND, radius=0.045, spacing=0.5)
proute('condensate from the drip leg', 'water', ['drip', 'driptrap', 'dripout'], COND, radius=0.035, spacing=0.4)
route('hot DRI (about 700 °C) to the furnace', 'burden', [(DX, 4.0, 0), (DX, 2.0, 0), (DX + 2.0, 2.4, 0), (-6.5, 20.3, 0), (HX - 2.0, 20.3, HZ), (HX - 2.0, 15.6, HZ), (HX - 2.0, 14.3, HZ), (HX - 2.0, 12.0, HZ), (HX, 7.0, HZ), (HX, 5.3, HZ), (HX * 0.4, 2.4, HZ * 0.4)], HOT, follow='on', radius=0.16, spacing=0.8)
route('nitrogen blanket', 'process_gas', [(-14.0, 0.5, 4.0), (-14.0, 19.0, 4.0), (HX - 2.0, 19.0, 4.0), (HX - 2.0, 19.0, HZ + 0.6), (HX - 2.0, 19.65, HZ + 0.6)], N2, radius=0.06, spacing=0.8)

KEY = [[OFF, 'Off-gas from the furnace (about 1,700 °C) …'], [OFFC, '… cooled to about 200 °C by making steam'], [WATER, 'Boiler water and feedwater'],
       [WARM, 'Steam-water mixture rising to the drum'], [STEAM, 'Saturated steam: into the accumulator while the arcs burn, out to the users all the time'],
       [HOT, 'Hot DRI (about 700 °C) from the DR plant straight into the furnace'], [N2, 'Nitrogen blanket on the hot DRI bin'],
       [COND, 'Condensate (steam turned back to hot water) returning to the feedwater tank'], [PW, 'Process water heated by steam']]

TOPICS = [
    {'id': 'steam', 'name': 'Off-gas heat recovery (steam)',
     'note': 'In a normal EAF the off-gas duct is cooled with cold water and the heat is thrown away (about 22% of the furnace energy in the course energy balance, Day 1 §2.5). Here the duct walls are boiler tubes: water at boiling point flows through them and turns to steam (evaporative cooling, ECS), and a waste heat boiler (WHB) takes more heat from the gas, from about 1,700 °C down to about 200 °C (Tenova iRecovery). The furnace makes off-gas only while the arcs burn, so the steam comes in peaks; a Ruths steam accumulator stores it and sends steam to the users steadily. Watch the cycle: steam goes into the accumulator only from 3 to 31 s, but the users get steam all the time. A Siemens system in a Turkish mill showed a saving of 22.5 kWh per tonne of steel (AIST news). A plain waste heat boiler makes saturated steam; superheated steam needs an extra superheater (Energy Management Handbook §8.8.8).',
     'parts': ['elbow', 'ecs', 'whb', 'bank1', 'bank2', 'bank3', 'whbin', 'whbout', 'drum', 'riser1', 'riser2', 'riser3', 'riser4', 'downcomer', 'circp', 'circout', 'fwtank', 'fwline', 'steam1', 'accu', 'saddle1', 'saddle2', 'steam2', 'users', 'on'],
     'see': ['whb', 'users'],
     'flows': ['off-gas through the ECS and the boiler', 'steam-water mixture rising 1', 'steam-water mixture rising 2', 'steam-water mixture rising 3', 'steam-water mixture rising 4', 'boiler water circulating', 'feedwater', 'steam into the accumulator (only while the furnace runs)', 'steady steam to the users'],
     'explode': {'drum': [0, 2.4, 0], 'bank1': [0, 0, 3.0], 'bank2': [0, 0, 3.0], 'bank3': [0, 0, 3.0], 'accu': [0, 0, -2.4], 'circp': [0, 0, 1.6], 'fwtank': [0, 0, 1.6]},
     'key': KEY[:5]},
    {'id': 'users', 'name': 'Steam users, steam traps and condensate return',
     'note': 'Recovered steam only saves energy if it is used well. This topic shows one steam user in detail. A control valve sets how much steam goes to a shell-and-tube steam heater; the steam condenses on the shell side and heats process water in the tubes. A steam trap lets the condensate out but keeps the steam in. Traps work in three ways: mechanical (float or bucket, by the density difference), thermostatic (by temperature) and thermodynamic (a disc, by the flow difference). The float-and-thermostatic trap on the heater drains condensate continuously as the load changes, and its thermostatic vent lets air out: air in steam lowers the steam temperature and blankets the heating surface. The disc trap on the drip leg is simple, compact and resists water hammer; here it drains the water that collects in the steam main (Energy Management Handbook (2018) §6.4, pp. 155–156). A disc trap that works opens and snaps shut several times a minute; rapid chattering means steam is blowing through (same handbook, Table 6-14). The condensate is still hot, clean water. A collecting tank and one pump return it to the feedwater tank. That saves fuel, make-up water and water treatment. “Repair failed steam traps” and “Return condensate to boiler” are both on the handbook’s list of boiler-system savings (Table 5-1, p. 100). Sizes are illustrative.',
     'parts': ['steam2', 'hxsteam1', 'stmcv', 'hxsteam2', 'stmhx', 'hxped1', 'hxped2', 'pwin', 'pwout', 'cond1', 'trap1', 'cond2', 'drip', 'driptrap', 'dripout', 'condp', 'condret', 'users', 'fwtank', 'accu', 'saddle1', 'saddle2'],
     'see': ['accu', 'fwtank', 'users'],
     'flows': ['steady steam to the users', 'steam to the heater, condensing in the shell', 'process water heated in the tubes', 'condensate through the float trap to the pump', 'condensate from the drip leg'],
     'explode': {'stmcv': [0, 0.6, 0.8], 'trap1': [0, -0.2, 0.9], 'driptrap': [0, 0, -0.9], 'condp': [0, 0, 1.0]},
     'key': [KEY[4], KEY[7], KEY[8]]},
    {'id': 'hotdri', 'name': 'Hot DRI charging',
     'note': 'DRI can leave the DR shaft hot, at about 700 °C, and go straight to the EAF by hot transport vessels, pneumatic transport, hot conveyors or gravity. This can cut EAF electricity by about 20–30% compared with cold charging, and the DRI melts faster, so tap-to-tap time falls (Kieush et al., Metals 2024, 14, 873). Hot DRI can be fed faster: about 55 kg/(min·MW) hot against 34 cold (same review). Hot DRI must be kept from air: ordinary DRI must not be stored in bins or silos above 65 °C, so a hot-charging system uses insulated, inerted equipment and only a short surge bin. The DR plant and the melt shop must then run in step.',
     'parts': ['drishaft', 'hotdis', 'hotconv', 'hotbin', 'n2', 'feeder', 'chute', 'roof', 'shell', 'bath', 'elec1', 'elec2', 'elec3', 'arc1', 'arc2', 'arc3', 'on'],
     'see': ['shell', 'roof', 'drishaft'],
     'flows': ['hot DRI (about 700 °C) to the furnace', 'nitrogen blanket'],
     'explode': {'hotbin': [-1.0, 1.8, 0], 'feeder': [-1.0, 1.2, 0], 'chute': [-0.6, 0.8, 0], 'hotconv': [0, 1.2, 0], 'n2': [0, 1.8, 1.0]},
     'key': KEY[5:7]},
]

# ---------- real objects at true size (props/) ----------
prop('o_fork', 'forklift', (6.0, 0, 9.0), 90); prop('o_fork2', 'forklift', (-16.0, 0, 6.6), 90)
for i in range(3): prop(f'o_gr{i}', 'guard_rail', (18.4 + 2.9 * i, 0, 7.4))
prop('o_ibc', 'ibc_tank', (13.4, 0, 8.0)); prop('o_dr', 'plastic_drum', (12.2, 0, 8.4)); prop('o_cart', 'tool_cart', (9.0, 0, 5.6), 20); prop('o_ext', 'extinguisher_stand', (7.4, 0, 3.6)); prop('o_ext2', 'extinguisher_stand', (35.4, 0, 6.6))
prop('o_pt', 'pallet_truck', (30.0, 0, 8.0), -70); prop('o_pal', 'pallet', (33.0, 0, 8.2)); prop('o_cr', 'wood_crate', (33.0, 0.121, 8.2)); prop('o_lad', 'step_ladder', (39.0, 0, 7.6), 10)
for i, x in enumerate((-26.0, -20.0, -8.0)): prop(f'o_co{i}', 'traffic_cone', (x, 0, 4.6))

save('eaf-heat-recovery.json', {
    'title': 'EAF off-gas heat recovery (steam) and hot DRI charging',
    'source': 'Generic layout, not a maker’s drawing and not Plant Q. Off-gas heat recovery: Tenova iRecovery (EU Innovation Centre for Industrial Transformation; Tenova product page; Tenova AIM 2016 article: ECS, WHB and Ruths accumulator); AIST news, Siemens EAF steam generation (22.5 kWh/t); Energy Management Handbook (2018) §8.8.8 waste heat boilers. Hot DRI: Kieush et al., Metals 2024, 14, 873 (project file 1024766).',
    'units': 'm',
    'notes': 'The furnace is simplified (see the detailed EAF example for its own parts). The cycle is 40 s: power on 3–31 s; the tapping and turnaround that follow are not drawn. Boiler, drum and accumulator sizes are illustrative. Whether steam recovery pays at Plant Q depends on having steady steam users (for example a vacuum degasser) or a turbine.',
    'exNote': 'EAF heat recovery: the off-gas duct becomes a boiler, steam goes to a drum and a steam accumulator that evens out the furnace’s on–off pattern; and hot DRI from the DR plant goes straight into the furnace through an insulated, nitrogen-blanketed bin. Use “Show only” for the steam side or for hot DRI.',
    'key': KEY,
    'cycle': [['0–3 s', 'power off (end of turnaround)'], ['3–31 s', 'power on: off-gas makes steam; hot DRI fed through the 5th hole'], ['31–40 s', 'power off (tapping and turnaround): no off-gas, but the accumulator still sends steam to the users']]},
    TOPICS, cycle=40)
