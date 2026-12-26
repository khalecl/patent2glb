"""Generator for examples/ladle-preheater.json — vertical ladle preheater with a recuperator.
Edit here, not in the JSON. Run: python3 tools/gen_ladle.py

Layout (metres, +y up): ladle on its car at the origin, the lid drawn lowered on the ladle (offset 0).
The swing column stands at x = -4.2; the lid, burner, flue duct, recuperator and air fan hang on the arm and swing with it.
Cycle 30 s: ladle car in (0-4) -> lid swings in and lowers (4-7) -> burner on (7.5-23.5) -> lid up and away (24-26.5) -> ladle to the EAF (26.5-29.5).
"""
from gen_common import prop, part, pipe, box, mark, route, keys, save, P3

CUT = 110
LY = 0.6                     # ladle bottom (on the car)
LT = LY + 4.0                # ladle top rim
CX = -4.2                    # swing column axis
ARMY = 7.6                   # arm level
ON = [[0, 0], [7, 0], [7.5, 1], [23.5, 1], [24, 0]]
LADK = keys(move='+z', keys=[[0, 10], [1, 10], [4, 0], [26.5, 0], [29.5, 10]])
HEAD = [keys(turn='y', pivot=[0, 0, 0], keys=[[0, 90], [4, 90], [6, 0], [24.5, 0], [26.5, 90]]),
        keys(move='+y', keys=[[0, 0.6], [6, 0.6], [7, 0], [24, 0], [24.5, 0.6], [30, 0.6]])]

# ---------- real objects beside the stand ----------
prop('o_c1', 'traffic_cone', (3.2, 0, 7.2)); prop('o_c2', 'traffic_cone', (3.2, 0, 10.4)); prop('o_ext', 'extinguisher_stand', (4.6, 0, -2.4)); prop('o_bar', 'guard_rail', (4.4, 0, 4.4), 90); prop('o_bar2', 'guard_rail', (4.4, 0, 1.4), 90)
prop('o_chest', 'tool_chest', (6.2, 0, -1.6), -60); prop('o_fork', 'forklift', (7.6, 0, 3.4), 20); prop('o_leak', 'pallet', (7.4, 0, 7.4), 10)

# ---------- ladle and car ----------
SHELL = [[0, 1.6, 0], [0.35, 1.65, 0], [0.36, 1.65, 1.4], [1.1, 1.72, 1.48], [1.12, 1.8, 1.48], [1.3, 1.8, 1.48], [1.32, 1.74, 1.5],
         [2.6, 1.86, 1.62], [2.62, 1.94, 1.62], [2.8, 1.94, 1.62], [2.82, 1.88, 1.64], [3.8, 1.95, 1.72], [4.0, 2.05, 1.72]]
part('ladle', 'revolve', 'Steel ladle (shell, cut open)', '1', [], (0, LY, 0), {'axis': 'y', 'cutaway': CUT, 'stations': SHELL, 'motion': LADK}, 'carbon_steel', [0, 0, 0])
part('lining', 'revolve', 'Refractory working lining (magnesia-carbon or dolomite)', '2', [], (0, LY, 0),
     {'axis': 'y', 'cutaway': CUT + 4, 'stations': [[0.36, 1.4, 1.15], [3.98, 1.7, 1.45]], 'parent': 'ladle'}, 'refractory', [0, 0, 0])
part('bottom', 'revolve', 'Bottom lining with the well block and porous plug', '3', [], (0, LY, 0),
     {'axis': 'y', 'cutaway': CUT + 4, 'closed': True, 'profile': [[0, 0.36], [1.4, 0.36], [1.4, 0.72], [0, 0.72]], 'parent': 'ladle'}, 'refractory', [0, -0.5, 0])
part('hotface', 'revolve', 'Hot face of the lining (glows as it heats; the real heat-up takes hours)', '4', [], (0, LT - 0.05, 0),
     {'axis': 'y', 'cutaway': CUT + 6, 'stations': [[-3.2, 1.16, 1.12], [0, 1.46, 1.42]], 'parent': 'ladle',
      'motion': keys(scale='y', keys=[[0, 0.02], [7.5, 0.02], [20, 1], [26, 1], [29.5, 0.02]])}, None, [0, 0, 0], color='#ff7a2a', opacity=0.85)
