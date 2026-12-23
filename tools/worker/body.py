import numpy as np,json,cv2,base64
from scipy.interpolate import PchipInterpolator as PC
from scipy.ndimage import gaussian_filter,map_coordinates
from skimage.measure import marching_cubes
import fast_simplification as fs
rng=np.random.default_rng(4)
def smin(a,b,k):h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
def smax(a,b,k):return -smin(-a,-b,k)
def cap(p,a,b,ra,rb):
    a,b=np.array(a,'f8'),np.array(b,'f8');t=np.clip(((p-a)@(b-a))/((b-a)@(b-a)),0,1);return np.linalg.norm(p-a-t[...,None]*(b-a),axis=-1)-(ra+(rb-ra)*t)
def ell(p,c,r):
    q=(p-np.array(c))/np.array(r);k0=np.linalg.norm(q,axis=-1);k1=np.linalg.norm(q/np.array(r),axis=-1);return k0*(k0-1)/np.maximum(k1,1e-6)
def rbox(p,c,b,r):q=np.abs(p-np.array(c))-np.array(b)+r;return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-r
def grid(lo,hi,h):
    a=[np.arange(l,u+h,h) for l,u in zip(lo,hi)];return a,np.stack(np.meshgrid(*a,indexing='ij'),-1)
def tube(t,u,v,tab,p=2.3):   # rows t, cu, ru, cv, rv
    A=np.array(sorted(tab));f=[PC(A[:,0],A[:,i]) for i in range(1,5)];tt=np.clip(t,A[0,0],A[-1,0]);cu,ru,cv,rv=[q(tt) for q in f]
    n=((np.abs(u-cu)/ru)**p+(np.abs(v-cv)/rv)**p)**(1/p);d=(n-1)*np.minimum(ru,rv);e=np.maximum(A[0,0]-t,t-A[-1,0]);return np.maximum(d,e)
def poly(d,ax,h,target):
    v,f,_,_=marching_cubes(d,0);f=f[:,::-1];v2,f2=fs.simplify(v.astype('f4'),f.astype('i4'),target_count=target,agg=4)
    g=np.stack(np.gradient(gaussian_filter(d,.8)),-1);n=np.stack([map_coordinates(g[...,i],v2.T,order=1) for i in range(3)],-1);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
    p=v2*h+[a[0] for a in ax]
    c=np.cross(p[f2[:,1]]-p[f2[:,0]],p[f2[:,2]]-p[f2[:,0]])
    if (c*n[f2[:,0]]).sum()<0:f2=f2[:,::-1]
    return p,n,f2
SX,SY,SZ=.180,1.398,-.012;A0=np.radians(35);AD=np.array([np.sin(A0),-np.cos(A0),0]);AO=np.array([np.cos(A0),np.sin(A0),0])   # arm direction, outward normal
LU,LF=.285,.255;HEAD=np.array([0,1.532,.030]);Lp=(.118,.48);AN=(.13,.085)
def arm(p):q=p-np.array([SX,SY,SZ]);return q@AD,q@AO,q[...,2]
ss=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
# ---------------- coverall ----------------
h=.0062;ax,G=grid((-.005,.06,-.20),(.50,1.545,.22),h);x,y,z=G[...,0],G[...,1],G[...,2]
BF=[(1.475,.074,-.090,.050),(1.45,.110,-.112,.064),(1.42,.156,-.133,.094),(1.38,.188,-.149,.122),(1.30,.209,-.158,.152),(1.20,.209,-.150,.172),(1.11,.206,-.131,.186),(1.05,.199,-.121,.184),(1.0,.199,-.121,.174),(.95,.200,-.123,.156),(.90,.200,-.121,.138),(.85,.193,-.113,.120),(.822,.174,-.100,.100)]   # height, half width, back, front: K's side photos and his marked picture (24 Dec): rounder upper back, fuller chest and belly
T=[(a,0,w,(k+f)/2,(f-k)/2) for a,w,k,f in BF]
LG=[(.955,.095,.060,-.002,.070),(.895,.106,.092,-.003,.108),(.82,.112,.098,-.002,.112),(.70,.116,.092,0,.102),(.60,.119,.084,.003,.092),(.50,.121,.077,.005,.084),(.44,.122,.075,.002,.081),(.35,.125,.073,-.010,.080),(.26,.128,.071,-.013,.076),(.18,.129,.073,-.012,.078),(.130,.130,.066,-.010,.072),(.098,.130,.068,-.004,.078)]
sl_=lambda y:np.interp(y,[.18,.35,.8,1.05,1.30,1.40,1.45],[1,.93,.92,.90,.915,.975,1])
T=[(q[0],q[1],q[2]*sl_(q[0]),q[3],q[4]) for q in T];LG=[(q[0],q[1]*(1 if q[0]<.4 else .96),q[2]*sl_(q[0]),q[3],q[4]*(1.03 if q[0]>.4 else 1.06)) for q in LG]
d=tube(y,x,z,T,2.2);d=smin(d,ell(G,(.082,.915,-.066),(.080,.085,.064)),.035);d=smin(d,ell(G,(.085,1.315,.084),(.082,.066,.072)),.04);lg=tube(y,x,z,LG,2.2);d=smin(d,lg,.014);d=smin(d,cap(G,(.05,1.434,-.024),(.172,1.388,-.016),.042,.060),.03)
t,o,w=arm(G);SL=[(-.045,-.012,.020,0,.030),(-.02,-.008,.044,0,.054),(.02,-.005,.058,0,.069),(.08,-.002,.066,0,.075),(.15,0,.067,0,.074),(.22,.002,.068,0,.074),(.262,.003,.070,0,.076)]
SL=[(q[0],q[1],q[2]*(1.05 if q[0]<.1 else .97),q[3],q[4]*(1.05 if q[0]<.1 else .97)) for q in SL];sl=tube(t,o,w,SL,2.1);d=smin(d,sl,.035)
# open ends: sleeves, cuffs, neck
d=smax(d,-tube(t,o,w,[(.232,.003,.0575,0,.0630),(.30,.003,.0590,0,.0645)],2.1),.002)
d=smax(d,-tube(y,x,z,[(.05,.13,.0585,-.004,.0685),(.125,.13,.0560,-.009,.0630)],2.2),.002)
nk=np.stack([x,y,z],-1)
vn=np.maximum(x*.93-(y-1.385)*.62,-(z-.0))   # V opening at the front
d=smax(d,-np.maximum(np.maximum(vn,1.385-y),-(z-.0)),.004)
d=smax(d,-tube(y,x,z,[(1.425,0,.061,-.020,.063),(1.56,0,.068,-.010,.070)],2),.003)
# collar: stand + folded leaf with a point
def shell(a0,a1):   # cone shell from (y,rx,rz,cz) to (..)
    k=np.clip((y-a0[0])/(a1[0]-a0[0]),0,1);rx=a0[1]+(a1[1]-a0[1])*k;rz=a0[2]+(a1[2]-a0[2])*k;cz=a0[3]+(a1[3]-a0[3])*k
    n=np.hypot(x/rx,(z-cz)/rz);return np.maximum(np.abs((n-1)*np.minimum(rx,rz))-.0036,np.maximum(a0[0]-y,y-a1[0])),np.arctan2(x,z-cz)
