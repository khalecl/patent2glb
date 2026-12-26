"""Effects example (#ex=fx): fire, smoke, explosion, water, oil and molten steel side by side, each in a small real situation.
Edit this file, then run: python3 tools/gen_effects.py && python3 tools/build.py"""
import json,os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));P=[]
def part(id,type,label,size,pos,params=None,**k):
    d=dict(id=id,type=type,label=label,ref='',size=size,pos=pos,connections=[],params=params or {});d.update(k);P.append(d)
def plain(id,label,size,pos,fin='painted_grey',**k):part(id,'box',label,size,pos,{'plain':True},finish=fin,**k)
fx=lambda id,label,size,pos,**q:part(id,'effect',label,size,pos,q)
plain('floor','Floor',[17,.1,9],[0,-.05,.3],'concrete')
# back row: fire side
plain('pan','Fire training tray',[2,.18,2],[-6.6,.09,-2],'carbon_steel');fx('fire','Open fire (oil)',[1.7,1.5],[-6.6,.16,-2],kind='fire',fuel='oil')
part('ext','prop','Fire extinguisher',[],[-5.1,0,-1.4],{'item':'fire_extinguisher'})
plain('bst','Burner stand',[.5,1.1,.5],[-4.1,.55,-2]);plain('burn','Gas burner',[.42,.3,.3],[-3.98,1.25,-2],'stainless')
fx('flame','Gas flame',[1.3,.4],[-3.76,1.25,-2],kind='flame',dir=[1,0,0],fuel='gas')
part('stack','pipe','Chimney',[.4],[0,0,0],{'points':[[-1.1,0,-2.6],[-1.1,2.4,-2.6]]},finish='carbon_steel');fx('smoke','Smoke',[2.6,.5],[-1.1,2.4,-2.6],kind='smoke')
fx('boom','Explosion (every 5 s)',[2.6],[2.2,.1,-2.6],kind='explosion',every=5)
part('spipe','pipe','Steam pipe',[.1],[0,0,0],{'points':[[4.4,0,-2.6],[4.4,1.1,-2.6],[7.6,1.1,-2.6],[7.6,0,-2.6]]},finish='stainless');fx('steam','Steam leak',[1.5,.16],[5.9,1.15,-2.6],kind='steam')
# front row: liquids and sparks
part('wpipe','pipe','Water pipe',[.08],[0,0,0],{'points':[[-7.6,0,1.6],[-7.6,.9,1.6],[-7.0,.9,1.6]]},finish='painted_blue');fx('jet','Water jet',[1.5,.05],[-6.98,.9,1.6],kind='jet',dir=[1,0,0],drop=.88)
part('sp','pipe','Spray pipe',[.05],[0,0,0],{'points':[[-3.9,0,.6],[-3.9,1.6,.6],[-3.9,1.6,1.6],[-3.9,1.45,1.6]]},finish='painted_red');fx('spray','Spray nozzle',[1.1,.9],[-3.9,1.42,1.6],kind='spray',dir=[0,-1,0])
fx('splash','Splash',[.55,1.1],[-2.0,.01,1.8],kind='splash')
plain('lst','Pump base',[.6,.9,.4],[-.2,.45,1.2],'painted_grey');fx('drip','Oil drip',[.75,.01],[-.2,.78,1.45],kind='drip',fluid='oil');fx('spill','Oil spill',[.008,1.3],[1.3,.0,2],kind='puddle',fluid='oil');part('cone','prop','Traffic cone',[],[2.2,0,2.6],{'item':'traffic_cone'})
plain('mold','Steel pan',[1.5,.3,1.1],[4.1,.15,1.6],'carbon_steel');fx('melt','Molten steel',[.03,.95],[4.1,.3,1.6],kind='puddle',fluid='molten_steel');plain('spout','Spout',[.6,.12,.3],[3.35,1.5,1.6],'carbon_steel');fx('tap','Pouring steel',[1.17,.12],[3.66,1.5,1.6],kind='pour',fluid='molten_steel',speed=.6,pool=0)
plain('gst','Workbench',[.9,.85,.6],[6.6,.425,1.6],'painted_blue');fx('sparks','Grinding sparks',[.9],[6.6,.9,1.6],kind='sparks',dir=[1,.35,.3],angle=30)
meta={'title':'Fire, smoke, water and molten steel — effects','units':'m','source':'Fire, smoke and explosion pictures: Unity Labs VFX image sequences, CC0. Liquids, drops and sparks are calculated.','notes':'Shapes and speeds are for explanation, not a fire or safety calculation. Drops fall with real gravity.','exNote':'Every effect of the part type “effect”. On this page they are living pictures; in the .glb file and in AR they are simple moving shapes.'}
json.dump({'meta':meta,'parts':P,'flows':{'gas':[],'water':[]}},open(R+'/examples/effects.json','w'),indent=1,ensure_ascii=False);print(len(P))
