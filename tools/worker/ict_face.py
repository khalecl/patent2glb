# His mouth and face muscles from scans of real faces.
# Shapes: ICT Face Model Light (c) 2020 USC Institute for Creative Technologies, MIT licence (worker/ICT-LICENSE.txt), github.com/ICT-VGL/ICT-FaceKit, folder FaceXModel.
# python3 tools/worker/ict_face.py <folder with the .obj files> <worker.json without a cut mouth> -> worker/worker.json
#  1 the scan is bent onto his head by landmarks   2 his skin is cut along the line between the lips   3 every muscle = a mix of scanned movements, carried over to his skin
#  4 behind the lips: inner lips, mouth, gums, tongue and teeth of the scan, sewn to the cut
import sys,json,base64,numpy as np
from collections import Counter
from scipy.interpolate import RBFInterpolator
from scipy.spatial import cKDTree
from PIL import Image
A,SRC=sys.argv[1:3];d=json.load(open(SRC));h=[m for m in d['meshes'] if m['name']=='head'][0]
dec=lambda s,t:np.frombuffer(base64.b64decode(s),t)
enc=lambda a,t:base64.b64encode(np.asarray(a).astype(t).tobytes()).decode()
sst=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
P=dec(h['pos'],'<i2').reshape(-1,3)/16000.;I=dec(h['idx'],'<u2').reshape(-1,3).astype(int)
at={k:dec(h[k],t).reshape(len(P),-1) for k,t in (('nor','i1'),('ji','u1'),('jw','u1'),('uv','<u2'))}
def obj(n):
    V=[];F=[]
    for l in open(f'{A}/{n}.obj'):
        if l[:2]=='v ':V.append([float(x) for x in l.split()[1:4]])
        elif l[:2]=='f ':F.append([int(x.split('/')[0])-1 for x in l.split()[1:]])
    return np.array(V),F
V,F=obj('generic_neutral_mesh');sh={}
def D(n):
    if n not in sh:
        import os
        sh[n]=obj(n)[0]-V if os.path.exists(f'{A}/{n}.obj') else (obj(n+'_L')[0]-V)+(obj(n+'_R')[0]-V)
    return sh[n]
LM=[1225,1888,1052,367,1719,1722,2199,1447,966,3661,4390,3927,3924,2608,3272,4088,3443,268,493,1914,2044,1401,3615,4240,4114,2734,2509,978,4527,4942,4857,1140,2075,1147,4269,3360,1507,1542,1537,1528,1518,1511,3742,3751,3756,3721,3725,3732,5708,5695,2081,0,4275,6200,6213,6346,6461,5518,5957,5841,5702,5711,5533,6216,6207,6470,5517,5966];lm=V[LM]
bone={b[0]:np.array(b[2:5]) for b in d['bones']};HD=np.array(d['head'],float)
LY=bone['mouthL'][1]+.0027;MWO=.0245;MWC=.0218;lipY=lambda x:LY-.0035*np.minimum(1.6,(np.abs(x)/.024)**2)
Fr=P[P[:,2]>.03];tr=cKDTree(Fr[:,:2])
def z(x,y):
    q,i=tr.query([x,y],k=6);w=1/(q+1e-4);m=Fr[i,2]>Fr[i,2].max()-.006;return float((Fr[i,2]*w*m).sum()/(w*m).sum())
src=[];dst=[]
def pair(a,b):src.append(np.asarray(a,float));dst.append(np.asarray(b,float))
eyes=[]
for S in 'LR':
    p=np.array(d['eyes'][S]['p3'])+HD;eyes.append(p);inn=p[np.abs(p[:,0]).argmin()];out=p[np.abs(p[:,0]).argmax()];c=p[np.abs(p[:,0]-(inn[0]+out[0])/2)<.004];s=np.sign(p[:,0].mean())
    ids=(42,43,45,47) if np.sign(lm[42,0])==s else (39,38,36,40);a=lm[list(ids)];pair(a[0],inn);pair(a[2],out);pair(a[1],c[c[:,1].argmax()]);pair(a[3],c[c[:,1].argmin()])
