"""Drive the real page against a fake NVIDIA endpoint (routed in Playwright) to test the
'Other AI provider' reader end to end: List models, Test connection, Read (one step,
two steps, tiles), reasoning-only answers, and the error messages K would see."""
import os, sys, json, asyncio
from playwright.async_api import async_playwright
ROOT = '/home/claude/patent2glb'; NM = ROOT + '/node_modules/three/'
PROXY = 'nvidia-proxy.khaled-mohamed-rady.workers.dev'
PARTS = json.load(open(ROOT + '/src/example.json'))
MODE = {'v': 'ok'}; LOG = []

def sse(chunks, finish='stop', field='content'):
    out = ''
    for c in chunks:
        out += 'data: ' + json.dumps({'choices': [{'delta': {field: c}}]}) + '\n\n'
    out += 'data: ' + json.dumps({'choices': [{'delta': {}, 'finish_reason': finish}]}) + '\n\ndata: [DONE]\n\n'
    return out

def answer_for(prompt):
    if 'close-up tile' in prompt:
        return json.dumps({'view': 'FIG. 1', 'items': [{'ref': '11', 'what': 'coil', 'where': 'centre'}], 'labels': ['FIG. 1'], 'dimensions': [], 'notes': ''})
    if 'step 1 of 2' in prompt:
        return json.dumps({'title': 'Test', 'views': [{'sheet': 1, 'fig': 'FIG. 2', 'kind': 'side'}], 'legend': [{'ref': '11', 'name': 'coil', 'what': 'tube bank', 'sheet': 1, 'fig': 'FIG. 2', 'box': [200, 300, 500, 650], 'physical': True}, {'ref': '21', 'name': 'inlet header', 'what': 'round tube top left', 'sheet': 1, 'fig': 'FIG. 2', 'box': [190, 300, 230, 360], 'physical': True}, {'ref': '22', 'name': 'exit header', 'what': 'round tube bottom left', 'sheet': 1, 'fig': 'FIG. 2', 'box': [190, 600, 230, 660], 'physical': True}, {'ref': '44', 'name': 'controller', 'what': 'box with dial', 'sheet': 1, 'fig': 'FIG. 2', 'box': [570, 280, 640, 360], 'physical': True}], 'flows': 'water through coil'})
    if 'What shape' in prompt:
        return 'A black square.'
    return 'Here is the list:\n```json\n' + json.dumps(PARTS) + '\n```'

