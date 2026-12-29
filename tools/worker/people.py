# Heads of invented people -> worker/people.json. Source: MakeHuman base mesh and shape targets (CC0 1.0), as packed in the python wheel "anny" (data/mpfb2).
# python3 tools/worker/people.py <folder .../anny/data/mpfb2/>   Nobody's photo or face is used. Shapes are mixed and painted in the browser (src/people.js).
import numpy as np,json,gzip,collections,cv2,base64,sys,os
R=sys.argv[1].rstrip('/')+'/';OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../worker/people.json')
V=[];F=[];T=[];FT=[];g=''
for l in open(R+'3dobjs/base.obj'):
    q=l.split()
    if not q:continue
    if q[0]=='v':V.append([float(a) for a in q[1:4]])
    elif q[0]=='vt':T.append([float(a) for a in q[1:3]])
    elif q[0]=='g':g=q[1]
    elif q[0]=='f' and g=='body':
        c=[a.split('/') for a in q[1:]];F.append([int(a[0])-1 for a in c]);FT.append([int(a[1])-1 for a in c])
V=np.array(V);T=np.array(T);F=np.array(F);FT=np.array(FT);gr=json.load(open(R+'mesh_metadata/basemesh_vertex_groups.json'))
uv=np.zeros((13380,2));uv[F.ravel()]=T[FT.ravel()]
def mask(n):
    im=cv2.GaussianBlur(cv2.imread(R+f'textures/mpfb_{n}.jpg',0),(0,0),3);return im[np.clip(((1-uv[:,1])*2048).astype(int),0,2047),np.clip((uv[:,0]*2048).astype(int),0,2047)]/255
MS={n:mask(n) for n in('ears','lips','eyelids','inside-mouth')}
Nf=np.cross(V[F[:,2]]-V[F[:,0]],V[F[:,3]]-V[F[:,1]]);Nf/=np.linalg.norm(Nf,axis=1,keepdims=True)+1e-9;Cf=V[F].mean(1)
keep=(V[F][:,:,1].min(1)>4.95)&(np.abs(V[F][:,:,0]).max(1)<1.3)
eye={};nb=collections.defaultdict(set)
for f in F:
    for i in f:nb[i].update(f)
for S in 'lr':   # the mesh runs in closed rings of 30 points from the back of the eye socket to the lid: ring 11 is the edge of the lid
    a,b=gr[f'helper-{S}-eye'][0];c=(V[a:b+1].min(0)+V[a:b+1].max(0))/2;eye[S]=(a,b,c);N=[i for i in range(13380) if np.linalg.norm(V[i]-c)<.26];s0=min(N,key=lambda i:V[i][2]);d={s0:0};q=[s0]
    while q:
        i=q.pop(0)
        if d[i]>=11:continue
        for j in nb[i]:
            if j not in d:d[j]=d[i]+1;q.append(j)
    deep=np.zeros(len(V),bool);deep[[i for i in d if d[i]<11]]=True;keep&=~deep[F].any(1)
im=MS['inside-mouth'][F].min(1);keep&=~((im>.5)&(MS['lips'][F].max(1)<.5))
F=F[keep]
# only the part that hangs together with the forehead
adj=collections.defaultdict(list)
for i,f in enumerate(F):
    for v in f:adj[v].append(i)
st=[int(np.argmin(np.linalg.norm(V[F].mean(1)-[0,7.9,1.3],axis=1)))];seen=set(st)
while st:
    for v in F[st.pop()]:
        for j in adj[v]:
            if j not in seen:seen.add(j);st.append(j)
F=F[sorted(seen)];ids=np.unique(F);new=-np.ones(len(V),int);new[ids]=np.arange(len(ids));F=new[F];print('points',len(ids),'faces',len(F))
cnt=collections.Counter(tuple(sorted((f[i],f[(i+1)%4]))) for f in F for i in range(4));nx=collections.defaultdict(list)
for (a,b),k in cnt.items():
    if k==1:nx[a].append(b);nx[b].append(a)