part('trunnion1', 'revolve', 'Trunnion (crane lifting pin)', '', [], (0, LY + 2.7, 1.98), {'axis': 'z', 'stations': [[0, 0.2, 0], [0.4, 0.2, 0]], 'parent': 'ladle'}, 'carbon_steel', [0, 0, 0])
part('trunnion2', 'revolve', 'Trunnion (2)', '', [], (0, LY + 2.7, -2.38), {'axis': 'z', 'stations': [[0, 0.2, 0], [0.4, 0.2, 0]], 'parent': 'ladle'}, 'carbon_steel', [0, 0, 0])
box('car', 'Ladle transfer car', '5', [4.6, 0.6, 3.4], (0, 0.3, 0), 'safety_yellow', [0, -0.4, 0], motion=LADK)
box('rails', 'Car rails', '', [3.0, 0.12, 16], (0, 0.06, 6), 'carbon_steel', [0, 0, 0])

# ---------- swing column and head ----------
part('column', 'revolve', 'Swing column (the arm turns and lifts on it)', '6', [], (CX, 0, 0), {'axis': 'y', 'stations': [[0, 0.7, 0], [0.4, 0.7, 0], [0.42, 0.42, 0], [8.4, 0.42, 0]]}, 'painted_grey', [0, 0, 0])
part('head', 'revolve', 'Slewing head with rotary joint for the gas', '7', [], (CX, ARMY - 0.6, 0), {'axis': 'y', 'stations': [[0, 0.62, 0], [1.5, 0.62, 0]], 'motion': HEAD}, 'painted_grey', [0, 0, 0])
box('arm', 'Swing arm', '8', [4.9, 0.6, 0.7], (CX + 2.25, ARMY, 0), 'painted_grey', [0, 1.2, 0], parent='head')
for k, a in enumerate((90, 210, 330)):
    x, _, z = P3(1.6, 0, a)
    pipe(f'hanger{k+1}', 'Lid hangers' if k == 0 else '', '', 0.12, [(x, LT + 0.6, z), (x * 0.3, ARMY - 0.3, z * 0.3)], 'carbon_steel', [0, 1.2, 0], parent='head', flanges=False, bend=0.1)
part('lid', 'revolve', 'Preheater lid (refractory-lined cover)', '9', [], (0, LT + 0.05, 0),
     {'axis': 'y', 'cutaway': CUT, 'stations': [[0, 2.35, 0.25], [0.55, 2.35, 0.25], [0.56, 2.1, 0.25], [0.62, 2.1, 0.25]], 'parent': 'head'}, 'carbon_steel', [0, 1.2, 0])
part('lidlining', 'revolve', 'Lid lining (ceramic fibre)', '', [], (0, LT + 0.05, 0), {'axis': 'y', 'cutaway': CUT + 4, 'stations': [[0, 2.15, 0.28], [0.3, 2.15, 0.28]], 'parent': 'head'}, 'insulation', [0, 1.2, 0])
part('burner', 'revolve', 'Gas burner (fires down into the ladle)', '10', [], (0, LT - 0.1, 0),
     {'axis': 'y', 'stations': [[0, 0.16, 0], [0.4, 0.22, 0], [0.42, 0.34, 0], [1.6, 0.34, 0], [1.62, 0.2, 0], [1.9, 0.2, 0]], 'parent': 'head'}, 'stainless', [0, 2.4, 0])
part('flame', 'flame', 'Burner flame', '', [3.0, 0.75], (0, LT - 0.12, 0), {'dir': '-y', 'fuel': 'gas', 'sparks': 4, 'parent': 'head', 'explode': None,
     'motion': keys(scale='xyz', keys=[[0, 0], [7.3, 0], [7.8, 1], [23.3, 1], [23.8, 0]])})

# ---------- flue gas out of the lid, through the recuperator, up the stack ----------
RX, RZ = -2.3, -1.25          # recuperator axis (hangs beside the arm)
RB, RTOP = LT + 0.9, LT + 5.4  # recuperator shell bottom / top
pipe('flue', 'Flue gas duct (lid outlet → recuperator)', '11', 0.55, [(1.3, LT + 0.6, -0.7), (1.3, LT + 1.35, -0.7), (0.4, LT + 1.35, RZ), (RX + 0.75, LT + 1.35, RZ)], 'insulation', [0.8, 1.6, -0.6], parent='head')
part('recup', 'revolve', 'Recuperator shell (flue gas rises outside the tubes)', '12', [], (RX, RB, RZ),
     {'axis': 'y', 'cutaway': CUT, 'stations': [[0, 0.75, 0.68], [4.5, 0.75, 0.68]], 'parent': 'head'}, 'insulation', [0, 1.6, -1.6])
