"""Real objects for the models and for the worker: NVIDIA SimReady assets (CC BY 4.0) -> props/<id>.glb, light enough for a phone.
https://huggingface.co/datasets/nvidia/simready-assets      Needs: usd-core, trimesh, pillow, @gltf-transform/cli
python3 tools/props/convert.py [id ...]     (work folder: env SR, default /tmp/sr)
Only geometry and base colours are taken: no normal maps, no physics."""
import io,json,os,re,subprocess,sys,time,urllib.parse,urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np, trimesh
from PIL import Image
from pxr import Usd,UsdGeom,UsdShade,Sdf
Image.MAX_IMAGE_PIXELS=None
ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))));SR=os.environ.get('SR','/tmp/sr');os.makedirs(SR,exist_ok=True);os.chdir(SR)
GT=os.environ.get('GLTF',SR+'/tool/node_modules/.bin/gltf-transform');HF='https://huggingface.co/'
from items import ITEMS   # id: (folder in the data set, triangles wanted, options)
def get(u):
    for k in range(12):
        try:return urllib.request.urlopen(u,timeout=120).read()
        except Exception as e:
            if '404' in str(e):raise
            time.sleep(25 if '429' in str(e) else 3)
    raise RuntimeError(u)
REPO=lambda p:'nvidia/PhysicalAI-SimReady-Warehouse-01' if p.startswith('Props/') else 'nvidia/simready-assets'   # the second set keeps everything under Props/
def files(d):
    f=f'{d}/files.json'
    if not os.path.exists(f):
        os.makedirs(d,exist_ok=True);r=json.loads(get(HF+f'api/datasets/{REPO(d)}/tree/main/{urllib.parse.quote(d)}?recursive=true'));json.dump([x['path'] for x in r if x['type']=='file'],open(f,'w'))
    return json.load(open(f))
def dl(p):
    if not os.path.exists(p):
        os.makedirs(os.path.dirname(p),exist_ok=True);b=get(HF+f'datasets/{REPO(p)}/resolve/main/'+urllib.parse.quote(p));open(p+'.t','wb').write(b);os.rename(p+'.t',p)
    return p
def mat(m):
    nm=m.GetPrim().GetName() if m else 'x';alb=None;col=None;tint=None
    if m:
        for s in Usd.PrimRange(m.GetPrim()):
            sh=UsdShade.Shader(s)
            if not sh:continue
            for i in sh.GetInputs():
                v=i.Get();n=i.GetBaseName().lower()
                if isinstance(v,Sdf.AssetPath) and v.path and re.search(r'alb|diff|_color|basecolor|_col\b',v.path.lower()) and not re.search('nor|orm|rough',os.path.basename(v.path).lower()):alb=v.path
                if v is not None and hasattr(v,'__len__') and not isinstance(v,str) and len(v)==3 and re.search('diffuse|base.?color|albedo',n):
                    c=[float(x) for x in v]
                    if 'tint' in n:tint=c
                    else:col=c
    return nm,alb,col,tint
