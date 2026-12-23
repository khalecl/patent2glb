import json,cv2,numpy as np
from scipy.interpolate import RBFInterpolator
from scipy.ndimage import map_coordinates,gaussian_filter
from scipy.spatial import ConvexHull
from matplotlib.path import Path
L=np.array(json.load(open('lm.json')));P=L*[1,-1,-1]
# a selfie is taken close by: undo the perspective (near parts look bigger)
CX=np.array([478.,-782.]);zr=P[[33,263,133,362],2].mean();DP=.52/(.160/850)
persp=lambda z:1-(z-zr)/DP
P=P.copy();P[:,:2]=CX+(P[:,:2]-CX)*persp(P[:,2])[:,None]
u=lambda v:v/np.linalg.norm(v)
X=u(sum(u(P[b]-P[a]) for a,b in[(234,454),(33,263),(61,291),(127,356)]));Y=u(P[10]-P[152]);Z=u(np.cross(X,Y));Y=np.cross(Z,X);TI=np.radians(3.5);Y,Z=Y*np.cos(TI)+Z*np.sin(TI),Z*np.cos(TI)-Y*np.sin(TI)   # the selfie looked slightly down: his side photos show a sloping forehead and a chin under the lips
R=np.array([X,Y,Z]);S=.161/np.linalg.norm(P[10]-P[152])
O=(P[234]+P[454])/2;Q=(P-O)@R.T*S;dy=.004-Q[152,1];Q[:,1]+=dy
Q[:,2]+=.0075;O=O-.0075*R[2]/1/S*1.0
Q[:,0]-=np.median(Q[[1,4,10,152,168,9],0])*.5
for n,i in dict(top=10,chin=152,nose=1,cheek=454,eyeL=263,mouth=13,jaw=172).items():print(n,Q[i].round(3))
# profile corrections in mm at the middle of the face (height, shift): a selfie flattens the bridge and brings the lower face forward
WB=np.array([(-.03,-3),(.004,-1.5),(.0165,-2.0),(.030,-2.8),(.0365,-1.6),(.045,-.3),(.0515,-.2),(.0637,-.8),(.070,-1.2),(.086,0),(.105,.5),(.114,.5),(.124,2.2),(.1348,3.2),(.150,3.2),(.165,1.5),(.20,0),(.25,0)])
WN=np.array([(-.03,0),(.060,0),(.0655,-.6),(.0725,-4.0),(.077,-4.8),(.085,-4.6),(.0955,-2.4),(.104,-1.4),(.112,-2.9),(.119,-3.0),(.127,-1.0),(.136,0),(.25,0)])
def warp(x,y):
    from scipy.interpolate import PchipInterpolator as PC
    y=np.clip(y,-.03,.25);b=PC(WB[:,0],WB[:,1])(y)*np.exp(-(np.abs(x)/.056)**3);n=PC(WN[:,0],WN[:,1])(y)*np.exp(-(np.abs(x)/np.where(y<.092,.0155,.0125))**2.6)
    o=-2.6*np.exp(-((np.abs(x)-.0305)/.0165)**4-((y-.1145)/.0095)**4)   # eyes sit deeper under the brow
    c=3.4*np.exp(-((np.abs(x)-.043)/.021)**2-((y-.056)/.030)**2)   # full cheeks
    return (b+n+o+c)*1e-3
Q[:468,2]+=warp(Q[:468,0],Q[:468,1])
nzw=np.exp(-((Q[:468,1]-.076)/.016)**4)*np.exp(-(np.abs(Q[:468,0])/.029)**6);Q[:468,0]*=1-.075*nzw   # the wings of the nose are nearer to a selfie camera: a bit narrower
print('profile',[(i,round(float(Q[i,1]),3),round(float(Q[i,2]),4)) for i in (10,151,9,168,6,5,4,2,0,17,18,199,152)])
F=Q[:468];nt=Q[4]
# K's own smile: landmark shift between the smiling and the neutral photo, laid over each other on the parts that do not move
def frame(L,cx):
    p=L*[1,-1,-1];z=p[[33,263,133,362],2].mean();sc=np.linalg.norm(p[10]-p[152]);p=p.copy();p[:,:2]=cx+(p[:,:2]-cx)*(1-(p[:,2]-z)/(.52/(.160/sc)))[:,None];return p[:468]