part('tubes', 'array', 'Air tubes (air flows down inside them: counter-flow)', '13', [], (RX, RB + 2.25, RZ),
     {'of': {'type': 'revolve', 'params': {'axis': 'y', 'stations': [[-2.1, 0.07, 0.055], [2.1, 0.07, 0.055]]}}, 'count': 10, 'radius': 0.42, 'axis': 'y', 'parent': 'head'}, 'stainless', [0, 1.6, -2.6])
part('recupcap', 'revolve', 'Recuperator air headers (top in, bottom out)', '', [], (RX, RB - 0.35, RZ),
     {'axis': 'y', 'stations': [[0, 0.75, 0], [0.35, 0.75, 0]], 'parent': 'head'}, 'carbon_steel', [0, 1.6, -1.6])
part('recuptop', 'revolve', '', '', [], (RX, RTOP, RZ), {'axis': 'y', 'stations': [[0, 0.75, 0], [0.35, 0.75, 0]], 'parent': 'head'}, 'carbon_steel', [0, 1.6, -1.6])
pipe('stack', 'Stack (cooled flue gas out)', '14', 0.5, [(RX + 0.65, RTOP - 0.4, RZ), (RX + 1.4, RTOP - 0.4, RZ), (RX + 1.4, RTOP + 2.4, RZ)], 'carbon_steel', [0.6, 2.4, -1.6], parent='head')

HOTAIR = [(RX, RB + 0.15, RZ + 0.5), (RX, RB + 0.15, -0.3), (-0.6, RB + 0.15, -0.3), (-0.3, RB + 0.15, 0)]
# ---------- combustion air: fan -> recuperator tubes (top) -> hot air to the burner ----------
part('fan', 'blower', 'Combustion air fan', '15', [0.9, 0.5], (RX - 1.3, ARMY + 1.1, RZ - 0.4), {'axis': 'x', 'parent': 'head'}, None, [-0.8, 1.6, -1.6])
pipe('airin', 'Cold air to the recuperator', '', 0.36, [(RX - 0.9, ARMY + 1.1, RZ - 0.6), (RX - 0.9, RTOP + 0.6, RZ - 0.6), (RX, RTOP + 0.6, RZ - 0.3), (RX, RTOP + 0.35, RZ)], 'carbon_steel', [-0.4, 1.6, -1.6], parent='head', color='#2f6fd6')
pipe('hotair', 'Hot air main (recuperator → burner)', '16', 0.4, HOTAIR, 'insulation', [0, 2.0, -0.8], parent='head', color='#e8893a')

# ---------- natural gas train ----------
GAS = '#d9b23a'
pipe('gasfix', 'Natural gas supply (fixed)', '17', 0.14, [(-7.5, 0.6, 2.2), (CX - 0.4, 0.6, 2.2), (CX - 0.4, 0.6, 0.6), (CX - 0.4, ARMY + 1.0, 0.6), (CX, ARMY + 1.0, 0.6)], 'painted_green', [0, 0, 0], color=GAS, open='start')
part('valves', 'valve', 'Gas safety shut-off valve 1 (double block and bleed)', '18', [0.14], (-6.95, 0.6, 2.2), {'kind': 'ball', 'operator': 'actuator'}, None, [0, 0, 0.8])
part('valves2', 'valve', 'Gas safety shut-off valve 2', '', [0.14], (-6.0, 0.6, 2.2), {'kind': 'ball', 'operator': 'actuator'}, None, [0, 0, 0.8])
part('bleed', 'valve', 'Bleed valve: vents the gas trapped between the two shut-off valves', '', [0.03], (-6.48, 0.86, 2.2), {'kind': 'ball', 'operator': 'motor', 'open': 0}, None, [0, 0.4, 0.8], rot=[0, 0, 90])
part('fcv', 'valve', 'Gas flow control valve (sets the burner firing rate)', '', [0.14], (-5.25, 0.6, 2.2), {'kind': 'control'}, None, [0, 0, 0.8])
pipe('gasarm', 'Gas line on the arm', '', 0.12, [(CX, ARMY + 1.0, 0.6), (CX + 0.6, ARMY + 1.0, 0.45), (0, ARMY + 1.0, 0.45), (0, LT + 2.1, 0.45), (0, LT + 1.85, 0.1)], 'painted_green', [0, 2.4, 0], parent='head', color=GAS)