loops=[];left=set(nx)
while left:
    a=left.pop();L=[a];p=None;c=a
    while 1:
        n=[q for q in nx[c] if q!=p and q in left]
        if not n:break
        p,c=c,n[0];left.discard(c);L.append(c)
    loops.append(L)
P0=V[ids];print('open edges',[(len(L),P0[L].mean(0).round(2).tolist()) for L in loops])
lp={}
for S in 'lr':lp[S]=min((L for L in loops if len(L)>8),key=lambda L:np.linalg.norm(P0[L].mean(0)-eye[S][2]))
# ---- shapes ----
def tg(n):
    d=np.zeros((len(V),3))
    for l in gzip.open(R+f'targets/{n}.target.gz','rt'):
        q=l.split()
        if len(q)==4 and q[0][0]!='#':d[int(q[0])]=[float(a) for a in q[1:]]
    return d
SH={}
for r in('african','asian','caucasian'):
    for s in('female','male'):
        for a in('young','old'):SH[f'{r}-{s}-{a}']=tg(f'macrodetails/{r}-{s}-{a}')
for s in('female','male'):
    for a in('young','old'):
        for w in('min','average','max'):SH[f'u-{s}-{a}-{w}']=tg(f'macrodetails/universal-{s}-{a}-averagemuscle-{w}weight')
both=lambda n:tg(n.replace('*','l'))+tg(n.replace('*','r'))
for n in ('nose/nose-scale-horiz nose/nose-scale-vert nose/nose-scale-depth nose/nose-hump nose/nose-point-width nose/nose-width3 mouth/mouth-scale-horiz mouth/mouth-lowerlip-volume mouth/mouth-upperlip-volume chin/chin-width chin/chin-height chin/chin-prominent chin/chin-bones eyes/*-eye-height2 eyes/*-eye-scale cheek/*-cheek-bones cheek/*-cheek-volume head/head-fat forehead/forehead-scale-vert ears/*-ear-scale'.split()):
    for e in('decr','incr'):SH[n.split('/')[1].replace('*-','')+('-' if e=='decr' else '+')]=both(f'{n}-{e}') if '*' in n else tg(f'{n}-{e}')
for a,b,k in(('nose/nose-point','down','up'),('eyes/*-eye-corner2','down','up'),('ears/*-ear-wing','decr','incr')):
    for e,q in((b,'-'),(k,'+')):
        try:SH[a.split('/')[1].replace('*-','')+q]=both(f'{a}-{e}') if '*' in a else tg(f'{a}-{e}')
        except FileNotFoundError:print('no',a,e)
for n in('oval','round','square','triangular','rectangular','diamond'):SH['head-'+n]=tg('head/head-'+n)
b64=lambda a:base64.b64encode(a.tobytes()).decode();sh={}
for n,d in SH.items():
    q=d[ids];m=np.abs(q).max();e=np.array([[*(d[eye[S][0]:eye[S][1]+1].min(0)*0+((V+d)[eye[S][0]:eye[S][1]+1].min(0)+(V+d)[eye[S][0]:eye[S][1]+1].max(0))/2-eye[S][2])] for S in 'lr']);sh[n]=[round(float(m/127),7),b64(np.round(q/(m/127) if m else q).astype('i1')),e.round(4).ravel().tolist()]
out=dict(credit='Head shapes: MakeHuman community, CC0 1.0',n=len(ids),pos=b64(np.round(P0*3000).astype('<i2')),f=b64(F.astype('<u2')),ear=b64(np.round(MS['ears'][ids]*255).astype('u1')),lip=b64(np.round(MS['lips'][ids]*255).astype('u1')),lid=b64(np.round(MS['eyelids'][ids]*255).astype('u1')),eye=[*eye['l'][2].round(4).tolist(),*eye['r'][2].round(4).tolist()],loop=[[int(a) for a in lp[S]] for S in 'lr'],mouth=[int(a) for a in min((L for L in loops if len(L)>40),key=lambda L:abs(P0[L][:,1].mean()-6.63))],shapes=sh)
json.dump(out,open(OUT,'w'),separators=(',',':'));print('shapes',len(sh),'size KB',os.path.getsize(OUT)//1024)
