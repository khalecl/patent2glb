# The guide person on an AR page, as film strips. python3 ar_guide.py <id> <en|ar> [secs per picture] -> /tmp/ag_<id>.jpg
import sys,os,json,http.server,threading,cv2,numpy as np
from playwright.sync_api import sync_playwright
R=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../..'));NM=os.environ.get('NM','/home/claude/wk/nm/node_modules/');I=sys.argv[1];L=sys.argv[2] if len(sys.argv)>2 else 'en';N=int(os.environ.get('STOPS',9));PORT=8800+hash(I)%90
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,p):
        p=p.split('?')[0]
        return NM+p[4:] if p.startswith('/nm/') else R+p
    def do_GET(s):
        if s.path.startswith('/test'):
            b=PAGE.encode();s.send_response(200);s.send_header('content-type','text/html');s.end_headers();s.wfile.write(b)
        else:super().do_GET()
    def log_message(s,*a):pass
real=float(__import__('re').search(r'data-f="([\d.]+)"><span data-t="real"',open(f'{R}/ar/{I}/index.html').read()).group(1))
PAGE='''<!doctype html><script type="importmap">{"imports":{"three":"/nm/three/build/three.module.js","three/addons/":"/nm/three/examples/jsm/"}}</script><style>body{margin:0}#b{position:relative;width:360px;height:420px}</style><div id="b"></div><script type="module" src="/ar/guide-tour.js"></script><script type="module">
window.log=[];const tour=await(await fetch('/ar/%s/tour.json')).json();const t0=performance.now();window.T=await P2GTour({id:'%s',box:document.querySelector('#b'),model:'/ar/%s/model.glb',guide:'/ar/%s/guide.json',tour,real:%f,lang:'%s',audio:new Audio(),onStop:(r,s,i)=>log.push([r,i]),onEnd:()=>log.push('end')}).catch(e=>{window.err=String(e.stack||e)});if(window.T){T.hold=true;window.load=((performance.now()-t0)/1000).toFixed(1)}window.ok=1</script>'''%(I,I,I,I,real,L)
sv=http.server.ThreadingHTTPServer(('',PORT),H);threading.Thread(target=sv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server','--autoplay-policy=no-user-gesture-required']);g=b.new_page(viewport=dict(width=360,height=420))
    g.on('pageerror',lambda e:print('ERR',str(e)[:500]));g.on('console',lambda m:m.type in('error','warning') and 'GPU' not in m.text and 'GL Driver' not in m.text and 'Automatic fallback' not in m.text and print(m.type,m.text[:200]))
    g.goto(f'http://localhost:{PORT}/test');g.wait_for_function('window.ok',timeout=240000);e=g.evaluate('window.err')
    if e:print(e);sys.exit(1)
    print(I,'load',g.evaluate('load'),'s; stops',g.evaluate('T.list.map(s=>s.ref+(s.object.visible?"":" (box)")).join(", ")'));rows=[]
    for i in range(min(N,g.evaluate('T.list.length'))):
        g.evaluate(f'T.go({i})');S=[]
        # moments: on the way, arriving, speaking (the sound is not awaited: the time plan of the walk is stepped)
        info=g.evaluate('''()=>{const a=[];let t=0,seg='',o=[];const take=()=>{const n=T.G.now;T.step(1e-4);a.push([T.G.worker.group.parent?1:0,n.seg,+t.toFixed(1)]);o.push(document.querySelector('canvas').toDataURL('image/jpeg',.85))};let next=[],said=-1;const t1=performance.now();while(t<40&&performance.now()-t1<100000){const R=T.C;T.G.update(1/15);const n=T.G.now;t+=1/15;if(n.seg!==seg){seg=n.seg;next.push([t+(seg==='hop'?.6:seg==='lift'?1.2:seg==='walk'?1:.3),seg])}if(next.length&&t>=next[0][0]){const q=next.shift();if(q[1]!=='turn'&&q[1]!=='skip'){for(let k=0;k<25;k++)T.cam?0:0;for(let k=0;k<30;k++)T.camstep(1/15);take()}}if(n.said){if(said<0)said=t;if(t-said>4){for(let k=0;k<40;k++)T.camstep(1/15);take();break}}}return[a,o]}''')
        import base64
        for (v,s,t),d in zip(*info):
            im=cv2.imdecode(np.frombuffer(base64.b64decode(d.split(',')[1]),np.uint8),1);im=cv2.resize(im,(300,350));cv2.putText(im,f'{g.evaluate("T.list[%d].ref"%i)} {s} {t}s',(6,18),0,.5,(255,255,255),1,cv2.LINE_AA);S.append(im)
        S=S[:6] if len(S)<=6 else S[:5]+[S[-1]]
        while len(S)<6:S.append(np.zeros((350,300,3),np.uint8))
        rows.append(np.hstack(S))
    cv2.imwrite(f'/tmp/ag_{I}.jpg',np.vstack(rows));print(g.evaluate('log'));b.close()
