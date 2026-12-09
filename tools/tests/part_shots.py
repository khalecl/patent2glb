"""Screenshots of single parts from an example JSON at given animation moments, combined into contact sheets.
python3 tools/tests/part_shots.py examples/parts-library.json OUTDIR  (needs: python3 -m http.server 8765 in the repo root)"""
import asyncio, os, sys, json
from playwright.async_api import async_playwright
from PIL import Image, ImageDraw
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); NM = ROOT + '/node_modules/three/'
EX = sys.argv[1]; OUT = sys.argv[2]; os.makedirs(OUT, exist_ok=True)
SHOTS = json.loads(sys.argv[3]) if len(sys.argv) > 3 else None
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader']); pg = await b.new_page(viewport={'width': 640, 'height': 480}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
        async def route(r):
            u = r.request.url
            if 'three@0.147.0/' in u: return await r.fulfill(path=NM + u.split('three@0.147.0/')[1].split('?')[0], content_type='application/javascript')
            return await r.continue_()
        await pg.route('**/*', route)
        await pg.goto('http://localhost:8765/tools/tests/part_view.html'); await pg.wait_for_timeout(800)
        print('clips', await pg.evaluate("(f)=>load(f)", '/' + EX))
        print('warnings', json.dumps(await pg.evaluate("warns()"))[:1500])
        for sh in SHOTS:
            name, pid, d, clip, t = sh[0], sh[1], sh[2], sh[3] if len(sh) > 3 else None, sh[4] if len(sh) > 4 else 0
            await pg.evaluate("(o)=>{window.__off=o[0]; window.__all=o[1]}", [sh[6] if len(sh) > 6 else None, os.environ.get('ALL') == '1'])
            bb = await pg.evaluate("(a)=>shot(a[0],a[1],a[2],a[3],a[4])", [pid, d, clip, t, sh[5] if len(sh) > 5 else None])
            await pg.screenshot(path=f'{OUT}/{name}.png')
        print('errors', errs[:5]); await b.close()
asyncio.run(main())
# contact sheet
names = [s[0] for s in SHOTS]; cols = 3; W, H = 640, 480; rows = (len(names) + cols - 1) // cols
sheet = Image.new('RGB', (cols * W // 2, rows * H // 2), 'white'); dr = ImageDraw.Draw(sheet)
for i, n in enumerate(names):
    im = Image.open(f'{OUT}/{n}.png').resize((W // 2, H // 2)); x, y = (i % cols) * W // 2, (i // cols) * H // 2; sheet.paste(im, (x, y)); dr.text((x + 4, y + 4), n, fill='black')
sheet.save(f'{OUT}/sheet.png'); print('sheet', sheet.size)
