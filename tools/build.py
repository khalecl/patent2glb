import base64,json
import os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S=os.path.join(ROOT,'src')+'/'
p=open(S+'page.html').read()
ex=json.dumps(json.load(open(S+'example.json')),separators=(',',':')).replace('<','\\u003c')
uri=lambda f:'data:image/jpeg;base64,'+base64.b64encode(open(S+'img/'+f,'rb').read()).decode()
ex2=json.dumps(json.load(open(os.path.join(ROOT,'examples','us4040477-heat-recovery.json'))),separators=(',',':')).replace('<','\\u003c')
ex3=json.dumps(json.load(open(os.path.join(ROOT,'examples','prompt-example.json'))),separators=(',',':')).replace('<','\\u003c')
ex4=json.dumps(json.load(open(os.path.join(ROOT,'examples','gas-turbine-generic.json'))),separators=(',',':')).replace('<','\\u003c')
ex5=json.dumps(json.load(open(os.path.join(ROOT,'examples','pump-jack.json'))),separators=(',',':')).replace('<','\\u003c')
ex6=json.dumps(json.load(open(os.path.join(ROOT,'examples','pumps-motors.json'))),separators=(',',':')).replace('<','\\u003c')
ex7=json.dumps(json.load(open(os.path.join(ROOT,'examples','eaf-operating-cycle.json'))),separators=(',',':')).replace('<','\\u003c')
ex9=json.dumps(json.load(open(os.path.join(ROOT,'examples','eaf-detailed.json'))),separators=(',',':'),ensure_ascii=False).replace('<','\\u003c')
ex8=json.dumps(json.load(open(os.path.join(ROOT,'examples','dri-plant.json'))),separators=(',',':'),ensure_ascii=False).replace('<','\\u003c')
EXX={}
for k,f in (('whr','eaf-heat-recovery.json'),('lp','ladle-preheater.json'),('ca','compressed-air.json'),('site','plant-q-site.json'),('lfc','ladle-caster.json'),('sub','plant-substation.json'),('chain','power-chain.json'),('dcv','directional-valve.json'),('wrk','worker-closes-valve.json'),('lib','parts-library.json'),('cem','cement-plant.json'),('hall','workshop-hall.json'),('fx','effects.json')):
    fp=os.path.join(ROOT,'examples',f)
    if os.path.exists(fp): EXX[k]=json.load(open(fp))
VJ=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','voice','voice.json')))   # spoken sentences, tools/make_voice.py
for k,v in VJ.items():
    for s in EXX.get(k,{}).get('meta',{}).get('tour',[]):
        q=v.get(s['part'])
        if q and q[3]==s['say']:s.update(audio=q[0],secs=q[1],mouth=q[2],words=q[4])
exx=json.dumps(EXX,separators=(',',':'),ensure_ascii=False).replace('<','\\u003c')
p=p.replace('/*EXAMPLESX*/',exx)
ARD=os.path.join(ROOT,'ar'); arp=sorted(d for d in os.listdir(ARD) if os.path.exists(os.path.join(ARD,d,'model.glb'))) if os.path.isdir(ARD) else []
p=p.replace('/*ARPAGES*/',json.dumps(arp))
# ready-made real objects (props/, tools/props): names, sizes and which way they face go into the pages; the shapes are loaded when used
import sys,hashlib;sys.path.insert(0,os.path.join(ROOT,'tools','props'))
from items import SHOW,GROUPS
_X=json.load(open(os.path.join(ROOT,'props','index.json')));PROPDEF={k:dict(name=n,size=_X[k]['size'],turn=t,wall=w,paint=c,tip=tip,v=hashlib.md5(open(os.path.join(ROOT,'props',k+'.glb'),'rb').read()).hexdigest()[:6]) for k,(n,t,w,c,tip) in SHOW.items()}
CODE=open(S+'model.js').read()+'\n'+open(S+'props.js').read().replace('{/*PROPDEF*/}',json.dumps(PROPDEF,separators=(',',':')))+'\n'+open(S+'worker.js').read()+'\n'+open(S+'fx.js').read().replace('/*FXV*/',hashlib.md5(b''.join(open(os.path.join(ROOT,'fx',x),'rb').read() for x in sorted(os.listdir(os.path.join(ROOT,'fx'))) if x.endswith('.webp'))).hexdigest()[:6])
PLIST=', '.join('"%s"%s'%(k,'*' if v['wall'] else '') for k,v in PROPDEF.items())
p=p.replace('/*PROPLIST*/',PLIST)
p=p.replace('/*EXAMPLE8*/',ex9).replace('/*EXAMPLE7*/',ex8).replace('/*EXAMPLE6*/',ex7).replace('/*EXAMPLE5*/',ex6).replace('/*EXAMPLE4*/',ex5).replace('/*EXAMPLE3*/',ex4).replace('/*EXAMPLE*/',ex).replace('/*EXAMPLE2*/',ex2).replace('/*PROMPTEX*/',ex3).replace('/*MODEL*/',CODE).replace('/*LAYOUT*/',open(S+'layout.js').read()).replace('/*LAYOUTUI*/',open(S+'layout-ui.js').read())
p=p.replace('{{SHEET}}',uri('sheet.jpg')).replace('{{PHOTO}}',uri('photo.jpg')).replace('{{FIG2}}',uri('fig2.jpg')).replace('{{HR}}',uri('hr-sheets.jpg'))
import hashlib,re as _re
_h=lambda *f:hashlib.md5(b''.join(open(os.path.join(ROOT,x),'rb').read() for x in f)).hexdigest()[:8]
WID=_h('src/worker.js','src/props.js','props/index.json','worker/worker.json','worker/head.jpg','worker/suit.jpg','worker/suit_n.jpg','worker/moves.json','worker/captures.json')   # new worker files get a new address, so no phone keeps an old man
p=p.replace('?v=WID','?v='+WID);MID=hashlib.md5(p.encode()).hexdigest()[:8];p=p.replace('/*BUILDID*/',MID)
open(os.path.join(ROOT,'index.html'),'w').write(p); print(len(p))
# Assembly editor page: ae/index.html (same part builders, the type notes from the main page)
import re
td=re.search(r"const TYPES_DOC = `(.*?)`;",open(S+'page.html').read(),re.S)
# palette defaults for the Assembly editor: one real part per type from the examples, cleaned of links to other parts
EXD=os.path.join(ROOT,'examples'); pal={}
DROP={'parent','from','to','via','follow','path','motion','portRefs','actuatorRef'}
for f in ['parts-library.json']+sorted(x for x in os.listdir(EXD) if x.endswith('.json') and x not in('parts-library.json','prompt-example.json')):
    for pp in json.load(open(os.path.join(EXD,f))).get('parts',[]):
        t=pp.get('type')
        if not t or t in pal or t=='glb': continue
        q={k:v for k,v in (pp.get('params') or {}).items() if k not in DROP}
        pts=q.get('points')
        if isinstance(pts,list) and pts and all(isinstance(a,list) for a in pts): o=pts[0]; q['points']=[[round(a[i]-o[i],4) for i in range(3)] for a in pts]
        e={'type':t,'size':pp.get('size',[]),'params':q}
        for k in ('finish','color'):
            if pp.get(k): e[k]=pp[k]
        pal[t]=e
