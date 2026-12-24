# The guide called into a plain three.js page: old three, new three, a scene in millimetres. Needs three in NM and T186 (see jobs.py).
import http.server,threading,cv2,numpy as np,os
from playwright.sync_api import sync_playwright
M={'/nm/':os.environ.get('NM','/home/claude/wk/nm/node_modules/'),'/p2g/':os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../..'))+'/','/t186/':os.environ.get('T186','/tmp/t186/node_modules/')}
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,p):
        p=p.split('?')[0]
        for a,b in M.items():
            if p.startswith(a):return b+p[len(a):]
        return '/dev/null'
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('',8791),H);threading.Thread(target=sv.serve_forever,daemon=True).start();rows=[]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server','--autoplay-policy=no-user-gesture-required'])
    for v,u in(('147',1),('186',1),('147',1000)):
        g=b.new_page(viewport=dict(width=640,height=460));g.on('pageerror',lambda e:print('ERR',str(e)[:300]));g.on('console',lambda m:m.type in('error','warning') and 'GPU' not in m.text and 'GL Driver' not in m.text and print(m.type,m.text[:200]))
        g.goto(f'http://localhost:8791/p2g/tools/tests/worker/call_guide.html?v={v}&u={u}');g.wait_for_function('window.ready',timeout=60000);S=[]
        def shot(js,s):
            g.evaluate(js);g.evaluate(f'run({s})');st=g.evaluate('state()');print(v,u,js[:44],st);S.append(cv2.imdecode(np.frombuffer(g.screenshot(),np.uint8),1))
        shot('0',.2);shot('guide.tour()&&0',5);shot('0',7);shot('0',11);shot('0',18);print('events',g.evaluate('log'));shot("guide.act('Press the emergency stop')&&0",5);print('machine',g.evaluate('window.mach'));shot("guide.act('measure_temperature',{target:'tank',once:true})&&0",3.5);shot("guide.feel('Afraid',3)&&0",1.2);shot("guide.say('Good morning. Please wear your helmet.')&&0",2)
        shot("(guide.ask({question:'What moves the water?',answers:['The tank','The pump','The wall'],right:1}),0)",7);g.click('text=The pump');shot('0',1.5);print(g.evaluate('log.slice(-2)'));print(len(S));rows.append(np.hstack(S[:5]));rows.append(np.hstack(S[5:10]));g.close()
    g=b.new_page();g.on('pageerror',lambda e:print('ERR',str(e)[:300]));g.goto('http://localhost:8791/p2g/tools/tests/worker/call_guide.html');g.wait_for_function('window.ready',timeout=60000)   # with a recorded voice, real time
    print('sound',g.evaluate('''async()=>{guide.dispose();const T=await import('/nm/three/build/three.module.js'),s=new T.Scene(),b=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial());b.position.y=.5;s.add(b);const ev=[],t0=performance.now(),q=await P2G.callGuide({THREE:T,scene:s,start:[0,2],on:e=>ev.push(e+' '+((performance.now()-t0)/1000).toFixed(1)),stops:[{object:b,say:'This is a screw compressor. It takes in room air and presses it to a high pressure. Two machines feed the system.',audio:'/p2g/voice/ca/comp2.mp3'}]});q.tour();let l=performance.now(),open=0,shapes=new Set();while(q.busy&&performance.now()-t0<25000){await new Promise(r=>setTimeout(r,30));const n=performance.now();q.update((n-l)/1000);l=n;if(q.worker.mus.open>.2)open++;}ev.push('frames with open mouth '+open);return ev}'''))
    b.close()
cv2.imwrite('/tmp/cg.jpg',cv2.resize(np.vstack(rows),None,fx=.7,fy=.7,interpolation=3))
