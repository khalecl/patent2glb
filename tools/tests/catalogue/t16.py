from ae import *
with sync_playwright() as p:
    b,pg,E=start(p,'ae/index.html')
    for i,(c) in enumerate(['Air handling','Ducts & air outlets','Chillers & refrigeration']):
        pg.hover(f'.catb[data-cat="{c}"]');pg.wait_for_timeout(9000);pg.screenshot(path=f'out/pal{i}.png')
    pg.evaluate("closeFly()")
    pg.evaluate("(t)=>addPart(t,new THREE.Vector3(0,0,0))",'ahu');pg.wait_for_timeout(1500);pg.screenshot(path='out/add.png')
    n=pg.evaluate("""()=>{let bad=[];const all=CATS.slice(0).flatMap(c=>c[2]);for(const t of all){const d=defPart(t);const r=P2G.build(THREE,{parts:[Object.assign(d,{id:'x'})],flows:{}});if(r.warnings.length)bad.push(t+':'+r.warnings[0].msg)}return [all.length,bad]}""");print(n)
    print('errors',E);b.close()