OVR={'pipe':{'size':[0.1],'params':{'points':[[0,0,0],[1.2,0,0],[1.2,0.8,0]]}},'casing':{'size':[2,1.5,1],'params':{'wall':0.06}},
 'structure':{'size':[4,6,4],'params':{'kind':'frame','bays':[1,1],'levels':2,'member':0.2}},'finned_coil':{'size':[2,1,0.6],'params':{'passes':4,'circuits':2}},
 'radiator':{'size':[0.7,0.5,0.04],'params':{'tanks':'side','cap':True}},'header':{'size':[2,0.2],'params':{'axis':'x'}},'valve3':{'size':[0.1],'params':{}},
 'shaft_furnace':{'size':[],'params':{}},'reformer':{'size':[],'params':{}},'vessel':{'size':[],'params':{'diameter':2,'height':6}},'stack':{'size':[],'params':{'height':20}},
 'compressor_group':{'size':[],'params':{'count':2}},'heat_recovery':{'size':[],'params':{'length':6,'height':6,'depth':4}},'flame':{'size':[1.3,0.45],'params':{'dir':[0,1,0],'fuel':'gas'}},
 'gear':{'size':[0.12,0.03],'params':{'teeth':24,'axis':'z'}},
 'bucket_trap':{'size':[0.025],'params':{}},'safety_valve':{'size':[0.05],'params':{}},'cooling_tower':{'size':[4,4,5],'params':{'kind':'counterflow'}},'tray_column':{'size':[1.2,6],'params':{'trays':6,'tray':'valve'}},'elbow':{'size':[0.1143],'params':{}},'tee':{'size':[0.1143],'params':{}},'reducer':{'size':[0.1683,0.1143],'params':{}},'cap':{'size':[0.1143],'params':{}},'flange':{'size':[0.1143],'params':{}},'bellows':{'size':[0.1683,0.4],'params':{}},'strainer':{'size':[0.1143],'params':{}},'support':{'size':[0.1683],'params':{'kind':'shoe'}},'gauge':{'size':[0.1],'params':{}},'thermowell':{'size':[0.25,0.022],'params':{}},'orifice':{'size':[0.1683],'params':{}},'flowmeter':{'size':[0.1143],'params':{}},'transmitter':{'size':[],'params':{}},'level_gauge':{'size':[1.2],'params':{}},'shaft':{'size':[0.8,0.05],'params':{'axis':'x'}}}
OVR.update({'ahu':{'size':[1.5,1.5],'params':{}},'chiller':{'size':[3.6],'params':{'kind':'screw'}},'fcu':{'size':[1.1],'params':{}},'vav_box':{'size':[0.25],'params':{}},'air_terminal':{'size':[0.595],'params':{'kind':'square'},'view':[0.9,-0.8,1.2]},
 'air_duct':{'size':[0.5,0.3,1.5],'params':{}},'duct_fitting':{'size':[0.5,0.3],'params':{'kind':'elbow'}},'damper':{'size':[0.5,0.4],'params':{'kind':'volume'}},'refrigerant_compressor':{'size':[0.17],'params':{'kind':'scroll'}},'expansion_valve':{'size':[0.012],'params':{}},
 'receiver':{'size':[0.2,0.7],'params':{}},'filter_drier':{'size':[0.016],'params':{}},'sight_glass':{'size':[0.016],'params':{}},'fire_tube_boiler':{'size':[2,4.2],'params':{}},'expansion_tank':{'size':[0.6,1.2],'params':{}},'air_separator':{'size':[0.1143],'params':{}}})
