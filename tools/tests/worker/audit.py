# Is any movement physically impossible? Every action: arm in the body, legs, things through him, balance (centre of mass over the feet; only allowed while he runs, jumps, falls or climbs), sliding feet, hands on the crate, legs against the rungs.
# Read it with pictures: folded arms rest on each other (45 to 60 mm is right), gestures may touch for under 0.2 s. Boxes around tools (impact wrench 40, screwdriver 24) and the ladder (40) are false alarms.
# audit.py [names]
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
with sync_playwright() as p:
    b,g=page(p,430,430);g.goto(f'http://localhost:{P}/tools/tests/worker/audit.html');g.wait_for_function('window.ready',timeout=60000);N=g.evaluate('Object.keys(W.ACTIONS)');only=sys.argv[1:]
    print(f"{'movement':32}{'arm':>16}{'legs':>6}{'floor':>12}  thing in body (mm)              balance(mm)        slide   fastest")
    for n in N:
        if only and n not in only:continue
        r=g.evaluate('n=>audit(n)',n);m=lambda k:round(r[k][0]*1000)
        print(f"{n[:31]:32}{m('arm'):4}@{r['arm'][1] if len(r['arm'])>1 else 0:<5}{(r['arm']+['',''])[2]:6}{m('leg'):6}{m('floor'):5}@{(r['floor']+[0])[1]:<6}  {m('prop'):4}@{(r['prop']+[0])[1]:<5} {(r['prop']+['',''])[2][:24]:25}{m('bal'):4}@{(r['bal']+[0])[1]:<5} {(r['bal']+['',''])[2]:13}{r['slide'][0]:5.2f}@{(r['slide']+[0])[1]:<5}{r['jump'][0]:5.1f}@{(r['jump']+[0])[1]}")
    print('hands from the crate, mm',g.evaluate('hold()'),' leg to rung, mm (must be above 0)',g.evaluate('lad()')[0]);b.close()
