import sys
from playwright.sync_api import sync_playwright
NM='/home/claude/nm/node_modules/three/'
def route(r):
    u=r.request.url
    if 'three@0.147.0/' in u: return r.fulfill(path=NM+u.split('three@0.147.0/')[1].split('?')[0],content_type='application/javascript')
    if 'localhost' in u or u.startswith(('data:','blob:')): return r.continue_()
    return r.fulfill(status=200,body='')
def start(p,url,w=1400,h=860,**k):
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server']);pg=b.new_page(viewport={'width':w,'height':h},**k);E=[]
    pg.on('pageerror',lambda e:E.append(str(e)));pg.on('console',lambda m:m.type=='error' and E.append(m.text));pg.route('**/*',route)
    pg.goto('http://localhost:8766/p2g/'+url);pg.wait_for_timeout(2500);return b,pg,E