st=[10,151,9,8,168,6,33,263,133,362,127,356,234,454,109,338,67,297,103,332];ps=frame(np.array(json.load(open('lm_smile.json'))),np.array([475.,-958.]));a_,b_=ps[st],F[st];ca,cb=a_.mean(0),b_.mean(0);U_,s_,Vt=np.linalg.svd((a_-ca).T@(b_-cb));D_=np.diag([1,1,np.sign(np.linalg.det(U_@Vt))]);Ro=U_@D_@Vt;sc_=(s_*np.diag(D_)).sum()/((a_-ca)**2).sum();dS=sc_*(ps-ca)@Ro+cb-F
print('smile: mouth corners move (mm)',(dS[[61,291]]*1000).round(1).tolist(),'rest error mm',(np.linalg.norm(dS[st],axis=1).mean()*1000).round(1));json.dump(dict(p=F.round(5).tolist(),d=dS.round(5).tolist()),open('smile.json','w'))
# geometry made symmetric (photo keeps the small natural differences in colour)
f0=RBFInterpolator(F[:,:2],F[:,2],kernel='thin_plate_spline',smoothing=1e-9,neighbors=60)
hull=F[ConvexHull(F[:,:2]).vertices,:2]
def smin(a,b,k):h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
def ell(p,c,r):
    q=(p-np.array(c))/np.array(r);k0=np.linalg.norm(q,axis=-1);k1=np.linalg.norm(q/np.array(r),axis=-1);return k0*(k0-1)/np.maximum(k1,1e-6)
def cap(p,a,b,ra,rb):
    a,b=np.array(a),np.array(b);h=np.clip(((p-a)@(b-a))/((b-a)@(b-a)),0,1);return np.linalg.norm(p-a-h[...,None]*(b-a),axis=-1)-(ra+(rb-ra)*h)
def hairline(th):   # lowest hair height by angle (0 = front, pi = back)
    a=np.abs(th);return np.interp(a,[0,.5,.9,1.15,1.3,1.4,1.5,1.65,1.85,2.1,2.5,np.pi],[.208,.207,.201,.180,.142,.103,.096,.110,.102,.080,.078,.078])
    return np.interp(a,[0,.45,.75,.98,1.12,1.35,1.62,1.85,2.1,2.5,np.pi],[.197,.193,.180,.150,.105,.102,.132,.120,.072,.050,.046])
AX=-.012
h=.0025;gx=np.arange(-.105,.1051,h);gy=np.arange(-.135,.245,h);gz=np.arange(-.145,.125,h)
G=np.stack(np.meshgrid(gx,gy,gz,indexing='ij'),-1)
def generic(G):
    d=ell(G,(0,.142,-.0215),(.0765,.0855,.0965));d=smin(d,ell(G,(0,.160,.006),(.068,.052,.066)),.03)
    d=smin(d,ell(G,(0,.060,.010),(.0670,.0570,.0630)),.03);d=smin(d,ell(G,(0,.092,-.016),(.0745,.060,.078)),.02)
    X_=np.stack([np.abs(G[...,0]),G[...,1],G[...,2]],-1)                      # lower jaw: angle under the ear, edge up to the chin
    jw=smin(cap(X_,(.0405,.036,-.002),(.019,.0185,.052),.0185,.0170),cap(X_,(.0470,.064,-.010),(.0405,.036,-.002),.0180,.0190),.02);d=smin(d,jw,.036);d=smin(d,ell(G,(0,.018,.030),(.044,.024,.042)),.022)
    d=smin(d,cap(G,(0,.055,-.036),(0,-.14,-.060),.0580,.0625),.018)
    d=smin(d,ell(G,(0,-.145,.008),(.10,.060,.068)),.05);return d
