import subprocess,time,base64,sys
from playwright.sync_api import sync_playwright
NM='/home/claude/wk/nm/node_modules/three/';T6='/tmp/t186/node_modules/three/'
s=subprocess.Popen(['python3','-m','http.server','8783','-d','/home/claude/p2g'],stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL);time.sleep(.7)
def route(r):
    u=r.request.url
    if 'three@0.147' in u:return r.fulfill(path=NM+u.split('three@0.147.0/')[1].split('?')[0],content_type='text/javascript')
    if 'three@0.186' in u:return r.fulfill(path=T6+u.split('three@0.186.1/')[1].split('?')[0],content_type='text/javascript')
    return r.continue_() if 'localhost' in u else r.abort()
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server']);g=b.new_page(viewport=dict(width=900,height=700));g.on('pageerror',lambda e:print('ERR',str(e)[:300]));g.route('**/*',route)
    g.goto('http://localhost:8783/#ex=ca&g=1');g.wait_for_function('P2G.WORKER',timeout=60000);g.wait_for_timeout(9000)
    t=time.time()
    r=g.evaluate("(async()=>{const b=await P2G_AR.makeARGLB(0,'none');const u=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)})()");open('/tmp/guide.glb','wb').write(base64.b64decode(r));print('glb',len(r)*3//4,time.time()-t)
    for mode in sys.argv[1:]:
        r=g.evaluate("(async(m)=>{const b=m==='still'?await P2G_AR.makePhoneUSDZ(0):await P2G_AR.makeUSDZ(m,0,'none');const u=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)})",mode);open(f'/tmp/{mode}.usdz','wb').write(base64.b64decode(r));print(mode,len(r)*3//4)
    b.close()
finally:s.kill()
