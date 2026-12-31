# Real hand and head movements for the guide person.
# Source: NVIDIA PhysicalAI Human-1M (100K hours), CC BY 4.0, huggingface.co/datasets/nvidia/PhysicalAI-Human-1M-100K. Changed: smoothed, cut, scaled to him. Only joint positions are used: no video, no picture, no names, no IDs of collectors.
# python3 tools/worker/capture.py <folder>  : reads <folder>/<name>.pkl (frame data of one recording: hands in the camera frame, camera in the world), writes worker/captures.json
# recordings used (vendor batch, shard, episode): sew 7332248b.. 03 207; crane d2cc2b95.. 04 531 (hanging hand control); truck 0abca0ec.. 02 78 (manual pallet truck); steer e805121a.. 02 908 (car wheel); think dfabd3cc.. 39 215. Find others: words in meta/tasks.parquet of each shard, then task_index -> episode_index in data/.
import sys,json,base64,numpy as np,pandas as pd
from scipy.ndimage import gaussian_filter1d as G1
from scipy.spatial.transform import Rotation as Rot
F=sys.argv[1];FPS=12
JOBS={ # name: start s, length s, how fast the frame follows the person (s; 0 = stands still), palm of him / palm of the worker is measured
 'sew':(None,26,0),'crane':(None,24,2.5),'truck':(None,20,1.2),'steer':(None,20,1.2)}
PALM=.097   # his own wrist to middle knuckle, metres
st=lambda d,c:np.stack(d[c].to_numpy()).astype(float)
def load(n):
    d=pd.read_pickle(f'{F}/{n}.pkl');N=len(d);cp=st(d,'observation.state.camera_position');q=st(d,'observation.state.camera_rotation');H={}
    for s,k in(('L','left'),('R','right')):
        h=st(d,f'observation.state.hand_{k}_cam').reshape(N,21,3);ok=np.isfinite(h).all((1,2))&(np.abs(h).sum((1,2))>.01);H[s]=(h,ok)
    return d,cp,Rot.from_quat(q),H
def fill(x,ok):
    i=np.arange(len(x));y=x.copy().reshape(len(x),-1)
    for c in range(y.shape[1]):y[:,c]=np.interp(i,i[ok],y[ok,c])
    return y.reshape(x.shape)