mid=Fr[np.abs(Fr[:,0])<.003];ey=np.mean([e[:,1].mean() for e in eyes])
nose=mid[(mid[:,1]<ey)&(mid[:,1]>LY+.01)];tip=nose[nose[:,2].argmax()]*[0,1,1];pair(lm[30],tip);r=mid[(mid[:,1]<tip[1]-.004)&(mid[:,1]>LY+.006)];pair(lm[33],r[r[:,2].argmin()]*[0,1,1])
for i in (48,54):s=np.sign(lm[i,0]);pair(lm[i],[s*MWO,lipY(MWO),z(s*MWO,lipY(MWO))])
for i,j in ((61,67),(62,66),(63,65)):a=(lm[i]+lm[j])/2;x=a[0]/2.21*MWC;pair(a,[x,lipY(x),z(x,lipY(x))-.0004])
for i in (60,64):s=np.sign(lm[i,0]);pair(lm[i],[s*MWC,lipY(MWC),z(s*MWC,lipY(MWC))-.0004])
ch=mid[(mid[:,1]<LY-.02)&(mid[:,1]>LY-.055)];ci=V[:9409][np.abs(V[:9409,0])<.35];ci=ci[(ci[:,1]<lm[57,1]-.6)&(ci[:,1]>lm[8,1]-.2)];pair(ci[ci[:,2].argmax()],ch[ch[:,2].argmax()]*[0,1,1]);pair(lm[27],[0,ey+.002,z(0,ey+.002)])
src=np.array(src);dst=np.array(dst);sc=np.linalg.norm(dst-dst.mean(0))/np.linalg.norm(src-src.mean(0));Q=RBFInterpolator(src,dst,kernel='linear',degree=1,smoothing=1e-3)(V)
# ---- the cut
def cut(P,I,at):
    u,inv=np.unique(P.round(5),axis=0,return_inverse=True);inv=inv.ravel();P=P.copy();s=P[:,1]-lipY(P[:,0]);reg=(np.abs(P[:,0])<MWC+.004)&(P[:,2]>.055)&(np.abs(s)<.012)
    snap=reg&(np.abs(s)<.00025);P[snap,1]=lipY(P[snap,0]);s[snap]=0
    pos=[*P];A2={k:[*v] for k,v in at.items()};line={i for i in np.flatnonzero(snap) if abs(P[i,0])<=MWC};mk={};tri=[]
    def x(a,b):
        k=(min(a,b),max(a,b))
        if k in mk:return mk[k]
        t=s[a]/(s[a]-s[b]);p=pos[a]+(pos[b]-pos[a])*t
        if abs(p[0])>MWC:mk[k]=None;return None
        i=len(pos);p=p.copy();p[1]=lipY(p[0]);pos.append(p);n=a if t<.5 else b
        for q in A2:A2[q].append(np.round(A2[q][a]*(1-t)+A2[q][b]*t).astype(A2[q][a].dtype) if q in('uv','nor') else A2[q][n])
        line.add(i);mk[k]=i;return i
    for t in I:
        if not (reg[t].all() and s[t].min()<0<s[t].max()):tri.append(tuple(t));continue
        poly=[]
        for k in range(3):
            a,b=t[k],t[(k+1)%3];poly.append(a)
            if s[a]*s[b]<0:
                m=x(a,b)
                if m is not None:poly.append(m)
        L=[i for i in range(len(poly)) if poly[i] in line]
        if len(L)==2 and (L[1]-L[0])%len(poly) not in (1,len(poly)-1):
            a,b=L
            for q in (poly[a:b+1],poly[b:]+poly[:a+1]):tri+=[(q[0],q[k],q[k+1]) for k in range(1,len(q)-1)]
        elif len(L)==1 and len(poly)==4:i=L[0];q=poly[i:]+poly[:i];tri+=[(q[0],q[1],q[2]),(q[0],q[2],q[3])]
        else:tri+=[(poly[0],poly[k],poly[k+1]) for k in range(1,len(poly)-1)]
    P=np.array(pos);T=np.array(tri);sg=(P[:,1]-lipY(P[:,0]));cs=sg[T].sum(1);ln=np.array(sorted(line));xs=P[ln,0];ends={ln[np.abs(xs-xs.min())<1e-6][0],ln[np.abs(xs-xs.max())<1e-6][0]}
    lowT={};A3={k:list(v) for k,v in A2.items()};pos=list(P);pairs=[]
    for i in ln:
        if i in ends:continue
        j=len(pos);pos.append(P[i]);[A3[k].append(A3[k][i]) for k in A3];lowT[i]=j;pairs.append((i,j))
    for n,t in enumerate(T):
        if cs[n]<0:T[n]=[lowT.get(v,v) for v in t]
    return np.array(pos),T,{k:np.array(v) for k,v in A3.items()},np.array(pairs),sorted(ends)
