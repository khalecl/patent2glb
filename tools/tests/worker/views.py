# All pictures the director found for every stop (whole, two, detail, named parts), one row per stop. Faster than film.py.
# python3 views.py <id> en 1 480 270 -> /tmp/side_<id>.jpg; 'open' = side of the cut in degrees
import sys,re,os
H=os.path.dirname(os.path.abspath(__file__));s=open(H+'/film.py').read()
s=s.replace("os.path.dirname(os.path.abspath(__file__))",repr(H))
a=s.index("    P=[];Q={};t=0");s=s[:a]+'''    P=[]
    n=g.evaluate('T.list.length')
    for i in range(n):
        r=g.evaluate("""(i)=>{T.go(i);const D=T.G.director;let k=0;while(k<900&&!(D.shots&&!D.busy&&T.index===i&&T.G.now.kind==='go')){T.step(0.05);k++}
          const c=document.querySelector('canvas'),o=[],s=D.shots||{},N=(D.names||[]).filter(n=>n.shot),L=[...['whole','two','detail'].filter(k=>s[k]).map(k=>[k,s[k]]),...N.map(n=>[n.tag,n.shot])];
          for(const [k,q] of L){D.force(q);T.step(1e-4);T.step(1e-4);D.veil.style.opacity=0;const x=document.createElement('canvas');x.width=c.width;x.height=c.height;T.step(1e-4);x.getContext('2d').drawImage(c,0,0);o.push([k,x.toDataURL('image/jpeg',.85),[q.q.pv,q.q.mv,q.q.inn].map(v=>+v.toFixed(2)),Math.round(q.a*57.3)])}
          return {o,ref:T.list[i].ref,dbg2:D.dbg,open:D.side.open&&Math.round(D.side.open.a*57.3),dbg:0,k,miss:(D.names||[]).filter(n=>!n.shot).map(n=>n.tag)}}""",i)
        row=[]
        for k,d,q,az in r['o'][:6]:
            im=cv2.resize(cv2.imdecode(np.frombuffer(base64.b64decode(d.split(',')[1]),np.uint8),1),(W,HH));cv2.putText(im,f"{r['ref']} {k} {q}",(5,14),0,.42,(0,0,0),3);cv2.putText(im,f"{r['ref']} {k} {q}",(5,14),0,.42,(255,255,255),1);row.append(im)
        row+=[np.zeros((HH,W,3),np.uint8)]*(6-len(row));P.append(np.hstack(row));print(r['ref'],'open',r['open'],r.get('dbg2'),'no picture for',r['miss'],[(k,q,a) for k,_,q,a in r['o']],flush=True)
    cv2.imwrite(f'/tmp/side_{I}.jpg',np.vstack(P),[1,85]);b.close()
'''
sys.argv=['x']+sys.argv[1:];exec(compile(s,'side','exec'))
