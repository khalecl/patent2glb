"""Workshop hall with real objects (#ex=hall): a 30 x 20 m hall made of six pieces, furnished from props/.
Edit here, not in the JSON. Run: python3 tools/gen_hall.py && python3 tools/build.py"""
from gen_common import prop, part, box, save

box('floor', 'Hall floor', '', [30, 0.04, 20], (0, -0.05, 0), 'concrete', [0, 0, 0])
# ---------- the hall: back row with walls, front row open ----------
prop('h1', 'hall_corner', (-10, 0, -5), 90); prop('h2', 'hall_wall', (0, 0, -5)); prop('h3', 'hall_corner', (10, 0, -5))
for i, x in enumerate((-10, 0, 10)): prop(f'h{i+4}', 'hall_middle', (x, 0, 5))

# ---------- workshop corner (left, back) ----------
prop('bench', 'workbench', (-12.4, 0, -7.6), 0, ref='1')
prop('cab', 'tool_cabinet', (-9.9, 0, -8.3)); prop('chest', 'tool_chest', (-8.2, 0, -8.5))
prop('table', 'steel_table', (-12.6, 0, -3.4), 90)
T = 0.995
prop('vise', 'bench_vise', (-12.5, T, -2.8), 90); prop('drill', 'drill', (-12.4, T, -3.3), 100); prop('impact', 'impact_wrench', (-12.6, T, -3.7), 80); prop('grinder', 'angle_grinder', (-12.3, T, -4.0), 60)
prop('hammer', 'hammer', (-13.0, T, -3.2), 90); prop('keys', 'hex_keys', (-13.0, T, -3.6)); prop('pwrench', 'pipe_wrench', (-12.95, T, -3.9), 70)
prop('stool', 'stool', (-11.4, 0, -3.4)); prop('weld', 'welding_set', (-13.6, 0, -5.4), 90)
prop('hoist', 'engine_hoist', (-8.6, 0, -4.6), -40, ref='2'); prop('jack', 'floor_jack', (-10.2, 0, -1.8), 30)
prop('comp', 'air_compressor', (-13.6, 0, -0.6), 90, ref='3'); prop('hreel', 'hose_reel_floor', (-13.7, 0, 1.2), 90)
prop('ext1', 'extinguisher_stand', (-7.0, 0, -8.8)); prop('sppe', 'sign_ppe', (-14.55, 1.8, 2.4), 90, hall=True)

# ---------- machine behind a fence (middle) ----------
part('machine', 'screw_compressor', 'Rotary screw air compressor 37 kW behind a machine fence', '4', [0, 0, 0], (1.4, 0.9, -4.2), {'kw': 37})
for i in range(4): prop(f'fz{i}', 'fence_panel', (-0.9 + 1.32 * i, 0, -2.2))
prop('fgate', 'fence_gate', (4.45, 0, -2.2), ref='5')
for i in range(2):
    prop(f'fl{i}', 'fence_panel', (-1.6, 0, -2.9 - 1.32 * i), 90); prop(f'fr{i}', 'fence_panel', (5.2, 0, -2.9 - 1.32 * i), 90)
prop('g1', 'pipe_guard', (-1.6, 0, -1.6), 0); prop('g2', 'pipe_guard', (5.2, 0, -1.6), 0)
prop('shear', 'sign_hearing', (0.4, 1.1, -2.16)); prop('fan', 'floor_fan', (6.6, 0, -4.5), -60)

# ---------- store (right) ----------
prop('r1', 'rack', (9.0, 0, -8.2), ref='6'); prop('r2', 'rack', (12.6, 0, -8.2))
prop('cr1', 'wood_crate', (8.2, 1.18, -8.2)); prop('cr2', 'wood_crate', (12.6, 1.18, -8.2), 90)
for i, x in enumerate((9.7, 10.4)): prop(f'pc{i}', 'plastic_crate', (x, 1.18, -8.0))
prop('pal1', 'pallet', (8.4, 0, -4.6)); [prop(f'dr{i}', 'steel_drum', (8.4 + dx, 0.121, -4.6 + dz)) for i, (dx, dz) in enumerate(((-0.33, -0.33), (0.33, -0.33), (-0.33, 0.33)))]
prop('ibc', 'ibc_tank', (10.4, 0, -4.6)); prop('stank', 'steel_tank', (12.2, 0, -4.6)); prop('oil', 'oil_tank', (13.8, 0, -3.2))
prop('flam', 'flammable_cabinet', (13.9, 0, -5.2), -90, ref='7'); prop('sflam', 'sign_flammable', (14.55, 2.1, -5.2), -90, hall=True); prop('spill', 'spill_kit', (13.9, 0, -1.9)); prop('rags', 'oily_waste_bin', (13.9, 0, -1.2))
prop('bars', 'steel_bars', (10.6, 0, -1.6))

# ---------- control corner (left, front) ----------
prop('desk', 'steel_table', (-11.0, 0, 6.4), 180, ref='8'); prop('mon1', 'monitor', (-11.35, T, 6.6), 170); prop('mon2', 'monitor', (-10.75, T, 6.6), 190); prop('kb', 'keyboard', (-11.05, T, 6.2), 180); prop('ms', 'mouse', (-11.5, T, 6.2), 180)
prop('pc', 'computer', (-10.4, 0, 6.6), 180); prop('chair', 'office_chair', (-11.0, 0, 5.4)); prop('prn', 'printer', (-12.9, 0.0, 6.5), 180)
prop('lock', 'lockers', (-14.2, 0, 4.4), 90); prop('barrier', 'folding_barrier', (-10.6, 0, 3.4))

# ---------- traffic lane (front) ----------
prop('fork', 'forklift', (3.4, 0, 3.2), 100, ref='9'); prop('stk', 'stacker', (9.2, 0, 2.6), 150); prop('rt', 'reach_truck', (12.4, 0, 2.8), 180)
prop('pt', 'pallet_truck', (-1.6, 0, 3.4), 60); prop('pal2', 'pallet', (-3.4, 0, 5.6), 20); prop('cr3', 'wood_crate', (-3.4, 0.121, 5.6), 20)
prop('cart', 'platform_cart', (0.6, 0, 7.4), 80); prop('ht', 'hand_truck', (-5.6, 0, 7.4), 30); prop('lt', 'lift_table', (6.6, 0, 6.6), 20)
prop('lad', 'step_ladder', (-5.4, 0, 1.6), 20); prop('scaf', 'rolling_scaffold', (9.6, 0, 7.2), 90)
for i, x in enumerate((-15, -5, 5, 15)): prop(f'cg{i}', 'column_guard', (x * 0.985, 0, 9.55), 180) if abs(x) < 15 else None
for i, x in enumerate((1.2, 5.6)): prop(f'cone{i}', 'traffic_cone', (x, 0, 5.0))
prop('wet', 'wet_floor_sign', (-6.4, 0, 4.2), 20)

save('workshop-hall.json', {
    'title': 'Workshop hall with real objects',
    'source': 'Made-up hall for teaching, not a real plant. Hall pieces and objects: NVIDIA SimReady Assets, CC BY 4.0, changed. The screw compressor is our own part.',
    'units': 'm', 'hall': True,
    'notes': 'A 30 × 20 m hall from six 10 × 10 m pieces. Switch the hall off with "Hall" to see everything from above. Every object is at its real size and can be moved, copied or taken out in the assembly editor.',
    'exNote': 'A 30 × 20 m workshop hall: tools, a fenced compressor, a store, a control desk and a traffic lane with trucks. All at real size. “Hall” shows or hides the building. It loads about 30 MB the first time.'})
