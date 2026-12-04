import os, sys, asyncio
from playwright.async_api import async_playwright
ROOT='/home/claude/patent2glb'; NM=ROOT+'/node_modules/'
files=sys.argv[1:]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']); pg=await b.new_page(viewport={'width':1600,'height':1000}); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: m.type in('error','warning') and errs.append(m.text[:200]))
        async def route(r):
            u=r.request.url
            if 'three@0.147.0/' in u:
                f=NM+'three/'+u.split('three@0.147.0/')[1]
                if os.path.exists(f): return await r.fulfill(path=f, content_type='application/javascript')
            if False and 'libredwg-web@0.9.7/' in u:
                f=NM+'@mlightcad/libredwg-web/'+u.split('libredwg-web@0.9.7/')[1]
                if os.path.exists(f): return await r.fulfill(path=f, content_type='application/wasm' if f.endswith('.wasm') else 'application/javascript', headers={'Access-Control-Allow-Origin':'*'})
            if u.startswith(('file:','blob:','http://localhost')): return await r.continue_()
            return await r.fulfill(status=200, body='', content_type='application/javascript')
        await pg.route('**/*',route)
        await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(1500)
        await pg.click('#bLay'); await pg.wait_for_timeout(300)
        await pg.set_input_files('#lFile', files)
        for i in range(240):
            await pg.wait_for_timeout(1000)
            st=await pg.evaluate("document.querySelector('#lStatus').textContent")
            if ' read in ' in st and await pg.evaluate("window.__l2g.drawings.length")==len(files) or 'could' in st or 'not' in st: break
        print('status:', st)
        await pg.evaluate("document.querySelector('#lCut').value='1.2'")
        await pg.evaluate("window.__l2g.crop=[-10000,-500,52000,21500]")
        await pg.click('#lFitPlan'); await pg.wait_for_timeout(500)
        await pg.screenshot(path='/home/claude/lay/ui_plan.png')
        print(await pg.evaluate("document.querySelector('#lLayerNote').textContent"))
        await pg.click('#lBuild'); await pg.wait_for_timeout(4000)
        print('stats:', await pg.evaluate("document.querySelector('#lStats').textContent"))
        await pg.screenshot(path='/home/claude/lay/ui_3d.png')
        await pg.click('label:has(#lExplode)'); await pg.wait_for_timeout(2500)
        await pg.screenshot(path='/home/claude/lay/ui_exp.png')
        await pg.click('label:has(#lExplode)'); await pg.wait_for_timeout(300)
        import base64
        b64=await pg.evaluate('''async()=>{const b=await (async()=>{const r=window.__l2g.built;return new Promise((res,rej)=>new THREE.GLTFExporter().parse(r.root,res,rej,{binary:true,animations:r.clips}))})();const a=new Uint8Array(b);let s='';for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode.apply(null,a.subarray(i,i+32768));return btoa(s)}''')
        open('/home/claude/lay/ui.glb','wb').write(base64.b64decode(b64)); print('glb bytes', len(b64)*3//4)
        await pg.click('#lAsm'); await pg.wait_for_timeout(6000)
        print('asm status:', await pg.evaluate("document.querySelector('#aStatus').textContent"), await pg.evaluate("window.__p2g.asm.comps.map(c=>c.name+':'+c.kind).join(',')"))
        await pg.screenshot(path='/home/claude/lay/ui_asm.png')
        print('errors', [e for e in errs if 'GL Driver' not in e][:8]); await b.close()
asyncio.run(main())
