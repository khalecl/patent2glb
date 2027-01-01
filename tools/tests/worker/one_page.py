# the worker page (Show, People, Clothes, Make in one page): every button, back and forth, old links, phone: python3 one_page.py OUTDIR
import sys,os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'ar_server.py')).read())
OUT=sys.argv[1] if len(sys.argv)>1 else '/tmp';bad=[]
def ok(n,v,i=''):
    print('OK ' if v else 'BAD',n,i,flush=True)
    if not v:bad.append(n)
CLEAN="""()=>{const v=new THREE.Vector3(),vis=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true},q=ST.DOT;let gear=0;W.group.children.forEach(c=>{if(c.visible&&c.children.length&&/gear|thing/.test(c.name))gear++});return{dots:Object.values(q).filter(m=>m.visible).length,room:ST.R.room.visible,man:vis(W.group),crew:ST.crew.filter(c=>c.g.visible).length,x:+W.group.getWorldPosition(v).length().toFixed(3),cls:document.body.className,wide:document.documentElement.scrollWidth-innerWidth}}"""
with sync_playwright() as p:
    for w,h in((1280,760),(390,780)):
        b,g=page(p,w,h);er=[];g.on('pageerror',lambda e:er.append(str(e)[:300]));g.on('console',lambda m:er.append(m.text[:200]) if m.type=='error' and 'net::' not in m.text and 'Failed to load' not in m.text else None);g.on('dialog',lambda d:d.accept())
        g.goto(f'http://localhost:{P}/worker/',wait_until='commit');g.wait_for_function('window.READY',timeout=180000);t=lambda q:(g.evaluate(f"document.querySelector('[data-t={q}]').hidden") and g.click('[data-g='+('show' if q in 'apfsj' else 'make')+']'),g.click(f'[data-t={q}]'),g.wait_for_function(f"window.TAB==='{q}'",timeout=90000))
        def shot(n):g.wait_for_timeout(1500);g.screenshot(path=f'{OUT}/one_{w}_{n}.png',timeout=120000)
        c=g.evaluate(CLEAN);ok(f'{w} starts with Show',c['cls']=='show' and c['dots']==0 and not c['room'] and c['man'],c);shot('show')
        t('f');g.click('#b button:text-is("Happy")');g.wait_for_timeout(1500);shot('happy');t('s');g.select_option('#fe','auto');ok('words',g.evaluate("!!document.querySelector('#em mark')"))
        t('f');g.click('#b button:text-is("Happy")');g.wait_for_timeout(1500);g.click('[data-g=make]');g.wait_for_function("TAB==='start'",timeout=60000);g.evaluate('for(let i=0;i<60;i++)ST.step(.05)');c=g.evaluate(CLEAN);ok('make: dots, no smile left',c['dots']>8 and g.evaluate('Math.abs(W.face.smile)<.2'),[c,g.evaluate('W.face.smile')]);g.click('#b button:text-is("Lift a box")');g.wait_for_timeout(500);g.click('#play');shot('make')
        t('people');g.wait_for_function('ST.crew.length>=1&&!ST.pb',timeout=90000);c=g.evaluate(CLEAN);ok('people: only the crew',not c['man'] and c['crew']==1,c);shot('people')
        t('clothes');g.wait_for_function('ST.R.open_',timeout=90000);c=g.evaluate(CLEAN);ok('no crate in the dressing room',g.evaluate('!Object.values(G.P).some(q=>q.visible)'));ok('clothes: room, man, no crew',c['room'] and c['man'] and c['crew']==0,c);g.click('#b button:text-is("At once")');g.click('#b button:text-is("Mechanic")');ok('work clothes',g.evaluate("W.wear().suit")=='#264270',g.evaluate('W.wear()'));shot('clothes')
        t('a');c=g.evaluate(CLEAN);ok('show again: clean',c['cls']=='show' and c['dots']==0 and not c['room'] and c['man'] and c['crew']==0 and c['x']<.01,c);ok('keeps the clothes',g.evaluate("W.wear().suit")=='#264270');g.click('#b button:text-is("Drive a forklift")');g.wait_for_timeout(5000);shot('forklift')
        g.click('#b button:text-is("Close door")') if 0 else g.click('#b button:text-is("Open door")');g.wait_for_timeout(5000);t('body');g.wait_for_timeout(700);c=g.evaluate(CLEAN);ok('from the panel to Make: he stands in the middle',c['x']<.01 and g.evaluate('Math.abs(W.group.parent.rotation.y)<1e-6'),c);shot('body')
        # quick changes
        for q in ['people','a','clothes','f','tools','people','clothes','s','save','a']:g.evaluate(f"GO('{q}')")
        g.wait_for_function("TAB==='a'&&!document.querySelector('#x')",timeout=120000);g.evaluate("GO('a')");g.wait_for_timeout(2500);c=g.evaluate(CLEAN);ok('ten quick changes: clean',c['cls']=='show' and c['dots']==0 and not c['room'] and c['man'] and c['crew']==0 and c['x']<.01 and c['wide']<=0,c)
        t('people');g.wait_for_function('!ST.pb',timeout=90000);g.click('text=Random woman');g.wait_for_timeout(400);g.wait_for_function('!ST.pb',timeout=90000);g.evaluate('window.READY=0');g.click('text=Use this person');g.wait_for_function('window.READY===1&&!!ST.me',timeout=180000);ok('her: opens in Show',g.evaluate("TAB==='a'&&!!W"));t('f');g.click('#b button:text-is("Happy")');g.wait_for_timeout(1800);g.click('#cam [data-c=face]');shot('her_happy');g.click('#b button:text-is("Intense")');g.evaluate('window.STOP=1');g.wait_for_timeout(300);g.evaluate('(()=>{let q=performance.now();for(let i=0;i<50;i++){q+=40;tick(q)}})()');g.screenshot(path=f'{OUT}/one_{w}_her2.png',timeout=120000);ok('she smiles',g.evaluate('W.face.smile')>.2,g.evaluate('W.face.smile'))
        ok('no errors',not er,er[:4]);b.close()
    b,g=page(p,1000,700)
    for u,f in(('studio.html',"TAB==='start'&&document.body.className==='make'"),('studio.html#missing',"!!ST.quiz&&getComputedStyle(document.querySelector('#tabs')).display==='none'"),('#people',"TAB==='people'"),('#speak',"TAB==='s'")):
        g.goto('about:blank');g.goto(f'http://localhost:{P}/worker/{u}',wait_until='commit');
        try:g.wait_for_function('window.READY&&('+f+')',timeout=120000);ok('link '+u,True,g.url.split('/worker/')[1])
        except Exception as e:ok('link '+u,False,str(e)[:200])
        if 'missing' in u:g.wait_for_timeout(1500);g.screenshot(path=OUT+'/one_missing.png',timeout=120000)
    b.close()
print('ALL OK' if not bad else 'BAD: '+', '.join(bad))
