import os, asyncio
from playwright.async_api import async_playwright
NM='/home/claude/patent2glb/node_modules/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']); pg=await b.new_page(viewport={'width':1500,'height':950}); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        async def route(r):
            u=r.request.url
            for tag,base in (('three@0.147.0/',NM+'three/'),('three@0.186.1/','/home/claude/work/t186/node_modules/three/')):
                if tag in u:
                    f=base+u.split(tag)[1]
                    if os.path.exists(f): return await r.fulfill(path=f, content_type='application/javascript')
            if u.startswith(('file:','blob:','http://localhost')): return await r.continue_()
            return await r.fulfill(status=200, body='', content_type='application/javascript')
        await pg.route('**/*',route)
        await pg.goto('http://localhost:8765/index.html#ex=floor'); await pg.wait_for_timeout(9000)
        print(await pg.evaluate("document.querySelector('#mTitle').textContent+' | '+document.querySelector('#mStats').textContent+' | '+document.querySelector('#bStatus').textContent"))
        await pg.screenshot(path='/home/claude/lay/w0.png')
        await pg.click('label:has(#tWalk)'); await pg.wait_for_timeout(500)
        
        await pg.screenshot(path='/home/claude/lay/wstart.png')
        await pg.keyboard.down('KeyW'); await pg.wait_for_timeout(2500); await pg.keyboard.up('KeyW')
        box=await pg.locator('#stage canvas').first.bounding_box(); cx=box['x']+box['width']/2; cy=box['y']+box['height']/2
        await pg.mouse.move(cx,cy); await pg.mouse.down(); await pg.mouse.move(cx-250,cy+30,steps=8); await pg.mouse.up(); await pg.wait_for_timeout(500)
        await pg.screenshot(path='/home/claude/lay/w1.png')
        await pg.keyboard.down('KeyW'); await pg.wait_for_timeout(3000); await pg.keyboard.up('KeyW'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='/home/claude/lay/w2.png')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        print('walk off', await pg.evaluate("!document.querySelector('#tWalk').checked"))
        print('errors',errs); await b.close()
asyncio.run(main())
