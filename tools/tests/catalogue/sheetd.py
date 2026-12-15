import json,sys,base64
from playwright.sync_api import sync_playwright
jobs=json.load(open(sys.argv[1]));out=sys.argv[2];w,h,c=map(int,sys.argv[3:6])
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server']);pg=b.new_page();E=[]
    pg.on('pageerror',lambda e:E.append(str(e)));pg.on('console',lambda m:m.type=='error' and E.append(m.text))
    pg.goto('http://localhost:8766/tests_ae/viewd.html');d=pg.evaluate('([j,w,h,c])=>sheet(j,w,h,c)',[jobs,w,h,c]);open(out,'wb').write(base64.b64decode(d.split(',')[1]));print('warn',pg.evaluate('_log'),'errors',E);b.close()
