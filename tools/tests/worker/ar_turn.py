# He turns to the camera; and "next" in the middle of a move never makes him jump. python3 ar_turn.py <id> -> /tmp/at_<id>.jpg
import re,sys,os,base64,cv2,numpy as np
D=os.path.dirname(os.path.abspath(__file__));src=open(D+'/ar_guide.py').read();i=src.index("    print(I,'load'");NEW='''
    g.evaluate("window.pic=()=>{T.step(1e-4);return document.querySelector('canvas').toDataURL('image/jpeg',.85)};window.run=(s)=>{let mx=0,p=null;for(let t=0;t<s;t+=1/15){T.G.update(1/15);T.camstep(1/15);const q=T.G.body.position.clone(),n=T.G.now;if(p&&n.seg!=='skip'&&!n.dim)mx=Math.max(mx,q.distanceTo(p)*15);p=q}return +mx.toFixed(2)};window.ang=()=>{const w=T.G.body,v=w.worldToLocal(T.C.position.clone());return Math.round(Math.atan2(v.x,v.z)*57.3)}")
    S=[];pic=lambda t:(lambda im:(cv2.putText(im,t,(6,18),0,.5,(255,255,255),1,cv2.LINE_AA),S.append(im)))(cv2.resize(cv2.imdecode(np.frombuffer(base64.b64decode(g.evaluate('pic()').split(',')[1]),np.uint8),1),(300,350)))
    g.evaluate('T.go(1)')
    for k in range(60):
        g.evaluate('run(.5)')
        if g.evaluate('T.G.now.said'):break
    for a in(0,60,60,60,60,60):
        g.evaluate(f'T.orbit({a}/57.3)');g.evaluate('run(.2)');b0=g.evaluate('ang()');v=g.evaluate('run(2.2)');b1=g.evaluate('ang()');print('view',a,'angle to camera',b0,'->',b1);pic(f'{a}: {b0} to {b1}')
    print('paused:');g.evaluate('T.pause();T.orbit(1.6)');g.evaluate('for(let k=0;k<45;k++){T.step(1/15)}');print(g.evaluate('ang()'));pic('paused');g.evaluate('T.pause()')
    for w in(.7,1.6,2.6,3.4,5,.4,.9,7):
        g.evaluate('T.next()');print('next, then',w,'s: top speed m/s',g.evaluate(f'run({w})'),g.evaluate('[T.index,T.G.now.seg,+T.G.now.y.toFixed(2),T.G.group.parent?0:1]'));pic(f'next {w}')
    while len(S)%6:S.append(np.zeros((350,300,3),np.uint8))
    cv2.imwrite(f'/tmp/at_{I}.jpg',np.vstack([np.hstack(S[j:j+6]) for j in range(0,len(S),6)]));b.close()
'''
exec(compile(src[:i].replace('os.path.abspath(__file__)',repr(D+'/x'))+NEW,'ar_turn','exec'))
