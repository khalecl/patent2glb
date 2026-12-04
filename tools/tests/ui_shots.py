import asyncio,os,sys
from playwright.async_api import async_playwright
NM='/home/claude/patent2glb/node_modules/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
        errs=[]
        async def route(r):
            u=r.request.url
            if 'three@0.147.0/' in u:
                f=NM+'three/'+u.split('three@0.147.0/')[1]
                if os.path.exists(f): return await r.fulfill(path=f, content_type='application/javascript')
            if u.startswith(('http://localhost','blob:')): return await r.continue_()
            return await r.fulfill(status=200, body='', content_type='application/javascript')
        for vw,vh,tag in ((1440,900,'d'),(390,844,'m')):
            pg=await b.new_page(viewport={'width':vw,'height':vh}); pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
            await pg.route('**/*',route); await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(3500)
            await pg.screenshot(path=f'/home/claude/lay/ui_{tag}_drawing.png')
            if tag=='d':
                for t in ('ai','parts','look','motions'):
                    await pg.click(f'.rail [data-tab={t}]'); await pg.wait_for_timeout(700); await pg.screenshot(path=f'/home/claude/lay/ui_d_{t}.png')
                await pg.click('#bLay'); await pg.wait_for_timeout(700); await pg.screenshot(path='/home/claude/lay/ui_d_lay.png')
            await pg.close()
        print('errors',errs); await b.close()
asyncio.run(main())
