"""One picture of every shot of the cement films: python3 tools/tests/cement_film.py OUTDIR [scene number ...]   (python3 -m http.server 8765 in the repo root; three r147 in node_modules)"""
import asyncio,json,os,sys
from playwright.async_api import async_playwright
from PIL import Image,ImageDraw
ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))));NM=ROOT+'/node_modules/three/';OUT=sys.argv[1];os.makedirs(OUT,exist_ok=True);W,H=960,540;LG=os.environ.get('FILM_LANG','en')
F=json.load(open(ROOT+'/cement/film.json'));want=[int(x) for x in sys.argv[2:]] or range(1,len(F['scenes'])+1)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']);pg=await b.new_page(viewport={'width':W+360,'height':H});errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
        async def route(r):
            u=r.request.url
            if 'three@0.147.0/' in u:return await r.fulfill(path=NM+u.split('three@0.147.0/')[1].split('?')[0],content_type='application/javascript')
            if 'localhost' in u or u.startswith('blob:'):return await r.continue_()
            return await r.fulfill(status=200,body='',content_type='text/css')
        await pg.route('**/*',route);await pg.goto('http://localhost:8765/cement/index.html#video');await pg.wait_for_function('window.CEM',timeout=200000);await pg.evaluate('CEM.hold=true')
        for n in want:
            s=F['scenes'][n-1];V=s['voice'][LG];I=[]
            for k,q in enumerate(s['shots']):
                e=V['at'][k+1]-.25 if k+1<len(V['at']) else V['secs']+1.4;t=(V['at'][k] if k else 0)*.3+e*.7
                await pg.evaluate("""async([n,k,t,l])=>{const s=CEM.F.scenes[n-1],V=s.voice[l];if(document.documentElement.lang!==l)document.querySelector('#lang [data-l='+l+']').click();document.body.classList.add('film');const Q={s,V,i:k-1,c:t,on:true,mute:true};CEM.cur=null;CEM.pose(Q,k?V.at[k]:0,0);const run=(m)=>{for(let i=0;i<m;i++){CEM.mix.update(.25);}};run(Math.round((t-(k?V.at[k]:0))/.25)+1);CEM.pose(Q,t,0);CEM.O.enabled=false;Q.c=t;CEM.cur=Q;CEM.step(.001);CEM.cur=null}""",[n,k,t,LG])
                f=f'{OUT}/{n}-{k+1}.jpg';await pg.locator('#stage').screenshot(path=f,type='jpeg',quality=85);I.append(f)
            c=3;S=Image.new('RGB',(c*W,-(-len(I)//c)*H),'white')
            for i,f in enumerate(I):S.paste(Image.open(f),(i%c*W,i//c*H));ImageDraw.Draw(S).text((i%c*W+8,i//c*H+520),f'{n}-{i+1}',fill='red')
            S.resize((1800,int(1800*S.height/S.width))).save(f'{OUT}/scene{n}.jpg',quality=86);print(n,len(I),flush=True)
        print('errors',errs[:6],await pg.evaluate("[CEM.R.info.render.calls,CEM.R.info.render.triangles]"));await b.close()
asyncio.run(main())