hs,axs,x0_,y0_,z0_,G0=h,ax,x,y,z,G;h=.0032;axc,Gc=grid((-.13,1.40,-.13),(.13,1.525,.12),h);x,y,z=np.abs(Gc[...,0]),Gc[...,1],Gc[...,2]
c1,an=shell((1.428,.085,.090,-.019),(1.492,.077,.082,-.0145));c1=np.maximum(c1,(.50-an)*.07)
lo=1.443-.034*np.exp(-((an-.60)/.42)**2);k=np.clip((1.495-y)/.07,0,1);rx,rz,cz=.079+.045*k,.084+.029*k,-.0145-.005*k
c2=np.maximum(np.abs((np.hypot(x/rx,(z-cz)/rz)-1)*np.minimum(rx,rz))-.0036,np.maximum(lo-y,y-1.495));c2=np.maximum(c2,(.40+(y-1.44)*2.2-an)*.075);cc=gaussian_filter(smin(c1,c2,.004),.5);kp,kn_,kf=poly(cc,axc,h,5200);h,x,y,z,G=hs,x0_,y0_,z0_,G0
# folds: long soft waves placed where cloth gathers
def folds(y,x,z,an):
    a=np.zeros_like(y)
    def add(yc,s,amp,fr,tw,ph):
        nonlocal a;a=a+amp*np.exp(-((y-yc)/s)**2)*np.sin((y*fr+an*tw+ph+.7*np.sin(an*2+ph)))
    add(1.10,.04,.0035,95,1.6,0);add(1.04,.03,.0025,110,-2,1);return a
al=np.arctan2(x-.12,z);leg=ss((.80-y)/.06)*(x>0)
fl=folds(y,x,z,np.arctan2(x,z))*(1-ss((x-.21)/.02))
for yc,s,am,fr,tw,p in[(.50,.05,.0045,88,1.3,.4),(.43,.05,.0045,100,-1.5,2),(.185,.05,.0055,120,1.1,0),(.30,.05,.004,105,-1.8,1),(.74,.05,.003,80,2.2,1)]:fl=fl+leg*am*np.exp(-((y-yc)/s)**2)*np.sin(y*fr+al*tw+p+.8*np.sin(al*2+p))
sa=np.arctan2(o,w);fl=fl+ss((t-.02)/.05)*(1-ss((t-.235)/.02))*.0035*np.sin(t*75+sa*1.7+.6*np.sin(sa*2))
fl=fl*np.where(y<.85,.5,.8);d=gaussian_filter(d-fl,.6)
# mirror to the full width, then mesh
full=np.concatenate([d[:0:-1],d],0);
i0=int(round(.005/h));d2=np.concatenate([d[i0+1:][::-1],d[i0:]],0);axf=[np.array([-(d.shape[0]-i0-1)*h+ax[0][i0]]),ax[1],ax[2]]
gp,gn,gf=poly(d2,axf,h,28000);NC=len(gp);gf=np.r_[gf,kf+NC];gp=np.r_[gp,kp];gn=np.r_[gn,kn_]
# ---------------- arms and hands (left; mirrored after) ----------------
h=.0021;axh,H=grid((.12,-.075,-.080),(.755,.060,.095),h);a,b,c=H[...,0],H[...,1],H[...,2]  # along, outward, forward (+ = thumb side)
AR=[(.212,0,.041,0,.044),(.27,0,.0385,-.001,.0415),(.33,.001,.0415,.002,.0445),(.40,0,.036,.001,.039),(.48,0,.0238,0,.0295),(.525,0,.0185,0,.0262),(.548,-.001,.0150,0,.0255),(.566,-.002,.0120,0,.0235)]
AR=[(q[0],q[1],q[2]*(.92 if q[0]<.5 else 1),q[3],q[4]*(.92 if q[0]<.5 else 1)) for q in AR];arms=tube(a,b,c,AR,2.05);W0=LU+LF
# hand after a real one (K's reference photo, 24 Dec): length 190 mm, 84 mm across the knuckles, fingers half of the length, thumb free from the palm
MC=dict(index=(.0885,.0002,.0275),middle=(.0905,.0014,.0080),ring=(.0850,.0004,-.0112),little=(.0765,-.0016,-.0282))   # knuckles: along, out, side
hd=arms;pm_=None
for n_,(a0_,b0_,c0_) in MC.items():
    cc=cap(H,(W0+.004,-.0015,c0_*.62),(W0+a0_,b0_-.0020,c0_),.0135 if n_!='little' else .0120,.0112 if n_!='little' else .0098);pm_=cc if pm_ is None else smin(pm_,cc,.010)