# ---------- markers (flows show only while the burner fires) ----------
mark('onfix', 'Burner on (marker, fixed)', (CX, 1, 0), ON)
mark('onhead', 'Burner on (marker, on the arm)', (CX, ARMY, 0), ON, 'head')

# ---------- flows ----------
AIR, HOT, FLUE, FLUEC = '#9ed8ff', '#ff9a4a', '#ff5a1a', '#8a8a8a'
route('natural gas (fixed line)', 'fuel_gas', [(-7.5, 0.6, 2.2), (CX - 0.4, 0.6, 2.2), (CX - 0.4, 0.6, 0.6), (CX - 0.4, ARMY + 1.0, 0.6), (CX, ARMY + 1.0, 0.6)], GAS, follow='onfix', radius=0.08, spacing=0.5)
route('natural gas to the burner', 'fuel_gas', [(CX, ARMY + 1.0, 0.6), (CX + 0.6, ARMY + 1.0, 0.45), (0, ARMY + 1.0, 0.45), (0, LT + 2.1, 0.45), (0, LT + 1.85, 0.1)], GAS, follow='onhead', radius=0.08, spacing=0.5)
for k, a in enumerate((200, 280, 20)):
    route(f'hot combustion gas in the ladle {k+1}', 'flue_gas', [(0, LT - 0.6, 0), (0, LY + 1.2, 0), P3(0.9, LY + 0.9, a), P3(1.3, LY + 1.6, a), P3(1.35, LT - 0.6, a), (1.3, LT + 0.2, -0.7), (1.3, LT + 0.6, -0.7)], FLUE, follow='onhead', radius=0.12, spacing=0.55)
route('flue gas through the recuperator', 'flue_gas', [(1.3, LT + 0.6, -0.7), (1.3, LT + 1.35, -0.7), (0.4, LT + 1.35, RZ), (RX + 0.75, LT + 1.35, RZ), (RX + 0.5, RB + 0.8, RZ + 0.1), (RX + 0.45, RTOP - 0.6, RZ + 0.1), (RX + 0.65, RTOP - 0.4, RZ), (RX + 1.4, RTOP - 0.4, RZ), (RX + 1.4, RTOP + 2.4, RZ)],
      FLUE, FLUEC, follow='onhead', radius=0.16, spacing=0.6)
route('combustion air through the recuperator', 'air', [(RX - 1.3, ARMY + 1.1, RZ - 0.4), (RX - 0.9, ARMY + 1.1, RZ - 0.6), (RX - 0.9, RTOP + 0.6, RZ - 0.6), (RX, RTOP + 0.6, RZ - 0.3), (RX, RTOP + 0.2, RZ),
      (RX - 0.42, RTOP - 0.2, RZ), (RX - 0.42, RB + 0.2, RZ), (RX, RB + 0.15, RZ + 0.1)] + HOTAIR, AIR, HOT, follow='onhead', radius=0.13, spacing=0.55)

KEY = [[GAS, 'Natural gas to the burner'], [AIR, 'Combustion air: cold from the fan …'], [HOT, '… preheated in the recuperator tubes, then to the burner'],
       [FLUE, 'Hot combustion gas: down into the ladle, up the walls, out through the lid …'], [FLUEC, '… gives its heat to the air in the recuperator, then leaves by the stack'],
       ['#ff7a2a', 'Hot face of the lining warming up']]

