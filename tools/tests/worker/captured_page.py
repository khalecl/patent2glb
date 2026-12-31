# the real page: every movement taken from real people, computer and phone width: python3 captured_page.py -> /tmp/capp.jpg and errors
import sys,os,io
from PIL import Image
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'ar_server.py')).read())
with sync_playwright() as p:
    rows=[]
    for w,h in((1000,700),(390,760)):
        b,g=page(p,w,h);g.on('pageerror',lambda e:print('ERR',str(e)[:300]));g.add_init_script('window.STOP=1');g.goto(f'http://localhost:{P}/worker/index.html',wait_until='commit');g.wait_for_function('!!(window.W&&window.tick)',timeout=120000,polling=500)
        N=g.evaluate("Object.keys(W.ACTIONS).filter(n=>W.ACTIONS[n].real)");print(w,N,'errors before' if not N else '');row=[]
        for n in N:
            t=g.evaluate('''async(n)=>{const b=[...document.querySelectorAll('#b button')].find(b=>b.textContent===n);if(!b)return 'no button';b.click();await Promise.all(((P2G.GEAR_PROPS||{})[W.ACTIONS[n].gear]||[]).map(P2G.loadProp));let q=performance.now()+(window.QQ=(window.QQ||0)+9e3);const rr=G.R.render;for(let i=0;i<190;i++){q+=33;G.R.render=i<189?()=>{}:rr;tick(q);if(i===2)await new Promise(r=>setTimeout(r,900))}return document.querySelector('#b').scrollHeight+' px of buttons'}''',n);print(' ',n,'|',t);im=Image.open(io.BytesIO(g.screenshot(timeout=120000))).convert('RGB');row.append(im)
        rows.append(row);b.close()
    for i,row in enumerate(rows):
        o=Image.new('RGB',(sum(x.width for x in row),row[0].height));x=0
        for im in row:o.paste(im,(x,0));x+=im.width
        o.save(f'/tmp/capp{i}.jpg',quality=88)
