import os, asyncio
from playwright.async_api import async_playwright
ROOT='/home/claude/patent2glb'; NM=ROOT+'/node_modules/three/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=swiftshader']); pg=await b.new_page(viewport={'width':1400,'height':900}); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        async def route(r):
            u=r.request.url
            if 'three@0.147.0/' in u:
                f=NM+u.split('three@0.147.0/')[1]
                if os.path.exists(f): return await r.fulfill(path=f, content_type='application/javascript')
            if u.startswith('file:'): return await r.continue_()
            return await r.fulfill(status=200, body='', content_type='application/javascript')
        await pg.route('**/*',route)
        await pg.goto('file://'+ROOT+'/index.html'); await pg.wait_for_timeout(2000)
        await pg.select_option('#exSel','eaf'); await pg.click('#bExample'); await pg.wait_for_timeout(1500)
        print(await pg.evaluate("document.querySelector('#mTitle').textContent"))
        print('op chip enabled', await pg.evaluate("!document.querySelector('[data-clip=Operation]').disabled"))
        t=await pg.evaluate("document.querySelector('#sMotions').innerText"); print('motions cards:', t.count('Timed sequence'), '|', t[:200].replace('\n',' / '))
        print('add types', await pg.evaluate("[...document.querySelectorAll('#mAddType option')].map(o=>o.value).join(',')"))
        print('note', (await pg.evaluate("document.querySelector('#pNote').textContent"))[:80])
        await pg.click('#anims label:has([data-clip=Exploded])'); await pg.wait_for_timeout(300)
        h=open('/dev/null')
        print('after explode on:', await pg.evaluate("[...document.querySelectorAll('#anims label.held')].map(l=>l.textContent.trim()).join(', ')"))
        await pg.click('#anims label:has([data-clip=Exploded])'); await pg.wait_for_timeout(300)
        print('after explode off held:', await pg.evaluate("document.querySelectorAll('#anims label.held').length"))
        print('labels hidden/shown', await pg.evaluate("[...document.querySelectorAll('.lbl')].filter(e=>e.style.visibility==='hidden').length+' / '+document.querySelectorAll('.lbl').length"))
        await pg.select_option('#exSel','pj'); await pg.click('#bExample'); await pg.wait_for_timeout(1200)
        print('pj op chip disabled', await pg.evaluate("document.querySelector('[data-clip=Operation]').disabled"), await pg.evaluate("document.querySelector('#mStats').textContent"))
        print('errors',errs); await b.close()
asyncio.run(main())
