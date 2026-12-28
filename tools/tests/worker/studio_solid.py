# He cannot go through himself: named pulls, 45 wild pulls with the mouse, and the way between two poses (depth in mm). Pictures in /tmp/k*.png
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
import random
random.seed(4)
with sync_playwright() as p:
    b,g=page(p,1000,800);g.on('dialog',lambda d:d.accept());g.goto(f'http://localhost:{P}/worker/studio.html');g.wait_for_function('window.ST',timeout=60000);g.wait_for_timeout(1500)
    print('at rest, mm (left arm, right arm, legs):',{k:g.evaluate("k=>{W.setPose(W.POSES[k]);W.group.updateMatrixWorld(true);return ST.deep().map(v=>Math.round(v*1000))}",k) for k in ['Stand','Kneel','Squat','Sit','Hands on hips','Arms up']});g.evaluate('ST.go(0)')
    def dot(k):return g.evaluate("k=>{const v=ST.DOT[k].position.clone().project(G.C),r=document.querySelector('#c').getBoundingClientRect();return [r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height]}",k)
    def drag(k,dx,dy,n=8):
        x,y=dot(k);g.mouse.move(x,y);g.mouse.down()
        for i in range(1,n+1):g.mouse.move(x+dx*i/n,y+dy*i/n)
        g.wait_for_timeout(350);g.mouse.up();g.wait_for_timeout(60)
    shots=[]
    def reset():g.evaluate("ST.load({name:'x',T:4,base:{pose:'Stand'},keys:[{t:0,b:{}}],tools:[]})");g.wait_for_timeout(250)
    def snap(f):g.wait_for_timeout(200);g.screenshot(path=f,clip=dict(x=60,y=60,width=520,height=600));shots.append(f)
    for i,(k,dx,dy) in enumerate([('handL',-190,-90),('handL',-190,-30),('handR',200,-60),('handL',-60,-330),('elbowL',-150,0),('footL',-150,-20)]):
        reset();drag(k,dx,dy);print(k,dx,dy,[round(v*1000) for v in g.evaluate('ST.deep()')]);snap(f'/tmp/k{i}.png')
    worst=[-9,-9,-9]
    for n in range(45):
        if n%5==0:reset()
        k=random.choice(['handL','handR','handL','handR','elbowL','elbowR','footL','footR','kneeL','hips','chest','head']);x,y=dot(k);tx,ty=random.uniform(120,560),random.uniform(120,640);drag(k,tx-x,ty-y,5);d=g.evaluate('ST.deep()');worst=[max(a,b) for a,b in zip(worst,d)]
    print('45 wild pulls, deepest mm:',[round(v*1000) for v in worst])
    # between two poses: hand from behind his left side to in front of his right hip
    reset();g.evaluate("()=>{const V=(x,y,z)=>new THREE.Vector3(x,y,z);const mv=(t,p)=>{ST.go(t);ST.edit(()=>{for(let i=0;i<60;i++){const c=W.wp(W.B.middle1L),d=p.clone().sub(c);if(d.length()<.004)break;ST.PT.handL.move(c.addScaledVector(d,Math.min(1,.03/d.length())))}})};mv(.5,V(.3,1,-.25));mv(2,V(-.22,1.05,.3))}")
    print('between two poses, deepest mm:',g.evaluate("(()=>{let m=-9,j=0,p=null;for(let i=0;i<=60;i++){ST.go(.5+i*.025);const d=ST.deep()[0];m=Math.max(m,d);const h=W.wp(W.B.handL);if(p)j=Math.max(j,h.distanceTo(p));p=h}return [Math.round(m*1000),'biggest step mm '+Math.round(j*1000)]})()"),'check',g.evaluate('ST.check()'))
    g.evaluate("ST.openAct('Turn a valve');ST.stop()");b.close()