# PRE: ready-made palette items (key -> a type with its settings, a name, a tip and an optional thumbnail view); listed by key in CATS (src/ae.html)
PRE={
 'ahu_mixing':{'type': 'ahu', 'name': 'Mixing box', 'size': [1.2, 1.2], 'params': {'sections': ['mixing']}, 'tip': 'AHU section: outdoor and return air meet through opposed dampers'},
 'ahu_filter':{'type': 'ahu', 'name': 'Panel filter section', 'size': [1.2, 1.2], 'params': {'sections': ['filter']}, 'tip': 'AHU section: pleated pre-filter'},
 'ahu_bag_filter':{'type': 'ahu', 'name': 'Bag filter section', 'size': [1.2, 1.2], 'params': {'sections': ['bag_filter']}, 'tip': 'AHU section: fine filter bags'},
 'ahu_cooling_coil':{'type': 'ahu', 'name': 'Cooling coil section', 'size': [1.2, 1.2], 'params': {'sections': ['cooling_coil']}, 'tip': 'AHU section: chilled-water coil, droplet eliminator, drain pan and U-trap'},
 'ahu_heating_coil':{'type': 'ahu', 'name': 'Heating coil section', 'size': [1.2, 1.2], 'params': {'sections': ['heating_coil']}, 'tip': 'AHU section: hot-water coil with control valve'},
 'ahu_humidifier':{'type': 'ahu', 'name': 'Humidifier section', 'size': [1.2, 1.2], 'params': {'sections': ['humidifier']}, 'tip': 'AHU section: steam lances'},
 'ahu_heat_wheel':{'type': 'ahu', 'name': 'Heat wheel section', 'size': [1.2, 1.2], 'params': {'sections': ['heat_wheel']}, 'tip': 'AHU section: heat-recovery wheel between exhaust and supply air'},
 'ahu_fan':{'type': 'ahu', 'name': 'Fan section', 'size': [1.2, 1.2], 'params': {'sections': ['fan']}, 'tip': 'AHU section: plug fan on spring isolators'},
 'ahu_silencer':{'type': 'ahu', 'name': 'Silencer section', 'size': [1.2, 1.2], 'params': {'sections': ['silencer']}, 'tip': 'AHU section: sound-absorbing splitters'},
 'ahu_recovery':{'type': 'ahu', 'name': 'AHU with heat wheel', 'size': [1.6, 1.2], 'params': {'sections': ['filter', 'bag_filter', 'heat_wheel', 'cooling_coil', 'heating_coil', 'fan']}, 'tip': 'Two-deck air-handling unit: exhaust air pre-cools or pre-heats the supply air through a wheel'},
 'chiller_centrifugal':{'type': 'chiller', 'name': 'Centrifugal chiller', 'size': [4.4], 'params': {'kind': 'centrifugal'}, 'tip': 'Water-cooled chiller: impeller, volute, guide vanes, gear, evaporator and condenser'},
 'chiller_air':{'type': 'chiller', 'name': 'Air-cooled chiller', 'size': [4.8], 'params': {'kind': 'air_cooled'}, 'tip': 'V condenser coils with fans on top, two screw compressors, evaporator barrel'},
 'fcu_cassette':{'type': 'fcu', 'name': 'Cassette unit (4-way)', 'size': [0.95], 'params': {'kind': 'cassette'}, 'tip': 'Ceiling cassette: turbo fan, coil ring, four air outlets'},
 'duct_round':{'type': 'air_duct', 'name': 'Round (spiral) duct', 'size': [0.3, 1.5], 'params': {'shape': 'round'}, 'tip': 'Spiral duct with a window that shows the air'},
 'duct_flex':{'type': 'air_duct', 'name': 'Flexible duct', 'size': [0.25, 1.2], 'params': {'shape': 'flex'}, 'tip': 'Insulated flexible duct with a wire helix'},
 'duct_elbow_vanes':{'type': 'duct_fitting', 'name': 'Square elbow + vanes', 'size': [0.5, 0.4], 'params': {'vanes': True}, 'tip': 'Mitred elbow with turning vanes'},
 'duct_elbow_round':{'type': 'duct_fitting', 'name': 'Round elbow', 'size': [0.3], 'params': {'shape': 'round'}, 'tip': 'Segmented round elbow'},
 'duct_tee':{'type': 'duct_fitting', 'name': 'Duct tee', 'size': [0.5, 0.3], 'params': {'kind': 'tee'}},
 'duct_reducer':{'type': 'duct_fitting', 'name': 'Duct reducer', 'size': [0.5, 0.3], 'params': {'kind': 'reducer'}},
 'duct_transition':{'type': 'duct_fitting', 'name': 'Rect-to-round piece', 'size': [0.5, 0.3], 'params': {'kind': 'transition'}},
 'duct_offset':{'type': 'duct_fitting', 'name': 'Duct offset (S)', 'size': [0.5, 0.3], 'params': {'kind': 'offset'}},
 'duct_cap':{'type': 'duct_fitting', 'name': 'Duct end cap', 'size': [0.5, 0.3], 'params': {'kind': 'cap'}},
 'duct_wye':{'type': 'duct_fitting', 'name': '45° branch (round)', 'size': [0.3], 'params': {'kind': 'wye', 'shape': 'round'}, 'tip': 'Low-loss 45° branch'},
 'damper_motorized':{'type': 'damper', 'name': 'Motorised damper', 'size': [0.5, 0.45], 'params': {'kind': 'motorized'}, 'tip': 'Control damper with electric actuator'},
 'damper_fire':{'type': 'damper', 'name': 'Fire damper', 'size': [0.5, 0.45], 'params': {'kind': 'fire'}, 'tip': 'Curtain fire damper in a fire-rated wall: the fusible link melts and the curtain drops'},
 'damper_smoke':{'type': 'damper', 'name': 'Fire / smoke damper', 'size': [0.5, 0.45], 'params': {'kind': 'smoke'}, 'tip': 'Multi-blade damper with spring-return actuator and thermal fuse'},
 'damper_backdraft':{'type': 'damper', 'name': 'Backdraft damper', 'size': [0.5, 0.45], 'params': {'kind': 'backdraft'}, 'tip': 'Opens with the air, shuts on reverse flow'},
 'damper_round':{'type': 'damper', 'name': 'Round damper', 'size': [0.25], 'params': {'shape': 'round'}, 'tip': 'Single-blade round balancing damper'},
 'term_round':{'type': 'air_terminal', 'name': 'Round diffuser', 'size': [0.5], 'params': {'kind': 'round'}, 'tip': 'Cone diffuser', 'view': [0.9, -0.8, 1.2]},
 'term_linear':{'type': 'air_terminal', 'name': 'Linear slot diffuser', 'size': [1.2], 'params': {'kind': 'linear'}, 'tip': 'Slot diffuser with plenum box', 'view': [0.9, -0.8, 1.2]},
 'term_swirl':{'type': 'air_terminal', 'name': 'Swirl diffuser', 'size': [0.595], 'params': {'kind': 'swirl'}, 'tip': 'Radial slots give fast mixing', 'view': [0.9, -0.8, 1.2]},
 'term_supply_grille':{'type': 'air_terminal', 'name': 'Supply grille', 'size': [0.4, 0.2], 'params': {'kind': 'supply_grille'}, 'tip': 'Double-deflection wall grille with volume damper'},
 'term_return_grille':{'type': 'air_terminal', 'name': 'Return grille', 'size': [0.595, 0.595], 'params': {'kind': 'return_grille'}, 'tip': 'Egg-crate ceiling grille', 'view': [0.9, -0.8, 1.2]},
 'term_jet':{'type': 'air_terminal', 'name': 'Jet nozzle', 'size': [0.25], 'params': {'kind': 'jet'}, 'tip': 'Long-throw nozzle for halls'},
 'compressor_recip':{'type': 'refrigerant_compressor', 'name': 'Reciprocating compressor', 'size': [0.6], 'params': {'kind': 'reciprocating'}, 'tip': 'Semi-hermetic: pistons, reed valves, crankshaft and motor'},
 'receiver_h':{'type': 'receiver', 'name': 'Receiver (horizontal)', 'size': [0.25, 1], 'params': {'horizontal': True}, 'tip': 'Liquid refrigerant receiver'},
 'boiler_hw':{'type': 'fire_tube_boiler', 'name': 'Hot-water boiler', 'size': [1.6, 3.4], 'params': {'medium': 'hot_water'}, 'tip': 'Three-pass fire-tube boiler for hot water'},
 'exp_diaphragm':{'type': 'expansion_tank', 'name': 'Expansion tank (diaphragm)', 'size': [0.5, 1], 'params': {'kind': 'diaphragm'}, 'tip': 'Diaphragm between the water and the gas'}}