g=generic(G)
# face height field on the x,y grid, joined to the general head shape above the forehead
gg=np.stack(np.meshgrid(gx,gy,indexing='ij'),-1);xy=gg.reshape(-1,2)
zf=np.full(gg.shape[:2],np.nan);gen=np.where((g<0).any(2),gz[g.shape[2]-1-np.argmax((g<0)[:,:,::-1],2)],np.nan)
anc=[(x,y) for x in np.arange(-.05,.051,.0125) for y in(.200,.210)];az=[gen[np.argmin(abs(gx-a)),np.argmin(abs(gy-b))] for a,b in anc]
A=np.array([(*a,z) for a,z in zip(anc,az) if z==z]);mir=F*[-1,1,1]
def fit(D):return RBFInterpolator(np.r_[D[:,:2],A[:,:2]],np.r_[D[:,2],A[:,2]],kernel='thin_plate_spline',smoothing=2e-9,neighbors=70)
zz=(.6*fit(F)(xy)+.4*fit(mir)(xy)).reshape(zf.shape)
pts=np.r_[hull,hull*[-1,1],[[-.045,.200],[.045,.200]]];pth=Path(pts[ConvexHull(pts).vertices])
nz=np.exp(-(gg[...,0]/.013)**4-((gg[...,1]-nt[1]+.003)/.016)**4);zz=zz*(1-nz)+gaussian_filter(zz,1.9)*nz
zs=gaussian_filter(zz,9);k_=np.clip((.074-gg[...,1])/.014,0,1);zz=zz-k_*.12*(zz-zs)
ins=pth.contains_points(xy).reshape(zf.shape).astype(np.uint8);sd=(cv2.distanceTransform(ins,2,5))*h
w=np.clip(sd/.016,0,1);w=w*w*(3-2*w);w=gaussian_filter(w,1.2)
gr=np.hypot(*np.gradient(gaussian_filter(zz,1),h));df=(G[...,2]-zz[...,None])/np.sqrt(1+np.minimum(gr,2.5)[...,None]**2)
W=w[...,None]*np.clip((G[...,2]+.0)/.02,0,1);d=g*(1-W)+df*W
d=smin(d,np.linalg.norm(G-np.array([0,nt[1]+.0015,nt[2]-.0112]),axis=-1)-.0112,.007)
th=np.arctan2(G[...,0],G[...,2]-AX);hl=hairline(th);ht=np.clip((G[...,1]-hl)/.012,0,1)
rn=gaussian_filter(np.random.default_rng(1).normal(size=d.shape).astype('f4'),1.1);rn/=rn.std()
rn2=gaussian_filter(np.random.default_rng(8).normal(size=d.shape).astype('f4'),1.7);rn2/=rn2.std();fr_=np.clip((G[...,1]-.195)/.02,0,1);d=d-ht*(.0044+.0024*fr_+(.0005+.0005*fr_)*rn2)
d=gaussian_filter(d,.95)
np.savez('head_sdf.npz',d=d,gx=gx,gy=gy,gz=gz)
# ---------- cylindrical colour map ----------
TW,TH=1024,1024;th=(np.arange(TW)+.5)/TW*2*np.pi-np.pi;yy=gy[-1]-(np.arange(TH)+.5)/TH*(gy[-1]-gy[0]);T,YY=np.meshgrid(th,yy)
rr=np.linspace(.17,.0,230);best=np.zeros_like(T);fd=np.zeros(T.shape,bool)
def samp(x,y,z):return map_coordinates(d,[(x-gx[0])/h,(y-gy[0])/h,(z-gz[0])/h],order=1,mode='nearest')
for r in rr:
    v=samp(r*np.sin(T),YY,AX+r*np.cos(T));n=(v<0)&~fd;best[n]=r;fd|=n
