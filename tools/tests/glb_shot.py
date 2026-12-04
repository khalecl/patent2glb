import sys, asyncio, json
from playwright.async_api import async_playwright
async def main():
    glb=sys.argv[1]; out=sys.argv[2]; cam=json.loads(sys.argv[3]); tgt=json.loads(sys.argv[4]); t=float(sys.argv[5]) if len(sys.argv)>5 else 0; clip=sys.argv[6] if len(sys.argv)>6 else ''
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=swiftshader','--allow-file-access-from-files']); pg=await b.new_page(viewport={'width':1600,'height':1000})
        pg.on('pageerror',lambda e:print('ERR',e))
        await pg.goto('file:///home/claude/lay/view.html')
        print(await pg.evaluate(f"go('{glb}',{cam},{tgt},{t},{json.dumps(clip)})"))
        await pg.screenshot(path=out); await b.close()
asyncio.run(main())
