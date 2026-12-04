import sys, os, asyncio
from playwright.async_api import async_playwright
ROOT='/home/claude/patent2glb'; NM=ROOT+'/node_modules/three/'
TIMES=[float(x) for x in sys.argv[1].split(',')] if len(sys.argv)>1 else [0,6,11.8,24,36.5]
VIEW=sys.argv[2] if len(sys.argv)>2 else 'front'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':1500,'height':950})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and errs.append(m.text))
        async def route(r):
            u=r.request.url
            if 'three@0.147.0/' in u:
                f=NM+u.split('three@0.147.0/')[1]
                if os.path.exists(f): return await r.fulfill(path=f, content_type='application/javascript')
            if u.startswith('file:'): return await r.continue_()
            return await r.fulfill(status=200, body='', content_type='application/javascript')
        await pg.route('**/*',route)
        h=open(ROOT+'/index.html').read().replace('let data = clone(EXAMPLE),','window.__T={get cam(){return cam},get ctl(){return ctl},get mixer(){return mixer},get actions(){return actions}};let data = clone(EXAMPLE),',1)
        open(ROOT+'/_t.html','w').write(h)
        await pg.goto('file://'+ROOT+'/_t.html#ex=eaf'); await pg.wait_for_timeout(2500)
        await pg.evaluate('window.__EXP='+('true' if VIEW=='exp' else 'false'))
        print('title', await pg.evaluate("document.querySelector('#mTitle').textContent"), await pg.evaluate("document.querySelector('#mStats').textContent"))
        print('checks', await pg.evaluate("document.querySelector('#checks').innerText.slice(0,600)"))
        await pg.evaluate("document.querySelector('#tLabels').click()") if VIEW!='labels' else None
        cam={'front':"cam.position.set(21,14,30)", 'top':"cam.position.set(0,38,4)", 'side':"cam.position.set(30,5,6)", 'labels':"cam.position.set(15,10,22)", 'exp':"cam.position.set(24,16,32)",'back':"cam.position.set(14,14,-20)"}[VIEW]
        for t in TIMES:
            await pg.evaluate(f"""(()=>{{ const {{cam,ctl,mixer,actions}}=window.__T; {cam}; ctl.target.set(0,3,-1); ctl.update();
              Object.entries(actions).forEach(([n,a])=>{{ a.paused=true; if(window.__EXP?n==='Exploded':(n==='Operation'||n==='WaterFlow'||n==='FlueGas')){{a.play(); a.time={t}%a.getClip().duration;}} }}); mixer.update(0); }})()""")
            await pg.wait_for_timeout(400)
            await pg.locator('#stage').screenshot(path=f'/home/claude/work/shots/{VIEW}_{t}.png')
        print('errors', errs[:5])
        await b.close()
asyncio.run(main())
