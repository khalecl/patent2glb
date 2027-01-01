# The dressing room (Clothes in the animation studio): every piece on and off by his own hands, cabin, outfits, exercise, phone and computer. python3 tools/tests/worker/clothes.py [folder for pictures]
import sys,os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'ar_server.py')).read())
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp'
PLAY='''(o)=>{const R=ST.R;R.go(o);let n=0,mx=0,at='',hit=0,jump=0,ja='',pv=null;R.err.max=0;const seen=[];while(R.busy&&n<4000){n++;const k0=R.job&&R.job.k;ST.step(1/30);const k=R.job&&R.job.k;if(k&&seen[seen.length-1]!==k+(R.job.off?'-':'+'))seen.push(k+(R.job.off?'-':'+'));W.group.updateMatrixWorld(true);for(const S of 'LR'){const h=W.studio.armHit(S)[0];if(h>hit){hit=h;at=k+' '+S}}const p=['L','R'].map(S=>W.wp(W.B['hand'+S]));if(pv)p.forEach((q,i)=>{const d=q.distanceTo(pv[i])*30;if(d>jump){jump=d;ja=(k0||'')+'>'+(k||'')+' '+'LR'[i]}});pv=p}return{seen:seen.join(' '),seconds:+(n/30).toFixed(1),holdMm:Math.round(R.err.max*1000)+' '+(R.err.at||''),bodyMm:Math.round(hit*1000)+' '+at,fastest:jump.toFixed(1)+' m/s '+ja,now:JSON.stringify(W.wear())}}'''
with sync_playwright() as p:
    bad=0
    def ok(n,v):
        global bad
        print('OK ' if v else 'BAD',n);bad+=not v
    b,g=page(p,1280,760);g.goto(f'http://localhost:{P}/worker/studio.html');g.wait_for_function('window.ST',timeout=120000);g.click('[data-t=clothes]');g.wait_for_function('ST.R.open_',timeout=60000);g.wait_for_timeout(1500);g.screenshot(path=OUT+'/clothes_1.png');g.evaluate('window.STOP=1;ST.rr=G.R.render.bind(G.R);G.R.render=()=>{}')
    for o in ['{helmet:false,glasses:false,gloves:false}','{helmet:true,glasses:true,muffs:true,mask:true,visor:true,gloves:true}','{mask:false}','{vest:true,suit:"#264270"}','{helmet:false,visor:false,muffs:false}']:
        r=g.evaluate('(o)=>('+PLAY+')(o)',g.evaluate('()=>('+o+')'));print(o,r)
        w=__import__('json').loads(r['now']);want=g.evaluate('()=>('+o+')');ok('he wears it',all((w[k]==v) for k,v in want.items()));ok('hands hold it (65 mm)',int(r['holdMm'].split()[0])<=65);ok('not through him (30 mm)',int(r['bodyMm'].split()[0])<=30);ok('no jump (under 4.5 m/s)',float(r['fastest'].split()[0])<4.5)
    g.evaluate('G.R.render=ST.rr;window.STOP=0');g.click('text=At once');g.click('text=Road and forklift area');g.wait_for_timeout(1200);g.screenshot(path=OUT+'/clothes_2.png');ok('outfit at once',g.evaluate('W.wear().vest&&W.wear().suit=="#264270"'))
    g.fill('input[aria-label="Name of the outfit"]','Test shop');g.click('text=Save what he wears');ok('own outfit kept',g.evaluate('!!JSON.parse(localStorage["p2g-studio-v1"]).outfits["Test shop"]'))
    with g.expect_download() as d:g.click('button:text-is("File")')
    d.value.save_as(OUT+'/outfit.json');ok('file',__import__('json').load(open(OUT+'/outfit.json'))['outfits'][0]['name']=='Test shop')
    (g.click('[data-g=make]'),g.wait_for_timeout(700),g.click('[data-t=body]'));g.wait_for_timeout(800);ok('leaves the room, keeps the clothes',g.evaluate('!ST.R.room.visible&&W.wear().vest&&!document.body.classList.contains("room")&&W.items().mask.visible===false'));g.screenshot(path=OUT+'/clothes_3.png');g.reload();g.wait_for_function('window.ST',timeout=120000);ok('clothes after opening again',g.evaluate('W.wear().vest'))
    r=g.evaluate('''()=>{W.wear('Grinding');const a=JSON.stringify(W.wear());return [a,W.wear('no such')]}''');ok('outfit by name',r[1] is None and '"visor":true' in r[0]);b.close()
    b,g=page(p,390,780);g.goto(f'http://localhost:{P}/worker/studio.html#missing');g.wait_for_function('window.ST&&ST.quiz',timeout=120000);g.evaluate('ST.startQuiz(0)');g.wait_for_timeout(1500);g.screenshot(path=OUT+'/clothes_4.png');g.click('text=Half mask');ok('wrong answer is counted',g.evaluate('ST.quiz.tries')==1);n=0
    while not g.evaluate('ST.quiz.end') and n<6:
        n+=1;k=g.evaluate("[...ST.quiz.miss].find(k=>k!=='visor'||ST.quiz.miss.size===1)");g.evaluate("k=>ST.answer(k)",k);g.evaluate('()=>{window.STOP=1;let i=0;while(ST.R.busy&&i++<900)ST.step(1/30);ST.step(1/30);window.STOP=0}')
    g.wait_for_timeout(600);g.screenshot(path=OUT+'/clothes_5.png');ok('exercise ends',g.evaluate('ST.quiz.end'));ok('no tabs for trainees',g.evaluate("getComputedStyle(document.querySelector('#tabs')).display")=='none');ok('nothing wider than the phone',g.evaluate('document.documentElement.scrollWidth')<=390)
    print('ALL OK' if not bad else f'{bad} BAD')
os._exit(bad)
