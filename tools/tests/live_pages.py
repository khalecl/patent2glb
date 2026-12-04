import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(proxy={'server':'http://127.0.0.1:40541'},args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':1440,'height':900}); errs=[]
        pg.on('pageerror',lambda e:errs.append('PAGEERR '+str(e)[:300])); pg.on('console',lambda m: m.type in('error',) and errs.append(m.text[:300]))
        pg.on('requestfailed',lambda r: errs.append('FAIL '+r.url[:120]+' '+str(r.failure)))
        await pg.goto('https://khalecl.github.io/patent2glb/?v=2254',timeout=90000); await pg.wait_for_timeout(8000)
        await pg.screenshot(path='/home/claude/lay/live_full.png',full_page=True)
        print('title',await pg.evaluate("document.querySelector('#mTitle').textContent+' | '+document.querySelector('#mStats').textContent"))
        await pg.click('#bLay'); await pg.wait_for_timeout(1500)
        await pg.screenshot(path='/home/claude/lay/live_lay.png')
        await pg.set_input_files('#lFile','/home/claude/lay/hvac.dwg')
        for i in range(120):
            await pg.wait_for_timeout(1000)
            st=await pg.evaluate("document.querySelector('#lStatus').textContent")
            if ' read in ' in st or 'could' in st or 'not ' in st or 'rror' in st: break
        print('status',st)
        await pg.screenshot(path='/home/claude/lay/live_lay2.png')
        print('\n'.join(errs[:15])); await b.close()
asyncio.run(main())
