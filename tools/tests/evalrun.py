"""One scored real read. env: TWO, THINK, FIX, TILES (0/1), NOTES file, OUT name. Prints JSON scores (with placement on and off)."""
import os, sys, json, asyncio, requests, time, math
from playwright.async_api import async_playwright
NM='/home/claude/patent2glb/node_modules/three/'; PROXY='nvidia-proxy.khaled-mohamed-rady.workers.dev'; K=open('os.environ.get('NVKEY_FILE', '/home/claude/tests_k/.nvkey')').read().strip()
GT=json.load(open('/home/claude/patent2glb/src/example.json'))
SKIP={'pipe','arrow','flame'}
def refpos(d):
    out={}
    for p in d['parts']:
        r=str(p.get('ref','')).strip()
        if r and r not in out and p['type'] not in SKIP and r not in ('D','B','FS','FC'): out[r]=p['pos'][:2]
    return out
G=refpos(GT)
def score(d):
    A=refpos(d); com=[r for r in G if r in A]
    if len(com)<3: return {'found':len(com),'of':len(G),'err':None}
    def norm(P):
        mx=sum(p[0] for p in P)/len(P); my=sum(p[1] for p in P)/len(P); s=math.sqrt(sum((p[0]-mx)**2+(p[1]-my)**2 for p in P)/len(P)) or 1
        return [((p[0]-mx)/s,(p[1]-my)/s) for p in P]
    g=norm([G[r] for r in com]); a=norm([A[r] for r in com])
    err=sum(math.dist(x,y) for x,y in zip(g,a))/len(com)
    return {'found':len(com),'of':len(G),'err':round(err,2)}
E=lambda k:os.environ.get(k)=='1'
async def fwd(route):
    req=route.request; cors={'access-control-allow-origin':'*','access-control-allow-headers':'Authorization, Content-Type, Accept'}
    if req.method=='OPTIONS': return await route.fulfill(status=204,headers=cors)
    r=await asyncio.to_thread(requests.request, req.method, req.url, headers={k:v for k,v in req.headers.items() if k.lower() in ('authorization','content-type','accept')}, data=req.post_data, timeout=900)
    return await route.fulfill(status=r.status_code,headers=dict(cors,**{'content-type':r.headers.get('content-type','application/json')}),body=r.content)
async def main():
    t0=time.time()
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=swiftshader']); pg=await b.new_page(viewport={'width':1400,'height':900})
        async def route(r):
            u=r.request.url
            if PROXY in u: return await fwd(r)
            if 'three@0.147.0/' in u:
                f=NM+u.split('three@0.147.0/')[1].split('?')[0]
                if os.path.exists(f): return await r.fulfill(path=f,content_type='application/javascript')
            if u.startswith('http://localhost') or u.startswith('blob:') or u.startswith('data:'): return await r.continue_()
            return await r.fulfill(status=200,body='',content_type='application/javascript')
        await pg.route('**/*',route)
        await pg.goto('http://localhost:8765/index.html'); await pg.wait_for_timeout(2500)
        await pg.evaluate("(k)=>{const e=document.querySelector('#nvKey');e.value=k;e.dispatchEvent(new Event('change'));const r=document.querySelector('#reader');r.value='nvidia';r.dispatchEvent(new Event('change'))}",K)
        await pg.evaluate("(t)=>{}",E('THINK'))
        await pg.set_input_files('#fDraw',['/home/claude/patent2glb/src/img/fig2.jpg']); await pg.wait_for_timeout(2000)
        notes=open(os.environ['NOTES']).read() if os.environ.get('NOTES') else ''
        await pg.evaluate("(o)=>{const q=(s)=>document.querySelector(s);q('#autoFix').checked=o.fix;q('#notes').value=o.notes}",{'two':E('TWO'),'fix':E('FIX'),'tiles':E('TILES'),'notes':notes})
        print("DBG", await pg.evaluate("[document.querySelector('#bRead').disabled, document.querySelector('#bRead').textContent, document.querySelector('#reader').value, document.querySelector('#drawCount').textContent]"), file=sys.stderr)
        for _ in range(60):
            if not await pg.evaluate("document.querySelector('#bRead').disabled"): break
            await pg.wait_for_timeout(500)
        await pg.evaluate("document.querySelector('#bRead').click()")
        await pg.wait_for_timeout(1500)
        for _ in range(3000):
            await pg.wait_for_timeout(500)
            if await pg.evaluate("document.querySelector('#bStop').hidden"): break
        st=await pg.evaluate("document.querySelector('#aiStatus').textContent")
        try: d=json.loads(await pg.evaluate("JSON.stringify(window.__p2g.data)"))
        except Exception: d={'parts':[]}
        on=score(d) if d['parts'] and 'Economizer for steam boiler' not in d.get('meta',{}).get('title','') else {'found':0,'of':len(G),'err':None,'fail':st[:120]}
        off=None
        if False:
            await pg.evaluate("document.querySelector('#placeOn').checked=false; document.querySelector('#bUseAns').click()"); await pg.wait_for_timeout(1500)
            off=score(json.loads(await pg.evaluate("JSON.stringify(window.__p2g.data)")))
        json.dump(d,open(os.environ.get('OUT','ev')+'.json','w')); open(os.environ.get('OUT','ev')+'.ans.txt','w').write(await pg.evaluate("document.querySelector('#ansText').value"))
        print(json.dumps({'cfg':os.environ.get('OUT'),'secs':round(time.time()-t0),'place_on':on,'place_off':off,'status':st[:100]}))
        await b.close()
asyncio.run(main())
