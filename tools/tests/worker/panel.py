# pictures and numbers of the electrical panel job -> /tmp/panel.jpg
import base64,json,sys
exec(open(__file__.replace('panel.py','limits.py')).read().split('with sync_playwright')[0].replace('8781','8783'))
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server']);g=b.new_page();g.on('pageerror',lambda e:print('ERR',str(e)[:400]));g.on('console',lambda m:m.type=='error' and print(m.text[:300]));g.goto('http://localhost:8783/p2g/tools/tests/worker/panel.html')
    T,st,en=g.evaluate("init(['open','point_lever','trip','off','withdraw','insert','on','close'])");print(T,st,en)
    for k,v in g.evaluate('check()').items():print(k,v)
    ts=[float(x) for x in sys.argv[1].split(',')] if len(sys.argv)>1 else [T*i/23.5 for i in range(24)]
    L=[]
    for t in ts:L+=[[t,-2.35,.38,1.9],[t,-1.45,.25,2.1]]
    open('/tmp/panel.jpg','wb').write(base64.b64decode(g.evaluate('([L,c])=>sheet(L,c)',[L,8]).split(',')[1]));b.close()