TOPICS = [
    {'id': 'ladle', 'name': 'Burner, lid and ladle lining',
     'note': 'The lid closes the ladle so the burner heats the lining, not the shop. A cold, dry lining needs hours: in one published model the hot face rose quickly but the cold face stayed below 100 °C after about 5.5 h, and the bricks went on taking heat for up to 12 h (Fruehan Fig. 11.4 and 11.5). Most preheaters reach a hot face of about 1000–1100 °C (Fruehan Fig. 4.29). Heating too fast causes a steep temperature gradient, shell stress and thermal shock. Between heats, a lid or cover on the ladle keeps the heat in.',
     'parts': ['ladle', 'lining', 'bottom', 'hotface', 'lid', 'lidlining', 'burner', 'flame', 'hanger1', 'hanger2', 'hanger3', 'gasarm', 'onhead'],
     'flows': ['natural gas to the burner', 'hot combustion gas in the ladle 1', 'hot combustion gas in the ladle 2', 'hot combustion gas in the ladle 3'],
     'explode': {'lid': [0, 2.2, 0], 'lidlining': [0, 1.6, 0], 'burner': [0, 3.4, 0], 'hanger1': [0, 2.2, 0], 'hanger2': [0, 2.2, 0], 'hanger3': [0, 2.2, 0], 'gasarm': [0, 3.4, 0], 'lining': [0, 0, 0], 'bottom': [0, -0.8, 0], 'hotface': [0, 0, 0]},
     'key': [['#ff5a1a', 'Hot combustion gas inside the ladle'], ['#ff7a2a', 'Hot face of the lining warming up'], [GAS, 'Natural gas']]},
    {'id': 'recup', 'name': 'Recuperator (air preheating)',
     'note': 'A recuperator is a gas-to-air heat exchanger: the flue gas leaving the ladle heats the combustion air going to the burner, so less gas is burned for the same heat. Here it is counter-flow: air enters at the top and flows down inside the tubes, gas rises outside them. Counter-flow gives the highest air preheat; cross-flow gives the best heat-transfer rate per m² (Fruehan §6). The saving grows with the flue gas temperature and the air preheat temperature (Fruehan Fig. 6.4). Hotter air may need a new burner, larger air lines with expansion joints, a bigger fan and recuperator protection (Energy Management Handbook §8.8.2).',
     'parts': ['recup', 'tubes', 'recupcap', 'recuptop', 'flue', 'stack', 'fan', 'airin', 'hotair', 'burner', 'onhead'],
     'flows': ['flue gas through the recuperator', 'combustion air through the recuperator'],
     'explode': {'recup': [0, 0, -1.8], 'tubes': [0, 0, -3.2], 'recupcap': [0, -1.0, -1.8], 'recuptop': [0, 1.0, -1.8], 'stack': [0, 1.6, -1.8], 'fan': [-1.2, 0, -1.8], 'airin': [-0.6, 0.8, -1.8]},
     'key': [[AIR, 'Cold combustion air …'], [HOT, '… hot air to the burner'], [FLUE, 'Flue gas in (hot) …'], [FLUEC, '… flue gas out to the stack (cooler)']]},
]

save('ladle-preheater.json', {
    'title': 'Ladle preheater with recuperator (vertical)',
    'source': 'Generic vertical ladle preheater, not a specific maker. Ladle heating practice: The Making, Shaping and Treating of Steel (Fruehan, 1998) §4.5 and §11.2.1 (preheaters horizontal or vertical, Fig. 4.34; lining temperatures Fig. 11.4–11.6). Recuperators: Fruehan §6 (Fig. 6.4, flow types); Energy Management Handbook (2018) §8.8.2.',
    'units': 'm',
    'notes': 'Ladle about 4 m tall and 4 m across (a 100–120 t class); sizes are illustrative. The cycle is compressed to 30 s: a real preheat of a cold ladle takes many hours, and a hot ladle between heats is kept warm for minutes to an hour. Flue gas, burner and recuperator hang on the swing arm so they move with the lid.',
    'exNote': 'Vertical ladle preheater: the ladle car brings the ladle in, the lid swings over and lowers, the burner fires down into the ladle, and the flue gas leaves through the lid into a counter-flow recuperator that preheats the combustion air. Use “Show only” for the burner and lining, or for the recuperator.',
    'key': KEY,
    'cycle': [['0–4 s', 'ladle car brings the ladle in'], ['4–7 s', 'lid swings over and lowers'], ['7.5–23.5 s', 'burner on: gas heats the lining; flue gas heats the air in the recuperator'], ['24–26.5 s', 'lid lifts and swings away'], ['26.5–29.5 s', 'hot ladle leaves for the EAF']]},
    TOPICS, cycle=30)
