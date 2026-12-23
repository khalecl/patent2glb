# real clicks: the guide on the web page. python3 guide.py <example> <w> <h> t1,t2,...  -> /tmp/g_*.jpg and a contact sheet /tmp/gs.jpg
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
    b=pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server']);g=b.new_page(viewport=dict(width=w,height=h))
    g.on('pageerror',lambda e:print('ERR',str(e)[:400]));g.on('console',lambda m:m.type in('error','warning') and 'net::' not in m.text and 'GPU' not in m.text and print(m.type,m.text[:200]));g.route('**/*',route)
    g.goto('http://localhost:8781/');g.wait_for_timeout(3000)
    E=lambda x:g.evaluate("s=>_ev(s)",x);st=lambda n:print(n,E("({on:guideOn,cap:!document.querySelector('#gCap').hidden,txt:document.querySelector('#gText').textContent.slice(0,60),t:actions.Guide&&+actions.Guide.time.toFixed(1),live:!!GD.live,run:actions.Guide&&actions.Guide.isRunning(),parts:data.parts.length})"))
    print('loaded before use',g.evaluate('!!P2G.WORKER'));g.select_option('#exSel',ex);g.click('#bExample');g.wait_for_timeout(2500);st('off');g.click('#tGuide');g.wait_for_function("_ev('actions.Guide')",timeout=60000);g.wait_for_timeout(3000);st('on')
    g.click('#gNext');g.wait_for_timeout(1500);st('next');g.click('#gPause');g.wait_for_timeout(800);st('pause');g.click('#gPause');g.click('#gPrev');g.wait_for_timeout(1500);st('prev')
    g.click('#anims [data-clip="Exploded"]');g.wait_for_timeout(1500);st('exploded');g.click('#anims [data-clip="Exploded"]');g.wait_for_timeout(1500);st('back')
    bx=g.locator('#stage canvas').bounding_box();g.mouse.click(bx['x']+bx['width']*.7,bx['y']+bx['height']*.5);g.wait_for_timeout(2500);st('clicked part '+str(E('selId')));g.click('#gPause');g.wait_for_timeout(1000);st('go on')
    g.select_option('#topicSel','supply');g.wait_for_timeout(4000);st('topic');print(E("GD.rig.caps.map(c=>c.part)"));g.click('#bFit');g.wait_for_timeout(3000);st('reset');g.click('#tGuide');g.wait_for_timeout(2000);st('off')
    g.select_option('#exSel','wrk');g.click('#bExample');g.wait_for_timeout(3000);g.click('#tGuide');g.wait_for_timeout(2000);print(g.inner_text('#bStatus'))
    b.close()
finally:s.kill()