OVR.update({'genset': {'size': [], 'params': {'cylinders': 12}, 'view': [0.35, 0.45, 1.3]}, 'distribution_board': {'size': [], 'params': {'ways': 8}, 'view': [0.5,0.25,1.2]}, 'vsd': {'size': [0.33], 'params': {}}, 'ups': {'size': [], 'params': {}, 'view': [0.02,0.25,1.3]}, 'battery': {'size': [], 'params': {'volts': 12}}, 'plc_panel': {'size': [0.8, 1.2, 0.3], 'params': {}, 'view': [0.5,0.25,1.2]}, 'energy_meter': {'size': [], 'params': {}}, 'post_insulator': {'size': [], 'params': {'kv': 132}}, 'disconnector': {'size': [], 'params': {'kv': 132}}, 'busbar': {'size': [8], 'params': {'kv': 132}}, 'earthing_grid': {'size': [9, 6], 'params': {}}, 'cable_tray': {'size': [0.3, 0.1, 2], 'params': {}}, 'cable_gland': {'size': [0.025], 'params': {}}, 'junction_box': {'size': [], 'params': {}}, 'power_cable': {'size': [0.05], 'params': {}}, 'cable_drum': {'size': [1.6, 0.9], 'params': {}}, 'pv_array': {'size': [], 'params': {'rows': 2, 'cols': 10}}, 'pv_inverter': {'size': [], 'params': {}}, 'light_fitting': {'size': [], 'params': {'kind': 'panel'}, 'view': [0.6, -0.6, 1.2]}})
PRE.update({
 'genset_4':{'type': 'genset', 'name': 'Generator set, 4 cylinders', 'size': [], 'params': {'cylinders': 4}, 'tip': 'Diesel generator: in line, about 60 kVA; heads, crank and firing order are real', 'view': [0.35, 0.45, 1.3]},
 'genset_6':{'type': 'genset', 'name': 'Generator set, 6 cylinders', 'size': [], 'params': {'cylinders': 6}, 'tip': 'Diesel generator: in line, about 500 kVA; heads, crank and firing order are real', 'view': [0.35, 0.45, 1.3]},
 'genset_8':{'type': 'genset', 'name': 'Generator set, 8 cylinders', 'size': [], 'params': {'cylinders': 8}, 'tip': 'Diesel generator: V8, about 1000 kVA; heads, crank and firing order are real', 'view': [0.35, 0.45, 1.3]},
 'genset_16':{'type': 'genset', 'name': 'Generator set, 16 cylinders', 'size': [], 'params': {'cylinders': 16}, 'tip': 'Diesel generator: V16, about 2000 kVA; heads, crank and firing order are real', 'view': [0.35, 0.45, 1.3]},
 'db_single':{'type': 'distribution_board', 'name': 'Consumer unit', 'size': [], 'params': {'kind': 'single'}, 'view': [0.5,0.25,1.2], 'tip': 'Single-phase board: main switch, RCD and MCBs'},
 'ups_battery':{'type': 'ups', 'name': 'UPS on battery', 'size': [], 'params': {'mode': 'battery'}, 'view': [0.02,0.25,1.3], 'tip': 'Mains failed: the batteries feed the load'},
 'battery_2v':{'type': 'battery', 'name': 'Battery cell (2 V)', 'size': [], 'params': {'volts': 2}, 'tip': 'One lead-acid cell: 4 positive and 5 negative plates'},
 'meter_din':{'type': 'energy_meter', 'name': 'Energy meter (DIN rail)', 'size': [], 'params': {'kind': 'din'}, 'tip': 'kWh meter with three ring CTs'},
 'disc_double':{'type': 'disconnector', 'name': 'Disconnector, double break', 'size': [], 'params': {'kv': 230, 'kind': 'double_break'}, 'tip': 'The middle insulator turns and opens both ends'},
 'post_silicone':{'type': 'post_insulator', 'name': 'Post insulator (silicone)', 'size': [], 'params': {'kv': 132, 'material': 'silicone'}, 'tip': 'Composite insulator: light, sheds salt and dust'},
 'busbar_flat':{'type': 'busbar', 'name': 'Copper busbars (LV)', 'size': [], 'params': {'kind': 'flat'}, 'tip': 'L1 L2 L3 N PE with supports and a bolted joint', 'view': [0.4, 0.9, 1]},
 'busbar_trunking':{'type': 'busbar', 'name': 'Busbar trunking', 'size': [], 'params': {'kind': 'trunking'}, 'tip': 'Sandwich busduct with joint pack and tap-off box'},
 'tray_perforated':{'type': 'cable_tray', 'name': 'Cable tray', 'size': [], 'params': {'kind': 'perforated'}, 'tip': 'Perforated tray'},
 'tray_basket':{'type': 'cable_tray', 'name': 'Wire basket', 'size': [], 'params': {'kind': 'basket'}, 'tip': 'Wire-mesh tray'},
 'tray_trunking':{'type': 'cable_tray', 'name': 'Cable trunking', 'size': [], 'params': {'kind': 'trunking'}, 'tip': 'Closed trunking with lid'},
 'ladder_elbow':{'type': 'cable_tray', 'name': 'Cable ladder elbow', 'size': [], 'params': {'shape': 'elbow'}, 'tip': 'Flat 90° bend'},
 'ladder_riser':{'type': 'cable_tray', 'name': 'Cable ladder riser', 'size': [], 'params': {'shape': 'riser'}, 'tip': 'Turns up'},
 'ladder_tee':{'type': 'cable_tray', 'name': 'Cable ladder tee', 'size': [], 'params': {'shape': 'tee'}, 'tip': 'Branch'},
 'jb_exd':{'type': 'junction_box', 'name': 'Junction box Ex d', 'size': [], 'params': {'kind': 'exd'}, 'tip': 'Flameproof box with threaded cover'},
 'cable_mv1':{'type': 'power_cable', 'name': 'MV cable, 1 core', 'size': [], 'params': {'kind': 'mv_1c'}, 'tip': 'XLPE, semiconducting layers, copper screen'},
 'cable_mv3':{'type': 'power_cable', 'name': 'MV cable, 3 cores', 'size': [], 'params': {'kind': 'mv_3c'}, 'tip': 'Three screened cores, steel-wire armour'},
 'cable_hv':{'type': 'power_cable', 'name': 'HV cable', 'size': [], 'params': {'kind': 'hv_1c'}, 'tip': '132 kV class with lead sheath'},
 'cable_control':{'type': 'power_cable', 'name': 'Control cable', 'size': [], 'params': {'kind': 'control'}, 'tip': '12 numbered cores'},
 'pv_module':{'type': 'pv_array', 'name': 'Solar module (layers)', 'size': [], 'params': {'kind': 'module'}, 'tip': '144 half cells; the layers come together in the moving-parts animation'},
 'light_batten':{'type': 'light_fitting', 'name': 'LED batten', 'size': [], 'params': {'kind': 'batten'}, 'tip': 'Linear light', 'view': [0.6, -0.6, 1.2]},
 'light_highbay':{'type': 'light_fitting', 'name': 'LED high bay', 'size': [], 'params': {'kind': 'highbay'}, 'tip': 'For halls above 6 m', 'view': [0.6, -0.6, 1.2]},
 'light_flood':{'type': 'light_fitting', 'name': 'LED floodlight', 'size': [], 'params': {'kind': 'flood'}, 'tip': 'Outdoor, IP66'},
 'light_street':{'type': 'light_fitting', 'name': 'Street light', 'size': [], 'params': {'kind': 'street'}, 'tip': '8 m pole with LED head'},
 'light_bulkhead':{'type': 'light_fitting', 'name': 'Bulkhead light', 'size': [], 'params': {'kind': 'bulkhead'}, 'tip': 'Wall light IP65'},
 'light_downlight':{'type': 'light_fitting', 'name': 'Downlight', 'size': [], 'params': {'kind': 'downlight'}, 'tip': 'Recessed ceiling spot', 'view': [0.6, -0.6, 1.2]},
 'light_exit':{'type': 'light_fitting', 'name': 'Exit sign', 'size': [], 'params': {'kind': 'exit'}, 'tip': 'Emergency light with battery'}})
