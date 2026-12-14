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
ae=open(S+'ae.html').read().replace('/*TYPESDOC*/',json.dumps(td.group(1) if td else '').replace('<','\\u003c')).replace('/*MODEL*/',open(S+'model.js').read())
os.makedirs(os.path.join(ROOT,'ae'),exist_ok=True); open(os.path.join(ROOT,'ae','index.html'),'w').write(ae); print('ae',len(ae))
