# main page: aliases -> types, build, clips; GLB export; old examples; editor save/undo; phone width
import json
from ae import *
with sync_playwright() as p:
    b,pg,E=start(p,'index.html')
    al=['air_handling_unit','Heat wheel','water chiller','centrifugal_chiller','air-cooled chiller','fan_coil','ceiling_cassette','vav','diffuser','slot_diffuser','return_grille','spiral_duct','flexible duct','duct_elbow','fire_damper','vcd','scroll_compressor','semi_hermetic_compressor','txv','liquid_receiver','filter_dryer','moisture_indicator','package_boiler','hot_water_boiler','expansion_vessel','dirt_separator','compressor','condenser','boiler','duct','psv']
    r=pg.evaluate("""(al)=>{const d=normalize({meta:{title:'t'},parts:al.map((t,i)=>({id:'a'+i,type:t,label:t,pos:[i*6,0,0],params:{}}))});const b=P2G.build(THREE,d);return [d.parts.map((p,i)=>al[i]+'→'+p.type+(p.params.kind?':'+p.params.kind:'')),b.warnings.map(w=>w.msg),b.clips.map(c=>c.name+c.tracks.length)]}""",al);print(json.dumps(r,ensure_ascii=False))
    print('export',pg.evaluate("""async()=>{const out=[];for(const t of ['ahu','chiller','fire_tube_boiler','damper','air_terminal','refrigerant_compressor','expansion_tank']){const b=P2G.build(THREE,{parts:[{id:'x',type:t,size:[],pos:[0,0,0],params:{}}],flows:{}});const g=await new Promise((ok,no)=>new THREE.GLTFExporter().parse(b.root,ok,no,{binary:true,animations:b.clips}));out.push(t+' '+Math.round(g.byteLength/1024)+'kB')}return out}"""))
    ex=pg.evaluate("""async()=>{const o=[];for(const f of ['parts-library','eaf-detailed','plant-substation','dri-plant','compressed-air','eaf-heat-recovery']){const d=await(await fetch('examples/'+f+'.json')).json();const b=P2G.build(THREE,d);o.push(f+' parts '+d.parts.length+' warn '+b.warnings.length)}return o}""");print(ex);print('main errors',E);b.close()
    b,pg,E=start(p,'ae/index.html')
    for t in ['duct_round','damper_fire','term_swirl','chiller_air','boiler_hw']: pg.evaluate("(t)=>addPart(t,null)",t)
    print(pg.evaluate("()=>S.data.parts.map(p=>p.id+' '+p.type+' '+p.label+' '+JSON.stringify(p.params))"));pg.keyboard.press('Control+z');pg.wait_for_timeout(300);print('after undo',pg.evaluate("S.data.parts.length"))
    pg.hover('.catb[data-cat="Air handling"]');pg.wait_for_timeout(5000);pg.screenshot(path='out/pal0.png');print('ae errors',E);b.close()
    b,pg,E=start(p,'ae/index.html',390,800,has_touch=True);pg.tap('.catb[data-cat="Chillers & refrigeration"]');pg.wait_for_timeout(4000);pg.screenshot(path='out/phone.png');print('phone errors',E);b.close()