OVR.update({'sf6_breaker': {'size': [], 'params': {'kv': 132}, 'view': [0.8, 0.25, 1.2]}, 'gis_bay': {'size': [], 'params': {}, 'view': [0.15, 0.2, 1.3]}, 'synchronous_generator': {'size': [], 'params': {'kva': 5000, 'kv': 13.8, 'poles': 4}, 'view': [-0.6, 0.5, 1.2]}, 'wind_turbine': {'size': [], 'params': {}, 'view': [-0.9, 0.12, 0.9]}, 'acb': {'size': [], 'params': {'poles': 3}, 'view': [1, 0.45, 1]}, 'mccb': {'size': [], 'params': {'poles': 3}, 'view': [0.8, 0.4, 1.1]}, 'current_transformer': {'size': [], 'params': {}, 'view': [0.7, 0.4, 1]}, 'voltage_transformer': {'size': [], 'params': {'kv': 13.8}, 'view': [0.6, 0.4, 1.1]}, 'surge_protector': {'size': [], 'params': {}, 'view': [0.6, 0.4, 1.1]}})
PRE.update({
 'sf6_dead':{'type': 'sf6_breaker', 'name': 'SF6 breaker, dead tank', 'size': [], 'params': {'kv': 132, 'kind': 'dead_tank'}, 'tip': 'Interrupter in an earthed tank, ring CTs at the bushings', 'view': [0.6, 0.4, 1.2]},
 'generator_6p':{'type': 'synchronous_generator', 'name': 'Generator, 6 poles', 'size': [], 'params': {'poles': 6}, 'tip': '1200 rpm at 60 Hz: six salient poles', 'view': [-0.6, 0.5, 1.2]},
 'nacelle':{'type': 'wind_turbine', 'name': 'Wind turbine nacelle', 'size': [], 'params': {'kind': 'nacelle'}, 'tip': '1.5 MW direct drive: magnets outside, no gearbox', 'view': [-0.45, 0.25, 1.2]},
 'acb_4p':{'type': 'acb', 'name': 'ACB, 4 poles, fixed', 'size': [], 'params': {'poles': 4, 'amps': 3200, 'drawout': False}, 'tip': '3200 A with neutral pole', 'view': [1, 0.45, 1]},
 'mccb_4p':{'type': 'mccb', 'name': 'MCCB, 4 poles', 'size': [], 'params': {'poles': 4}, 'tip': 'N, L1, L2, L3', 'view': [0.8, 0.4, 1.1]},
 'mccb_expl':{'type': 'mccb', 'name': 'MCCB, exploded', 'size': [], 'params': {'poles': 4, 'exploded': True}, 'tip': 'Cover, mechanism, chutes, trip unit and contacts pulled apart', 'view': [1.2, 0.4, 0.8]},
 'ct_split':{'type': 'current_transformer', 'name': 'CT, split core', 'size': [], 'params': {'kind': 'split_core'}, 'tip': 'Opens, so the busbar is not cut', 'view': [0.7, 0.4, 1]},
 'ct_ring':{'type': 'current_transformer', 'name': 'CT, small ring', 'size': [], 'params': {'kind': 'ring'}, 'tip': '0.333 V output with two leads', 'view': [0.7, 0.4, 1]},
 'spd_1ph':{'type': 'surge_protector', 'name': 'Surge protector, 1 phase', 'size': [], 'params': {'phases': 1}, 'tip': 'T1 + T2 and N–PE gap', 'view': [0.6, 0.4, 1.1]}})
OVR.update({'surge_arrester': {'size': [], 'params': {'kv': 132}, 'view': [0.9, 0.3, 1.2]}, 'wiring_device': {'size': [], 'params': {'kind': 'socket'}, 'view': [0.5, 0.4, 1.1]}})
PRE.update({
 'switch_wall':{'type': 'wiring_device', 'name': 'Light switch', 'size': [], 'params': {'kind': 'switch', 'gangs': 2}, 'tip': 'Wall switch, 1 to 4 gangs', 'view': [0.5, 0.4, 1.1]},
 'data_outlet':{'type': 'wiring_device', 'name': 'Data outlet', 'size': [], 'params': {'kind': 'data'}, 'tip': '2 × RJ45', 'view': [0.5, 0.4, 1.1]},
 'floor_box':{'type': 'wiring_device', 'name': 'Floor box', 'size': [], 'params': {'kind': 'floor_box'}, 'tip': 'Power and data in the floor, lid opens', 'view': [0.5, 0.4, 1.1]},
 'smoke_det':{'type': 'wiring_device', 'name': 'Smoke detector', 'size': [], 'params': {'kind': 'smoke_detector'}, 'tip': 'Ceiling detector', 'view': [0.5, -0.6, 1.1]},
 'call_point':{'type': 'wiring_device', 'name': 'Fire call point', 'size': [], 'params': {'kind': 'call_point'}, 'tip': 'Manual fire alarm', 'view': [0.5, 0.4, 1.1]}})
# people (23 Dec 2026)
OVR.update({'worker': {'size': [1.75], 'params': {'action': 'stand'}, 'view': [0.5, 0.2, 1.2]}})
PRE.update({'worker_'+k: {'type': 'worker', 'name': n, 'size': [1.75], 'params': q, 'tip': t, 'view': [0.5, 0.2, 1.2]} for k,n,q,t in (
 ('talk','Worker, talks',{'action':'talk'},'Speaks with his hands; no gesture is repeated soon'),('walk','Worker, walks',{'action':'walk','walk':3},'Walks forward and back'),('valve','Worker, turns a valve',{'action':'turn_valve'},'Both hands on the wheel; the wheel turns with him'),
 ('box','Worker, lifts a box',{'action':'lift_box'},'Correct lifting: legs bent, back straight, load close'),('ladder','Worker, climbs a ladder',{'action':'climb_ladder','climb':1.2},'Hands and feet on the rungs'),
 ('tablet','Worker, uses a tablet',{'action':'tablet'},'Changes the speed of a motor drive on the screen'),('note','Worker, writes in a notebook',{'action':'notebook'},'Takes notebook and pen from his pocket and writes a power calculation'),('calc','Worker, uses a calculator',{'action':'calculator'},'From his pocket: the same power calculation'),('screw','Worker, opens a cover',{'action':'screwdriver'},'Four screws out, cover off, a look inside, and back'),('spanner','Worker, loosens a bolt',{'action':'spanner'},'Ring spanner on a flange bolt'),('estop','Worker, presses the emergency stop',{'action':'emergency_stop'},'The machine stops, then he releases the button'),('loto','Worker, locks and tags',{'action':'lock_and_tag'},'Isolator off, padlock and tag on, then he tries the start button'),('gauge','Worker, reads a gauge',{'action':'read_gauge'},'Taps the glass and reads the pressure'),('leak','Worker, finds a leak',{'action':'find_leak'},'Leak detector: the bar rises near the leak'),('temp','Worker, measures temperature',{'action':'measure_temperature'},'Infrared thermometer on a bearing'),('radio','Worker, speaks on the radio',{'action':'radio'},'Calls the control room'),('stop','Worker, shows stop',{'action':'stop_sign'},'Hand sign: stop'),('kneel','Worker, kneels',{'pose':'kneel'},'On one knee'),('sit','Worker, sits',{'pose':'sit'},'On a stool'))})
