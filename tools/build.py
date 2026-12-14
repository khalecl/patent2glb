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
for t,o in OVR.items(): pal[t]=dict({'type':t},**o)
ae=open(S+'ae.html').read().replace('/*PALDEF*/',json.dumps(pal,separators=(',',':')).replace('<','\\u003c')).replace('/*TYPESDOC*/',json.dumps(td.group(1) if td else '').replace('<','\\u003c')).replace('/*MODEL*/',open(S+'model.js').read())
os.makedirs(os.path.join(ROOT,'ae'),exist_ok=True); open(os.path.join(ROOT,'ae','index.html'),'w').write(ae); print('ae',len(ae))