n0=len(P);P,I,at,pairs,ends=cut(P,I,at);print('points',n0,'->',len(P),'pairs on the lip line',len(pairs),'x',P[pairs[:,0],0].min().round(4),P[pairs[:,0],0].max().round(4))
low=np.zeros(len(P),bool);sg=P[:,1]-lipY(P[:,0]);low[sg<0]=True;low[pairs[:,1]]=True;low[pairs[:,0]]=False
# ---- lips of the scan: rings from the inner edge outwards; ring 7 is where the lips touch
E=Counter(tuple(sorted((f[k],f[(k+1)%len(f)]))) for f in F[:9230] for k in range(len(f)));nb={}
for a,b in E:nb.setdefault(a,set()).add(b);nb.setdefault(b,set()).add(a)
B=[v for e,c in E.items() if c==1 for v in e if abs(V[v,0])<2.6 and -4.2<V[v,1]<-2.5];ring={v:0 for v in B};fr=list(ring);root0={v:v for v in ring}
for r in range(1,9):
    nx=[]
    for v in fr:
        for w in nb[v]:
            if w not in ring:ring[w]=r;root0[w]=root0[v];nx.append(w)
    fr=nx
cx=np.array([60,61,62,63,64]);ox=np.argsort(lm[cx,0]);ly=lambda x:np.interp(x,lm[cx,0][ox],((lm[[60,61,62,63,64],1]+lm[[60,67,66,65,64],1])/2)[ox])
up=V[:,1]>=ly(V[:,0]);bx=V[list(set(B))];a0,b0=bx[bx[:,0].argmin()],bx[bx[:,0].argmax()]
for v,q in root0.items():   # upper or lower lip: by the place on the inner edge it comes from
    if ring[v]<=7:up[v]=V[q,1]>=np.interp(V[q,0],[a0[0],b0[0]],[a0[1],b0[1]])
out=np.array([v for v in range(9409) if ring.get(v,9)>=7])
treeA=cKDTree(Q[out]);oU=out[up[out]];oL=out[~up[out]];tU=cKDTree(Q[oU]);tL=cKDTree(Q[oL])
def carry(dv):
    o=np.zeros_like(P);near=(np.abs(P[:,0])<.03)&(np.abs(sg)<.02)
    for m,t,ids in ((~near,treeA,out),(near&~low,tU,oU),(near&low,tL,oL)):
        f=np.flatnonzero(m&(P[:,2]>0));dd,ii=t.query(P[f],k=12);w=np.exp(-(dd/.003)**2)+1e-9;w/=w.sum(1,keepdims=True);o[f]=(dv[ids][ii]*w[...,None]).sum(1)*np.clip((.02-dd[:,:1])/.012,0,1)
    return o*sst(.01,.04,P[:,2])[:,None]
key=np.c_[P.round(5),np.isin(np.arange(len(P)),pairs[:,1])];u,inv=np.unique(key,axis=0,return_inverse=True);inv=inv.ravel();cn=np.bincount(inv);T=inv[I];u=u[:,:3]
Ed=np.unique(np.sort(np.r_[T[:,:2],T[:,1:],T[:,[0,2]]],1),axis=0);Ed=Ed[Ed[:,0]!=Ed[:,1]];deg=np.bincount(Ed.ravel(),minlength=len(u))+1e-9
de=np.min([cKDTree(e[:,:2]).query(P[:,:2])[0] for e in eyes],0)
def smooth(o,n=3):
    g=np.stack([np.bincount(inv,o[:,k])/cn for k in range(3)],1)
    for _ in range(n):
        s=np.zeros_like(g);np.add.at(s,Ed[:,0],g[Ed[:,1]]);np.add.at(s,Ed[:,1],g[Ed[:,0]]);g=.5*g+.5*s/deg[:,None]
    return g[inv]
lt=cKDTree(P[pairs[:,0]])
def shut(o):   # lips that touch go on touching
    c=(o[pairs[:,0]]+o[pairs[:,1]])/2;q,i=lt.query(P);w=np.exp(-(q/.0028)**2)[:,None]*(np.abs(sg)<.01)[:,None];o=o+w*np.where(low[:,None],c[i]-o[pairs[i,1]],c[i]-o[pairs[i,0]]);o[pairs[:,0]]=o[pairs[:,1]]=c;return o