out={}
for name,(t0,T,follow) in JOBS.items():
    d,cp,R,H=load(name);N=len(d);w=int(T*30)
    if t0 is None:  # the best tracked part: both hands seen, no jumps
        ok=(H['L'][1]*1.+H['R'][1]*1.);c=np.convolve(ok,np.ones(w),'valid');v=np.linalg.norm(np.diff(cp,axis=0,prepend=cp[:1]),axis=1);c=c-200*np.convolve(np.clip(v-.03,0,None),np.ones(w),'valid');a=int(c.argmax())
        if name=='crane':  # both hands in front of him
            f_=R.as_matrix();f_=f_[:,:,2]-f_[:,:,1];f_[:,2]=0;f_=G1(f_/np.linalg.norm(f_,axis=1,keepdims=True),45,axis=0);z=np.min([(np.einsum('nij,nj->ni',R.as_matrix(),H[s][0][:,0])*f_).sum(1) for s in'LR'],0);q=np.convolve(np.clip(z,-1,.12),np.ones(w)/w,'valid');a=int(q.argmax());print('crane: hands in front, best mean m',q.max().round(2))
    else:a=int(t0*30)
    b=min(N,a+w);sl=slice(a,b);n=b-a;M=R.as_matrix();cp=G1(cp,2,axis=0)
    W={}
    for s in'LR':
        h,ok=H[s];ok=ok.copy();p=np.einsum('nij,nkj->nki',M,h)+cp[:,None];sp=np.linalg.norm(np.diff(p[:,0],axis=0,prepend=p[:1,0]),axis=1);ok&=sp<.12;W[s]=G1(fill(p,ok),1.6,axis=0)[sl];print(name,s,'seen',round(float(ok[sl].mean()),2),'longest gap s',round(max((len(q) for q in ''.join('01'[int(v)] for v in ok[sl]).split('1')),default=0)/30,1))
    M=M[sl];cp=cp[sl]
    f=M[:,:,2]-M[:,:,1];f[:,2]=0;f/=np.linalg.norm(f,axis=1,keepdims=True)
    if follow:f=G1(f,follow*30,axis=0,mode='nearest');hc=G1(cp,follow*30,axis=0,mode='nearest')
    else:f=np.repeat(np.median(f,0)[None],n,0);hc=np.repeat(np.median(cp,0)[None],n,0)
    f/=np.linalg.norm(f,axis=1,keepdims=True);up=np.array([0,0,1.]);left=np.cross(np.repeat(up[None],n,0),f);B=np.stack([left,np.repeat(up[None],n,0),f],1)   # rows: his left, up, forward
    L=lambda v:np.einsum('nij,nj->ni',B,v)
    k=PALM/np.median([np.median(np.linalg.norm(W[s][:,9]-W[s][:,0],axis=1)) for s in'LR']);k=float(np.clip(k,.9,1.2));C=[]
    for s in'LR':
        p=np.stack([L(W[s][:,j]-hc) for j in range(21)],1)*k;wr=p[:,0];fd=p[:,9]-wr;fd/=np.linalg.norm(fd,axis=1,keepdims=True);pn=np.cross(p[:,5]-wr,p[:,17]-wr)*(1 if s=='R' else -1);pn/=np.linalg.norm(pn,axis=1,keepdims=True);A=[]
        for m in(5,9,13,17):
            v0=p[:,m]-wr;v0/=np.linalg.norm(v0,axis=1,keepdims=True);v1=p[:,m+1]-p[:,m];v2=p[:,m+2]-p[:,m+1];an=np.degrees(np.arctan2((v1*pn).sum(1),(v1*v0).sum(1)));c=(v1*v2).sum(1)/np.linalg.norm(v1,axis=1)/np.linalg.norm(v2,axis=1);A+=[np.clip(an,-10,85),np.degrees(np.arccos(np.clip(c,-1,1))).clip(0,100)]
        th=1-np.linalg.norm(p[:,4]-p[:,6],axis=1)/.085;C+=[wr*1000,fd*1000,pn*1000,G1(np.stack(A,1),2,axis=0)*10,G1(np.clip(th,-.2,1),2)[:,None]*1000]
    fw=np.einsum('nij,nj->ni',B,M[:,:,2]);dn=np.einsum('nij,nj->ni',B,M[:,:,1]);lx=np.einsum('nij,nj->ni',B,M[:,:,0]);pit=np.degrees(np.arctan2(-fw[:,1],np.hypot(fw[:,0],fw[:,2])));yaw=np.unwrap(np.arctan2(fw[:,0]-dn[:,0]*.5,fw[:,2]-dn[:,2]*.5));yaw=np.degrees(yaw);rol=np.degrees(np.arcsin(np.clip(lx[:,1],-1,1)))
    hd=G1(np.stack([pit-np.median(pit),yaw-np.median(yaw),rol-np.median(rol)],1),2.5,axis=0);C+=[L(cp-hc)*k*1000,hd*10]
    X=np.concatenate(C,1);i=np.arange(0,n-1,30/FPS);X=np.stack([np.interp(i,np.arange(n),X[:,c]) for c in range(X.shape[1])],1)
    m=np.median(X,0);print(f'{name}: {len(X)} poses, {len(X)/FPS:.0f} s from {a/30:.0f} s, scale {k:.2f} | wrist L',(m[:3]/1000).round(2),'R',(m[18:21]/1000).round(2),'fingers L',(m[9:17]/10).round(),'R',(m[27:35]/10).round(),'| head turns',np.ptp(X[:,-3:],0).round()/10)
    out[name]=dict(fps=FPS,n=len(X),w=X.shape[1],d=base64.b64encode(np.clip(X.round(),-32767,32767).astype('<i2').tobytes()).decode())
# small head movements of a man who thinks and writes: what is left when the big turns are taken away
best=None;L=30*30
for nm in('think','sew','crane','truck','steer'):
    d,cp,R,H=load(nm);E=R.as_matrix();fw=E[:,:,2];h=np.stack([np.degrees(np.arcsin(np.clip(-fw[:,2],-1,1))),np.degrees(np.unwrap(np.arctan2(fw[:,1],fw[:,0])))*np.hypot(fw[:,0],fw[:,1]),np.degrees(np.arcsin(np.clip(E[:,2,0],-1,1)))],1);h=G1(h,2,axis=0);hp=h-G1(h,30,axis=0)
    for i in range(0,len(hp)-L,15):
        q=np.percentile(np.abs(hp[i:i+L]).max(1),98)
        if best is None or q<best[0]:best=(q,nm,i,hp[i:i+L].copy())
q,nm,i,m=best;x=np.linspace(0,1,45)[:,None];m[-45:]=m[-45:]*(1-x)+m[0]*x;m=m[::3];print('small head movements from',nm,i/30,'s: degrees rms',m.std(0).round(2),'most',np.abs(m).max(0).round(1))
out['micro']=dict(fps=10,n=len(m),w=3,d=base64.b64encode(np.clip(m*100,-32767,32767).round().astype('<i2').tobytes()).decode())
json.dump(dict(credit='Movements: NVIDIA PhysicalAI Human-1M, CC BY 4.0, changed',moves=out),open('worker/captures.json','w'),separators=(',',':'));import os;print('file KB',os.path.getsize('worker/captures.json')//1024)
