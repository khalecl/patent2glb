import os, asyncio, base64
from playwright.async_api import async_playwright
ROOT='/home/claude/patent2glb'; NM=ROOT+'/node_modules/three/'; N186='/home/claude/work/t186/node_modules/three/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':1300,'height':900}); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        async def route(r):
            u=r.request.url
            for tag,base in (('three@0.147.0/',NM),('three@0.186.1/',N186)):
                if tag in u:
                    f=base+u.split(tag)[1]
                    if os.path.exists(f): return await r.fulfill(path=f, content_type='application/javascript')
            if u.startswith('file:'): return await r.continue_()
            return await r.fulfill(status=200, body='', content_type='application/javascript')
        await pg.route('**/*',route)
        h=open(ROOT+'/index.html').read().replace('let data = clone(EXAMPLE),','window.__T={get mk(){return makeUSDZ}};let data = clone(EXAMPLE),',1)
        open(ROOT+'/_t.html','w').write(h)
        await pg.goto('file://'+ROOT+'/_t.html#ex=eaf'); await pg.wait_for_timeout(2500)
        for mode in ('run','explode'):
            b64=await pg.evaluate("""async (m)=>{const bl=await window.__T.mk(m,'0.6','full'); const a=new Uint8Array(await bl.arrayBuffer()); let s=''; for(let i=0;i<a.length;i+=32768) s+=String.fromCharCode.apply(null,a.subarray(i,i+32768)); return btoa(s);}""", mode)
            open(f'/home/claude/work/eaf_{mode}.usdz','wb').write(base64.b64decode(b64)); print(mode, len(b64)*3//4)
        print('errors',errs[:3]); await b.close()
asyncio.run(main())