best=cv2.resize(best.astype('f4'),(2048,2048),interpolation=cv2.INTER_LINEAR);TW=TH=2048;th=(np.arange(TW)+.5)/TW*2*np.pi-np.pi;yy=gy[-1]-(np.arange(TH)+.5)/TH*(gy[-1]-gy[0]);T,YY=np.meshgrid(th,yy)
pos=np.stack([best*np.sin(T),YY,AX+best*np.cos(T)],-1)
gd=np.stack(np.gradient(gaussian_filter(d,1.0),h),-1);nrm=np.stack([map_coordinates(gd[...,i],[(pos[...,0]-gx[0])/h,(pos[...,1]-gy[0])/h,(pos[...,2]-gz[0])/h],order=1,mode='nearest') for i in range(3)],-1);nrm/=np.linalg.norm(nrm,axis=-1,keepdims=True)+1e-9
NC=(.0085,.0705);off=np.median(((P[:468]-O)@R.T*S)[:,0]-F[:,0]);q=pos.copy();q[...,2]-=warp(q[...,0],q[...,1]);q[...,0]/=1-.075*np.exp(-((q[...,1]-.076)/.016)**4)*np.exp(-(np.abs(q[...,0])/.029)**6)
nsm=np.zeros(q.shape[:2])
for sg in(-1,1):   # a selfie from close below shows the nostrils too big: paint them smaller
    ax_,ay_=(q[...,0]-sg*NC[0])/.0115,(q[...,1]-NC[1])/.0085;r_=np.clip(np.hypot(ax_,ay_),0,1);k_n=1+.75*(1-r_*r_*(3-2*r_));nsm=np.maximum(nsm,np.clip((1-r_)*3,0,1));q[...,0]=sg*NC[0]+ax_*.0115*np.where(r_<1,1+.35*(k_n-1),1);q[...,1]=NC[1]+ay_*.0085*np.where(r_<1,k_n,1)
q[...,0]+=off;q[...,1]-=dy;pim=(q/S)@R+O;pim[...,:2]=CX+(pim[...,:2]-CX)/persp(pim[...,2])[...,None]
im=cv2.imread('head.png');H_,W_=im.shape[:2]
def cr(p,cl):   # smooth curve through points
    p=np.array(p,float);n=len(p);o=[]
    for i in range(n if cl else n-1):
        q=[p[(i+k)%n] if cl else p[np.clip(i+k,0,n-1)] for k in(-1,0,1,2)]
        for t in np.linspace(0,1,12,endpoint=False):o.append(.5*((2*q[1])+(-q[0]+q[2])*t+(2*q[0]-5*q[1]+4*q[2]-q[3])*t*t+(-q[0]+3*q[1]-3*q[2]+q[3])*t**3))
    return np.array(o)
SK=np.array([82,107,162.]);sL=SK@[.114,.587,.299];B=lambda a,g:cv2.GaussianBlur(a,(0,0),g)
poly=np.array([[200,318],[283,205],[400,163],[533,160],[700,196],[812,295],[868,400],[893,550],[888,700],[878,867],[855,1017],[795,1140],[665,1262],[530,1296],[402,1262],[290,1140],[218,1017],[196,833],[180,667],[180,500]],float)
def even(im,L,poly):   # same light and skin tone everywhere, own detail kept
    ell2=np.zeros((H_,W_),np.uint8);cv2.fillPoly(ell2,[poly.astype(int)],255);fa=(ell2/255.).astype('f4');fi=im.astype('f4')+1;wd=fa.copy()
    for q in(468,473):cv2.ellipse(wd,(int(L[q,0]),int(L[q,1])),(100,55),0,0,360,0,-1)
    lum=lambda a:(a@[.114,.587,.299]).astype('f4')
    lo=np.stack([B(fi[...,k]*wd,95) for k in range(3)],-1)/(B(wd,95)[...,None]+1e-3);out=fi*(SK/np.maximum(lo,12))**.85
    ft=np.zeros((H_,W_),'f4')
    for c_,a_ in((L[468],(135,80)),(L[473],(135,80)),(L[105]*.5+L[66]*.5,(130,36)),(L[334]*.5+L[296]*.5,(130,36)),(L[5],(105,140)),((L[13]+L[14])/2,(170,55))):cv2.ellipse(ft,(int(c_[0]),int(c_[1])),a_,0,0,360,1,-1)
    ft=B(ft,20);w_=(fa*(1-ft)+.02*fa+1e-4).astype('f4');l1=lum(out);mm=B(l1*w_,42)/B(w_,42);tg=(l1*w_).sum()/w_.sum();out=out*(1-(1-ft*.65)*(1-np.clip(tg/np.maximum(mm,20),.5,2)**.75))[...,None]
    l1=lum(out);mm=B(l1*wd,12)/(B(wd,12)+1e-3);k=np.where((mm>tg*1.06),(mm/(tg*1.06))**-1.0,1);k=B(k.astype('f4'),6)*(fa>0)+(fa<=0);kq=np.clip((1-k)*3,0,1)[...,None];out=out*k[...,None]   # shine
    l1=lum(out);b1=B(l1*wd,6)/(B(wd,6)+1e-3);dt=np.clip(l1/np.maximum(b1,8),.4,2.2);out=out*(1-(1-ft)*(1-dt**-.35))[...,None]
    l1=lum(out);flat=SK*(l1/sL)[...,None];mx_=.4+.6*kq;out=out*(1-mx_)+flat*mx_
    return np.clip(out,0,255).astype('u1'),ell2