web=cap(H,(W0+.098,-.0030,.0225),(W0+.0905,-.0035,-.0245),.0078,.0070);pm_=smin(pm_,web,.008)          # skin between the fingers
pm_=smin(pm_,ell(H,(W0+.034,-.0085,.0200),(.032,.0125,.0145)),.010);pm_=smin(pm_,ell(H,(W0+.040,-.0080,-.0215),(.034,.0105,.0125)),.010)   # balls of thumb and little finger
pm_=smax(pm_,-ell(H,(W0+.056,-.0250,-.0010),(.040,.0110,.0230)),.016)          # hollow of the palm
hd=smin(hd,pm_,.018);FB={};TIP={}
fing=[('index',.0275,.0445,.0255,.0220,.0098,.055),('middle',.0080,.0490,.0290,.0230,.0100,.005),('ring',-.0112,.0450,.0270,.0228,.0094,-.050),('little',-.0282,.0355,.0205,.0200,.0083,-.125)]
for n,zc,l1,l2,l3,r,sp in fing:
    p=np.array([W0+MC[n][0],MC[n][1],zc]);D=np.array([1,-.08,sp]);D/=np.linalg.norm(D);J=[p]
    for l,cu in((l1,.09),(l2,.13),(l3,.16)):
        J.append(J[-1]+D*l);D=D+[0,-cu,0];D/=np.linalg.norm(D)
    e3_=J[3]-(J[3]-J[2])/np.linalg.norm(J[3]-J[2])*r*.82
    f=smin(cap(H,J[0],J[1],r*1.05,r*.93),smin(cap(H,J[1],J[2],r*.94,r*.86),cap(H,J[2],e3_,r*.87,r*.78),.0025),.0025)
    f=smin(f,np.linalg.norm(H-J[1]-[0,.0006,0],axis=-1)-r*.965,.007);f=smin(f,np.linalg.norm(H-J[2]-[0,.0003,0],axis=-1)-r*.875,.005);f=smin(f,ell(H,J[2]*.35+e3_*.65-[0,r*.12,0],(l3*.42,r*.84,r*.86)),.003)
    hd=smin(hd,f,.0036);FB[n]=J[:3];TIP[n]=(J[2],J[3],r)
Jt=[np.array(q) for q in((W0+.0125,-.0060,.0200),(W0+.0480,-.0125,.0455),(W0+.0765,-.0165,.0610),(W0+.1025,-.0200,.0710))]
et_=Jt[3]-(Jt[3]-Jt[2])/np.linalg.norm(Jt[3]-Jt[2])*.0088
tf=smin(cap(H,Jt[0],Jt[1],.0140,.0112),smin(cap(H,Jt[1],Jt[2],.0108,.0100),cap(H,Jt[2],et_,.0103,.0088),.003),.004);tf=smin(tf,np.linalg.norm(H-Jt[1],axis=-1)-.0112,.007);hd=smin(hd,tf,.0065);FB['thumb']=Jt[:3]
TIP['thumb']=(Jt[2],Jt[3],.0098);hd=gaussian_filter(hd,.5);ap,an_,af=poly(hd,axh,h,15000)
toW=lambda p:np.array([SX,SY,SZ])+p[...,0:1]*AD+p[...,1:2]*AO+p[...,2:3]*np.array([0,0,1.])
rotW=lambda n:n[:,0:1]*AD+n[:,1:2]*AO+n[:,2:3]*np.array([0,0,1.])
# ---------------- boots (left) ----------------
h=.0045;axb,B=grid((.03,-.01,-.13),(.26,.33,.25),h);x,y,z=B[...,0]-AN[0],B[...,1],B[...,2]
c,s=np.cos(.14),np.sin(.14);x,z=c*x-s*z,s*x+c*z
sh=tube(y,x,z,[(.03,0,.034,-.020,.048),(.08,0,.038,-.014,.052),(.13,0,.042,-.012,.050),(.20,0,.048,-.012,.054),(.30,0,.052,-.012,.058)],2.1)
Bp=np.stack([x,y,z],-1);ft=tube(z,x,y,[(-.078,0,.019,.038,.026),(-.062,0,.031,.042,.036),(-.02,0,.0355,.050,.042),(.05,0,.0385,.046,.036),(.11,.002,.0435,.040,.0285),(.155,.002,.0415,.038,.026),(.183,0,.030,.034,.021),(.196,0,.013,.030,.014)],2.35)
bt=smin(sh,ft,.035);bt=smax(bt,-tube(y,x,z,[(.27,0,.046,-.012,.052),(.34,0,.048,-.012,.054)],2.1),.002)
wv=.0016*np.exp(-((y-.105)/.022)**2)*np.sin(y*330+z*40)*(z>-.03);bt=bt-wv
bt=smin(bt,np.maximum(np.abs(ft-.001)-.0025,np.abs(y-.026)-.003),.003)
sole=np.maximum(tube(z,x,y*0,[(-.083,0,.017,0,1),(-.067,0,.034,0,1),(-.02,0,.038,0,1),(.05,0,.040,0,1),(.11,.002,.0465,0,1),(.155,.002,.0445,0,1),(.187,0,.032,0,1),(.201,0,.013,0,1)],2.4),np.abs(y-.011)-.011)
tread=np.maximum(np.abs(((z+.2)%.024)-.012)-.0030,y-.0035);hg=np.maximum(np.abs(z+.012)-.009,y-.006);sole=smax(sole,-np.minimum(tread,hg),.001)
bt=np.maximum(bt,-(y-.02));bo=smin(bt,sole,.004);bo=gaussian_filter(bo,.5);bp,bn,bf=poly(bo,axb,h,8000)
# ---------------- head ----------------
z0=np.load('head_sdf.npz');hp,hn,hf=poly(z0['d'],[z0['gx'],z0['gy'],z0['gz']],.0025,21000)
th=np.arctan2(hp[:,0],hp[:,2]+.012);u=(th+np.pi)/(2*np.pi);v=(z0['gy'][-1]-hp[:,1])/(z0['gy'][-1]-z0['gy'][0]);v=np.minimum(v,(2048-264)/2048);huv=np.stack([u,v],1)
# ---- ears (own fine mesh, coloured from the side photo) ----
EJ=json.load(open('ear.json'));sp_=.000303;h_=.0009;FA=np.radians(23);cf=np.cos(FA)
axe,E_=grid((-.004,-.040,-.012),(.038,.040,.013),h_);ea,eb,ec=E_[...,0],E_[...,1],E_[...,2]
a2,b2=ea[:,:,0],eb[:,:,0];PX=a2*cf/sp_+277;PY=490-b2/sp_
def crv(p,cl=False):
    p=np.array(p,float);n=len(p);o=[]
    for i in range(n if cl else n-1):
        q=[p[(i+k)%n] if cl else p[int(np.clip(i+k,0,n-1))] for k in(-1,0,1,2)]
        for t in np.linspace(0,1,10,endpoint=False):o.append(.5*((2*q[1])+(-q[0]+q[2])*t+(2*q[0]-5*q[1]+4*q[2]-q[3])*t*t+(-q[0]+3*q[1]-3*q[2]+q[3])*t**3))
    return np.array(o)
