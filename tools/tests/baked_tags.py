import os, asyncio
from playwright.async_api import async_playwright
ROOT='/home/claude/patent2glb'; NM=ROOT+'/node_modules/three/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=swiftshader']); pg=await b.new_page(); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        async def route(r):
            u=r.request.url
            if 'three@0.147.0/' in u:
                f=NM+u.split('three@0.147.0/')[1]
                if os.path.exists(f): return await r.fulfill(path=f, content_type='application/javascript')
            if u.startswith('file:'): return await r.continue_()
            return await r.fulfill(status=200, body='', content_type='application/javascript')
        await pg.route('**/*',route)
        h=open(ROOT+'/index.html').read().replace('let data = clone(EXAMPLE),','window.__T={get data(){return data}};let data = clone(EXAMPLE),',1)
        open(ROOT+'/_t.html','w').write(h)
        await pg.goto('file://'+ROOT+'/_t.html#ex=eaf'); await pg.wait_for_timeout(2000)
        print(await pg.evaluate("""()=>{const r=P2G.build(THREE,window.__T.data); const n=P2G.addTags(THREE,r,{mode:'full'});
          const ids=new Set(r.tagAnchors.map(a=>a.holder.uuid)); const out={tags:n};
          r.clips.forEach(c=>{const t=c.tracks.filter(t=>ids.has(t.name.split('.')[0])); out[c.name]=t.length+' (quat '+t.filter(x=>x.name.endsWith('quaternion')).length+')';});
          const h=r.tagAnchors.find(a=>a.holder.name.includes('Graphite')); out.parentIsRoot=h.holder.parent===r.root;
          const ar=P2G.arClip(THREE,r,'run'); out.ARRun=ar.tracks.filter(t=>ids.has(t.name.split('.')[0])).length+' / dup '+(ar.tracks.length-new Set(ar.tracks.map(t=>t.name)).size);
          const ae=P2G.arClip(THREE,r,'explode'); out.ARExplode=ae.tracks.filter(t=>ids.has(t.name.split('.')[0])).length; return JSON.stringify(out);}"""))
        print('errors',errs); await b.close()
asyncio.run(main())
