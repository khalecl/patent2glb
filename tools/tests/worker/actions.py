import json,base64,os,threading,http.server,functools
from playwright.sync_api import sync_playwright
M={'/nm/':'/home/claude/wk/nm/node_modules/','/p2g/':'/home/claude/p2g/','/t186/':'/tmp/t186/node_modules/','/tmp/':'/tmp/'}
class Hd(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,p):
        p=p.split('?')[0]
        for k,v in M.items():
            if p.startswith(k):return v+p[len(k):]
        return '/nonexistent'
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('',8781),Hd);threading.Thread(target=sv.serve_forever,daemon=True).start()
c=[2.6,1.7,4.6];a=[0,.95,.1];J=[dict(n='stand',part={},t=5,cam=[.1,1.62,.95],at=[0,1.58,.05]),dict(n='walk 3s',part=dict(params=dict(action='walk',walk=3)),t=3,cam=[6,2,6],at=[0,.9,1.5]),dict(n='walk turns 11.4s',part=dict(params=dict(action='walk',walk=3)),t=11.4,cam=[6,2,6],at=[0,.9,1.5]),dict(n='walk back 17s',part=dict(params=dict(action='walk',walk=3)),t=17,cam=[6,2,6],at=[0,.9,1.5]),
 dict(n='box',part=dict(params=dict(action='lift_box')),t=2.4,cam=c,at=a),dict(n='ladder 0s',part=dict(params=dict(action='climb_ladder')),t=.1,cam=[6,3,-4],at=[0,2,.2]),dict(n='ladder 9s',part=dict(params=dict(action='climb_ladder')),t=9,cam=[6,3,-4],at=[0,2,.2]),dict(n='valve, height 1.02 r .15',part=dict(params=dict(action='turn_valve',wheel=dict(height=1.02,radius=.15))),t=1.5,cam=[.15,1.7,1.1],at=[0,1.5,.1]),
 dict(n='sit, glasses',part=dict(params=dict(pose='sit',glasses=True)),t=4,cam=c,at=[0,.7,.1]),dict(n='1.60 m',part=dict(size=[1.6],params=dict(pose='hands_on_hips')),t=4,cam=c,at=a),dict(n='saved GLB, 7s',glb='/tmp/w.glb',t=7,cam=[-.2,2.1,3.6],at=[-.9,.8,0]),dict(n='iPhone version',modern=1,part=dict(params=dict(action='stand')),cam=[2,1.8,3.2],at=[0,1,.1])]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server']);g=b.new_page();g.on('pageerror',lambda e:print('ERR',str(e)[:300]));g.on('console',lambda m:m.type=='error' and print(m.text[:300]));g.goto('http://localhost:8781/tmp/tt.html');g.wait_for_timeout(500);open('/tmp/s.jpg','wb').write(base64.b64decode(g.evaluate('(j)=>sheet(j,4)',J).split(',')[1]));[print(x) for x in g.evaluate('_l')];open('/tmp/st.usdz','wb').write(base64.b64decode(g.evaluate('_u')));json.dump(g.evaluate('_t'),open('/tmp/st.json','w'));b.close()
