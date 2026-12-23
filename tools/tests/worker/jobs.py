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
J=json.loads(open('/tmp/jobs.json').read())
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server']);g=b.new_page();g.on('pageerror',lambda e:print('ERR',str(e)[:300]));g.on('console',lambda m:m.type=='error' and print(m.text[:300]));g.goto('http://localhost:8781/tmp/tt.html');g.wait_for_timeout(500);open('/tmp/s.jpg','wb').write(base64.b64decode(g.evaluate('(j)=>sheet(j,5)',J).split(',')[1]));[print(x) for x in g.evaluate('_l')];b.close()
