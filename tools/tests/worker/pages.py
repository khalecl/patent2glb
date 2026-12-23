import subprocess,time,base64,sys,json
from playwright.sync_api import sync_playwright
NM='/home/claude/wk/nm/node_modules/three/'
s=subprocess.Popen(['python3','-m','http.server','8780','-d','/home/claude/p2g'],stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL);time.sleep(.7)
def route(r):
    u=r.request.url
    if 'three@0.147' in u:
        p=NM+u.split('three@0.147.0/')[1].split('?')[0];return r.fulfill(path=p,content_type='text/javascript')
    if 'localhost' in u:return r.continue_()
    return r.abort()
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server']);g=b.new_page(viewport=dict(width=1300,height=800));g.on('pageerror',lambda e:print('ERR',str(e)[:300]));g.on('console',lambda m:m.type in('error','warning') and 'net::' not in m.text and print(m.type,m.text[:200]));g.route('**/*',route)
    g.goto('http://localhost:8780/');g.wait_for_timeout(3000);g.evaluate('window._o=P2G.build;P2G.build=function(){const t=performance.now(),r=_o.apply(this,arguments);window.built=r;window._ms=performance.now()-t;return r};0');print('worker loaded before use:',g.evaluate('!!P2G.WORKER'))
    g.select_option('#exSel','wrk');g.click('#bExample');g.wait_for_function('P2G.WORKER',timeout=60000);g.wait_for_timeout(6000)
    print(g.evaluate("({clips:built.clips.map(c=>c.name+' '+c.duration+' '+c.tracks.length),warn:built.warnings.map(w=>w.msg),ms:_ms,stats:document.querySelector('#mStats').textContent})"))
    g.screenshot(path='/tmp/m1.png',timeout=120000)
    r=g.evaluate("(async()=>{const D=await(await fetch('examples/worker-closes-valve.json')).json(),q=P2G.build(THREE,D),u=new Uint8Array(await new Promise((a,b)=>new THREE.GLTFExporter().parse(q.root,a,b,{binary:true,animations:q.clips})));let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)})()");open('/tmp/w.glb','wb').write(base64.b64decode(r));print('glb',len(r)*3//4)
    g.goto('http://localhost:8780/ae/');g.wait_for_timeout(3000);print('ae loaded before use:',g.evaluate('!!P2G.WORKER'))
    g.click('[data-cat="People"]');g.wait_for_timeout(3000);g.screenshot(path='/tmp/m2.png',timeout=120000);print('names',g.evaluate("[...document.querySelectorAll('#fly button')].map(b=>b.textContent.trim()).join('|')"))
    g.click('#fly button:has-text("reads a tablet")');g.wait_for_function('P2G.WORKER',timeout=60000);g.wait_for_timeout(5000);g.screenshot(path='/tmp/m2.png',timeout=120000)
    g.set_viewport_size(dict(width=390,height=780));g.goto('http://localhost:8780/worker/');g.wait_for_function('window.W',timeout=60000);g.wait_for_timeout(5000);g.click('text=Actions');g.click('text=Turn a valve');g.wait_for_timeout(5000);g.screenshot(path='/tmp/m3.png',timeout=120000)
    b.close()
finally:s.kill()