async def handle(route):
    req = route.request; u = req.url; LOG.append((req.method, u.split(PROXY)[1], MODE['v']))
    cors = {'access-control-allow-origin': '*', 'access-control-allow-headers': 'Authorization, Content-Type, Accept'}
    if req.method == 'OPTIONS': return await route.fulfill(status=204, headers=cors)
    if u.endswith('/models'):
        ids = ['google/gemma-3-12b-it', 'nvidia/nemotron-3.5-super-vl-120b-a12b', 'moonshotai/kimi-k3.1-pro', 'nvidia/llama-3.2-nemoretriever-1b-vlm-embed-v1', 'bigcode/starcoder2-15b']
        return await route.fulfill(status=200, headers=cors, content_type='application/json', body=json.dumps({'data': [{'id': i} for i in ids]}))
    body = json.loads(req.post_data or '{}'); m = MODE['v']
    prompt = ' '.join(c.get('text', '') for c in body['messages'][0]['content'] if c.get('type') == 'text')
    nimg = sum(1 for c in body['messages'][0]['content'] if c.get('type') == 'image_url')
    imgkb = [len(c['image_url']['url']) * 3 // 4 // 1000 for c in body['messages'][0]['content'] if c.get('type') == 'image_url']
    LOG[-1] = LOG[-1] + (f'imgs={nimg} kb={imgkb} kw={"chat_template_kwargs" in body} max={body.get("max_tokens")}',)
    if m == '401': return await route.fulfill(status=401, headers=cors, body='Unauthorized access')
    if m == 'fn404': return await route.fulfill(status=404, headers=cors, content_type='application/json', body=json.dumps({'status': 404, 'title': 'Not Found', 'detail': "Function '1b2c-uuid': Not found for account 'xyz'"}))
    if m == 'kw400' and 'chat_template_kwargs' in body: return await route.fulfill(status=400, headers=cors, body='{"error":"Extra inputs are not permitted: chat_template_kwargs"}')
    if m == '429once' and not MODE.get('hit'): MODE['hit'] = 1; return await route.fulfill(status=429, headers=cors, body='Too Many Requests')
    if m == 'oneimg' and nimg > 1: return await route.fulfill(status=400, headers=cors, body='{"error":"At most 1 image(s) may be provided in one request"}')
    if m == 'badjson':
        a = answer_for(prompt).replace('"axis": "z"', '"axis:"z"', 1).replace('"dial": true', 'dial: true,', 1)
        return await route.fulfill(status=200, headers=dict(cors, **{'content-type': 'text/event-stream'}), body=sse([a]))
    if m == 'reasononly':
        return await route.fulfill(status=200, headers=dict(cors, **{'content-type': 'text/event-stream'}), body=sse(['thinking about it '] * 50, 'length', 'reasoning_content'))
    a = answer_for(prompt); parts = [a[i:i + 400] for i in range(0, len(a), 400)]
    return await route.fulfill(status=200, headers=dict(cors, **{'content-type': 'text/event-stream'}), body=sse(parts))

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader'])
        pg = await b.new_page(viewport={'width': 1400, 'height': 900}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: m.type == 'error' and errs.append('console: ' + m.text))
        async def route(r):
            u = r.request.url
            if PROXY in u: return await handle(r)
            if 'three@0.147.0/' in u:
                f = NM + u.split('three@0.147.0/')[1].split('?')[0]
                if os.path.exists(f): return await r.fulfill(path=f, content_type='application/javascript')
            if u.startswith('http://localhost') or u.startswith('blob:') or u.startswith('data:'): return await r.continue_()
            return await r.fulfill(status=200, body='', content_type='application/javascript')
        await pg.route('**/*', route)
        await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(2500)
        st = lambda: pg.evaluate("document.querySelector('#aiStatus').textContent")
        async def show(tag):
            print(f'[{tag}]', (await st())[:260].replace('\n', ' '))
        print('reader:', await pg.evaluate("document.querySelector('#reader').value"), '| who:', (await pg.evaluate("document.querySelector('#aiWho').textContent"))[:200])
        await pg.evaluate("paneTab && paneTab('ai')") if await pg.evaluate("typeof paneTab==='function'") else None
        # key
        await pg.evaluate("(()=>{const k=document.querySelector('#nvKey');k.value='nvapi-TEST';k.dispatchEvent(new Event('change'))})()")
        await pg.evaluate("document.querySelector('#bNvModels').click()"); await pg.wait_for_timeout(1500); await show('list models')
        print('   picker vision group:', await pg.evaluate("[...document.querySelectorAll('#nvPick optgroup')].map(g=>g.label+': '+[...g.children].map(o=>o.value).join(', ')).join(' || ')"))
        print('   model now:', await pg.evaluate("document.querySelector('#nvModel').value"))
        await pg.evaluate("document.querySelector('#bNvTest').click()"); await pg.wait_for_timeout(2000); await show('test ok')
        # load drawings
        await pg.set_input_files('#fDraw', [ROOT + '/src/img/sheet.jpg', ROOT + '/src/img/fig2.jpg']); await pg.wait_for_timeout(2500)
        print('sheets:', await pg.evaluate("document.querySelectorAll('#sheets img, .sheet').length"))
        async def read(tag, wait=8000):
            LOG.clear(); MODE.pop('hit', None)
            await pg.evaluate("document.querySelector('#bRead').click()")
            for _ in range(wait // 500):
                await pg.wait_for_timeout(500)
                if await pg.evaluate("document.querySelector('#bStop').hidden"): break
            await show(tag); [print('   req', *l) for l in LOG[:6]]
            if len(LOG) > 6: print('   …', len(LOG), 'requests')
        print('removed controls present:', await pg.evaluate("['#twoPass','#placeOn','#tileOn','#nvThink','#tileWrap'].filter(s=>document.querySelector(s))"))
        await pg.evaluate("document.querySelector('#autoFix').checked=false")
        for _ in range(40):
            if not await pg.evaluate("document.querySelector('#bRead').disabled"): break
            await pg.wait_for_timeout(250)
        MODE['v'] = 'ok'
        await read('read 2-step'); print('   legend shown:', (await pg.evaluate("document.querySelector('#legText').value"))[:160].replace('\n', ' | '))
        print('   placed:', await pg.evaluate("window.__p2g.data.parts.filter(p=>['11','21','22','44'].includes(p.ref)).map(p=>p.ref+':'+p.pos.map(v=>v.toFixed(2)).join(',')+' size '+p.size.map(v=>+v.toFixed(2)).join('x')).join(' | ')"))
        print('   step-2 prompt has places:', any('{sheet 1, FIG. 2 (side view)' in (str(l)) for l in LOG) or 'see below')
        # legend edited by the user keeps the boxes
        await pg.evaluate("document.querySelector('#legText').value=document.querySelector('#legText').value.replace('coil [','heat exchange coil [')")
        LOG.clear(); await pg.evaluate("document.querySelector('#bLegRun').click()"); await pg.wait_for_timeout(4000); await show('legend re-run')
        print('   coil label/pos:', await pg.evaluate("(()=>{const p=window.__p2g.data.parts.find(p=>p.ref==='11');return p&&(p.label+' '+p.pos)})()"))
        MODE['v']='badjson'; await read('broken json repaired'); MODE['v']='ok'

        w0 = await pg.evaluate("createImageBitmap(src.draws[0].blob).then(b=>b.width+'x'+b.height)") if await pg.evaluate("typeof src!=='undefined'") else '?'
        await pg.evaluate("document.querySelector('#strip figure button.turn').click()"); await pg.wait_for_timeout(800)
        print('turn button: sheets', await pg.evaluate("document.querySelectorAll('#strip figure').length"), '| img src changed', await pg.evaluate("document.querySelector('#strip figure img').src.startsWith('blob:')"))
        for m in ['kw400', 'oneimg', '429once', 'reasononly', 'fn404', '401']:
            MODE['v'] = m; await read('mode ' + m, 70000 if m == '429once' else 8000)
        MODE['v'] = 'ok'
        print('errors', errs); await b.close()
asyncio.run(main())
