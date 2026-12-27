# The guide film on the MAIN page (index.html). python3 page_film.py <example id> [pictures] -> /tmp/mp00.png ... (one every 9 s), prints the caption
import sys,os,http.server,threading,time
from playwright.sync_api import sync_playwright
R=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../..'));NM=os.environ.get('NM','/home/claude/wk/nm/node_modules/')
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,p):return R+p.split('?')[0]
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
def route(r):
    u=r.request.url
    if 'three@0.147.0/' in u:return r.fulfill(path=NM+'three/'+u.split('three@0.147.0/')[1].split('?')[0],content_type='application/javascript')
    if 'localhost' in u or u.startswith(('blob','data')):return r.continue_()
    return r.fulfill(status=200,body='',content_type='application/javascript')
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server','--autoplay-policy=no-user-gesture-required']);g=b.new_page(viewport={'width':640,'height':760})
    g.on('pageerror',lambda e:print('ERR',str(e)[:400]));g.route('**/*',route);g.goto(f'http://localhost:{srv.server_port}/index.html#ex={sys.argv[1]}&g=1');t=time.time()
    for i in range(int(sys.argv[2]) if len(sys.argv)>2 else 12):
        g.wait_for_timeout(9000);print(round(time.time()-t),g.evaluate("document.querySelector('#gText').textContent.slice(0,70)"),flush=True);g.locator('#stage').screenshot(path=f'/tmp/mp{i:02d}.png')
    b.close()
