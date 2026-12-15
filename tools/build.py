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
for k,f in (('whr','eaf-heat-recovery.json'),('lp','ladle-preheater.json'),('ca','compressed-air.json'),('site','plant-q-site.json'),('lfc','ladle-caster.json'),('sub','plant-substation.json'),('lib','parts-library.json')):
    fp=os.path.join(ROOT,'examples',f)
    if os.path.exists(fp): EXX[k]=json.load(open(fp))
exx=json.dumps(EXX,separators=(',',':'),ensure_ascii=False).replace('<','\\u003c')
p=p.replace('/*EXAMPLESX*/',exx)
ARD=os.path.join(ROOT,'ar'); arp=sorted(d for d in os.listdir(ARD) if os.path.exists(os.path.join(ARD,d,'model.glb'))) if os.path.isdir(ARD) else []
p=p.replace('/*ARPAGES*/',json.dumps(arp))
p=p.replace('/*EXAMPLE8*/',ex9).replace('/*EXAMPLE7*/',ex8).replace('/*EXAMPLE6*/',ex7).replace('/*EXAMPLE5*/',ex6).replace('/*EXAMPLE4*/',ex5).replace('/*EXAMPLE3*/',ex4).replace('/*EXAMPLE*/',ex).replace('/*EXAMPLE2*/',ex2).replace('/*PROMPTEX*/',ex3).replace('/*MODEL*/',open(S+'model.js').read()).replace('/*LAYOUT*/',open(S+'layout.js').read()).replace('/*LAYOUTUI*/',open(S+'layout-ui.js').read())
p=p.replace('{{SHEET}}',uri('sheet.jpg')).replace('{{PHOTO}}',uri('photo.jpg')).replace('{{FIG2}}',uri('fig2.jpg')).replace('{{HR}}',uri('hr-sheets.jpg'))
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
for t,o in OVR.items(): pal[t]=dict({'type':t},**o)
pal.update(PRE)
ae=open(S+'ae.html').read().replace('/*PALDEF*/',json.dumps(pal,separators=(',',':')).replace('<','\\u003c')).replace('/*TYPESDOC*/',json.dumps(td.group(1) if td else '').replace('<','\\u003c')).replace('/*MODEL*/',open(S+'model.js').read())
os.makedirs(os.path.join(ROOT,'ae'),exist_ok=True); open(os.path.join(ROOT,'ae','index.html'),'w').write(ae); print('ae',len(ae))
