"""Real long-sleeved coverall for the worker. Shape: "elvs_male_coveralls_1" by Elvaerwyn (MakeHuman community, CC BY), fitted to his skeleton;
colours and stripes painted here (no logos). Run after body.py: SRC=<worker.json made by body.py> python3 tools/worker/coverall.py <folder of the asset>
Rewrites worker/worker.json, suit.jpg, suit_n.jpg. Asset: MakeHuman community pack suits03 (CC BY)."""
import numpy as np,json,base64,glob,cv2,sys,os
from scipy.spatial import cKDTree
import scipy.sparse as sp
C=sys.argv[1];R=os.environ.get('P2G',os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))));SRC=os.environ.get('SRC',R+'/worker/worker.json')
v=[];t=[];F=[];FT=[]
for l in open(glob.glob(C+'/*.obj')[0],errors='ignore'):
    p=l.split()
    if not p:continue
    if p[0]=='v':v.append([float(x) for x in p[1:4]])
    elif p[0]=='vt':t.append([float(x) for x in p[1:3]])
    elif p[0]=='f':
        q=[x.split('/') for x in p[1:]]
        for i in range(1,len(q)-1):F.append([int(q[k][0])-1 for k in(0,i,i+1)]);FT.append([int(q[k][1])-1 for k in(0,i,i+1)])
v=np.array(v)*.1;t=np.array(t);F=np.array(F);FT=np.array(FT)
# metal bits and name tags go: only cloth stays
c=t[FT].mean(1);tag=((c[:,0]>.61)&(c[:,0]<.72)&(c[:,1]>.60)&(c[:,1]<.72))|((c[:,0]>.45)&(c[:,0]<.545)&(c[:,1]>.93));F=F[~tag];FT=FT[~tag]
D=json.load(open(SRC));B={b[0]:np.array(b[2:5]) for b in D['bones']};BN=[b[0] for b in D['bones']]
ss=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
s=np.where(v[:,0]>=0,1.,-1.);x=np.abs(v[:,0]);y=v[:,1];z=v[:,2]
# --- arm: garment bones -> his bones
S0,E0,W_=np.array([.165,.590,-.005]),np.array([.340,.415,.065]),np.array([.505,.235,.190]);S1,E1,W1=B['upperArmL'],B['foreArmL'],B['handL']
P=np.c_[x,y,z]
def frame(a,b,up):d=(b-a)/np.linalg.norm(b-a);u=up-d*(up@d);u/=np.linalg.norm(u);return np.stack([d,u,np.cross(d,u)],1)
def seg(P,a,b,a1,b1,up0,up1,r):
    A=frame(a,b,up0);A1=frame(a1,b1,up1);q=(P-a)@A;q[:,0]*=np.linalg.norm(b1-a1)/np.linalg.norm(b-a);q[:,1:]*=r;return a1+q@A1.T