ol=crv(EJ['outline'],True);K8=8;m=np.zeros((700*2,500*2),np.uint8);cv2.fillPoly(m,[(ol*2).astype(int)],255);sdi=(cv2.distanceTransform(255-m,2,5)-cv2.distanceTransform(m,2,5))/2*sp_
sm=lambda A:map_coordinates(A,[np.clip(PY*2,0,A.shape[0]-1),np.clip(PX*2,0,A.shape[1]-1)],order=1)
o2=sm(sdi)
def st(p,w,cl=False):   # distance to a stroke, 0..1 falloff
    m=np.full((1400,1000),255,np.uint8);cv2.polylines(m,[(crv(p)*2).astype(int)],False,0,2);return np.exp(-(sm(cv2.distanceTransform(m,2,5)/2)*sp_/w)**2)
mid=.0042*st([(293,462),(284,425),(289,396),(310,385),(340,394),(359,420),(362,460),(353,505),(338,545),(322,575)],.0030)-.0030*st([(306,408),(322,422),(331,450),(338,480),(334,510)],.0022)+.0022*st([(318,436),(330,470),(337,500),(326,530)],.0024)-.0050*st([(306,474),(303,492),(300,508)],.0036)+.0032*st([(283,480),(283,510)],.0024)+.0014*st([(300,540),(312,535)],.0032)+.0012*st([(296,580),(306,585)],.005)
ed=np.maximum(np.abs(ec-mid[...,None])-.0019,o2[...,None]);ed=gaussian_filter(ed,1.1);ep_,en_,ef=poly(ed,axe,h_,5200)
e1=np.array([np.sin(FA),0,-cf]);e3=np.array([cf,0,np.sin(FA)]);tl_=np.radians(9);U0=np.array([0,1.,0]);e1,U0=e1*np.cos(tl_)-U0*np.sin(tl_),U0*np.cos(tl_)+e1*np.sin(tl_);RE=np.array([e1,U0,e3]);_d=z0['d'];_gx,_gy,_gz=z0['gx'],z0['gy'],z0['gz'];_x=[_gx[np.nonzero(_d[:,int(round((yy-_gy[0])/.0025)),int(round((-.0135-_gz[0])/.0025))]<0)[0].max()] for yy in(.07,.085,.10)];print('head side at the ear',_x);earP=ep_@RE+np.array([float(np.mean(_x))+.0004,.0850,-.0135]);earN=en_@RE
if np.linalg.det(RE)<0:ef=ef[:,::-1]
ex_=ep_[:,0]*cf/sp_+277;ey_=490-ep_[:,1]/sp_;earU=np.c_[(EJ['EP'][0]+(ex_-EJ['EB'][0])*EJ['sc'])/EJ['TW'],(EJ['EP'][1]+(ey_-EJ['EB'][1])*EJ['sc'])/EJ['TW']]
# split the seam at the back
fx=[];np_=list(range(len(hp)));dup={}
for tri in hf:
    U=huv[tri,0]
    if U.max()-U.min()>.5:
        tri=tri.copy()
        for k in range(3):
            if huv[tri[k],0]<.5:
                j=tri[k]
                if j not in dup:dup[j]=len(np_);np_.append(j)
                tri[k]=dup[j]
    fx.append(tri)
hp,hn=hp[np_],hn[np_];uv2=huv[np_];
for j,k in dup.items():uv2[k,0]+=1
hf=np.array(fx);nH=len(hp)
for M_ in(1,-1):
    k=len(hp);hp=np.r_[hp,earP*[M_,1,1]];hn=np.r_[hn,earN*[M_,1,1]];uv2=np.r_[uv2,earU];hf=np.r_[hf,(ef if M_>0 else ef[:,::-1])+k]
hp=hp+HEAD
# ---------------- coverall colour + fold maps: front and back picture side by side ----------------
XR,Y0,Y1=.47,.09,1.53;PW=1024;PH=1536;px=PW/(2*XR);py=PH/(Y1-Y0)
fr=gn[:,2]>=0;fc=np.array([gn[f].sum(0)[2]>=0 for f in gf]);key={};idx=[];gf2=np.zeros_like(gf)
for i,(f,s) in enumerate(zip(gf,fc)):
    for k in range(3):
        q=(f[k],s)
        if q not in key:key[q]=len(idx);idx.append(q)
        gf2[i,k]=key[q]
