# electrical set: palette, aliases from loose names, GLB export, phone
import json
from ae import *
with sync_playwright() as p:
    b,pg,E=start(p,'index.html')
    al=['V12 generator','diesel generator','genset_8','vfd','ups system','mcb_panel','consumer_unit','disconnecting_switch','busduct','cable_ladder','mv_cable','explosion_proof_box','solar_panel','solar_farm','string_inverter','street_light','exit_sign','insulator','earth_grid','plc','kwh_meter']
    print(json.dumps(pg.evaluate("""(al)=>{const d=normalize({meta:{title:'t'},parts:al.map((t,i)=>({id:'a'+i,type:t,label:t,pos:[i*6,0,0],params:{}}))});const b=P2G.build(THREE,d);return [d.parts.map((p,i)=>al[i]+' → '+p.type+' '+JSON.stringify(p.params)),b.warnings.map(w=>w.msg)]}""",al),ensure_ascii=False))
    print(pg.evaluate("""async()=>{const out=[];for(const t of P2G.TYPES.slice(0,19)){const b=P2G.build(THREE,{parts:[{id:'x',type:t,size:[],pos:[0,0,0],params:{}}],flows:{}});const g=await new Promise((ok,no)=>new THREE.GLTFExporter().parse(b.root,ok,no,{binary:true,animations:b.clips}));out.push(t+' '+Math.round(g.byteLength/1024)+'kB')}return out}"""))
    print(pg.evaluate("""async()=>{const o=[];for(const f of ['parts-library','plant-substation','dri-plant']){const d=normalize(await(await fetch('examples/'+f+'.json')).json());const b=P2G.build(THREE,d);o.push(f+' '+d.parts.length+' warn '+b.warnings.length)}return o}"""),'errors',E); b.close()
    b,pg,E=start(p,'ae/index.html')
    for i,c in enumerate(['Electrical','Power sources','Substation','Cables & trays','Lighting']): pg.hover(f'.catb[data-cat="{c}"]');pg.wait_for_timeout(16000);pg.screenshot(path=f'out/e{i}.png')
    print(pg.evaluate("""()=>{let bad=[];const all=CATS.flatMap(c=>c[2]);for(const t of all){const r=P2G.build(THREE,{parts:[Object.assign(defPart(t),{id:'x'})],flows:{}});if(r.warnings.length)bad.push(t+':'+r.warnings[0].msg)}return [all.length,bad]}"""))
    pg.evaluate("closeFly()"); pg.evaluate("()=>{addPart('genset',new THREE.Vector3(0,0,0));addPart('disconnector',new THREE.Vector3(8,0,0))}");pg.wait_for_timeout(2500);pg.screenshot(path='out/e5.png');print('errors',E);b.close()
