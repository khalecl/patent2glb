import asyncio,os
from playwright.async_api import async_playwright
NM='/home/claude/patent2glb/node_modules/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=swiftshader']); pg=await b.new_page(viewport={'width':1440,'height':900},accept_downloads=True); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
        async def route(r):
            u=r.request.url
            for tag,base in (('three@0.147.0/',NM+'three/'),('three@0.186.1/','/home/claude/work/t186/node_modules/three/')):
                if tag in u:
                    f=base+u.split(tag)[1]
                    if os.path.exists(f): return await r.fulfill(path=f, content_type='application/javascript')
            if u.startswith(('http://localhost','blob:')): return await r.continue_()
            return await r.fulfill(status=200, body='', content_type='application/javascript')
        await pg.route('**/*',route); await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(3000)
        st=lambda: pg.evaluate("document.querySelector('#bStatus').textContent")
        async def step(name, fn, wait=800):
            try: await fn(); await pg.wait_for_timeout(wait); print(name,'→',(await st())[:110])
            except Exception as e: print(name,'FAILED',str(e)[:150])
        async with pg.expect_download() as d: await pg.click('#bGlb')
        print('glb download', (await d.value).suggested_filename)
        await step('parts json', lambda: pg.click('#bJson'))
        await step('AR', lambda: pg.click('#bAR'), 1500)
        print('ar dialog open', await pg.evaluate("document.querySelector('#arDlg').open"))
        await pg.keyboard.press('Escape')
        for ex in ('hr','gt','pj','pm','eaf','eafd','dri'):
            await pg.select_option('#exSel',ex); await step('example '+ex, lambda: pg.click('#bExample'),1500)
            print('   ', await pg.evaluate("document.querySelector('#mTitle').textContent"), await pg.evaluate("[...document.querySelectorAll('#anims label:not([hidden])')].map(l=>l.textContent.trim()).join('|')"))
        await pg.click('.rail [data-tab=ai]'); await pg.wait_for_timeout(300)
        await step('test connection', lambda: pg.click('#bNvTest'), 3000)
        print('ai status', (await pg.evaluate("document.querySelector('#aiStatus').textContent"))[:160])
        await step('read', lambda: pg.click('#bRead'), 2500)
        print('ai status', (await pg.evaluate("document.querySelector('#aiStatus').textContent"))[:160])
        await pg.click('.rail [data-tab=parts]'); await step('build', lambda: pg.click('#bBuild') if False else pg.evaluate("1"))
        print('errors',errs); await b.close()
asyncio.run(main())