OVR.update({'prop': {'size': [], 'params': {'item': 'traffic_cone'}, 'view': [0.6, 0.35, 1]}})
PRE.update({'prop_'+k: {'type': 'prop', 'name': v['name'], 'size': [], 'params': {'item': k}, 'tip': v['tip'] or 'Real size: %s m' % ' × '.join('%.2f'%x for x in v['size']), 'view': [0.6, 0.35, 1]} for k,v in PROPDEF.items()})
OVR.update({'effect': {'size': [1.5, 1.2], 'params': {'kind': 'fire'}, 'view': [0.5, 0.2, 1.2]}})
PRE.update({'effect_'+k: {'type': 'effect', 'name': n, 'size': z, 'params': q, 'tip': t, 'view': [0.5, 0.25, 1.2]} for k,n,z,q,t in (
 ('flame','Burner flame',[1.0,0.35],{'kind':'flame','fuel':'gas'},'Gas (blue root), oil or hydrogen; any direction'),('smoke','Smoke',[3,0.6],{'kind':'smoke'},'Rises and spreads'),('steam','Steam leak',[1.6,0.2],{'kind':'steam'},'White steam from a hole, any direction'),
 ('explosion','Explosion',[3],{'kind':'explosion','every':5},'Fireball, then black smoke; repeats every 5 s'),('sparks','Sparks',[0.8],{'kind':'sparks','dir':[1,0.4,0],'angle':35},'Grinding or welding sparks'),
 ('jet','Water jet',[1.6,0.05],{'kind':'jet','fluid':'water','dir':[1,0,0],'drop':0.9},'Leaves the hole, falls with real gravity, splashes on the floor'),('pour','Pouring steel',[1.2,0.12],{'kind':'pour','fluid':'molten_steel'},'Glowing stream with sparks; also water or oil'),
 ('spray','Spray nozzle',[0.9,0.7],{'kind':'spray','fluid':'water','dir':[0,-1,0]},'Fine drops and mist in a cone'),('drip','Oil drip',[0.8,0.01],{'kind':'drip','fluid':'oil'},'Drop after drop, small pool below'),('splash','Splash',[0.5,1.0],{'kind':'splash','fluid':'water'},'Drops thrown up from a pool'),
 ('water','Water puddle',[0.01,1.4],{'kind':'puddle','fluid':'water'},'Moving water surface'),('oil','Oil spill',[0.008,1.4],{'kind':'puddle','fluid':'oil'},'Thick, slow, shining'),('melt','Molten steel pool',[0.05,1.4],{'kind':'puddle','fluid':'molten_steel'},'Glowing melt with darker skin'))})
_NAMED={x for g in GROUPS for x in g[3].split()};assert _NAMED<=set(PROPDEF),_NAMED-set(PROPDEF);_GR=[(a,d,ic,l.split()) for a,d,ic,l in GROUPS]+[('Workshop','Compressor, welding set, workbench, fans, reels','workbench',[k for k in PROPDEF if k not in _NAMED])]
# process, utilities and mechanical set (17 Dec 2026)
OVR.update({
 'packed_column': {'size': [1.2, 8], 'params': {}, 'view': [0.4, 0.25, 1.2]},
 'stirred_reactor': {'size': [1.6, 1.7], 'params': {}, 'view': [0.4, 0.3, 1.2]},
 'separator': {'size': [1.4, 4.6], 'params': {}, 'view': [0.35, 0.3, 1.2]},
 'baghouse': {'size': [2.4, 3.6, 1.6], 'params': {}, 'view': [0.5, 0.3, 1.2]},
 'blower': {'size': [1.0, 0.45], 'params': {'axis': 'z', 'base': 0.8}, 'view': [-0.6, 0.35, -1.1]},
 'fan': {'size': [1.0], 'params': {'axis': 'z', 'blades': 7}, 'view': [0.5, 0.3, 1]},
 'air_receiver': {'type': 'tank', 'name': 'Air receiver', 'size': [1.0, 1.8], 'params': {'kind': 'receiver', 'legs': 0.6}, 'finish': 'painted_blue', 'tip': 'Compressed-air tank with safety valve and gauge', 'view': [0.4, 0.3, 1.2]},
 'steam_drum': {'type': 'boiler', 'name': 'Steam drum', 'size': [1.5, 6], 'params': {'kind': 'drum', 'cutaway': 'half'}, 'tip': 'Cyclones and dryer split steam from water', 'view': [0.4, 0.3, 1.2]},
 'steam_accumulator': {'type': 'boiler', 'name': 'Steam accumulator', 'size': [2.4, 8], 'params': {'kind': 'accumulator', 'cutaway': 'half'}, 'tip': 'Ruths type: stores steam as hot water', 'view': [0.4, 0.3, 1.2]},
 'cyclone': {'size': [0.8], 'params': {}, 'view': [0.4, 0.25, 1.2]},
 'filter_vessel': {'size': [0.5], 'params': {'kind': 'cartridge'}, 'view': [0.4, 0.3, 1.2]},
 'steam_ejector': {'size': [1.4], 'params': {}, 'view': [0.2, 0.25, 1.2]},
 'decanter': {'size': [0.4, 1.5], 'params': {}, 'view': [0.3, 0.3, 1.2]},
 'spray_dryer': {'size': [3], 'params': {}, 'view': [0.3, 0.25, 1.2]},
 'storage_tank': {'size': [12, 9], 'params': {'kind': 'cone_roof'}, 'view': [0.4, 0.4, 1.2]},
 'pd_pump': {'size': [0.05], 'params': {'kind': 'gear'}, 'view': [0.3, 0.2, 1.2]},
 'fin_fan_cooler': {'size': [7, 2.6], 'params': {'draft': 'forced'}, 'view': [0.6, 0.45, 1.2]},
 'kettle_reboiler': {'size': [0.7, 4.2], 'params': {}, 'view': [0.3, 0.3, 1.2]},
 'surface_condenser': {'size': [6], 'params': {}, 'view': [0.3, 0.3, 1.2]},
 'deaerator': {'size': [2, 5.5], 'params': {}, 'view': [0.3, 0.25, 1.2]},
 'feedwater_heater': {'size': [6], 'params': {}, 'view': [0.3, 0.25, 1.2]},
 'hrsg': {'size': [18], 'params': {}, 'view': [0.2, 0.3, 1.2]},
 'heat_pump': {'size': [1.2], 'params': {}, 'view': [0.4, 0.25, 1.2]},
 'solar_thermal': {'size': [2], 'params': {'kind': 'flat_plate'}, 'view': [0.5, 0.5, 1.2]},
 'air_dryer': {'size': [2.2], 'params': {}, 'view': [0.3, 0.25, 1.2]},
 'gearbox': {'size': [0.16], 'params': {}, 'view': [0.4, 0.8, 1.2]},
 'gear_pair': {'size': [0.16], 'params': {'kind': 'worm'}, 'view': [0.4, 0.3, 1.2]},
 'bearing': {'size': [0.05], 'params': {'kind': 'ball'}, 'view': [0.9, 0.4, 1]},
 'sprocket': {'size': [0.0127], 'params': {'teeth': 19}, 'view': [0.5, 0.3, 1.2]},
 'cylinder': {'size': [0.08, 0.35], 'params': {'kind': 'hydraulic'}, 'view': [0.3, 0.35, 1.2]},
 'directional_valve': {'size': [0.27], 'params': {'circuit': False}, 'view': [0.3, 0.35, 1.2]},
 'spring': {'size': [0.05, 0.1, 0.006], 'params': {'kind': 'compression'}, 'view': [0.5, 0.35, 1.2]}})
