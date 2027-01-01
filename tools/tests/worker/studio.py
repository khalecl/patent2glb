# The animation studio: opens every own movement, changes it, saves, opens again, compares in millimetres; phone width. Needs three r147 in NM.
import sys,json,re,os,http.server,threading,time
from playwright.sync_api import sync_playwright
R=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../..'));NM=os.environ.get('NM','/home/claude/wk/nm/node_modules/')
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,p):return R+p.split('?')[0].replace('/patent2glb','')
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start();P=srv.server_port
def route(r):
    u=r.request.url
    if 'localhost' in u or u.startswith(('blob','data')):return r.continue_()
    m=re.search(r'npm/three@0\.147\.0/(.*?)(\?|$)',u)
    if m:return r.fulfill(path=NM+'three/'+m[1],content_type='application/javascript')
    m=re.search(r'npm/@google/model-viewer[^/]*/(.*?)(\?|$)',u)
    if m:return r.fulfill(path=NM+'@google/model-viewer/'+m[1],content_type='application/javascript')
    m=re.search(r'meshoptimizer@[^/]*/(.*?)(\?|$)',u)
    if m:return r.fulfill(path=NM+'three/examples/jsm/libs/meshopt_decoder.module.js',content_type='application/javascript')
    return r.fulfill(status=200,body='',content_type='application/javascript')
def page(p,w=412,h=800):
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server','--autoplay-policy=no-user-gesture-required'])
    c=b.new_context(viewport=dict(width=w,height=h),accept_downloads=True,service_workers='block');g=c.new_page();g.on('pageerror',lambda e:print('ERR',str(e)[:300]));g.route('**/*',route);return b,g