raw=im;im,ell2=even(im,L,poly);cv2.imwrite('even.png',im)
Ls=np.array(json.load(open('lm_shut.json')));ii=[33,133,263,362,168,6,197,70,63,105,66,107,336,296,334,293,300,9,8,234,454,111,340,4];Ma=np.linalg.lstsq(np.c_[L[ii,:2],np.ones(len(ii))],Ls[ii,:2],rcond=None)[0];pS=np.c_[poly,np.ones(len(poly))]@Ma
imS,_=even(cv2.imread('shut.png'),Ls,pS);cv2.imwrite('evenS.png',imS);print('closed-eye fit px',np.linalg.norm(np.c_[L[ii,:2],np.ones(len(ii))]@Ma-Ls[ii,:2],axis=1).mean().round(1))
ph=cv2.remap(im,pim[...,0].astype('f4'),(-pim[...,1]).astype('f4'),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).astype('f4')
face=(nrm@R)[...,2]   # towards the camera
m0=cv2.GaussianBlur(cv2.erode(ell2,np.ones((25,25))),(0,0),16).astype('f4')/255
wm=cv2.remap(m0,pim[...,0].astype('f4'),(-pim[...,1]).astype('f4'),1)*np.clip((face-.16)/.26,0,1)*np.clip((1.38-np.abs(T))/.30,0,1)*np.clip((pos[...,1]+.012)/.014,0,1)
wm=wm*(1-np.clip((YY-hairline(T))/.006+.6,0,1))
lum=ph@[.114,.587,.299]
skin=np.median(ph[(wm>.9)&(pos[...,1]>.03)],0);nl=ph@[.114,.587,.299];sl=skin@[.114,.587,.299];nk=np.clip(1-nl/(.55*sl),0,1)*nsm*(np.abs(pos[...,2]-0)>.02);ph=ph+(nk*.62)[...,None]*(skin*[.36,.38,.48]-ph);print('skin bgr',skin);hairc=np.array([33,34,35.])
HL=hairline(T);jit=gaussian_filter(np.random.default_rng(3).normal(size=T.shape),2);jit/=jit.std();hk=np.clip((YY-HL+.0015*jit)/.007+.5,0,1)[...,None]
eart=np.zeros(T.shape)[...,None]
n1=gaussian_filter(np.random.default_rng(5).normal(size=T.shape),1.2);n1/=n1.std()
beard=np.clip((.045-YY)/.03,0,1)*np.clip((1.5-np.abs(T))/.4,0,1)*np.clip((YY+.012)/.012,0,1)
base=skin*(1+.012*n1[...,None])*(1-.08*beard[...,None]);n3=gaussian_filter(np.random.default_rng(6).normal(size=T.shape),(3.2,1.3));n3/=n3.std();gyv=np.clip((np.abs(T)-1.0)/.5,0,1)*np.clip((.17-YY)/.05,0,1);hr=hairc*(1+.16*n1[...,None]+.20*n3[...,None])+(np.clip(n3-.8,0,2)*(2+5*gyv))[...,None];sf=(.05*np.clip((np.abs(T)-.95)/.35,0,1)*np.clip((.175-YY)/.05,0,1))[...,None];hr=hr*(1-sf)+skin*.8*sf;syn=base*(1-hk*(1-eart))+hr*hk*(1-eart)
syn*=1-.10*np.clip((-.0-YY)/.02,0,1)[...,None]*np.clip(np.cos(T),0,1)[...,None]
# extend the photo's low frequencies so that light and skin tone meet the generated part without an edge
sk=(wm*(lum>70)*(1-hk[...,0])).astype('f4');num=cv2.GaussianBlur((ph/np.maximum(syn,1))*sk[...,None],(0,0),90);den=cv2.GaussianBlur(sk,(0,0),90)[...,None];ratio=(num+.02)/(den+.02);syn=syn*(1-hk)*ratio+syn*hk
tex=syn*(1-wm[...,None])+ph*wm[...,None]
fz=lambda x,y:np.array([gz[np.nonzero(d[int(round((a-gx[0])/h)),int(round((b-gy[0])/h))]<0)[0].max()] if (d[int(round((a-gx[0])/h)),int(round((b-gy[0])/h))]<0).any() else -1 for a,b in zip(x,y)])
# ---- side photo: ear, side hair and neck, used on both sides (mirrored) ----
sp=cv2.imread('side.png');ar=np.zeros(sp.shape[:2],np.uint8);cv2.polylines(ar,[np.array([[72,394],[180,386],[304,379]])],False,255,20);cv2.polylines(ar,[np.array([[345,388],[372,430],[404,486]])],False,255,24)
earm=np.zeros(sp.shape[:2],np.uint8);EO=np.array([[284,440],[281,405],[305,377],[342,384],[368,412],[372,455],[362,505],[346,552],[322,590],[298,604],[279,588],[275,548],[279,500]]);cv2.fillPoly(earm,[EO],255);earm=cv2.dilate(earm,np.ones((9,9)))
s2=cv2.inpaint(sp,np.maximum(ar&~cv2.erode(earm,np.ones((13,13))),earm),7,cv2.INPAINT_TELEA)
fg=(sp.min(-1)<243).astype(np.uint8);fg[:,684:]=0;fg=cv2.morphologyEx(fg,cv2.MORPH_CLOSE,np.ones((9,9)));fg[:, :165]=0;fg[640:,:]*=0
SKs=np.median(sp[600:680,400:560].reshape(-1,3),0)
def tone(a,gl):
    a=a.astype('f4')*(SK*.98/SKs);l=a@[.114,.587,.299];a=a*.45+.55*l[...,None]*SK/(SK@[.114,.587,.299]) if gl else a;return a
