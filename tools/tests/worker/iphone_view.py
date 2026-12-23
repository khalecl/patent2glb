import sys,json,base64
sys.argv=['x'];src=open('/tmp/tt.py').read();exec(src[:src.index("c=[2.6")])
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server']);g=b.new_page();g.on('pageerror',lambda e:print('ERR',e));g.goto('http://localhost:8781/tmp/uv.html');open('/tmp/uv.jpg','wb').write(base64.b64decode(g.evaluate('c=>go(c)',json.load(open('/tmp/cams.json'))).split(',')[1]));b.close()