io=np.array([q[0] for q in idx]);sd=np.array([q[1] for q in idx]);gp,gn,gf=gp[io],gn[io],gf2
io_c=io>=NC
guv=np.stack([np.where(sd,(gp[:,0]+XR)/(2*XR)*.5,.5+(gp[:,0]+XR)/(2*XR)*.5),(Y1-gp[:,1])/(Y1-Y0)],1)
def P(x,y):return (int(round((x+XR)*px*8)),int(round((Y1-y)*py*8)))
def side(front):
    ht=np.zeros((PH,PW),'f4');dk=np.zeros((PH,PW),'f4')
    def ln(pts,wd,amp,img,closed=False):
        m=np.zeros((PH,PW),np.uint8);cv2.polylines(m,[np.array([P(*q) for q in pts],np.int32)],closed,255,wd,cv2.LINE_AA,3);img+=amp*m.astype('f4')/255
    def seam(pts,st=True,closed=False):
        ln(pts,3,-1.1,ht,closed);ln(pts,2,.22,dk,closed)
        if st:
            a=np.array(pts,float)
            for sg in(-1,1):
                for p0,p1 in zip(a[:-1],a[1:]):
                    e=p1-p0;L=np.linalg.norm(e);n=np.array([-e[1],e[0]])/max(L,1e-6)*.0042*sg
                    for q in np.arange(.002,L-.002,.0062):ln([p0+e*(q/L)+n,p0+e*(min(L,q+.0036)/L)+n],1,.10,dk)
    mir=lambda l:[(-a,b) for a,b in l]
    for m in(lambda l:l,mir):
        seam(m([(.055,.80),(.052,.5),(.066,.16)]),False)
        seam(m([(.095,1.452),(.150,1.40),(.172,1.33),(.192,1.24)]));e=np.array([SX,SY])+AD[:2]*.243;seam(m([tuple(e-AO[:2]*.08),tuple(e+AO[:2]*.08)]))
        seam(m([(.05,.120),(.21,.120)]))
        if front:
            seam(m([(.065,1.285),(.160,1.300),(.166,1.175),(.140,1.150),(.085,1.150),(.062,1.170)]),True,True);seam(m([(.066,1.262),(.161,1.276)]))
            seam(m([(.125,1.030),(.178,.900)]));seam(m([(.105,1.03),(.112,.80),(.118,.5),(.124,.17)]),False)
        else:seam(m([(.055,.955),(.150,.955),(.150,.83),(.102,.805),(.055,.83)]),True,True)
    seam([(-.215,1.092),(.215,1.092)]);seam([(-.215,1.062),(.215,1.062)])
    if front:
        seam([(.026,1.40),(.026,.86),(0,.80)]);seam([(-.004,1.385),(-.004,.86)],False)
        for yb in(1.33,1.24,1.145,1.077):
            m=np.zeros((PH,PW),np.uint8);cv2.circle(m,tuple(np.array(P(.011,yb))//8),7,255,-1,cv2.LINE_AA);ht+=3*cv2.GaussianBlur(m,(0,0),1).astype('f4')/255;dk-=1.0*(m>128)
        m=np.zeros((PH,PW),np.uint8);cv2.rectangle(m,tuple(np.array(P(.092,1.335))//8),tuple(np.array(P(.142,1.305))//8),255,-1);ht+=1.5*cv2.GaussianBlur(m,(0,0),1).astype('f4')/255;patch=m>128
    else:seam([(-.165,1.385),(0,1.375),(.165,1.385)]);seam([(0,1.03),(0,.80)]);patch=None
    # small creases: random soft strokes, more of them at elbows, waist, knees and ankles
    cr=np.zeros((PH,PW),'f4')
    def crease(xc,yc,ang,L,wd,am):
        q=np.linspace(-1,1,9);bw=rng.normal(0,.25);X=xc+q*L*np.cos(ang)-bw*(1-q*q)*L*.4*np.sin(ang);Y=yc+q*L*np.sin(ang)+bw*(1-q*q)*L*.4*np.cos(ang);m=np.zeros((PH,PW),np.uint8);cv2.polylines(m,[np.array([P(a,b) for a,b in zip(X,Y)],np.int32)],False,255,wd,cv2.LINE_AA,3);x0,y0,w_,h_=cv2.boundingRect(m);k=wd*2;x0,y0=max(0,x0-k*2),max(0,y0-k*2);sl=np.s_[y0:y0+h_+k*4,x0:x0+w_+k*4];cr[sl]+=am*cv2.GaussianBlur(m[sl],(0,0),wd*.55).astype('f4')/255
    for s in(-1,1):
        for (yc,sy,n,am) in((.47,.05,16,3),(.22,.045,16,4),(.75,.06,10,2.6),(.62,.08,8,1.8),(.34,.05,9,2.4)):
            for _ in range(n):crease(s*(.12+rng.normal(0,.035)),yc+rng.normal(0,sy),rng.normal(0,.45)+(s*.5 if yc>.7 else 0),rng.uniform(.02,.055),int(rng.integers(5,13)),am*rng.uniform(.5,1)*rng.choice([1,-.7]))
        for _ in range(12):q=np.array([SX,SY])+AD[:2]*rng.uniform(.03,.22)+AO[:2]*rng.normal(0,.03);crease(s*q[0],q[1],s*(rng.normal(.5,.35)),rng.uniform(.02,.045),int(rng.integers(5,12)),3*rng.uniform(.5,1))
    for _ in range(16):crease(rng.uniform(-.16,.16),1.09+rng.normal(0,.03),rng.normal(0,.3),rng.uniform(.02,.06),int(rng.integers(5,12)),2.6*rng.uniform(.4,1))
    for _ in range(12):crease(rng.uniform(-.15,.15),rng.uniform(1.12,1.36),rng.normal(1.3,.5),rng.uniform(.03,.07),int(rng.integers(8,18)),2.2*rng.uniform(.4,1))
    for _ in range(12):crease(rng.uniform(-.16,.16),rng.uniform(.86,1.02),rng.normal(0,.6),rng.uniform(.03,.06),int(rng.integers(8,16)),2.2*rng.uniform(.4,1))
    ht=cv2.GaussianBlur(ht,(0,0),.9)+cr
    lap=cr-cv2.GaussianBlur(cr,(0,0),14)
    n0=cv2.GaussianBlur(rng.normal(size=(PH,PW)).astype('f4'),(0,0),40);n0/=n0.std();n1=rng.normal(size=(PH,PW)).astype('f4')
    col=np.array([30,80,218.])*(1+.03*n0+.012*n1+.045*np.clip(lap,-3,3)-dk*.8)[...,None]
    # work dirt, light
    dt=np.zeros((PH,PW),'f4')
    for _ in range(16):
        s=rng.choice([-1,1]);xc,yc=(s*(.12+rng.normal(0,.03)),rng.uniform(.25,.75)) if rng.random()<.7 else (rng.uniform(-.1,.1),rng.uniform(.95,1.2));m=np.zeros((PH,PW),'f4');c0=np.array(P(xc,yc))//8
        for _ in range(9):cv2.ellipse(m,tuple(int(v) for v in c0+rng.normal(0,12,2)),(int(rng.integers(3,14)),int(rng.integers(2,6))),float(rng.uniform(0,180)),0,360,1,-1)
        dt=np.maximum(dt,cv2.GaussianBlur(m,(0,0),3)*rng.uniform(.15,.5))
    dt*=np.clip((.19-np.abs(np.linspace(-XR,XR,PW)))/.02,0,1)[None]
    dt+=.22*np.clip((.42-(Y1-np.arange(PH)/py))/.26,0,1)[:,None]*np.clip(.6+.4*n0,0,1)
    col=col*(1-dt[...,None])+np.array([38,48,62.])*dt[...,None]
    if front:col[patch]=np.array([150,158,162])
    # reflective tape: round the waist and round each leg
    X_=np.linspace(-XR,XR,PW)[None];Y_=(Y1-(np.arange(PH)+.5)/py)[:,None];tp=np.zeros((PH,PW),'f4')
    for y0_t,y1_t,xm in((1.112,1.160,.24),(.345,.393,.24)):tp=np.maximum(tp,((Y_>y0_t)&(Y_<y1_t)&(np.abs(X_)<xm)).astype('f4')*np.ones((PH,PW),'f4'));
    ed_t=np.clip(cv2.dilate(tp,np.ones((9,9)))-tp,0,1);wv_t=1+.035*np.sin((X_*900+Y_*900))*np.sin((X_*900-Y_*900));col=np.where(tp[...,None]>.5,np.array([206,210,208.])*wv_t[...,None]*(1+.05*np.clip(lap,-3,3))[...,None],col);col=np.where(ed_t[...,None]>.5,np.array([60,205,215.]),col)
    gy_,gx_=np.gradient(ht*1.0);N=np.stack([-gx_*.9,gy_*.9,np.ones_like(gx_)],-1);N/=np.linalg.norm(N,axis=-1,keepdims=True)
    return np.clip(col,0,255).astype('u1'),((N*.5+.5)*255).round().astype('u1')[...,::-1]
cf,nf=side(True);cb,nb=side(False)
# the back picture is seen from behind: u runs with +x, so its x-slope is kept in model space (handled by tangents in the shader)
cv2.imwrite('suit.png',np.hstack([cf,cb]));cv2.imwrite('suit_n.png',np.hstack([nf,nb]))
guv[io_c]=[.249+0*.5,(Y1-1.40)/(Y1-Y0)];guv[io_c,0]=np.clip((gp[io_c,0]*.25+.10+XR)/(2*XR)*.5,0,.5)
# ---------------- skeleton ----------------
bones=[];par={};pos={}
def bone(n,p,q):bones.append(n);par[n]=p;pos[n]=np.array(q,'f8')
bone('hips',None,(0,.93,0));bone('spine','hips',(0,1.03,-.01));bone('chest','spine',(0,1.17,-.015));bone('neck','chest',(0,1.450,-.034));bone('head','neck',(0,1.575,.004))
for S,s in(('L',1),('R',-1)):
    m=np.array([s,1,1]);A_=lambda a,b=0,c=0:toW(np.array([[a,b,c]],'f8'))[0]*m
    bone('collar'+S,'chest',(s*.03,1.425,-.01));bone('upperArm'+S,'collar'+S,A_(0));bone('deltoid'+S,'collar'+S,A_(0));bone('foreArm'+S,'upperArm'+S,A_(LU));bone('foreTwist'+S,'foreArm'+S,A_(LU+.13));bone('hand'+S,'foreTwist'+S,A_(W0))
    for n,J in FB.items():
        pr='hand'+S
        for k,q in enumerate(J):bone(f'{n}{k+1}{S}',pr,A_(*q));pr=f'{n}{k+1}{S}'
    bone('thigh'+S,'hips',(s*.098,.90,-.002));bone('shin'+S,'thigh'+S,(s*Lp[0],Lp[1],.004));bone('foot'+S,'shin'+S,(s*AN[0],AN[1],-.012));bone('toe'+S,'foot'+S,(s*(AN[0]+.017),.03,.105))
EYE=json.load(open('eyes.json'));mo=np.abs(np.array(EYE['mouth'])).mean(0)
for S,s in(('L',1),('R',-1)):
    c=np.array(EYE['eyes'][S]['c'])+HEAD
    bone('eye'+S,'head',c);bone('lid'+S,'head',c);bone('mouth'+S,'head',np.array([s*mo[0],mo[1],mo[2]])+HEAD);bone('cheek'+S,'head',np.array([s*.043,.076,.055])+HEAD)
BI={n:i for i,n in enumerate(bones)};NB=len(bones)
def zero(n):return np.zeros((n,NB))
def torso(p):   # spine chain weights by height
    y=p[:,1];w=zero(len(p));a=ss((y-.955)/.11);b=ss((y-1.09)/.14);c_=ss((y-1.43)/.05)*(1-ss((np.hypot(p[:,0],p[:,2]+.02)-.075)/.03));e=ss((y-1.525)/.06)
    w[:,BI['hips']]=1-a;w[:,BI['spine']]=a*(1-b);w[:,BI['chest']]=b*(1-c_);w[:,BI['neck']]=b*c_*(1-e);w[:,BI['head']]=b*c_*e;return w
def limb(p,S):   # arm chain, local coordinates
    s=1 if S=='L' else -1;q=(p*[s,1,1])-[SX,SY,SZ];t,o,c=q@AD,q@AO,q[:,2];w=zero(len(p));e=ss((t-LU+.045)/.09);f=ss((t-LU-.05)/.14);g=ss((t-W0+.028)/.045)
    w[:,BI['upperArm'+S]]=1-e;w[:,BI['foreArm'+S]]=e*(1-f);w[:,BI['foreTwist'+S]]=e*f*(1-g);w[:,BI['hand'+S]]=e*f*g;return w,t,o,c
def suitW(p):
    w=torso(p)*1.;x,y,z=p.T
    for S,s in(('L',1),('R',-1)):
        a,t,o,c=limb(p,S);X=s*x
        # arm region: beyond a slanted plane through the shoulder / armpit
        xb=.184+.35*np.maximum(0,1.25-y)-.38*np.clip(y-1.25,0,.2);k=ss((X-xb)/(.03+.5*np.clip(y-1.25,0,.12)))*(y>1.0)
        cl=ss((X-.05)/.09)*ss((y-1.30)/.08)*(1-k)*.75
        w=w*(1-k-cl)[:,None]+a*k[:,None];w[:,BI['collar'+S]]+=cl
        # leg: hip crease slants up to the outside
        side_=ss((X+.018)/.036);l=ss((.955-.0+.25*(X-.1)-y)/.15)*side_
        kn=ss((Lp[1]+.055-y)/.11);an_=ss((.135-y)/.06)
        w=w*(1-l)[:,None];w[:,BI['thigh'+S]]+=l*(1-kn);w[:,BI['shin'+S]]+=l*kn*(1-an_);w[:,BI['foot'+S]]+=l*kn*an_
    return w
def suitW2(p,isC):
    w=suitW(p);c=isC;q=zero(len(p));k=.35*ss((p[:,1]-1.44)/.06);q[:,BI['chest']]=1-k;q[:,BI['neck']]=k;w[c]=q[c];return w
def smoothW(p,f,w,it):
    from scipy.sparse import coo_matrix,diags
    _,iv=np.unique(np.round(p*20000).astype('i8'),axis=0,return_inverse=True);iv=iv.ravel();n=iv.max()+1;g=iv[f];e=np.r_[g[:,[0,1]],g[:,[1,2]],g[:,[2,0]]];e=np.r_[e,e[:,::-1]];A=coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n)).tocsr();A.data[:]=1;A=diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
    W=np.zeros((n,w.shape[1]));W[iv]=w;Wo=W.copy();P0=np.zeros((n,3));P0[iv]=p;k=(np.exp(-((P0[:,1]-1.33)/.13)**4)*ss((np.abs(P0[:,0])-.09)/.04))[:,None]
    k=np.maximum(k,.5*np.exp(-((P0[:,1]-.88)/.10)**4)[:,None])
    for _ in range(it):W=W*(1-.7*k)+.7*k*(A@W)
    # half-way helper bone keeps the shoulder round when the arm goes up
    for S in 'LR':
        i=BI['upperArm'+S];a=W[:,i].copy();ins=(P0[:,1]>1.12)&(W[:,BI['foreArm'+S]]<.01);m=2*np.minimum(a,1-a)*ins*.9;o=1-a;sc=np.where(o>1e-6,(o-m/2)/np.maximum(o,1e-6),1);W*=sc[:,None];W[:,i]=a-m/2;W[:,BI['deltoid'+S]]=m
    return W[iv]
def handW(pl,S):
    a,b,c=pl.T;w=zero(len(pl));e=ss((a-LU+.045)/.09);f=ss((a-LU-.05)/.14);g=ss((a-W0+.028)/.045)
    w[:,BI['upperArm'+S]]=1-e;w[:,BI['foreArm'+S]]=e*(1-f);w[:,BI['foreTwist'+S]]=e*f*(1-g);H_=e*f*g
    names=list(FB);D=np.stack([np.min([np.linalg.norm(pl-J[k]-np.clip(((pl-J[k])@(J2-J[k]))/((J2-J[k])@(J2-J[k])),0,1)[:,None]*(J2-J[k]),axis=1) for k,J2 in enumerate(list(J[1:])+[J[-1]+(J[-1]-J[-2])*.9])],0) for J in(FB[n] for n in names)],1);near=D.argmin(1);rem=H_.copy()
    for i,n in enumerate(names):
        J=FB[n];on=near==i;dirs=[J[1]-J[0],J[2]-J[1],J[2]-J[1]];r=[(.014 if n!='thumb' else .020),.008,.007];k=[ss(((pl-J[j])@(dirs[j]/np.linalg.norm(dirs[j]))+r[j])/(2*r[j]))*on for j in range(3)]
        if n=='thumb':k[0]=k[0]*ss((.024-D[:,i])/.012)
        k0=H_*k[0];w[:,BI[f'{n}1{S}']]+=k0*(1-k[1]);w[:,BI[f'{n}2{S}']]+=k0*k[1]*(1-k[2]);w[:,BI[f'{n}3{S}']]+=k0*k[1]*k[2];rem-=k0
    w[:,BI['hand'+S]]+=rem;return w
def bootW(p,S):
    s=1 if S=='L' else -1;w=zero(len(p));k=ss((.175-p[:,1])/.11);t=ss((p[:,2]-.085)/.045)
    w[:,BI['shin'+S]]=1-k;w[:,BI['foot'+S]]=k*(1-t);w[:,BI['toe'+S]]=k*t;return w
meshes=[]
def out(name,p,n,f,w,uv=None,col=None,sd=None):
    o=np.argsort(-w,1)[:,:4];ww=np.take_along_axis(w,o,1);ww/=ww.sum(1,keepdims=True);q=np.round(ww*255);q[:,0]+=255-q.sum(1);o[q==0]=0
    b=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
    nn=np.clip(np.round(n*127),-127,127).astype('i1');m=dict(name=name,nv=len(p),pos=b(np.round(p*16000).astype('<i2')),nor=b(nn),idx=b(f.astype('<u2')),ji=b(o.astype('u1')),jw=b(q.astype('u1')))
    assert len(p)<65536
    if uv is not None:m['uv']=b(np.round(np.clip(uv,0,1.4)*40000).astype('<u2'))
    if sd is not None:
        t=np.array([1.,0,0])-n*n[:,:1];t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-6;m['tan']=b(np.c_[np.round(t*127),np.where(sd,127,-127)].astype('i1'))
    if col is not None:m['col']=b(np.round(np.clip(col,0,1.2)*200).astype('u1'))
    meshes.append(m);print(name,len(p),len(f))
hw=torso(hp);k=ss((hp[:,1]-1.50)/.085);nk_=hp[:,1]>1.40;hw[:]=0;c_=ss((hp[:,1]-1.415)/.05);hw[:,BI['chest']]=1-c_;hw[:,BI['neck']]=c_*(1-k);hw[:,BI['head']]=c_*k
jawm=(hp[:,2]>.035)&(hp[:,1]>1.505);hw[jawm]=0;hw[jawm,BI['head']]=1
col_=np.zeros(1)
from scipy.interpolate import RBFInterpolator as RB
sj=json.load(open('smile.json'));sp0,sd0=np.array(sj['p']),np.array(sj['d']);sd0=(sd0+sd0[RB(sp0*[-1,1,1],np.arange(len(sp0)),kernel='linear',neighbors=1)(sp0).round().astype(int)]*[-1,1,1])/2   # both sides the same
hq=hp-HEAD;dl=RB(sp0,sd0,kernel='thin_plate_spline',smoothing=3e-7,neighbors=60)(hq);dn=np.min(np.linalg.norm(hq[:,None]-sp0[None,::3],axis=2),1);fal=np.clip(1-(dn-.008)/.018,0,1)*ss((.098-hq[:,1])/.02)*ss((hq[:,2]-.0)/.03)*ss((hq[:,1]+.004)/.02);fal[nH:]=0;dl=dl*fal[:,None];dl*=np.minimum(1,.014/np.maximum(np.linalg.norm(dl,axis=1),1e-9))[:,None];print('smile max mm',np.linalg.norm(dl,axis=1).max()*1000)
def vn(p):
    _,iv=np.unique(np.round(p*50000).astype('i8') if 0 else np.round(hp*50000).astype('i8'),axis=0,return_inverse=True);iv=iv.ravel();c=np.cross(p[hf[:,1]]-p[hf[:,0]],p[hf[:,2]]-p[hf[:,0]]);a=np.zeros((iv.max()+1,3))
    for k in range(3):np.add.at(a,iv[hf[:,k]],c)
    a/=np.linalg.norm(a,axis=1,keepdims=True)+1e-12;return a[iv]
dN=(vn(hp+dl)-vn(hp))*(fal>0)[:,None]
# ---- cut the eye openings out of the mesh itself (no transparent picture: the iPhone draws those see-through) ----
from shapely.geometry import Polygon,Point
from shapely import constrained_delaunay_triangles as cdt
SC=2048.
for S in 'LR':
    po=Polygon(np.array(EYE['eyes'][S]['uv'])[::2]*SC).buffer(0);x0,y0,x1,y1=po.bounds;U_=uv2*SC;tb=U_[hf];cand=np.nonzero((tb[...,0].max(1)>x0)&(tb[...,0].min(1)<x1)&(tb[...,1].max(1)>y0)&(tb[...,1].min(1)<y1)&(hf.max(1)<nH))[0]
    keep=np.ones(len(hf),bool);N=dict(p=[],n=[],u=[],w=[],d=[],m=[]);new=[];seen={}
    for t in cand:
        T3=Polygon(tb[t]);
        if not T3.intersects(po) or T3.area<1e-9:continue
        keep[t]=False;rest_=T3.difference(po)
        for g in getattr(rest_,'geoms',[rest_]):
            if g.geom_type!='Polygon' or g.area<1e-4:continue
            for tr in cdt(g).geoms:
                c=np.array(tr.exterior.coords)[:3];M3=np.r_[tb[t].T,[[1,1,1]]];ids=[]
                for q in c:
                    k=(round(q[0],3),round(q[1],3))
                    if k not in seen:
                        b=np.clip(np.linalg.solve(M3,[q[0],q[1],1]),0,1);b/=b.sum();v=hf[t];seen[k]=len(hp)+len(N['p']);nn=b@hn[v]
                        N['p'].append(b@hp[v]);N['n'].append(nn/np.linalg.norm(nn));N['u'].append(b@uv2[v]);N['w'].append(b@hw[v]);N['d'].append(b@dl[v]);N['m'].append(b@dN[v])
                    ids.append(seen[k])
                P3=[N['p'][i-len(hp)] for i in ids];
                if np.cross(P3[1]-P3[0],P3[2]-P3[0])@N['n'][ids[0]-len(hp)]<0:ids=[ids[0],ids[2],ids[1]]
                new.append(ids)
    # the exact edge of the opening, in order: the eye socket starts on these same points
    ke=np.array(list(seen.keys()));iv=np.array(list(seen.values()))-len(hp);ed_=[];
    for q in np.array(po.exterior.coords)[:-1]:
        k=np.argmin(((ke-q)**2).sum(1));assert ((ke[k]-q)**2).sum()<1e-4,'edge point missing';ed_.append((N['p'][iv[k]]-HEAD).round(6).tolist())
    EYE['eyes'][S]['p3']=ed_
    print('eye opening',S,'triangles cut',int((~keep).sum()),'new',len(new));hf=np.r_[hf[keep],np.array(new)];hp=np.r_[hp,N['p']];hn=np.r_[hn,N['n']];uv2=np.r_[uv2,N['u']];hw=np.r_[hw,N['w']];dl=np.r_[dl,N['d']];dN=np.r_[dN,N['m']]
out('head',hp,hn,hf,hw,uv2)
meshes[-1]['mp']=base64.b64encode(np.round(dl*1e6/4).astype('<i2').tobytes()).decode();meshes[-1]['mn']=base64.b64encode(np.clip(np.round(dN*100),-127,127).astype('i1').tobytes()).decode();out('coverall',gp,gn,gf,np.where((io>=NC)[:,None],suitW2(gp,io>=NC),smoothW(gp,gf,suitW2(gp,io>=NC),45)),guv,None,sd)
M=np.array([-1,1,1])
wl=handW(ap,'L');P_=toW(ap);N_=rotW(an_);wr=handW(ap,'R')
C_=np.ones((len(ap),3))
for n,(a_,b_,r) in TIP.items():
    D=(b_-a_);l=np.linalg.norm(D);D/=l;q=ap-a_;t=q@D;up=np.array([0,1,0])-D*D[1] if n!='thumb' else np.array([0,.8,.6])-D*(D@np.array([0,.8,.6]));up/=np.linalg.norm(up);o=q@up;s=np.abs(q@np.cross(D,up));k=(t>l*.40)&(t<l*1.06)&(o>r*.36)&(s<r*.60)&(np.linalg.norm(q-t[:,None]*D,axis=1)<r*1.3);k2=(t>l*.30)&(t<l*1.10)&(o>r*.25)&(s<r*.80)&(np.linalg.norm(q-t[:,None]*D,axis=1)<r*1.35);C_[k2]*=[.90,.84,.84];C_[k]=[1.19,1.09,1.10]
    for J in FB[n][1:]:C_*=1-.13*np.exp(-(((ap-J)**2).sum(1)/.0065**2))[:,None]*np.clip(o/r,0,1)[:,None]
pal=ss((-an_[:,1]-.25)/.5)*ss((ap[:,0]-W0-.01)/.03);C_*=1+pal[:,None]*np.array([.13,.12,.13])   # the inside of the hand is lighter
for n_ in('index','middle','ring','little'):
    kn_=np.exp(-(((ap-FB[n_][0]-[0,.010,0])**2).sum(1)/.0085**2));C_*=1-kn_[:,None]*np.array([.02,.09,.09])
out('arms',np.r_[P_,P_*M],np.r_[N_,N_*M],np.r_[af,af[:,::-1]+len(P_)],np.r_[wl,wr],None,np.r_[C_,C_])
so=0
out('boots',np.r_[bp,bp*M],np.r_[bn,bn*M],np.r_[bf,bf[:,::-1]+len(bp)],np.r_[bootW(bp,'L'),bootW(bp,'R')])
json.dump(dict(bones=[[n,par[n],*[round(float(v),5) for v in pos[n]]] for n in bones],meshes=meshes,eyes=EYE['eyes'],lids=EYE['lids'],glasses=json.load(open('glasses.json')),head=HEAD.tolist(),torso=[[a,w*float(sl_(a)),k,f] for a,w,k,f in BF],skin=np.load('skin.npy').tolist(),W0=W0),open('worker.json','w'))
import os;print(os.path.getsize('worker.json'),NB)