with sync_playwright() as p:
    b,g=page(p,1280,800);g.on('dialog',lambda d:d.accept());g.goto(f'http://localhost:{P}/worker/studio.html');g.wait_for_function('window.ST',timeout=60000);g.evaluate("window.STOP=1")
    PO="""window.PO=(M,t)=>{W.reach.mem={};M.pose(t);W.group.updateMatrixWorld(true);return ['handL','handR','head','footL','footR','hips'].map(n=>W.wp(W.B[n]).clone())};window.DF=(a,b)=>Math.max(...a.map((v,i)=>v.distanceTo(b[i])))*1000;0"""
    g.evaluate(PO)
    print('every own movement opened unchanged = same as before, mm:',g.evaluate("""()=>{const o=[];for(const n of ST.NAMES){ST.openAct(n);ST.stop();let m=0;for(const u of [.1,.35,.6,.85]){const t=u*ST.def.T;W.reach.mem={};W.studio.ORIG[n].run(t);W.group.updateMatrixWorld(true);const a=['handL','handR','head','footL','footR','hips'].map(k=>W.wp(W.B[k]).clone());m=Math.max(m,DF(a,PO(ST.M,t)))}if(m>1)o.push([n,m.toFixed(1)])}return o}"""))
    print('local change of an own movement (mm at 1s before / there / 1s after, spread .8):',g.evaluate("""()=>{ST.openAct('Turn a valve');ST.stop();const o=JSON.parse(JSON.stringify(ST.def)),M0=W.studio.move(o);ST.mode='here';ST.go(2);ST.edit(()=>ST.set('hdT',null,40));ST.edit(()=>ST.PT.chest.move(W.wp(W.B.chest).add(new THREE.Vector3(0,0,.1))));return [ST.def.keys.map(k=>k.t),...[1,2,3].map(t=>DF(PO(M0,t),PO(ST.M,t)).toFixed(1))]}"""))
    print('valve wheel still in the hands, whole-movement change:',g.evaluate("""()=>{ST.mode='all';ST.go(1);ST.edit(()=>ST.set('spF',null,ST.get('spF')+10));return Object.keys(ST.def.all.b)}"""))
    print('tool stays in the hand after a change (mm):',g.evaluate("""()=>{ST.openAct('Find a leak');ST.stop();const D=()=>{const r=ST.M.pose(4),h=W.studio.palmAt('R');return r.items.tool[0].clone().sub(h.p).applyQuaternion(h.q.clone().invert())};W.reach.mem={};const a=D();ST.mode='all';ST.go(4);ST.edit(()=>ST.set('flex','R',ST.get('flex','R')+20));W.reach.mem={};const b=D();return (a.distanceTo(b)*1000).toFixed(2)}"""))
    print('sliders give back what was set:',g.evaluate("""()=>{ST.load({name:'x',T:4,base:{pose:'Stand'},keys:[{t:0,b:{}}],tools:[]});const o=[];for(const [n,S,v] of [['spF',null,30],['hdT',null,-40],['pel',null,15],['flex','L',70],['abd','L',40],['tw','R',30],['el','R',95],['pro','R',-50],['wr','L',40],['wd','L',15],['grip','R',.6],['hip','L',60],['kn','L',70],['ank','L',15],['htw','R',20]]){ST.edit(()=>ST.set(n,S,v));ST.go(0);const r=ST.get(n,S);if(Math.abs(r-v)>(n==='grip'?.05:1.5))o.push([n,S,v,+r.toFixed(2)])}return o}"""))
    print('signs as poses:',g.evaluate("""()=>ST.SIGNS.map(n=>{ST.openAct(n);ST.stop();return [n,ST.def.keys.length,Math.round(JSON.stringify(ST.clean(ST.def)).length/1024)+' KB']})"""))
    # a new movement by hand, saved, opened again
    g.evaluate("""async()=>{ST.load({name:'x',T:5,loop:true,base:{pose:'Stand'},all:{b:{},h:[0,0,0]},keys:[{t:0,b:{}}],tools:[]});ST.mode='here';const V=(x,y,z)=>new THREE.Vector3(x,y,z);
      await ST.addTool('hammer');ST.go(1.2);ST.edit(()=>{ST.PT.handR.move(V(-.28,1.5,.28));ST.PT.hips.move(W.wp(W.B.hips).add(V(0,-.02,0)))});ST.go(1.7);ST.edit(()=>{ST.PT.handR.move(V(-.12,1.05,.5));ST.set('hdF',null,18)});ST.go(2.6);ST.edit(()=>ST.PT.handR.move(V(-.28,1.5,.28)));ST.go(3.1);ST.edit(()=>ST.PT.handR.move(V(-.12,1.05,.5)));ST.go(4.4);ST.edit(()=>{ST.PT.handR.move(V(-.3,1.0,.1));ST.set('hdF',null,2)});}""")
    g.evaluate("ST.def.name='Hit with the hammer';ST.def.about='Use it when he explains how a wedge is driven in.'")
    print('check:',g.evaluate('ST.check()'))
    g.click('text="Save"')
    with g.expect_download() as d:g.click('text="Save the file"')
    d.value.save_as('/tmp/mv.json');print(d.value.suggested_filename,os.path.getsize('/tmp/mv.json'),'bytes')
    a=g.evaluate("[.6,1.7,2.2,4].map(t=>PO(ST.M,t).map(v=>v.toArray()))")
    g.evaluate("ST.load({name:'y',T:4,base:{pose:'Kneel'},keys:[],tools:[]})");g.set_input_files('input[type=file]','/tmp/mv.json');g.wait_for_timeout(500)
    bb=g.evaluate("[.6,1.7,2.2,4].map(t=>PO(ST.M,t).map(v=>v.toArray()))");print('opened again, max mm:',max(abs(x-y)*1000 for A,B in zip(a,bb) for u,v in zip(A,B) for x,y in zip(u,v)),g.evaluate('ST.def.name'))
    g.evaluate("window.STOP=0;ST.go(1.2)");g.wait_for_timeout(1500);g.screenshot(path='/tmp/b1.png')
    print('undo',g.evaluate("(()=>{const n=ST.def.keys.length;ST.edit(()=>ST.set('hdT',null,50));document.querySelector('#undo').click();return [n,ST.def.keys.length,Math.round(ST.get('hdT'))]})()"))
    b.close()
    b,g=page(p,390,800);g.goto(f'http://localhost:{P}/worker/studio.html');g.wait_for_function('window.ST',timeout=60000);g.click('[data-t=body]');g.wait_for_timeout(1500);g.screenshot(path='/tmp/b2.png');print('phone overflow',g.evaluate('document.documentElement.scrollWidth'));b.close()
