# the guide on the web page. python3 guide.py <example> <w> <h> t1,t2,...  -> /tmp/g_*.jpg and a contact sheet /tmp/gs.jpg
import subprocess,time,sys,json,cv2,numpy as np
from playwright.sync_api import sync_playwright
NM='/home/claude/wk/nm/node_modules/three/';ex=sys.argv[1];w,h=int(sys.argv[2]),int(sys.argv[3]);ts=[x for x in sys.argv[4].split(',')]
s=subprocess.Popen(['python3','-m','http.server','8781','-d','/home/claude/p2g'],stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL);time.sleep(.7)
def route(r):
    u=r.request.url
    if 'three@0.147' in u:return r.fulfill(path=NM+u.split('three@0.147.0/')[1].split('?')[0],content_type='text/javascript')
    if u.split('#')[0].split('?')[0].endswith('8781/'):return r.fulfill(body=open('/home/claude/p2g/index.html').read().replace('window.P2G_AR = {','window._ev=(s)=>eval(s);window.P2G_AR = {',1),content_type='text/html; charset=utf-8')   # lets the test see inside
    return r.continue_() if 'localhost' in u else r.abort()
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server']);g=b.new_page(viewport=dict(width=w,height=h))
    g.on('pageerror',lambda e:print('ERR',str(e)[:400]));g.on('console',lambda m:m.type in('error','warning') and 'net::' not in m.text and 'GPU' not in m.text and print(m.type,m.text[:200]));g.route('**/*',route)
    g.goto('http://localhost:8781/#ex='+ex+'&g=1');g.wait_for_function('P2G.WORKER',timeout=60000);g.wait_for_function("window._ev&&_ev('actions.Guide')",timeout=60000)
    print(json.dumps(g.evaluate("(s)=>_ev(s)","""(()=>{renderer.setAnimationLoop(null);const R=GD.rig;return {T:R.T,op:actions.Operation&&actions.Operation.getClip().duration,caps:R.caps.map(c=>[c.part,+c.t0.toFixed(1),+c.t1.toFixed(1),+c.p.x.toFixed(2),+c.p.z.toFixed(2),+(c.yaw*57.3).toFixed(0)]),stats:document.querySelector('#mStats').textContent,y:R.body.parent.position.y}})()""")))
    ims=[]
    for t in ts:
        if t.startswith('go:'):
            _,id,d=t.split(':');print('go',g.evaluate("([s,a])=>_ev(s)(a)",["([i,d])=>{const r=guideGo(i);if(!r)return r;for(let k=0;k<d*20;k++)guideStep(.05);ctl.update();renderer.render(scene,cam);lr.render(scene,cam);return [GD.live.t,GD.live.caps[0].t0,GD.live.caps[0].t1]}",[id,float(d)]]))
        else:g.evaluate("([s,a])=>_ev(s)(a)",["t=>{const a=actions.Guide;a.time=t;mixer.update(0);guideStep(0);guideCam(0,true);ctl.update();renderer.render(scene,cam);lr.render(scene,cam)}",float(t)])
        g.screenshot(path='/tmp/g_1.png');im=cv2.imread('/tmp/g_1.png');ims.append(im)
    n=int(__import__('os').environ.get('COLS',3))
    while len(ims)%n:ims.append(np.zeros_like(ims[0]))
    sh=np.vstack([np.hstack(ims[i:i+n]) for i in range(0,len(ims),n)]);k=min(1,1950/sh.shape[1]);cv2.imwrite('/tmp/gs.jpg',cv2.resize(sh,None,fx=k,fy=k,interpolation=cv2.INTER_AREA))
    b.close()
finally:s.kill()
