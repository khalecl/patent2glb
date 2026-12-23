# voice and mouth of the guide on the web page. python3 guide.py <example> <w> <h> t1,t2,...  -> /tmp/g_*.jpg and a contact sheet /tmp/gs.jpg
import subprocess,time,sys,json,cv2,numpy as np
from playwright.sync_api import sync_playwright
NM='/home/claude/wk/nm/node_modules/three/';ex=sys.argv[1];w,h=int(sys.argv[2]),int(sys.argv[3])
s=subprocess.Popen(['python3','-m','http.server','8781','-d','/home/claude/p2g'],stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL);time.sleep(.7)
def route(r):
    u=r.request.url
    if 'three@0.147' in u:return r.fulfill(path=NM+u.split('three@0.147.0/')[1].split('?')[0],content_type='text/javascript')
    if u.split('#')[0].split('?')[0].endswith('8781/'):return r.fulfill(body=open('/home/claude/p2g/index.html').read().replace('window.P2G_AR = {','window._ev=(s)=>eval(s);window.P2G_AR = {',1),content_type='text/html; charset=utf-8')   # lets the test see inside
    return r.continue_() if 'localhost' in u else r.abort()
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--autoplay-policy=user-gesture-required','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server']);g=b.new_page(viewport=dict(width=w,height=h))
    g.on('pageerror',lambda e:print('ERR',str(e)[:400]));g.on('console',lambda m:m.type in('error','warning') and 'net::' not in m.text and 'GPU' not in m.text and print(m.type,m.text[:200]));g.route('**/*',route)
    g.goto('http://localhost:8781/');g.wait_for_timeout(3000)
    E=lambda x:g.evaluate("s=>_ev(s)",x);import cv2,numpy as np
    V=lambda n:print(n,E("({src:GV.src,paused:GV.el.paused,at:+GV.el.currentTime.toFixed(2),dur:GV.el.duration,err:GV.el.error&&GV.el.error.code,blocked:GV.blocked,btn:document.querySelector('#gSnd').textContent,t:actions.Guide&&+actions.Guide.time.toFixed(2),cap:document.querySelector('#gText').textContent.slice(0,30),m:+GV.m.toFixed(2)})"))
    g.select_option('#exSel',ex);g.click('#bExample');g.wait_for_timeout(1500);g.click('#tGuide');g.wait_for_function("_ev('actions.Guide')",timeout=60000);g.wait_for_timeout(3500);V('speaks');g.wait_for_timeout(1500);V('later')
    g.click('#gPause');g.wait_for_timeout(600);V('pause');g.click('#gPause');g.wait_for_timeout(1500);V('again');g.click('#gNext');g.wait_for_timeout(4000);V('next');g.click('#gSnd');g.wait_for_timeout(600);V('muted');g.click('#gSnd');g.wait_for_timeout(900);V('sound')
    E("renderer.setAnimationLoop(null);GV.el.pause()");ims=[]
    for v in (0,.25,.5,.75,1):
        E("(()=>{const W=GD.rig.W;W.talk(%s);const h=W.B.head,p=h.localToWorld(new THREE.Vector3(0,.03,.05)),q=h.localToWorld(new THREE.Vector3(.12,.04,.75));cam.position.copy(q);cam.lookAt(p);renderer.render(scene,cam);window._u=renderer.domElement.toDataURL('image/jpeg',.95)})()"%v)
        import base64;a=cv2.imdecode(np.frombuffer(base64.b64decode(g.evaluate('_u').split(',')[1]),'u1'),1);H,W=a.shape[:2];ims.append(a[int(H*.08):int(H*.92),int(W/2-H*.33):int(W/2+H*.33)])
    cv2.imwrite('/tmp/mth.jpg',cv2.resize(np.hstack(ims),None,fx=.9,fy=.9));b.close()
    g=pw.chromium.launch(args=['--autoplay-policy=user-gesture-required','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server']).new_page(viewport=dict(width=390,height=800));g.route('**/*',route);g.on('pageerror',lambda e:print('ERR',str(e)[:300]))
    g.goto('http://localhost:8781/#ex='+ex+'&g=1');g.wait_for_function("window._ev&&_ev('actions.Guide')",timeout=60000);g.wait_for_timeout(3000);V('opened by link');g.screenshot(path='/tmp/mth2.png');g.click('#gSnd');g.wait_for_timeout(1500);V('tapped')
finally:s.kill()