X3=np.array([(.078,.120,.055),(.0785,.118,-.016),(.078,.054,-.014),(.080,.120,-.034),(.0765,.090,-.046),(.012,.16,-.119),(0,.230,-.03),(.035,.055,-.105),(.052,.190,.042),(.058,.032,.004)]);U=np.array([(92,392),(303,380),(298,600),(352,392),(400,482),(684,285),(430,8),(640,600),(238,115),(300,715)],float);w8=np.array([1,2,2,2,2,1.5,1.5,1,1.5,1.])[:,None]
AF=np.linalg.lstsq(np.c_[X3,np.ones(10)]*w8,U*w8,rcond=None)[0];print('side fit px error',np.linalg.norm(np.c_[X3,np.ones(10)]@AF-U,axis=1).round())
pm=np.stack([np.abs(pos[...,0]),pos[...,1],pos[...,2],np.ones(T.shape)],-1)@AF
lp=s2.astype('f4');l_=lp@[.114,.587,.299];hairy=np.clip((SKs@[.114,.587,.299]*.86-l_)/45,0,1);hp_=np.zeros(sp.shape[:2],np.uint8);cv2.fillPoly(hp_,[np.array([[232,118],[196,190],[182,260],[196,310],[226,342],[290,345],[345,376],[402,470],[450,535],[515,580],[560,598],[688,600],[688,0],[300,0]])],255);hb=cv2.GaussianBlur(np.maximum(hairy*.6,hp_/255.).astype('f4'),(0,0),8)[...,None]
sk2=tone(lp,True);ls=sk2@[.114,.587,.299];wk=(fg*(1-hb[...,0])+1e-3).astype('f4');bl=cv2.GaussianBlur((ls*wk).astype('f4'),(0,0),45)/cv2.GaussianBlur(wk,(0,0),45);sk2=sk2*np.clip((SK@[.114,.587,.299]*.97/np.maximum(bl,30)),.7,1.6)[...,None]
wh=(fg*hb[...,0]+1e-3).astype('f4');bh=cv2.GaussianBlur((l_*wh).astype('f4'),(0,0),40)/cv2.GaussianBlur(wh,(0,0),40);tgt=np.interp(np.arange(sp.shape[0]),[0,150,330,450,600],[40,44,51,60,76])[:,None];hg=np.clip(l_/np.maximum(bh,15),.4,1.8)**.8*tgt
hr2=hg[...,None]*np.array([.93,.985,1.05]);s3=sk2*(1-hb)+hr2*hb;em=cv2.GaussianBlur(cv2.dilate(earm,np.ones((17,17))),(0,0),6).astype('f4')[...,None]/255;py_=np.clip((np.arange(sp.shape[0])-415)/50,0,1)[:,None,None];s3=s3*(1-em)+em*SK*(.45+.51*py_)
wsd=cv2.GaussianBlur(cv2.erode(fg*255,np.ones((25,25))),(0,0),7).astype('f4')/255
rm=lambda a:cv2.remap(a.astype('f4'),pm[...,0].astype('f4'),pm[...,1].astype('f4'),cv2.INTER_LINEAR)
TA=np.abs(T);S_=rm(s3);wS=rm(wsd)*np.clip((TA-1.02)/.28,0,1)*np.clip((.212-YY)/.03,0,1)*np.clip((YY+.01)/.03,0,1)
tex=tex*(1-wS[...,None])+S_*wS[...,None]
# back of the head: continue the same hair by reflection
c_=TW/2;px=TW/(2*np.pi);T0=2.78;xi=np.arange(TW);ta=np.abs((xi+.5)/px-np.pi);sg=np.sign((xi+.5)/px-np.pi);src=np.where(ta>T0,2*T0-ta,ta);mx=((sg*src+np.pi)*px-.5).astype('f4');R_=cv2.remap(tex.astype('f4'),np.tile(mx,(TH,1)),np.tile(np.arange(TH,dtype='f4')[:,None],(1,TW)),cv2.INTER_LINEAR)
wb=np.clip((TA-(T0-.12))/.16,0,1)[...,None];tex=tex*(1-wb)+R_*wb
# ear picture goes in the unused strip at the bottom of the map
ep=tone(sp,True);le=ep@[.114,.587,.299];ep*=(SK@[.114,.587,.299]*.95)/np.mean(le[cv2.erode(earm,np.ones((25,25)))>0]);EB=(255,365,130,250);e_=ep[EB[1]:EB[1]+EB[3],EB[0]:EB[0]+EB[2]].copy();mk=cv2.erode(earm,np.ones((15,15)))[EB[1]:EB[1]+EB[3],EB[0]:EB[0]+EB[2]];e_=cv2.inpaint(np.clip(e_,0,255).astype('u1'),255-mk,5,cv2.INPAINT_TELEA).astype('f4');EP=(60,TH-240);sc=.93;e_=cv2.resize(e_,None,fx=sc,fy=sc);tex[EP[1]-6:EP[1]+e_.shape[0]-6,EP[0]:EP[0]+e_.shape[1]]=e_
json.dump(dict(EB=EB,EP=[EP[0],EP[1]-6],sc=sc,TW=TW,outline=EO.tolist()),open('ear.json','w'))
# ---- eyes: openings, centres ----
EY={};dz=lambda a,b:float(fz([a],[b])[0])
for nm,ix in(('R',[33,7,163,144,145,153,154,155,133,173,157,158,159,160,161,246]),('L',[263,249,390,373,374,380,381,382,362,398,384,385,386,387,388,466])):
    p=F[ix,:2].copy();c=np.array([(p[0,0]+p[8,0])/2,p[:,1].mean()]);p[9:,1]-=.0002;q=cr(p,True);zz_=np.array([dz(a,b) for a,b in q]);k=np.ones(9)/9;zz_=np.convolve(np.r_[zz_[-4:],zz_,zz_[:4]],k,'valid');t_=np.arctan2(q[:,0],zz_-AX);uv=np.c_[(t_+np.pi)/(2*np.pi),(gy[-1]-q[:,1])/(gy[-1]-gy[0])]
    r_=.0128;zc=min((z-np.sqrt(max(r_**2-(a-c[0])**2-(b-c[1])**2,1e-9))) for (a,b),z in zip(q[::6],zz_[::6]) if abs(a-c[0])<.008);zc=min(zc,dz(*c)-r_)-.0009
    EY[nm]=dict(p3=np.c_[q,zz_][::4].round(5).tolist(),c=[*c.tolist(),zc],uv=uv.round(5).tolist(),w=float(np.ptp(q[:,0])),hh=[float(q[:,1].max()-c[1]),float(c[1]-q[:,1].min())]);print('eye',nm,np.round(c,4),round(zc,4),round(EY[nm]['w'],4),np.round(EY[nm]['hh'],4))