PRE.update({
 'packed_random': {'type': 'packed_column', 'name': 'Packed column, random', 'size': [1.2, 8], 'params': {'packing': 'random'}, 'tip': 'Pall rings poured in as they fall', 'view': [0.4, 0.25, 1.2]},
 'reactor_rushton': {'type': 'stirred_reactor', 'name': 'Reactor, Rushton turbine', 'size': [1.6, 1.7], 'params': {'impeller': 'rushton', 'jacket': 'half_pipe'}, 'tip': 'For gas in liquid; half-pipe coil jacket', 'view': [0.4, 0.3, 1.2]},
 'reactor_anchor': {'type': 'stirred_reactor', 'name': 'Reactor, anchor', 'size': [1.6, 1.7], 'params': {'impeller': 'anchor'}, 'tip': 'For thick products', 'view': [0.4, 0.3, 1.2]},
 'separator_v': {'type': 'separator', 'name': 'Vertical separator', 'size': [1.4, 3], 'params': {'orientation': 'vertical', 'phases': 2}, 'tip': 'Gas and liquid, with mist extractor', 'view': [0.4, 0.25, 1.2]},
 'filter_bag': {'type': 'filter_vessel', 'name': 'Bag filter (liquid)', 'size': [0.5], 'params': {'kind': 'bag'}, 'tip': 'Bag in a perforated basket', 'view': [0.4, 0.3, 1.2]},
 'filter_sand': {'type': 'filter_vessel', 'name': 'Sand filter', 'size': [1.2], 'params': {'kind': 'sand'}, 'tip': 'Anthracite, sand and gravel bed', 'view': [0.4, 0.3, 1.2]},
 'tank_floating': {'type': 'storage_tank', 'name': 'Floating-roof tank', 'size': [12, 9], 'params': {'kind': 'floating_roof'}, 'tip': 'The roof floats on the liquid', 'view': [0.4, 0.6, 1.2]},
 'tank_sphere': {'type': 'storage_tank', 'name': 'Sphere tank', 'size': [14], 'params': {'kind': 'sphere'}, 'tip': 'Liquefied gas under pressure', 'view': [0.4, 0.3, 1.2]},
 'tank_bullet': {'type': 'storage_tank', 'name': 'LPG bullet', 'size': [2.6, 10], 'params': {'kind': 'bullet'}, 'tip': 'Horizontal pressure tank', 'view': [0.4, 0.3, 1.2]},
 'pump_lobe': {'type': 'pd_pump', 'name': 'Lobe pump', 'size': [0.05], 'params': {'kind': 'lobe'}, 'tip': 'Lobes do not touch: gentle to the product', 'view': [0.3, 0.2, 1.2]},
 'pump_pc': {'type': 'pd_pump', 'name': 'Progressive cavity pump', 'size': [0.05], 'params': {'kind': 'progressive_cavity'}, 'tip': 'Steel screw in a rubber stator', 'view': [0.2, 0.3, 1.2]},
 'pump_metering': {'type': 'pd_pump', 'name': 'Metering pump', 'size': [0.05], 'params': {'kind': 'diaphragm'}, 'tip': 'Plunger, oil and diaphragm: exact dose', 'view': [0.3, 0.3, 1.2]},
 'fin_fan_induced': {'type': 'fin_fan_cooler', 'name': 'Air cooler, induced', 'size': [7, 2.6], 'params': {'draft': 'induced'}, 'tip': 'Fans above pull the air', 'view': [0.6, 0.45, 1.2]},
 'heat_pump_cool': {'type': 'heat_pump', 'name': 'Heat pump, cooling', 'size': [1.2], 'params': {'mode': 'cooling'}, 'tip': 'Four-way valve turned: makes chilled water', 'view': [0.4, 0.25, 1.2]},
 'solar_tubes': {'type': 'solar_thermal', 'name': 'Evacuated-tube collector', 'size': [2], 'params': {'kind': 'evacuated'}, 'tip': 'Vacuum tubes with heat pipes', 'view': [0.5, 0.5, 1.2]},
 'solar_trough': {'type': 'solar_thermal', 'name': 'Parabolic trough', 'size': [5.8], 'params': {'kind': 'trough'}, 'tip': 'Mirrors follow the sun', 'view': [0.6, 0.45, 1.2]},
 'air_dryer_ref': {'type': 'air_dryer', 'name': 'Refrigerated air dryer', 'size': [1], 'params': {'kind': 'refrigerated'}, 'tip': 'Cools the air to 3 °C, water drops out', 'view': [0.35, 0.3, 1.2]},
 'gearbox_1': {'type': 'gearbox', 'name': 'Helical gearbox, 1 stage', 'size': [0.16], 'params': {'stages': 1}, 'tip': '18/72 teeth: 4 to 1', 'view': [0.4, 0.8, 1.2]},
 'gear_bevel': {'type': 'gear_pair', 'name': 'Bevel gears', 'size': [0.16], 'params': {'kind': 'bevel'}, 'tip': 'Turns the motion by 90°', 'view': [0.4, 0.4, 1.2]},
 'bearing_roller': {'type': 'bearing', 'name': 'Roller bearing', 'size': [0.05], 'params': {'kind': 'roller'}, 'tip': 'Line contact: higher load', 'view': [0.9, 0.4, 1]},
 'pillow_block': {'type': 'bearing', 'name': 'Pillow-block bearing', 'size': [0.05], 'params': {'kind': 'pillow_block'}, 'tip': 'Bearing in a cast housing', 'view': [0.9, 0.4, 1]},
 'dcv_circuit': {'type': 'directional_valve', 'name': 'Valve and cylinder circuit', 'size': [0.27], 'params': {'circuit': True}, 'tip': '4/3 valve, cylinder, tank and pump, working together', 'view': [0.3, 0.3, 1.2]},
 'cylinder_pneu': {'type': 'cylinder', 'name': 'Pneumatic cylinder', 'size': [0.05, 0.2], 'params': {'kind': 'pneumatic'}, 'tip': 'Air cylinder with tie rods', 'view': [0.3, 0.35, 1.2]},
 'spring_ext': {'type': 'spring', 'name': 'Extension spring', 'size': [0.05], 'params': {'kind': 'extension'}, 'tip': 'Hooks at both ends', 'view': [0.3, 0.2, 1.2]},
 'spring_torsion': {'type': 'spring', 'name': 'Torsion spring', 'size': [0.05], 'params': {'kind': 'torsion'}, 'tip': 'Pushes back when it is turned', 'view': [0.5, 0.6, 1.2]},
 'spring_disc': {'type': 'spring', 'name': 'Disc springs', 'size': [0.05], 'params': {'kind': 'disc'}, 'tip': 'High force, short travel', 'view': [0.5, 0.35, 1.2]}})
