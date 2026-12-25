# his page at phone size: the full panel job, single steps, the camera at his hands, speaking with a feeling -> /tmp/hp.jpg
import sys,json,cv2,numpy as np
exec(open(__file__.replace('his_panel','his_page')).read().split('try:')[0])
N=[]
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server','--autoplay-policy=no-user-gesture-required']);g=b.new_page(viewport=dict(width=390,height=780));g.on('pageerror',lambda e:print('ERR',str(e)[:400]));g.on('console',lambda m:m.type=='error' and 'net::' not in m.text and print('con',m.text[:200]));g.route('**/*',route)
    g.goto('http://localhost:8780/worker/');g.wait_for_function('!!window.tick',timeout=60000,polling=500);g.wait_for_timeout(800)
    g.evaluate("()=>{window.STOP=true;const R=G.R,o=R.render.bind(R);window.T0=performance.now()+50;window.go=(s)=>{R.render=()=>{};for(let i=0;i<s*25;i++)tick(T0+=40);R.render=o;tick(T0+=1)}}");g.wait_for_timeout(300)
    def shot(n):
        g.screenshot(path='/tmp/_s.png');im=cv2.resize(cv2.imread('/tmp/_s.png'),(300,600));cv2.putText(im,n,(6,330),0,.5,(0,0,200),1,cv2.LINE_AA);N.append(im)
    st=lambda:print(g.evaluate("[document.querySelector('#cap').textContent]"))
    shot('start')
    g.click('text=▶ Full job')
    for s in(1,2.6,3.2,3.4,3.5,3,3.6,3,3.6,2.6,3.6):g.evaluate(f'go({s})');shot(str(s));st()
    g.wait_for_timeout(2500);g.evaluate('go(1.5)');shot('explains');st()
    g.click('text=Pull breaker out');
    for s in(1,3.5,3.5,2.5,3.5,2.2):g.evaluate(f'go({s})');shot('pull '+str(s));st()
    g.click('text=Breaker ON');g.evaluate('go(1.5)');shot('on');st();g.evaluate('go(14)');shot('after')
    g.click('text=Read a gauge');g.evaluate('go(3)');shot('gauge');g.evaluate('go(8)');shot('gauge done')
    g.click('text=Write in a notebook');g.evaluate('go(6)');shot('notebook')
    g.click('text=Feelings');g.click('text=Angry');g.evaluate('go(2)');shot('angry');g.click('#tabs >> text=Speak');g.select_option('#vo','mute');g.click('#say')
    g.wait_for_timeout(2500);g.evaluate('go(2.5)');shot('angry speaks');print(g.evaluate("document.querySelector('#say').textContent"))
    while len(N)%8:N.append(np.zeros_like(N[0]))
    cv2.imwrite('/tmp/hp.jpg',np.vstack([np.hstack(N[i:i+8]) for i in range(0,len(N),8)]));b.close()
finally:s.kill() if hasattr(s,'kill') else None