up0=np.array([.7,.7,0.]);n1=np.array([.82,.57,0.])
U=seg(P,S0,E0,S1,E1,up0,n1,1.04);L=seg(P,E0,W_,E1,W1-(W1-E1)*.115,up0,n1,.98)
dU=(E0-S0)/np.linalg.norm(E0-S0);dL=(W_-E0)/np.linalg.norm(W_-E0);tl=(P-E0)@((dU+dL)/np.linalg.norm(dU+dL));k=ss(tl/.09+.5)[:,None];ARM=U*(1-k)+L*k
# --- trunk and legs
yk=[-.80,-.42,-.045,.18,.45,.590,.66,.74];yv=[.040,.460,.835,1.055,1.275,1.398,1.462,1.535];Y=np.interp(y,yk,yv)
sx=np.interp(y,[-.05,.1,.2,.45,.6,.66,.74],[1.0,1.0,1.03,1.09,1.08,.98,.94]);sz=np.interp(y,[-.05,.2,.45,.62,.74],[1.02,1.08,1.05,1.0,.93]);zc0=np.interp(y,[-.1,.2,.5,.66,.74],[.03,.02,.02,.03,.04]);zc1=np.interp(y,[-.1,.2,.5,.66,.74],[.0,.022,.004,-.012,-.012])
TR=np.c_[x*sx,Y,(z-zc0)*sz+zc1]
cx0=np.interp(y,[-.80,-.42,0],[.200,.155,.105]);cz0=np.interp(y,[-.80,-.42,0],[.028,.035,.03]);cx1=np.interp(Y,[.05,.48,.9],[.131,.119,.103]);cz1=np.interp(Y,[.05,.48,.9],[-.004,.004,.0]);rl=np.interp(y,[-.8,-.42,-.05],[.92,.95,1.0])
LEG=np.c_[cx1+(x-cx0)*rl,Y,cz1+(z-cz0)*rl];kl=ss((-y+.02)/.14)[:,None];BODY=TR*(1-kl)+LEG*kl;BODY[:,0]=np.maximum(BODY[:,0],np.where(x<1e-4,0,.0008))
# how much a point belongs to the arm: along the upper arm, only outside the trunk
ta=(P-S0)@dU;ka=ss((ta+.055)/.13)*ss((x-(.125+.05*ss((.60-y)/.12)))/.05);ka=np.where(((y<.36)&(x<.24))|(y<.1),0,ka)
# smooth over the cloth so that the armhole has no step
n=len(v);e=np.r_[F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]];_,wl,wi=np.unique(np.round(v,5),axis=0,return_index=True,return_inverse=True);wi=wi.reshape(-1);e=wi[e];m=len(wl);A=sp.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(m,m)).tocsr();A.data[:]=1;Dg=sp.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1));A=Dg@A
kw=np.zeros(m);np.maximum.at(kw,wi,ka)
for _ in range(14):kw=.5*kw+.5*(A@kw)
ka=kw[wi][:,None]
Q=BODY*(1-ka)+ARM*ka;Q[:,0]*=s
# --- split points where the picture position changes, normals, tangents
key,inv=np.unique(np.c_[wi[F].reshape(-1),FT.reshape(-1)],axis=0,return_inverse=True);inv=inv.reshape(-1);q=Q[wl[key[:,0]]];uv=t[key[:,1]].copy();G=inv.reshape(-1,3)
# light smoothing of the shoulder where two bends meet
Qw=Q[wl].copy();zone=(ss(1-np.abs(ka.ravel()[wl]-.5)*2))[:,None]
for _ in range(10):Qw=Qw+(A@Qw-Qw)*.5*zone
q=Qw[key[:,0]]
fn=np.cross(q[G[:,1]]-q[G[:,0]],q[G[:,2]]-q[G[:,0]]);nw=np.zeros((m,3));[np.add.at(nw,key[G[:,i],0],fn) for i in range(3)];nw/=np.linalg.norm(nw,axis=1,keepdims=True)+1e-12;nq=nw[key[:,0]]
e1,e2=q[G[:,1]]-q[G[:,0]],q[G[:,2]]-q[G[:,0]];d1,d2=uv[G[:,1]]-uv[G[:,0]],uv[G[:,2]]-uv[G[:,0]];r=d1[:,0]*d2[:,1]-d2[:,0]*d1[:,1];r=np.where(np.abs(r)<1e-12,1e-12,r);T=(e1*d2[:,1:]-e2*d1[:,1:])/r[:,None];Bt=(e2*d1[:,:1]-e1*d2[:,:1])/r[:,None];ar=np.abs(r)[:,None]
tt=np.zeros_like(q);bb=np.zeros_like(q);[np.add.at(tt,G[:,i],T*ar) or np.add.at(bb,G[:,i],Bt*ar) for i in range(3)]
tt-=nq*(tt*nq).sum(1,keepdims=True);tt/=np.linalg.norm(tt,axis=1,keepdims=True)+1e-12;hand=np.where((np.cross(nq,tt)*bb).sum(1)<0,-1.,1.);tan=np.c_[tt,hand]
# --- bones: from the old suit and his forearms, then smoothed over the cloth
dec=lambda a,d:np.frombuffer(base64.b64decode(a),d)
SP=[];SW=[]
for me in D.get('old',D['meshes']):
    if me['name'] not in('coverall','arms'):continue
    p0=dec(me['pos'],'<i2').reshape(-1,3)/16000.;w=np.zeros((len(p0),len(BN)));np.add.at(w,(np.arange(len(p0))[:,None].repeat(4,1),dec(me['ji'],'u1').reshape(-1,4)),dec(me['jw'],'u1').reshape(-1,4)/255.)
    if me['name']=='arms':a=np.abs(p0);tt_=(a-B['upperArmL'])@((W1-S1)/np.linalg.norm(W1-S1));keep=(tt_>.24)&(tt_<.56);p0,w=p0[keep],w[keep]
    SP.append(p0);SW.append(w)
