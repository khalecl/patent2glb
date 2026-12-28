import sys,re,os,http.server,threading,time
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
