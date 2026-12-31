# His smile from real scans. Shapes: ICT Face Model Light (c) 2020 USC Institute for Creative Technologies, MIT licence (worker/ICT-LICENSE.txt).
# python3 tools/worker/ict_smile.py <folder with generic_neutral_mesh.obj, mouthSmile_L/R.obj, cheekSquint_L/R.obj, eyeSquint_L/R.obj>  -> writes the smile (mp, mn) of the head into worker/worker.json
import sys,json,base64,numpy as np
from scipy.interpolate import RBFInterpolator
from scipy.spatial import cKDTree
A=sys.argv[1];W='worker/worker.json';d=json.load(open(W));h=[m for m in d['meshes'] if m['name']=='head'][0]
dec=lambda s,t:np.frombuffer(base64.b64decode(s),t)
P=dec(h['pos'],'<i2').reshape(-1,3)/16000.;I=dec(h['idx'],'<u2').reshape(-1,3).astype(int)
obj=lambda n:np.array([l.split()[1:4] for l in open(f'{A}/{n}.obj') if l.startswith('v ')],float)[:9409]
N0=obj('generic_neutral_mesh');D=lambda n,k:sum(obj(f'{n}_{s}')-N0 for s in 'LR')*k
lm=N0[[1225,1888,1052,367,1719,1722,2199,1447,966,3661,4390,3927,3924,2608,3272,4088,3443,268,493,1914,2044,1401,3615,4240,4114,2734,2509,978,4527,4942,4857,1140,2075,1147,4269,3360,1507,1542,1537,1528,1518,1511,3742,3751,3756,3721,3725,3732,5708,5695,2081,0,4275,6200,6213,6346,6461,5518,5957,5841,5702,5711,5533,6216,6207,6470,5517,5966]]
bone={b[0]:np.array(b[2:5]) for b in d['bones']}
LY=bone['mouthL'][1]+.0027;tr=cKDTree(P[P[:,2]>.03][:,:2]);F=P[P[:,2]>.03]
def z(x,y):
    q,i=tr.query([x,y],k=6);w=1/(q+1e-4);m=F[i,2]>F[i,2].max()-.006;return float((F[i,2]*w*m).sum()/(w*m).sum())
pt=lambda x,y:[x,y,z(x,y)]
HD=np.array(d['head'],float);src=[];dst=[]
def pair(a,b):src.append(np.asarray(a,float));dst.append(np.asarray(b,float))
for S,ids in (('L',(42,43,45,47)),('R',(39,38,36,40))):
    p=np.array(d['eyes'][S]['p3'])+HD;inn=p[np.abs(p[:,0]).argmin()];out=p[np.abs(p[:,0]).argmax()];mx=(inn[0]+out[0])/2;c=p[np.abs(p[:,0]-mx)<.004]
    a=lm[list(ids)];s=np.sign(p[:,0].mean())
    if np.sign(a[0,0])!=s:a=lm[[{42:39,43:38,45:36,47:40,39:42,38:43,36:45,40:47}[i] for i in ids]]
    pair(a[0],inn);pair(a[2],out);pair(a[1],c[c[:,1].argmax()]);pair(a[3],c[c[:,1].argmin()])
mid=F[np.abs(F[:,0])<.003];ey=(d['eyes']['L']['c'][1]+d['eyes']['R']['c'][1])/2+HD[1]
nose=mid[(mid[:,1]<ey)&(mid[:,1]>LY+.01)];tip=nose[nose[:,2].argmax()];pair(lm[30],tip)
r=mid[(mid[:,1]<tip[1]-.004)&(mid[:,1]>LY+.006)];sub=r[r[:,2].argmin()];pair(lm[33],sub)
MWK=float(sys.argv[2]) if len(sys.argv)>2 else .0245
for i in (48,54):s=np.sign(lm[i,0]);pair(lm[i],pt(s*MWK,LY-.0036))
pair((lm[62]+lm[66])/2,pt(0,LY));ch=mid[(mid[:,1]<LY-.02)&(mid[:,1]>LY-.055)];chin=ch[ch[:,2].argmax()]
ci=N0[np.abs(N0[:,0])<.35];ci=ci[(ci[:,1]<lm[57,1]-.6)&(ci[:,1]>lm[8,1]-.2)];pair(ci[ci[:,2].argmax()],chin);pair(lm[27],pt(0,ey+.002))
src=np.array(src);dst=np.array(dst);print('nose',tip.round(4),'under',sub.round(4),'chin',chin.round(4),'mouth y',round(LY,4))
sc=np.linalg.norm(dst-dst.mean(0))/np.linalg.norm(src-src.mean(0));print('metres per ICT unit',round(sc,5),'mouth width of the scan here (mm)',round(abs(lm[54,0]-lm[48,0])*sc*1000,1))
warp=RBFInterpolator(src,dst,kernel='linear',degree=1,smoothing=1e-3);Q=warp(N0)
dv=(D('mouthSmile',1)+D('cheekSquint',.55)+D('eyeSquint',.25))*sc
lipc=(lm[62]+lm[66])/2
t=cKDTree(Q);f=np.flatnonzero(P[:,2]>.0);dd,ii=t.query(P[f],k=14);w=np.exp(-(dd/.0035)**2)+1e-9;w/=w.sum(1,keepdims=True)
o=np.zeros_like(P);o[f]=(dv[ii]*w[...,None]).sum(1)*np.clip((.02-dd[:,:1])/.012,0,1)
f3=np.clip((P[:,2]-.01)/.03,0,1)[:,None];o*=f3*f3*(3-2*f3)
# points at one place move together, then two light smoothing steps over the skin
u,inv=np.unique(P.round(5),axis=0,return_inverse=True);inv=inv.ravel();c=np.bincount(inv);g=np.stack([np.bincount(inv,o[:,k])/c for k in range(3)],1);T=inv[I]
E=np.unique(np.sort(np.r_[T[:,:2],T[:,1:],T[:,[0,2]]],1),axis=0);E=E[E[:,0]!=E[:,1]];deg=np.bincount(E.ravel(),minlength=len(u))+1e-9
for _ in range(3):
    s=np.zeros_like(g);np.add.at(s,E[:,0],g[E[:,1]]);np.add.at(s,E[:,1],g[E[:,0]]);g=.5*g+.5*s/deg[:,None]
def nor(V):
    n=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);N=np.zeros_like(V)
    for k in range(3):np.add.at(N,T[:,k],n)
    return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
dn=nor(u+g)-nor(u);o=g[inv];corner=np.argmin(np.linalg.norm(P-np.array(pt(MWK,LY-.0036)),axis=1));print('corner of the mouth moves (mm)',(o[corner]*1000).round(1),'most',round(np.linalg.norm(o,axis=1).max()*1000,1))
enc=lambda a,t:base64.b64encode(a.astype(t).tobytes()).decode()
h['mp']=enc(np.clip((o*250000).round(),-32767,32767),'<i2');h['mn']=enc(np.clip((dn[inv]*100).round(),-127,127),'i1')
json.dump(d,open(W,'w'),separators=(',',':'))