SP=np.r_[SP[0],SP[1]];SW=np.r_[SW[0],SW[1]];fing=[i for i,b in enumerate(BN) if any(k in b for k in('index','middle','ring','little','thumb','toe','foot','eye','lid','mouth','cheek','head'))];
ft=[i for i,b in enumerate(BN) if 'foot' in b or 'toe' in b];SW[:,BN.index('shinL')]+=SW[:,[i for i in ft if BN[i][-1]=='L']].sum(1);SW[:,BN.index('shinR')]+=SW[:,[i for i in ft if BN[i][-1]=='R']].sum(1);SW[:,fing]=0;SW/=SW.sum(1,keepdims=True)+1e-9
side=np.sign(Qw[:,0]);dd,ii=cKDTree(SP).query(Qw,k=10);ww=1/(dd+.004)**2;wt=(SW[ii]*ww[...,None]).sum(1);wt/=wt.sum(1,keepdims=True)
for _ in range(28):wt=.5*wt+.5*(A@wt)
wt=wt[key[:,0]];o=np.argsort(-wt,axis=1)[:,:4];wv=np.take_along_axis(wt,o,1);wv/=wv.sum(1,keepdims=True)
# --- pictures: cloth, seams from the asset's relief, silver stripes
S=1536;pos=np.zeros((S,S,3),np.float32);bad=np.zeros((S,S),np.uint8);msk=np.zeros((S,S),np.uint8);px=np.c_[uv[:,0]*S,(1-uv[:,1])*S]
for g in G:
    a=px[g];lo=np.floor(a.min(0)).astype(int)-1;hi=np.ceil(a.max(0)).astype(int)+2;lo=np.maximum(lo,0);hi=np.minimum(hi,S)
    if (hi<=lo).any():continue
    X,Yy=np.meshgrid(np.arange(lo[0],hi[0])+.5,np.arange(lo[1],hi[1])+.5);de=(a[1,1]-a[2,1])*(a[0,0]-a[2,0])+(a[2,0]-a[1,0])*(a[0,1]-a[2,1])
    if abs(de)<1e-9:continue
    l0=((a[1,1]-a[2,1])*(X-a[2,0])+(a[2,0]-a[1,0])*(Yy-a[2,1]))/de;l1=((a[2,1]-a[0,1])*(X-a[2,0])+(a[0,0]-a[2,0])*(Yy-a[2,1]))/de;l2=1-l0-l1;ok=(l0>-.12)&(l1>-.12)&(l2>-.12)
    pp=l0[...,None]*q[g[0]]+l1[...,None]*q[g[1]]+l2[...,None]*q[g[2]];sl=(slice(lo[1],hi[1]),slice(lo[0],hi[0]));pa=np.abs(pp)*[1,1,0];bad[sl][ok&(msk[sl]>0)&(np.abs(np.abs(pos[sl])*[1,1,0]-pa).sum(-1)>.08)]=1;pos[sl][ok]=pp[ok];msk[lo[1]:hi[1],lo[0]:hi[0]][ok]=1