# cement set (31 Dec 2026)
_V=[0.4,0.25,1.2]
OVR.update({t:{'size':z,'params':q,'view':v} for t,z,q,v in (('quarry',[80,60],{},[0.5,0.5,1.2]),('drill_rig',[9],{},[0.8,0.3,1.2]),('excavator',[6.4],{},_V),('truck',[9.6],{'kind':'dump'},[0.8,0.4,1.2]),('impact_crusher',[8],{},[0.25,0.25,1.2]),('blending_pile',[46,20,8],{},[0.7,0.5,1.2]),('feed_bin',[3.6,8],{'content':'limestone'},[0.5,0.2,1.2]),('roller_mill',[4.6],{},[0.3,0.15,1.2]),('bucket_elevator',[12],{},[0.4,0.15,1.2]),('silo',[12,30],{'content':'cement'},_V),('preheater_tower',[],{'stages':5},[0.25,0.12,1.2]),('rotary_kiln',[4.2,60],{},[0.3,0.35,1.2]),('grate_cooler',[22,4],{},[0.2,0.2,1.2]),('ball_mill',[4.2,13],{},[0.2,0.35,1.2]),('dynamic_separator',[2.6],{},_V),('rotary_packer',[],{},[0.8,0.35,1.2]),('bag_belt',[0.65],{'points':[[0,0.9,0],[6,0.9,0]]},[0.5,0.5,1.2]),('bag_pallet',[],{'layers':8},[0.6,0.5,1.2]),('palletizer',[],{},[0.8,0.5,1.2]),('truck_loader',[17],{},[0.5,0.3,1.2]))})
PRE.update({'truck_flatbed':{'type':'truck','name':'Flatbed truck with bags','size':[],'params':{'kind':'flatbed'},'tip':'16.5 m truck with 50 kg bags','view':[0.8,0.4,1.2]},'truck_tanker':{'type':'truck','name':'Bulk tanker','size':[],'params':{'kind':'tanker'},'tip':'For loose cement or powder','view':[0.8,0.4,1.2]},
 'mill_coal':{'type':'roller_mill','name':'Coal mill','size':[2.6],'params':{'fuel':True},'tip':'Small roller mill for fuel','view':[0.3,0.15,1.2]},'silo_clinker':{'type':'silo','name':'Clinker silo','size':[16,24],'params':{'content':'clinker'},'tip':'With steel roof','view':_V}})
for t,o in OVR.items(): pal[t]=dict({'type':t},**o)
pal.update(PRE)
ae=open(S+'ae.html').read().replace('/*PROPCATS*/',''.join('  '+json.dumps([a,d,['prop_'+k for k in l]],ensure_ascii=False)+',\n' for a,d,ic,l in _GR)).replace('/*PROPICONS*/',''.join(json.dumps(a)+': "prop_'+ic+'", ' for a,d,ic,l in _GR)).replace('/*PALDEF*/',json.dumps(pal,separators=(',',':')).replace('<','\\u003c')).replace('/*TYPESDOC*/',json.dumps(td.group(1).replace('/*PROPLIST*/',PLIST) if td else '').replace('<','\\u003c')).replace('/*MODEL*/',CODE)
os.makedirs(os.path.join(ROOT,'ae'),exist_ok=True); ae=ae.replace('?v=WID','?v='+WID);AID=hashlib.md5(ae.encode()).hexdigest()[:8];ae=ae.replace('/*BUILDID*/',AID); open(os.path.join(ROOT,'ae','index.html'),'w').write(ae);
_w=open(os.path.join(ROOT,'worker','index.html')).read();_b=_re.sub(r"(worker\.js\?v=|const B=')\w+",lambda m:m.group(1)+'0',_w);WPID=WID[:4]+hashlib.md5(_b.encode()).hexdigest()[:4];open(os.path.join(ROOT,'worker','index.html'),'w').write(_re.sub(r"(worker\.js\?v=|const B=')\w+",lambda m:m.group(1)+WPID,_w))
_p=os.path.join(ROOT,'worker','studio.html');_s=open(_p).read();_sv=WID[:4]+hashlib.md5(open(os.path.join(ROOT,'worker','studio.js'),'rb').read()+open(os.path.join(ROOT,'worker','dress.js'),'rb').read()+open(os.path.join(ROOT,'src','people.js'),'rb').read()+open(os.path.join(ROOT,'worker','people.json'),'rb').read()+_re.sub(r'\?v=\w+','',_s).encode()).hexdigest()[:4];open(_p,'w').write(_re.sub(r'\?v=\w+','?v='+_sv,_s))   # animation studio
json.dump(dict(main=MID,ae=AID,worker=WPID),open(os.path.join(ROOT,'version.json'),'w')); print('ae',len(ae))

import runpy; runpy.run_path(os.path.join(ROOT,'tools','make_map.py'))
