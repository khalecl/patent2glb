"""Parts library example (#ex=lib): one of each new component type at its real size.
Edit this file, not examples/parts-library.json, then run: python3 tools/gen_library.py && python3 tools/build.py"""
import json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = []
def part(id, type, label, size, pos, params=None, **kw):
    d = {'id': id, 'type': type, 'label': label, 'ref': '', 'size': size, 'pos': pos, 'connections': [], 'params': params or {}}
    d.update(kw); P.append(d)
def plain(id, label, size, pos, finish='painted_grey'):
    part(id, 'box', label, size, pos, {'plain': True}, finish=finish)

# --- back: conveyors and switchgear ---
part('conv_bulk', 'conveyor', 'Belt conveyor (bulk, troughed)', [6, 0.8, 0.9], [-5, 0.9, -3.6], {'load': 'bulk', 'trough': 30})
part('conv_box', 'conveyor', 'Belt conveyor (cartons, inclined)', [4, 0.5, 0.8], [-5, 0.8, -1.4], {'load': 'boxes', 'incline': 8})
part('sg_mv', 'switchgear', 'MV switchgear (4 panels)', [3, 2.3, 1.4], [2.2, 1.15, -3.6], {'panels': 4, 'kind': 'mv', 'names': ['Incomer', 'Transformer feeder', 'Motor feeder', 'Bus metering']})
part('sg_lv', 'switchgear', 'LV switchboard (3 panels)', [1.8, 2.2, 0.8], [5.2, 1.1, -3.6], {'panels': 3, 'kind': 'lv', 'names': ['Incomer (ACB)', 'Feeders 1', 'Feeders 2']})
# --- middle: engines, belt and chain drives on stands ---
plain('stand1', 'Engine stand', [2.2, 0.5, 0.7], [-1.4, 0.25, 0.6])
part('eng4', 'piston', 'Four-cylinder petrol engine (4-stroke)', [0.086, 0.086], [-1.9, 0.68, 0.6], {'cylinders': 4})
part('eng1', 'piston', 'Single-cylinder diesel (4-stroke)', [0.12, 0.14], [-0.75, 0.73, 0.6], {'cylinders': 1, 'ignition': 'diesel'})
plain('stand2', 'Drive stand', [2.0, 0.45, 0.5], [1.2, 0.225, 0.6])
part('vbelt', 'belt', 'V-belt drive (2 belts)', [0.6, 0.15, 0.3], [0.7, 0.75, 0.6], {'kind': 'v_belt', 'grooves': 2})
part('chain', 'belt', 'Roller chain drive', [0.5, 0.12, 0.24], [1.75, 0.7, 0.6], {'kind': 'chain'})
# --- front: valve row ---
for i, (k, dn, op, lab) in enumerate([('gate', 0.1, None, 'Gate valve DN100'), ('globe', 0.08, None, 'Globe valve DN80'), ('ball', 0.05, None, 'Ball valve DN50 (lever)'),
                                       ('butterfly', 0.2, None, 'Butterfly valve DN200 (gearbox)'), ('check', 0.1, None, 'Swing check valve DN100'), ('control', 0.08, None, 'Control valve DN80 (diaphragm actuator)')]):
    x = -3.2 + i * 0.95
    plain('vsup%d' % i, 'Pipe support', [0.12, 0.3, 0.3], [x, 0.15, 2.3], 'carbon_steel')
    part('valve_' + k, 'valve', lab, [dn], [x, 0.42 + dn * 0.7, 2.3], {'kind': k} if not op else {'kind': k, 'operator': op})
# --- front right: fasteners + spark plug on a table, switch board ---
plain('table', 'Work table', [1.2, 0.04, 0.6], [-0.4 + 2.2, 0.88, 2.4], 'painted_blue')
T = 0.9
part('bolt_hex', 'bolt', 'Hex bolt M20 × 100 + nut + washer', [0.02, 0.1], [1.4, T + 0.05, 2.3], {'nut': True, 'grip': 0.06})
part('bolt_sock', 'bolt', 'Socket head cap screw M12 × 50', [0.012, 0.05], [1.55, T + 0.025, 2.3], {'head': 'socket'})
part('nut_ny', 'nut', 'Nyloc nut M16', [0.016], [1.68, T + 0.008, 2.3], {'kind': 'nyloc'})
part('nut_fl', 'nut', 'Flange nut M12', [0.012], [1.78, T + 0.007, 2.3], {'kind': 'flange'})
part('wash_fl', 'washer', 'Flat washer M20', [0.02], [1.88, T + 0.002, 2.3])
part('wash_sp', 'washer', 'Spring washer M16', [0.016], [1.98, T + 0.003, 2.3], {'kind': 'spring'})
part('plug', 'spark_plug', 'Spark plug M14', [0.079], [2.12, T + 0.042, 2.3])
plain('board', 'Mounting plate', [1.2, 0.9, 0.02], [3.2, 1.35, 2.1], 'galvanized')
part('kmA', 'contactor', 'Contactor + overload relay', [0.045, 0.085, 0.1], [2.85, 1.55, 2.17], {'overload': True})
part('isoA', 'switch', 'Rotary isolator', [0.2, 0.25, 0.15], [3.2, 1.55, 2.19], {'kind': 'isolator'})
part('mccb', 'switch', 'Moulded-case breaker', [0.105, 0.165, 0.09], [3.55, 1.55, 2.16], {'kind': 'breaker'})
part('knife', 'switch', 'Knife switch', [0.3, 0.38, 0.03], [3.2, 1.1, 2.13], {'kind': 'knife'})