X,Yy,Z=np.abs(pos[...,0]),pos[...,1],pos[...,2];ad=(W1-S1)/np.linalg.norm(W1-S1);ta=(X-S1[0])*ad[0]+(Yy-S1[1])*ad[1]+(Z-S1[2])*ad[2];off=np.linalg.norm(np.stack([X-S1[0]-ad[0]*ta,Yy-S1[1]-ad[1]*ta,Z-S1[2]],-1),axis=-1);arm=(ta>.10)&(off<.115)&(X>.20)
bd=lambda a,c,h:np.clip((h-np.abs(a-c))/.0012+.5,0,1)
st=np.maximum.reduce([np.where(~arm&(X<.27),bd(Yy,1.165,.025),0),np.where(~arm&(Yy>1.165),bd(X,.112,.022),0),np.where(arm,bd(ta,.375,.024),0),np.where(Yy<.6,bd(Yy,.375,.024),0),np.where(Yy<.6,bd(Yy,.275,.024),0)])*msk*(1-cv2.dilate(bad,np.ones((5,5))))
rng=np.random.default_rng(3);nz=cv2.GaussianBlur(rng.normal(size=(S,S)).astype('f4'),(0,0),40);nz/=np.abs(nz).max();fi=cv2.GaussianBlur(rng.normal(size=(S,S)).astype('f4'),(0,0),.8);nm=cv2.imread(C+'/normals.png')[...,:3];nm=cv2.resize(nm,(S,S),interpolation=cv2.INTER_AREA);h=nm[...,1].astype('f4')/255-.5   # green = relief up/down
base=np.array([232,92,28],'f4');sh=1+.05*nz+.035*fi-.22*np.clip(np.abs(h)*2,0,1);low=1-.16*ss((.30-Yy)/.25)*msk;col=base*(sh*low)[...,None];sil=np.array([206,208,204],'f4')*(1+.05*fi+.03*nz)[...,None]
edge=np.clip(st*4,0,1)*np.clip((1-st)*4,0,1);col=col*(1-st[...,None])+sil*st[...,None];col*=1-.35*edge[...,None]
fill=cv2.dilate(msk,np.ones((9,9)));cv2.imwrite(R+'/worker/suit.jpg',cv2.resize(np.clip(col[...,::-1],0,255).astype('u1'),(1024,1024),interpolation=cv2.INTER_AREA),[1,90]);cv2.imwrite(R+'/worker/suit_n.jpg',cv2.resize(nm,(1024,1024),interpolation=cv2.INTER_AREA),[1,88])
b=lambda a,d:base64.b64encode(np.asarray(a).astype(d).tobytes()).decode()
M=dict(name='coverall',nv=len(q),pos=b(np.round(q*16000),'<i2'),nor=b(np.round(nq*127),'i1'),idx=b(G,'<u2'),ji=b(o,'u1'),jw=b(np.round(wv*255),'u1'),uv=b(np.round(np.clip(np.c_[uv[:,0],1-uv[:,1]],0,1)*40000),'<u2'),tan=b(np.round(tan*127),'i1'))
# skin and boots that are under the cloth are cut away
def cut(me,keepf,whole=False):
    p0=dec(me['pos'],'<i2').reshape(-1,3)/16000.;I=dec(me['idx'],'<u2').reshape(-1,3);k=keepf(p0)[I];I=I[k.all(1) if whole else k.any(1)];u,iv=np.unique(I,return_inverse=True);me['idx']=b(iv.reshape(-1),'<u2');me['nv']=len(u)
    for kk,d_,nn in(('pos','<i2',3),('nor','i1',3),('ji','u1',4),('jw','u1',4),('col','u1',3),('uv','<u2',2),('mp','<i2',3),('mn','i1',3)):
        if kk in me:me[kk]=b(dec(me[kk],d_).reshape(-1,nn)[u],d_)
for me in D['meshes']:
    if me['name']=='arms':cut(me,lambda p:(np.abs(p)-S1)@ad>.492)
    if me['name']=='head':cut(me,lambda p:p[:,1]>1.468+np.clip((-p[:,2]-.01)*1.1,0,.058),True)
    if me['name']=='boots':cut(me,lambda p:p[:,1]<.112)
D['meshes']=[M if me['name']=='coverall' else me for me in D['meshes']];json.dump(D,open(R+'/worker/worker.json','w'));print(len(q),len(G),q.min(0).round(3),q.max(0).round(3),os.path.getsize(R+'/worker/worker.json')//1024)
