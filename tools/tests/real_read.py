"""Run the real page with the real NVIDIA proxy (forwarded through Python, since the browser here
has no route out). Args: drawing path(s); env MODE=whole|picture|layout, M2=second model, OUT=name for outputs, HINTS=..."""
import os, sys, json, asyncio, requests, time
from playwright.async_api import async_playwright
ROOT=os.environ.get('ROOT','/home/claude/patent2glb'); NM='/home/claude/patent2glb/node_modules/three/'
PROXY='nvidia-proxy.khaled-mohamed-rady.workers.dev'; K=open(os.environ.get('NVKEY_FILE', '/home/claude/tests_k/.nvkey')).read().strip()
OUT=os.environ.get('OUT','run'); files=sys.argv[1:]
REQS=[]
async def fwd(route):
    req=route.request
    cors={'access-control-allow-origin':'*','access-control-allow-headers':'Authorization, Content-Type, Accept'}
    if req.method=='OPTIONS': return await route.fulfill(status=204,headers=cors)
    t=time.time()
    r=await asyncio.to_thread(requests.request, req.method, req.url, headers={k:v for k,v in req.headers.items() if k.lower() in ('authorization','content-type','accept')}, data=req.post_data, timeout=600)
    REQS.append({'url':req.url,'status':r.status_code,'secs':round(time.time()-t),'body':json.loads(req.post_data) if req.post_data else None,'resp':r.text})
    return await route.fulfill(status=r.status_code,headers=dict(cors,**{'content-type':r.headers.get('content-type','application/json')}),body=r.content)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=swiftshader']); pg=await b.new_page(viewport={'width':1400,'height':900}); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        async def route(r):
            u=r.request.url
            if PROXY in u: return await fwd(r)
            if 'three@0.147.0/' in u:
                f=NM+u.split('three@0.147.0/')[1].split('?')[0]
                if os.path.exists(f): return await r.fulfill(path=f,content_type='application/javascript')
            if u.startswith('http://localhost') or u.startswith('blob:') or u.startswith('data:'): return await r.continue_()
            return await r.fulfill(status=200,body='',content_type='application/javascript')
        await pg.route('**/*',route)
        port=os.environ.get('PORT','8765')
        await pg.goto(f'http://localhost:{port}/index.html'); await pg.wait_for_timeout(2500)
        await pg.evaluate("(k)=>{const e=document.querySelector('#nvKey');e.value=k;e.dispatchEvent(new Event('change'));document.querySelector('#reader').value='nvidia';document.querySelector('#reader').dispatchEvent(new Event('change'))}",K)
        await pg.set_input_files('#fDraw',files); await pg.wait_for_timeout(2500)
        await pg.evaluate(f"document.querySelector('#autoFix').checked=false; document.querySelector('#hints').value={json.dumps(os.environ.get('HINTS',''))}; document.querySelector('#notes').value={json.dumps(open(os.environ['NOTES']).read() if os.environ.get('NOTES') else '')}")
        await pg.evaluate("(a)=>{const m=document.querySelector('#rdMode');m.value=a[0];m.dispatchEvent(new Event('change'));if(a[1]){const e=document.querySelector('#nvModel2');e.value=a[1];e.dispatchEvent(new Event('change'));}}", [os.environ.get('MODE','whole'), os.environ.get('M2','')])
        await pg.evaluate("document.querySelector('#bRead').click()")
        for _ in range(1200):
            await pg.wait_for_timeout(500)
            if await pg.evaluate("document.querySelector('#bStop').hidden"): break
        st=await pg.evaluate("document.querySelector('#aiStatus').textContent"); print('STATUS:',st)
        for q in REQS: print('  req',q['status'],q['secs'],'s', (q['body'] or {}).get('model'), 'max',(q['body'] or {}).get('max_tokens'))
        await pg.wait_for_timeout(1500)
        d=await pg.evaluate("JSON.stringify(window.__p2g.data)"); open(f'{OUT}.json','w').write(d)
        open(f'{OUT}.ans.txt','w').write(await pg.evaluate("document.querySelector('#ansText').value"))
        if await pg.evaluate("typeof fit==='function'"): pass
        await pg.screenshot(path=f'{OUT}_ui.png')
        # three views of the model only
        for name,cam in [('front',[0,0,1]),('top',[0,1,0.001]),('iso',[1,0.7,1])]:
            await pg.evaluate("""(c)=>{const b=new THREE.Box3().setFromObject(scene.getObjectByName && scene.children.find(o=>o.isGroup&&o.children.length)||scene);}""",cam) if False else None
        print('errors',errs[:5]); await b.close()
asyncio.run(main())
