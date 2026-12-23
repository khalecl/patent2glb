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
    g.set_viewport_size(dict(width=390,height=780));g.goto('http://localhost:8780/worker/');g.wait_for_function('window.W',timeout=60000);g.wait_for_timeout(2500);g.click('text=Actions');g.wait_for_timeout(300);g.click('text=His view')
    for i,(n,w) in enumerate((('Write in a notebook',9000),('Open a cover (screwdriver)',9000),('Work on a tablet',5000),('Loosen bolts (spanner)',4000))):
        g.click('text='+n);g.wait_for_timeout(w);g.screenshot(path=f'/tmp/w{i}.png',timeout=120000)
    b.close()
finally:s.kill()
