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
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server']);g=b.new_page();g.on('pageerror',lambda e:print('ERR',str(e)[:400]));g.on('console',lambda m:m.type=='error' and print(m.text[:300]));g.goto('http://localhost:8781/p2g/tools/tests/worker/timing.html');g.wait_for_timeout(500);open('/tmp/tm.jpg','wb').write(base64.b64decode(g.evaluate('go()').split(',')[1]));[print(x) for x in (g.evaluate('window._l||[]'))];b.close()