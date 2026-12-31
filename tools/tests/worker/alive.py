# is he alive? python3 tools/tests/worker/alive.py  -> /tmp/alive_*.jpg and numbers (range of each movement in 60 s: mm, degrees)
import json,base64,os,sys,threading,http.server
from playwright.sync_api import sync_playwright
M={'/nm/':'/home/claude/wk/nm/node_modules/','/p2g/':'/home/claude/p2g/'}
class Hd(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,p):
        p=p.split('?')[0]
        for k,v in M.items():
            if p.startswith(k):return v+p[len(k):]
        return '/nonexistent'
    def log_message(s,*a):pass
sv=http.server.ThreadingHTTPServer(('',8783),Hd);threading.Thread(target=sv.serve_forever,daemon=True).start()
tag=sys.argv[1] if len(sys.argv)>1 else 'now'
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server']);g=b.new_page();g.on('pageerror',lambda e:print('ERR',str(e)[:400]));g.goto('http://localhost:8783/p2g/tools/tests/worker/alive.html');g.evaluate('init()')
    u,l=g.evaluate("smile([['Neutral',0],['Happy',.5],['Happy',1],['Happy',1,.95],['Loving',1],['Confident',1]],[.3,.8,1.6,4,8,15])");open(f'/tmp/alive_{tag}.jpg','wb').write(base64.b64decode(u.split(',')[1]));print('\n'.join(l))
    g.evaluate('window.IDLE=!!(W&&W.idle)')
    for n,s in [('Neutral',0),('Happy',1),('Confident',1),('Worried',1),('Angry',1),('Afraid',1)]:print(g.evaluate('([n,s])=>idle(n,s)',[n,s]))
    b.close()