LITE=int(os.environ.get('LITE','0'))   # LITE=2500 python3 tools/props/convert.py ...: writes to props/lite/ (not in the repository; tools/make_ar.py uses it)
ROOT_OUT=ROOT+('/props/lite' if LITE else '/props')
MEAN={}
def convert(id):
    d,want,o=ITEMS[id];fs=files(d)
    if LITE:   # light copy for the AR files: a few thousand triangles, tiny pictures
        o=dict(o);want=min(want,LITE);o.update(quad=0 if o.get('agg')==0 else 1,err=.03,tex=128 if id[:5]!='sign_' else 256,small=max(o.get('small',.012),.02 if id[:5]!='sign_' else 0));o.pop('more',0)
    if d.startswith('Props/'):   # warehouse set: one main file and the files that it names
        main=d+'/'+o['main'] if 'main' in o else [p for p in fs if re.search(r'\.usd$',p) and 'physics' not in p][0];todo=[main];seen=set()
        while todo:
            q=todo.pop()
            if q in seen:continue
            seen.add(q);dl(q);todo+=[os.path.normpath(os.path.join(os.path.dirname(q),r)) for r in Sdf.Layer.FindOrOpen(q).GetExternalReferences() if re.search(r'\.usd[ac]?$',r or '')]
    else:
        us=[p for p in fs if re.search(r'\.(usd|usda|usdc)$',p)]
        with ThreadPoolExecutor(3) as e:list(e.map(dl,us))
        main=[p for p in us if re.search(r'simready_usd/sm_[^/]*\.usda?$',p)];main=([p for p in main if d in p] or main)[0]
    st=Usd.Stage.Open(main);mu=UsdGeom.GetStageMetersPerUnit(st);up=UsdGeom.GetStageUpAxis(st);xc=UsdGeom.XformCache();by=dict((os.path.basename(p),p) for p in fs);G=[];nt=0;im={}
    for p in Usd.PrimRange(st.GetPseudoRoot(),Usd.TraverseInstanceProxies()):
        if not p.IsA(UsdGeom.Mesh) or UsdGeom.Imageable(p).ComputePurpose() in('guide','proxy') or UsdGeom.Imageable(p).ComputeVisibility()=='invisible':continue
        if o.get('skip') and re.search(o['skip'],str(p.GetPath()),re.I):continue
        g=UsdGeom.Mesh(p);P=g.GetPointsAttr().Get()
        if not P:continue
        P=np.array(P);C=np.array(g.GetFaceVertexCountsAttr().Get());I=np.array(g.GetFaceVertexIndicesAttr().Get());M=np.array(xc.GetLocalToWorldTransform(p));P=(np.c_[P,np.ones(len(P))]@M)[:,:3]*mu
        if up=='Z':P=P[:,[0,2,1]]*[1,1,-1]
        if np.linalg.det(M[:3,:3])<0 or g.GetOrientationAttr().Get()=='leftHanded':flip=True
        else:flip=False
        uv=None
        for n in('st','st0','UVMap','map1','st_0'):
            q=UsdGeom.PrimvarsAPI(p).GetPrimvar(n)
            if q and q.HasValue():uv=np.array(q.ComputeFlattened());break
        off=np.r_[0,np.cumsum(C)[:-1]];sub=UsdGeom.Subset.GetGeomSubsets(g);parts=[(s.GetPrim(),np.array(s.GetIndicesAttr().Get(),int)) for s in sub] or [(p,np.arange(len(C)))]
        for q,F in parts:
            if not len(F):continue
            m=UsdShade.MaterialBindingAPI(q).ComputeBoundMaterial()[0] or UsdShade.MaterialBindingAPI(p).ComputeBoundMaterial()[0];nm,alb,col,tint=mat(m)
            if o.get('skipmat') and re.search(o['skipmat'],nm,re.I):continue
            T=np.concatenate([np.c_[np.full(C[f]-2,off[f]),off[f]+np.arange(1,C[f]-1),off[f]+np.arange(2,C[f])] for f in F if C[f]>2]);T=T[:,::-1] if flip else T;cor=T.reshape(-1);nt+=len(T)
            t=(uv[cor] if len(uv)==len(I) else uv[I[cor]] if len(uv)==len(P) else None) if uv is not None else None;img=None
            key=os.path.basename(alb) if alb else None
            for pat,c in o.get('color',{}).items():
                if re.search(pat,nm,re.I):key=None;col=c;tint=None
            if key and t is not None:
                ud='<UDIM>' in key;nn=[key] if not ud else sorted(k for k in by if re.fullmatch(re.escape(key).replace(re.escape('<UDIM>'),r'\d{4}').replace('<UDIM>',r'\d{4}'),k))
                cand=[k for k in nn if k in by]
                if cand:
                    if ud:   # several picture tiles: one part of the mesh per tile
                        ti=(1001+np.floor(t[:,0].reshape(-1,3).mean(1)).astype(int)+10*np.floor(t[:,1].reshape(-1,3).mean(1)).astype(int))
                        miss=np.repeat(~np.isin(ti,[int(re.findall(r'(\d{4})',k)[-1]) for k in cand]),3)
                        if miss.any():   # tile without a picture: use the first one
                            G.append((nm+'x',P[I[cor[miss]]],t[miss]-np.floor(t[miss].reshape(-1,3,2).mean(1)).repeat(3,0),by[cand[0]],[1,1,1]))
                        for k in cand:
                            w=int(re.findall(r'(\d{4})',k)[-1]);s=np.repeat(ti==w,3)
                            if s.any():G.append((nm+str(w),P[I[cor[s]]],t[s]-np.floor(t[s].reshape(-1,3,2).mean(1)).repeat(3,0),by[k],[1,1,1]))
                        continue
                    img=by[cand[0]]
            if img and re.search('tile|_a1_|brushed|steel_|painted',os.path.basename(img).lower()) and not re.search('decal|sign',img.lower()):   # a repeating surface: its mean colour is enough
                if img not in MEAN:MEAN[img]=((np.asarray(Image.open(dl(img)).convert('RGB').resize((64,64)))/255.)**2.2).mean((0,1)).tolist()
                col=MEAN[img];img=None;tint=tint if tint and min(tint)<.98 else None
            c=[a*b for a,b in zip(col or ([1,1,1] if img else [.55,.55,.55]),tint or [1,1,1])] if not img else (tint or [1,1,1])
            G.append((nm,P[I[cor]],t if img else None,img,c))
    lo=np.min([g[1].min(0) for g in G],0);hi=np.max([g[1].max(0) for g in G],0);k0=o.get('scale',1);mid=(lo+hi)/2;mid[1]=lo[1] if o.get('floor',1) else mid[1]
    if 'at' in o:mid=np.array(o['at'],float)   # hall pieces: middle of the 10 x 10 m floor, floor at 0
    sc=trimesh.Scene();cache={}
    J={}
    for nm,P,t,img,c in G:J.setdefault((nm,img,tuple(c)),[]).append((P,t))
    for (nm,img,c),L in J.items():
        P=(np.concatenate([x[0] for x in L])-mid)*k0;t=np.concatenate([x[1] for x in L]) if img else None
        if o.get('quad') and len(P)>900:   # strong reduction for engraved or very fine parts
            import fast_simplification as fs1
            pt,iv=np.unique(np.round(P,5),axis=0,return_inverse=True);f0=iv.reshape(-1,3);f0=f0[(f0[:,0]!=f0[:,1])&(f0[:,1]!=f0[:,2])&(f0[:,0]!=f0[:,2])];cc=trimesh.graph.connected_component_labels(f0[:,[0,1,1,2]].reshape(-1,2),node_count=len(pt))[f0[:,0]];tr3=pt[f0];mn=np.full((cc.max()+1,3),9e9);mx=-mn;np.minimum.at(mn,cc,tr3.min(1));np.maximum.at(mx,cc,tr3.max(1));f0=f0[np.linalg.norm(mx-mn,axis=1)[cc]>o.get('small',.012)*np.linalg.norm(hi-lo)*k0]
            if not len(f0):continue
            tg=max(60 if LITE else 200,int(want*len(P)/3/nt*1.3));pt=pt.astype(np.float32);f0=f0.astype(np.int32)
            if len(f0)>tg:pt,f0=fs1.simplify(pt,f0,target_count=tg,agg=o.get('agg',5))
            for cell in (.004,.006,.009,.013,.02,.03) if LITE and len(f0)>tg*1.7 else ():   # still too many (loose tiny pieces): snap the points to a grid
                pc,ic=np.unique(np.round(pt/(cell*np.linalg.norm(hi-lo)*k0)),axis=0,return_inverse=True);ic=ic.reshape(-1);fc2=ic[f0];fc2=fc2[(fc2[:,0]!=fc2[:,1])&(fc2[:,1]!=fc2[:,2])&(fc2[:,0]!=fc2[:,2])]
                _,u=np.unique(np.sort(fc2,axis=1),axis=0,return_index=True);fc2=fc2[u]
                if len(fc2)<=tg*1.7 or cell==.03:
                    n=np.bincount(ic,minlength=len(pc)).astype(float);pt=np.c_[[np.bincount(ic,pt[:,k],minlength=len(pc))/n for k in range(3)]].T.astype(np.float32);f0=fc2;break
            if not len(f0):continue
            if img:   # picture positions from the nearest triangle of the full mesh
                from scipy.spatial import cKDTree
                S=P.reshape(-1,3,3);N=pt[f0.reshape(-1)].astype(float).reshape(-1,3,3);_,k=cKDTree(S.mean(1)).query(N.mean(1));Q=S[k];U=t.reshape(-1,3,2)[k];e1=Q[:,1]-Q[:,0];e2=Q[:,2]-Q[:,0];d11=(e1*e1).sum(1);d12=(e1*e2).sum(1);d22=(e2*e2).sum(1);de=np.maximum(d11*d22-d12*d12,1e-18);w=N-Q[:,:1];b1=(w*e1[:,None]).sum(2);b2=(w*e2[:,None]).sum(2);u=np.clip((d22[:,None]*b1-d12[:,None]*b2)/de[:,None],-1,2);v=np.clip((d11[:,None]*b2-d12[:,None]*b1)/de[:,None],-1,2);t=(U[:,:1]+u[...,None]*(U[:,1:2]-U[:,:1])+v[...,None]*(U[:,2:]-U[:,:1])).reshape(-1,2)
            P=pt[f0.reshape(-1)].astype(float)
        w=np.round(P,5);_,inv=np.unique(w,axis=0,return_inverse=True);inv=inv.reshape(-1);tri=P.reshape(-1,3,3);nf=len(tri);fn=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);a=np.linalg.norm(fn,axis=1);ok=a>1e-14;cc=trimesh.graph.connected_component_labels(np.c_[np.r_[np.arange(nf),np.arange(nf)],np.r_[inv.reshape(-1,3)[:,0]+nf,inv.reshape(-1,3)[:,1]+nf]].astype(int) if 0 else np.r_[inv.reshape(-1,3)[:,[0,1]],inv.reshape(-1,3)[:,[1,2]]],node_count=inv.max()+1)[inv.reshape(-1,3)[:,0]];mn=np.full((cc.max()+1,3),9e9);mx=-mn;np.minimum.at(mn,cc,tri.min(1));np.maximum.at(mx,cc,tri.max(1));ok&=np.linalg.norm(mx-mn,axis=1)[cc]>o.get('small',.012)*np.linalg.norm(hi-lo)*k0;f1=fn/np.maximum(a,1e-20)[:,None]
        # smooth normals with a crease at 38 degrees: average over the faces of a point that look the same way
        import scipy.sparse as sp
        nf=len(f1);cn=np.zeros_like(P);A=sp.csr_matrix((np.ones(len(inv)),(inv,np.repeat(np.arange(nf),3))),shape=(inv.max()+1,nf));ptr,ind=A.indptr,A.indices;fc=np.repeat(np.arange(nf),3)
        deg=np.diff(ptr)[inv];ci=np.repeat(np.arange(len(inv)),deg);st0=ptr[inv];o2=np.arange(deg.sum())-np.repeat(np.r_[0,np.cumsum(deg)[:-1]],deg);nb=ind[np.repeat(st0,deg)+o2];s=(f1[fc[ci]]*f1[nb]).sum(1)>.788;np.add.at(cn,ci[s],fn[nb[s]]);cn/=np.maximum(np.linalg.norm(cn,axis=1),1e-20)[:,None]
        good=np.repeat(ok,3);P,cn=P[good],cn[good];t=t[good] if img else None
        if not len(P):continue
        K,first,inv=np.unique(np.c_[np.round(P,5),np.round(cn,1),np.round(t,4) if img else np.zeros((len(P),0))],axis=0,return_index=True,return_inverse=True)
        met='metal' in nm.lower() and 'paint' not in nm.lower();tr='trans' in nm.lower() or 'glass' in nm.lower().split('_a0')[0] and 'fiberglass' not in nm.lower();pic=None
        if img:
            if img not in cache:
                cache[img]=Image.open(dl(img)).convert('RGB').resize((o.get('tex',512),)*2,Image.LANCZOS)
                for x0,y0,x1,y1 in o.get('blank',[]):   # brand names are painted over
                    w=o.get('tex',512);im=cache[img];im.paste(im.getpixel((int(x0*w)+1,int(y0*w)+1)),[int(q*w) for q in(x0,y0,x1,y1)])
            pic=cache[img]
        mt=trimesh.visual.material.PBRMaterial(name=('see-through ' if tr else '')+re.sub(r'^m_(opaque|trans)_*|_[a-z]?\d+$','',nm).strip('_')+(' '+os.path.basename(img)[:12] if img else ''),baseColorTexture=pic,baseColorFactor=[int(round(255*min(1,max(0,x)))) for x in c]+[70 if tr else 255],roughnessFactor=.38 if met else .55,metallicFactor=.75 if met else 0.0,alphaMode='BLEND' if tr else 'OPAQUE',doubleSided=bool(o.get('two')))
        me=trimesh.Trimesh(P[first],inv.reshape(-1,3),vertex_normals=cn[first],process=False);me.visual=trimesh.visual.TextureVisuals(uv=t[first] if img else np.zeros((len(first),2)),material=mt);sc.add_geometry(me)
    os.makedirs('out2',exist_ok=True);raw=f'out2/{id}_raw.glb';sc.export(raw,include_normals=True);dst=f'{ROOT_OUT}/{id}.glb';os.makedirs(ROOT_OUT,exist_ok=True)
    r=subprocess.run([GT,'optimize',raw,dst,'--simplify','false' if o.get('quad') and not o.get('more') else 'true','--simplify-ratio',str(o.get('more') or min(1,want/nt)),'--simplify-error',str(o.get('err',.01)),'--compress','quantize','--texture-compress','webp','--texture-size',str(o.get('tex',512)),'--palette','false','--instance','false'],capture_output=True,text=True)
    if r.returncode:print(r.stderr[-300:],r.stdout[-300:])
    b=open(dst,'rb').read();n=int.from_bytes(b[12:16],'little');j=json.loads(b[20:20+n]);t2=sum(j['accessors'][p['indices']]['count']//3 for m in j['meshes'] for p in m['primitives']);print(id,'size m',[round(float(x),3) for x in (hi-lo)*k0],'tris',nt,'->',t2,'KB',len(b)//1024,'materials',len(j['materials']),flush=True)
    return dict(size=[round(float(x),3) for x in (hi-lo)*k0],source=d,tris=t2,kb=len(b)//1024)
if __name__=='__main__':
    f=ROOT_OUT+'/index.json';X=json.load(open(f)) if os.path.exists(f) else {}
    for id in sys.argv[1:] or ITEMS:
        try:X[id]=convert(id)
        except Exception as e:print('FAILED',id,repr(e)[:300],flush=True)
        json.dump({k:X[k] for k in sorted(X)},open(f,'w'),indent=0)
