# Recipes from the tab AI: four JSON texts, one of them wrong on purpose; depth in mm, pictures /tmp/q_*.jpg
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
import base64
ex=json.loads(re.search(r'const PROMPT = (.*);',open(R+'/worker/studio.js').read())[1]);ex=ex[ex.index('{\n  "name"'):ex.index('\n\nRULES')]
RC={'valve':ex,
'ext':'''Here you go:
```json
{"name":"Use a fire extinguisher","about":"x","length":8,"repeat":true,"start":"Stand","tools":[{"tool":"fire extinguisher","hand":"left","from":0,"to":8}],"poses":[
{"t":1,"head":{"down":25,"turn_left":15},"right_hand":{"out":-10,"up":95,"front":30,"palm":"in","close":60}},
{"t":2,"right_hand":{"out":5,"up":105,"front":50,"palm":"in","close":85},"back":{"bend":10},"head":{"down":15,"turn_left":0},"hips":{"down":6}},
{"t":3.2,"right_hand":{"out":25,"up":105,"front":45},"back":{"turn_left":-12}},{"t":4.4,"right_hand":{"out":-5,"up":105,"front":50},"back":{"turn_left":12}},{"t":5.6,"right_hand":{"out":25,"up":105,"front":45},"back":{"turn_left":-12}},{"t":7.6,"start":true}]}
```''',
'pick':'''{"name":"Pick up a hammer","about":"x","length":6,"repeat":true,"start":"Stand","tools":[{"tool":"hammer","hand":"right","from":2.2,"to":6}],"poses":[{"t":0.8,"head":{"down":35}},{"t":2.2,"hips":{"down":45,"front":-10},"back":{"bend":40},"right_hand":{"out":20,"up":15,"front":45,"palm":"down","close":80},"left_hand":{"out":18,"up":60,"front":30,"palm":"down"}},{"t":3.6,"hips":{"down":0,"front":0},"back":{"bend":5},"right_hand":{"out":15,"up":110,"front":40,"palm":"in"},"left_hand":{"out":21,"up":80,"front":16}},{"t":4.5},{"t":5.7,"start":true}]}''',
'bad':'''{"name":"Bad","length":4,"start":"Fly","tools":[{"tool":"laser sword","hand":"right"}],"poses":[{"t":1,"right_hand":{"out":20,"up":250,"front":90},"wings":1},{"t":2,"left_hand":{"out":0,"up":110,"front":0,"palm":"down"}},{"t":2.05,"head":{"down":10}},{"t":3.8,"start":true}]}'''}
with sync_playwright() as p:
    b,g=page(p,1000,760);g.on('dialog',lambda d:d.accept());g.goto(f'http://localhost:{P}/worker/studio.html');g.wait_for_function('window.ST',timeout=60000);g.wait_for_timeout(800);n=0
    for k,x in RC.items():
        t=time.time();rep=g.evaluate('x=>ST.recipe(x)',x);print(k,round(time.time()-t,1),'s',rep,g.evaluate('[ST.def.T,ST.def.keys.map(k=>k.t),JSON.stringify(ST.clean(ST.def)).length]'));g.wait_for_timeout(1500)
        g.evaluate("window.STOP=1;ST.dots=false;for(const c of [ST.cam,ST.goal]){c.t.set(0,.95,.05);c.az=-.75;c.el=.1;c.d=4.5}")
        for i in range(7):
            T=g.evaluate('ST.def.T');g.evaluate(f"ST.go({T*i/7+.01 if k!='valve' else [0,.6,1.2,1.7,2.2,4,5.5][i]});ST.step(.01);ST.step(.01)");open(f'/tmp/q_{n}_{i}.jpg','wb').write(base64.b64decode(g.evaluate("document.querySelector('#c').toDataURL('image/jpeg',.9)").split(',')[1]))
        m=g.evaluate("(()=>{let m=[-9,-9,-9];for(let t=0;t<ST.def.T;t+=.05){ST.go(t);m=m.map((v,i)=>Math.max(v,ST.deep()[i]))}return m.map(v=>Math.round(v*1000))})()");print('  deepest mm',m);g.evaluate('window.STOP=0');n+=1
    g.click('text="AI"');g.fill('textarea',RC['bad']);g.click('text="Build the movement"');g.wait_for_timeout(4000);g.screenshot(path='/tmp/ai.png')
    try:g.evaluate("x=>ST.recipe(x)",'hello')
    except Exception as e:print('wrong text:',str(e)[:120])
    open('/tmp/prompt_out.txt','w').write(g.evaluate('ST.prompt()'));b.close()