# --- batch 2 (right side): heat exchangers, compressor, transformer, capacitor bank, steam traps; crane over the whole library ---
part('hx', 'heat_exchanger', 'Shell-and-tube heat exchanger (2 tube passes)', [3.0, 0.5], [8.4, 0.75, -1.0], {'passes': 2})
part('phx', 'plate_hx', 'Plate heat exchanger', [0.45, 1.1, 0.45], [8.6, 0.85, 1.2])
part('screw', 'screw_compressor', 'Rotary screw air compressor 37 kW', [0, 0, 0], [11.6, 0.9, -1.0], {'kw': 37})
part('txo', 'transformer', 'Oil transformer 1600 kVA', [2.2, 1.8, 1.3], [11.6, 0.9, 1.6], {'kva': 1600})
part('txd', 'transformer', 'Cast-resin dry transformer 1000 kVA', [1.6, 1.6, 0.9], [11.6, 0.8, 4.2], {'kva': 1000, 'kind': 'dry'})
part('apfc', 'capacitor_bank', 'Power-factor correction bank, 6 × 50 kvar', [0.8, 2.0, 0.6], [8.5, 1.0, 3.6], {'steps': 6, 'kvar': 50})
part('trapf', 'steam_trap', 'Float steam trap DN25', [0.025], [2.35, T + 0.075, 2.3])
part('trapt', 'steam_trap', 'Thermodynamic steam trap DN20', [0.02], [2.6, T + 0.025, 2.3], {'kind': 'thermodynamic'})
part('crane', 'crane', 'Overhead travelling crane 20 t', [20, 7.5, 14], [3.5, 0, -0.5], {'capacity': 20})

# --- real objects (props/): one of each, in three rows in front ---
import sys; sys.path.insert(0, os.path.join(ROOT, 'tools', 'props'))
from items import SHOW
FIRST = list(SHOW)[:36]   # the first set stands here; the others are in the hall example and in the assembly editor
FL = [k for k in FIRST if not SHOW[k][2]]; WL = [k for k in FIRST if SHOW[k][2]]
big = ['forklift', 'air_compressor', 'scrap_hopper', 'rolling_scaffold', 'ibc_tank', 'platform_steps', 'emergency_shower', 'work_light', 'steel_drum', 'pallet', 'tool_cart']
gap = {'forklift': 2.6, 'scrap_hopper': 2.6, 'air_compressor': 2.2}
x = -5.2
for k in big:
    w = gap.get(k, 1.35); part('o_' + k, 'prop', SHOW[k][0], [], [round(x + w / 2, 2), 0, 6.2], {'item': k}); x += w
plain('o_wall', 'Wall', [8.0, 2.0, 0.1], [-1.2, 1.0, 8.6], 'white')
for i, k in enumerate(WL):
    part('o_' + k, 'prop', SHOW[k][0], [], [round(-4.8 + i * 0.75, 2), 1.3, 8.65], {'item': k})
small = [k for k in FL if k not in big]; FLOOR = ['fire_extinguisher', 'traffic_cone', 'wet_floor_sign', 'safety_fence', 'guard_rail', 'welding_set', 'bench_vise']
x = 3.4
for k in FLOOR:
    w = {'guard_rail': 3.1, 'safety_fence': 1.5, 'bench_vise': 1.4}.get(k, 0.8); part('o_' + k, 'prop', SHOW[k][0], [], [round(x + w / 2, 2), 0, 8.8], {'item': k}); x += w
plain('o_table', 'Table for hand tools', [3.4, 0.9, 0.6], [0.2, 0.45, 10.2], 'painted_blue')
for i, k in enumerate(k for k in small if k not in FLOOR):
    part('o_' + k, 'prop', SHOW[k][0], [], [round(-1.2 + i * 0.42, 2), 0.9, 10.2], {'item': k})
plain('o_table2', 'Table for hand tools', [4.2, 0.9, 0.6], [4.2, 0.45, 10.2], 'painted_blue')
for i, k in enumerate(['screwdriver', 'pliers', 'pipe_wrench', 'ratchet', 'hex_keys', 'hammer', 'drill', 'impact_wrench', 'angle_grinder', 'grease_gun']):
    part('o_' + k, 'prop', SHOW[k][0], [], [round(2.35 + i * 0.42, 2), 0.9, 10.2], {'item': k}, rot=[0, 90, 0])

meta = {
    'title': 'Parts library — mechanical and electrical components',
    'source': 'Generic parts drawn to typical published proportions: ISO 4017 / 4762 / 4032 / 7089 and ISO 261 coarse pitch (fasteners); ASME B16.10 and B16.5 class 150 (valve lengths and flanges, approximate); IEC 60947-4-1 contactors; IEC 62271-200 metal-clad switchgear (layout only); spark plug M14 × 1.25. Not a specific product.',
    'units': 'm',
    'notes': 'Every part is at its real size, so zoom in on the small ones or use "This part alone". Running: belts, conveyors, engines and spark. Moving parts: valves open and close, switches and the contactor switch, a switchgear door opens and the breaker racks out, the nut unscrews. Exploded: engine head and pan, conveyor drive, breakers.',
    'exNote': 'One of each new part type at its real size. Running plays the conveyors, belt and chain drives, the engines (4-stroke: intake, compression, spark, power, exhaust), the spark plug, the screw compressor rotors, the flows in the heat exchangers, the transformer oil circulation, the capacitor steps and the steam traps. Moving parts opens and closes the valves, switches the contactor and switches, opens a switchgear door and racks the breaker out, and unscrews the nut, and lifts with the overhead crane. Zoom in on the small parts, or click one and use “This part alone”. The AI reader can now use all of these types.',
}
out = {'meta': meta, 'parts': P, 'flows': {'gas': [], 'water': []}}
json.dump(out, open(os.path.join(ROOT, 'examples', 'parts-library.json'), 'w'), indent=1)
print('parts', len(P))
