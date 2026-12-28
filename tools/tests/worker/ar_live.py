# Living effects in the normal 3D view of an AR page. python3 ar_live.py <id> [Still|Running] [orbit "30deg 70deg 0.5m"] [target "0m 0m 0m"] -> /tmp/live_<id>.jpg: without | with
# Needs npm copies: MV = folder with node_modules/@google/model-viewer (4.1.0), T174 = folder with node_modules/three (0.174.0)
import sys,os,http.server,threading,json
from playwright.sync_api import sync_playwright
R=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../..'));I=sys.argv[1];A=sys.argv[2] if len(sys.argv)>2 else 'Still';O=sys.argv[3] if len(sys.argv)>3 else '';TG=sys.argv[4] if len(sys.argv)>4 else ''
NM=os.environ.get('NM','/home/claude/wk/nm/node_modules/');MV=os.environ.get('MV','/tmp/mv/node_modules/');T174=os.environ.get('T174','/tmp/mv/t174/node_modules/')
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,p):return R+p.split('?')[0]
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('',0),H);P=sv.server_port;threading.Thread(target=sv.serve_forever,daemon=True).start()
def cdn(r):
    u=r.request.url.split('?')[0]
    for t,b in(('@google/model-viewer@4.1.0/',MV+'@google/model-viewer/'),('meshoptimizer@0.22.0/',MV+'meshoptimizer/'),('three@0.174.0/',T174+'three/'),('three@0.147.0/',NM+'three/')):
        if t in u:return r.fulfill(path=b+u.split(t)[1],content_type='application/javascript',headers={'access-control-allow-origin':'*'})
    r.abort()
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server']);c=b.new_context(viewport=dict(width=560,height=760),service_workers='block');g=c.new_page()
    g.on('pageerror',lambda e:print('ERR',str(e)[:600]));g.on('console',lambda m:m.type in('error','warning') and not any(x in m.text for x in('GPU','GL Driver','fallback')) and print(m.type,m.text[:700]))
    g.route('https://**/*',cdn);S=[]
    for k in(0,1):
        if k==0:g.route('**/ar/live.js',lambda r:r.abort())
        else:g.unroute('**/ar/live.js')
        g.goto(f'http://localhost:{P}/ar/{I}/');g.wait_for_function("document.querySelector('#mv').loaded&&!document.querySelector('#load')",timeout=240000)
        if k:g.wait_for_function('window.LIVE!==undefined',timeout=120000);print(I,g.evaluate('window.LIVE&&JSON.stringify(LIVE)'))
        g.evaluate("async([a,o,t])=>{const m=document.querySelector('#mv');m.interpolationDecay=1;if(a==='Running'){m.animationName='Running';await m.updateComplete;m.play();m.pause();m.currentTime=m.duration*%s}if(t)m.cameraTarget=t;if(o)m.cameraOrbit=o;document.querySelector('#wm').style.display='none'}"%os.environ.get('AT','.45'),[A,O,TG]);g.wait_for_timeout(int(os.environ.get('WAIT','6000')));os.environ.get('JS') and print(g.evaluate(os.environ['JS']));f=f'/tmp/live_{I}_{k}.png';g.locator('.wrap').screenshot(path=f,timeout=120000);S.append(f)
    os.system(f'convert {S[0]} {S[1]} +append -quality 88 /tmp/live_{I}.jpg');b.close()