# the muscles: [mix of scanned shapes], lips stay closed?, how much the rim of the eye takes part
MUS={'smile':({'mouthSmile':1,'cheekSquint':.55,'eyeSquint':.25},1,.6),
 'open':({'jawOpen':.36,'mouthLowerDown':.22,'mouthUpperUp':.10},0,0),'wide':({'mouthStretch':.40,'mouthDimple':.35,'mouthSmile':.10},1,0),'round':({'mouthPucker':.80,'mouthFunnel':.26,'mouthShrugLower':.12},0,0),
 'press':({'mouthPress':.9,'mouthRollLower':.22,'mouthRollUpper':.22},1,0),'teeth':({'mouthRollLower':.60,'mouthUpperUp':.38,'mouthLowerDown':-.05},0,0),'frown':({'mouthFrown':.75,'mouthShrugLower':.2},1,0),
 'corner':({'mouthSmile':.40},1,0),'cheek':({'cheekSquint':.8,'eyeSquint':.45},1,.6),'browUp':({'browInnerUp':.8,'browOuterUp':.9},1,0),'browDown':({'browDown':1,'noseSneer':.12},1,0),'browSad':({'browInnerUp':1,'browDown':.30},1,0)}
# ---- the inside: inner lips (rings 0..7), mouth, gums and tongue, teeth
kf=[f for f in F[:9230] if all(ring.get(v,9)<=7 for v in f)]+[f for f in F[11144:13226]]+[f for f in F[14034:21496]]
kf=[f for f in kf if Q[f,2].mean()>z(0,LY)-.043];ids=np.unique(np.concatenate([np.array(f) for f in kf]));mp={v:i for i,v in enumerate(ids)};KT=np.array([(mp[f[0]],mp[f[k]],mp[f[k+1]]) for f in kf for k in range(1,len(f)-1)])
K=Q[ids].copy();rg=np.array([ring.get(v,-1) if v<9409 else -1 for v in ids]);w7=np.where(rg>=0,(rg/7.)**2,0)[:,None]
o7=ids[rg==7];xm=np.abs(V[o7,0]).max();lxU=np.r_[pairs[:,0],ends];lxL=np.r_[pairs[:,1],ends];tk=np.clip(V[ids,0]/xm,-1,1)*np.abs(P[lxU,0]).max()
def online(a,k):   # value on his lip line at the place of the inner point k
    r=np.zeros((len(ids),a.shape[1]))
    for m,l in ((up[ids],lxU),(~up[ids],lxL)):
        o=l[np.argsort(P[l,0])]
        for c in range(a.shape[1]):r[m,c]=np.interp(tk[m],P[o,0],a[o,c])
    return r
tgt=online(P,None);tgt[:,2]-=.00015
r7=[(v,w) for v,w in zip(ids,rg)];off=np.zeros_like(K);s7=cKDTree(Q[o7]);q7=K[[mp[v] for v in o7]];t7=tgt[[mp[v] for v in o7]]-q7;U7=up[o7]
for m in (True,False):
    j=(rg>=0)&(up[ids]==m);_,i=cKDTree(q7[U7==m]).query(K[j]);off[j]=t7[U7==m][i]
K+=off*w7;K[rg==7]=tgt[rg==7]
teeth=(ids>=17039)&(ids<=21450);gum=(ids>=14062)&(ids<=17038);lipz=np.interp(K[:,0],P[lxU,0][np.argsort(P[lxU,0])],P[lxU,2][np.argsort(P[lxU,0])])
print('front teeth behind the lip line (mm)',((lipz-K[:,2])[teeth&(np.abs(K[:,0])<.01)].min()*1000).round(1),'tooth width of the arch',(np.ptp(K[teeth,0])*1000).round(1))
# the tongue = soft part that moves with the jaw and is not next to a tooth
jw=D('jawOpen')[ids];tongue=gum&(np.abs(jw[:,1])>.5)&(cKDTree(K[teeth]).query(K)[0]>.0045)&(np.abs(K[:,0])<.022);print('tongue points',tongue.sum(),K[tongue].min(0).round(3),K[tongue].max(0).round(3))
im=np.asarray(Image.open('worker/head.jpg').convert('RGB')).astype(float);uv=at['uv']/40000.
lipc=np.median([im[int(uv[i,1]*im.shape[0]),int(uv[i,0]*im.shape[1])] for i in np.flatnonzero((sg<-.0018)&(sg>-.0045)&(np.abs(P[:,0])<.012)&(P[:,2]>.06))],0);print('colour of his lips at the line',lipc.round())
col=np.tile(np.array([92,34,32.]),(len(ids),1));col[gum]=[150,78,72];col[tongue]=[158,84,78];col[teeth]=[186,172,152];m=rg>=0;f=np.clip(rg/7.,0,1)[:,None];col[m]=(np.array([120,52,48])*(1-f)+lipc*f)[m]
depth=np.clip(lipz-K[:,2],0,None);ao=np.where(teeth,1-.85*sst(.005,.020,depth),1-.93*sst(.003,.020,depth));ao=np.where(teeth,ao*(1-.45*sst(.012,.022,np.abs(K[:,0]))),ao);ao[tongue]=1-.72*sst(.010,.036,depth[tongue]);ao[m]=(1-.8*(1-f[m,0])**.7)*(1-.55*sst(.010,.020,np.abs(K[m,0]))*(1-f[m,0]**4));col*=ao[:,None]
col=((col/255)**2.2)*200   # linear, as the page reads vertex colours
O={};KO={}
for n,(mix,closed,rim) in MUS.items():
    dv=sum(D(k)*w for k,w in mix.items())*sc;o=smooth(carry(dv));e=sst(0,.006,de)[:,None];o=o*(rim+(1-rim)*e)
    if n!='smile' and n not in('cheek','browUp','browDown','browSad'):o=o*(1-sst(LY+.035,LY+.055,P[:,1]))[:,None]
    if closed:o=shut(o)
    o[ends]=o[ends];O[n]=o;k=dv[ids]*(1-w7)+online(o,None)*w7;KO[n]=k
    print(f'{n:9s} most {np.linalg.norm(o,axis=1).max()*1000:5.1f} mm   lower lip {(o[pairs[np.abs(P[pairs[:,1],0]).argmin(),1]]*1000).round(1)}  upper {(o[pairs[np.abs(P[pairs[:,0],0]).argmin(),0]]*1000).round(1)}')
