# Living gas, fire and solids of an AR model from chosen stops: python3 ar_fx.py <id> [seconds of the cycle] -> /tmp/fx_<id>.jpg : simple shapes of the file | living picture, for every stop
import sys,os,base64;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from ar_server import *
import cv2,numpy as np
I=sys.argv[1];TS=float(sys.argv[2]) if len(sys.argv)>2 else 0
with sync_playwright() as p:
    b,g=page(p,480,520);g.set_default_timeout(300000);g.goto(f'http://localhost:{P}/ar/{I}/');g.wait_for_function("document.querySelector('#bMan')&&!document.querySelector('#bMan').hidden");g.evaluate("bMan.onclick()");g.wait_for_timeout(1500);g.evaluate("gd.hold=true");R2=[]
    for i in range(g.evaluate("gd.list.length")):
        r=g.evaluate("""([i,ts])=>{const T=gd.THREE,S=gd.G.group.parent,D=gd.G.director,c=document.querySelector('.wrap canvas');gd.go(i);let k=0;while(k++<900&&!(D.shots&&!D.busy&&gd.index===i&&gd.G.now.kind==='go'))gd.step(.05);const q=D.shots.detail||D.shots.two||D.shots.whole;const grab=()=>{D.force(q);gd.step(1e-3);D.veil.style.opacity=0;gd.step(1e-3);const x=document.createElement('canvas');x.width=c.width;x.height=c.height;x.getContext('2d').drawImage(c,0,0);return x.toDataURL('image/jpeg',.9)};const a=grab(),H=[];S.traverse(o=>{if(o.P2GOM){H.push([o,o.material]);o.material=o.P2GOM}if(o.P2GFXM&&o.visible){H.push([o,null]);o.visible=false}});const s=[];S.traverse(o=>{if(o.P2GSIMPLE&&!o.visible){s.push(o);o.visible=true}});const f=grab();s.forEach(o=>o.visible=false);H.forEach(([o,m])=>{if(m)o.material=m;else o.visible=true});return [gd.list[i].ref,f,a]}""",[i,TS])
        ims=[cv2.resize(cv2.imdecode(np.frombuffer(base64.b64decode(x.split(',')[1]),np.uint8),1),(400,240)) for x in r[1:]];cv2.putText(ims[0],f'{I} {r[0]}',(6,18),0,.55,(255,255,255),2);R2.append(np.hstack(ims))
    if len(R2)%2:R2.append(np.zeros_like(R2[0]))
    cv2.imwrite(f'/tmp/fx_{I}.jpg',np.vstack([np.hstack(R2[i:i+2]) for i in range(0,len(R2),2)]),[1,86]);b.close()