# closed eyelids from the second photo, one patch for each eye, in the unused strip of the map
LP={}
for k_,nm in enumerate('RL'):
    c=EY[nm]['c'];nx,ny=300,190;hx,hy=.0185,.0117;gx_=np.linspace(-hx,hx,nx);gy_=np.linspace(hy,-hy,ny);XX,YYp=np.meshgrid(gx_+c[0],gy_+c[1]);zc_=np.array([dz(a,b) for a,b in zip(XX.ravel()[::7],YYp.ravel()[::7])]).mean();q=np.stack([XX+off,YYp-dy,np.full(XX.shape,zc_)-warp(XX,YYp)],-1);p_=(q/S)@R+O;p_[...,:2]=CX+(p_[...,:2]-CX)/persp(p_[...,2])[...,None];o_=np.stack([p_[...,0],-p_[...,1],np.ones(XX.shape)],-1)@Ma
    kk=dict(R=[33,133,144,145,153,70,63,105,66],L=[263,362,373,374,380,300,293,334,296])[nm];ad=(Ls[kk,:2]-np.c_[L[kk,:2],np.ones(len(kk))]@Ma)[:5].mean(0);o_=o_+ad
    pt=cv2.remap(imS,o_[...,0].astype('f4'),o_[...,1].astype('f4'),cv2.INTER_LINEAR);x0,y0=300+k_*340,TH-215;tex[y0:y0+ny,x0:x0+nx]=pt;xs_,ys_=np.linspace(-hx,hx,21),np.linspace(hy,-hy,15);sg_=gaussian_filter(d,.6);zg=np.zeros((15,21))
    for a in range(15):
        for b in range(21):
            zl=np.linspace(.125,.0,500);v_=map_coordinates(sg_,[np.full(500,(xs_[b]+c[0]-gx[0])/h),np.full(500,(ys_[a]+c[1]-gy[0])/h),(zl-gz[0])/h],order=1);zg[a,b]=zl[np.argmax(v_<0)]
    LP[nm]=[x0/TW,y0/TH,nx/TW,ny/TH,hx,hy,(zg-c[2]).round(5).tolist()];cv2.imwrite(f'lid{nm}.png',pt)
gs=json.load(open('glasses_src.json'));rim=np.array(gs['rim'])[:,:2];ey_=(EY['L']['c'][1]+EY['R']['c'][1])/2;sh_=ey_-.0030-gs['cy'];rim[:,1]+=sh_;wrap=lambda x:-2.2*np.asarray(x)**2
z0=max((fz(rim[:,0],rim[:,1])-wrap(rim[:,0])).max(),(fz(-rim[:,0],rim[:,1])-wrap(rim[:,0])).max())+.0025;json.dump(dict(gs,rim=np.c_[rim,z0+wrap(rim[:,0])].round(5).tolist(),z0=z0,cy=gs['cy']+sh_,top=gs['top']+sh_),open('glasses.json','w'))
json.dump(dict(lids=LP,eyes=EY,mouth=F[[61,291]].tolist()),open('eyes.json','w'))
cv2.imwrite('head_tex.png',np.clip(tex,0,255).astype('u1'));cv2.imwrite('wm.png',(wm*255).astype('u1'));np.save('skin.npy',skin)
