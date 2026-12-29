# The film of a guide tour as a picture sheet, with the measured share of each part that can be seen.
# python3 film.py <id> <en|ar> [seconds between pictures] [width height] -> /tmp/film_<id>.jpg
import sys,os,json,http.server,threading,base64,re,cv2,numpy as np
from playwright.sync_api import sync_playwright
R=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../..'));NM=os.environ.get('NM','/home/claude/wk/nm/node_modules/');A=sys.argv[1:];I=A[0];L=A[1] if len(A)>1 else 'en';GAP=float(A[2]) if len(A)>2 else 2;W,HH=(int(A[3]),int(A[4])) if len(A)>4 else (480,270)
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,p):
        p=p.split('?')[0];return NM+p[4:] if p.startswith('/nm/') else R+p
    def do_GET(s):
        if s.path.startswith('/test'):b=PAGE.encode();s.send_response(200);s.send_header('content-type','text/html');s.end_headers();s.wfile.write(b)
        else:super().do_GET()
    def log_message(s,*a):pass
real=float(re.search(r'data-f="([\d.]+)"><span data-t="real"',open(f'{R}/ar/{I}/index.html').read()).group(1))
PAGE='''<!doctype html><script type="importmap">{"imports":{"three":"/nm/three/build/three.module.js","three/addons/":"/nm/three/examples/jsm/"}}</script><style>body{margin:0}#b{position:relative;width:%dpx;height:%dpx}</style><div id="b"></div><script type="module" src="/ar/guide-tour.js"></script><script type="module">
const G=await(await fetch('/ar/%s/guide.json')).json(),S={};const put=q=>{if(q&&q.audio)S[q.audio]=q.secs};for(const l of['en','ar','hi','zh']){put(G.whole&&G.whole[l]);put(G.end&&G.end[l]);G.stops.forEach(s=>{put(s[l]);put(s.read&&s.read[l])})}
window.au={src:'',currentTime:0,paused:true,duration:5,play(){this.paused=false;this.currentTime=0;const k=Object.keys(S).find(x=>this.src.includes(x));this.duration=S[k]||5;this.fresh=1;return Promise.resolve()},pause(){this.paused=true},tick(d){if(this.paused)return;if(this.fresh){this.fresh=0;this.onplaying&&this.onplaying()}this.currentTime+=d;if(this.currentTime>=this.duration){this.paused=true;this.onended&&this.onended()}}};
window.cap={};window.log=[];const tour=await(await fetch('/ar/%s/tour.json')).json();window.fetch2=1;const f0=window.fetch;window.fetch=(u,...a)=>String(u).includes('.mp3')?Promise.reject(1):f0(u,...a);
window.T=await P2GTour({id:'%s',box:document.querySelector('#b'),model:'/ar/%s/model.glb',guide:'/ar/%s/guide.json',tour,real:%f,lang:'%s',audio:au,title:'T',onCap:q=>{cap=q;log.push([q.kind,q.ref])},onEnd:()=>{window.over=1}}).catch(e=>{window.err=String(e.stack||e)});if(window.T)T.hold=true;window.ok=1</script>'''%(W,HH,I,I,I,I,I,real,L)
srv=http.server.ThreadingHTTPServer(('',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server']);g=b.new_page(viewport=dict(width=W,height=HH))
    g.on('pageerror',lambda e:print('ERR',str(e)[:500]));g.on('console',lambda m:m.type in('error','warning') and not re.search('GPU|GL Driver|fallback|404',m.text) and print(m.type,m.text[:300]))
    if os.environ.get('AUTHOR'):g.add_init_script("sessionStorage.setItem('p2g-video','1')")   # as the author: with his own movie
    g.goto(f'http://localhost:{srv.server_port}/test');g.wait_for_function('window.ok',timeout=240000);e=g.evaluate('window.err')
    if e:print(e);sys.exit(1)
    P=[];Q={};t=0
    if os.environ.get('STOP'):g.evaluate('r=>{window.stopAt=T.list.findIndex(s=>s.ref===r);T.go(stopAt)}',os.environ['STOP'])   # one stop only
    while t<float(os.environ.get('MAX',400)):
        r=g.evaluate('''([gap])=>{let k=0;const D=T.G.director;while(k<gap&&!window.over){au.tick(1/10);T.step(1/10);k+=1/10}const c=document.querySelector('canvas');T.step(1e-4);const o=document.createElement('canvas');o.width=c.width;o.height=c.height;const x=o.getContext('2d');x.drawImage(c,0,0);if(D.veilOpacity>0.02){x.globalAlpha=D.veilOpacity;x.drawImage(D.veil,0,0)}const s=D.shots||{},q={};for(const k in s)if(s[k])q[k]=[s[k].q.pv,s[k].q.mv,s[k].q.pa].map(v=>+v.toFixed(2));return{d:o.toDataURL('image/jpeg',.85),k:T.G.now.kind,seg:T.G.now.seg,pov:D.pov,cap:[cap.kind,cap.ref],ref:T.index>=0&&T.list[T.index]?T.list[T.index].ref:'',q,over:!!window.over}}''',[GAP]);t+=GAP
        im=cv2.imdecode(np.frombuffer(base64.b64decode(r['d'].split(',')[1]),np.uint8),1);im=cv2.resize(im,(W,HH)) if im.shape[1]!=W else im;cv2.putText(im,f"{t:.0f}s {r['ref']} {'EYES' if r['pov'] else r['k']} {r['seg']}",(6,16),0,.45,(0,0,0),3,cv2.LINE_AA);cv2.putText(im,f"{t:.0f}s {r['ref']} {'EYES' if r['pov'] else r['k']} {r['seg']}",(6,16),0,.45,(255,255,255),1,cv2.LINE_AA);P.append(im)
        if r['q'] and r['ref']:Q[r['ref']]=r['q']
        if r['over'] or (os.environ.get('STOP') and g.evaluate('T.index!==stopAt')):break
    n=int(os.environ.get('COLS',5));
    while len(P)%n:P.append(np.zeros_like(P[0]))
    cv2.imwrite(os.environ.get('SHEET',f'/tmp/film_{I}.jpg'),np.vstack([np.hstack(P[i:i+n]) for i in range(0,len(P),n)]),[1,82]);print(I,L,'length',round(t),'s, finished',bool(r['over']));[print(' ',k,'[part seen, man seen, part size]',v) for k,v in Q.items()];print(g.evaluate('log'));b.close()