fz=K[tongue,2];t=np.zeros_like(K);t[tongue]=np.c_[0*fz,.0045*sst(fz.min(),fz.max(),fz)**2,.006*sst(fz.min(),fz.max(),fz)];KO['tongue']=t
# a dark wedge behind each corner of the mouth, so nobody sees through a gap
for l in (lxU,lxL):
    o=l[np.argsort(P[l,0])]
    for side in (-1,1):
        q=[i for i in o if P[i,0]*side>.0095];n=len(K);m=len(q);bk=P[q]*[1,1,1]+np.c_[P[q,0]*-.05,np.zeros(m),np.full(m,-.013)];K=np.r_[K,P[q]-[0,0,.0002],bk];col=np.r_[col,np.tile([[5.,1.5,1.2]],(2*m,1))]
        KT=np.r_[KT,[t for a in range(m-1) for t in ((n+a,n+a+m,n+a+1),(n+a+1,n+a+m,n+a+m+1))]]
        for k in KO:e=O[k][q] if k in O else np.zeros((m,3));KO[k]=np.r_[KO[k],e,e]
def nor(X):
    n=np.cross(X[T[:,1]]-X[T[:,0]],X[T[:,2]]-X[T[:,0]]);N=np.zeros_like(X)
    for k in range(3):np.add.at(N,T[:,k],n)
    return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
q4=lambda a:np.clip((a*25000).round(),-32767,32767)   # 0.04 mm steps: small numbers, small file
g=np.stack([np.bincount(inv,O['smile'][:,k])/cn for k in range(3)],1);dn=nor(u+g)-nor(u)
q16=lambda a:np.clip((a*250000).round(),-32767,32767)
h.update(nv=len(P),pos=enc((P*16000).round(),'<i2'),idx=enc(I,'<u2'),mp=enc(q16(O['smile']),'<i2'),mn=enc(np.clip((dn[inv]*100).round(),-127,127),'i1'),nor=enc(at['nor'],'i1'),ji=enc(at['ji'],'u1'),jw=enc(at['jw'],'u1'),uv=enc(at['uv'],'<u2'))
use=np.flatnonzero(np.max([np.linalg.norm(o,axis=1) for n,o in O.items() if n!='smile'],0)>4e-5);kc=[0,float(LY),float(K[:,2].mean())]
d['face']=dict(use=enc(use,'<u2'),low=enc(pairs[:,1],'<u2'),mus={n:enc(q4(o[use]),'<i2') for n,o in O.items() if n!='smile'},c=[round(x,5) for x in kc],pos=enc(q16(K-kc),'<i2'),idx=enc(KT,'<u2'),col=enc(col,'u1'),kit={n:enc(q4(o),'<i2') for n,o in KO.items() if np.abs(o).max()>3e-4})
json.dump(d,open('worker/worker.json','w'),separators=(',',':'));import os,gzip;print('kept inside',[n for n in d['face']['kit']],'zipped MB',round(len(gzip.compress(open('worker/worker.json','rb').read()))/1e6,2),'before',round(len(gzip.compress(open(SRC,'rb').read()))/1e6,2));print('skin points that move',len(use),'inside',len(K),'triangles',len(KT),'file MB',round(os.path.getsize('worker/worker.json')/1e6,2),'before',round(os.path.getsize(SRC)/1e6,2))
