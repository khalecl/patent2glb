import sys,json,base64,numpy as np
from pxr import Usd,UsdGeom,UsdSkel,UsdShade,UsdUtils,Gf
F=sys.argv[1];s=Usd.Stage.Open(F);print('times',s.GetStartTimeCode(),s.GetEndTimeCode(),'fps',s.GetTimeCodesPerSecond())
from pxr import UsdValidation as UV
try:
    v=UV.ValidationContext(UV.ValidationRegistry().GetOrLoadAllValidators());e=v.Validate(s);from collections import Counter;print('checks:',Counter(x.GetName()+' | '+x.GetMessage()[:110] for x in e).most_common(12))
except Exception as x:print('validation',x)
cache=UsdSkel.Cache();out=[]
roots=[p for p in s.Traverse() if p.IsA(UsdSkel.Root)];print('skel roots',[str(p.GetPath()) for p in roots])
for r in roots:cache.Populate(UsdSkel.Root(r),Usd.PrimDefaultPredicate)
def tex(p):
    m=UsdShade.MaterialBindingAPI(p).ComputeBoundMaterial()[0]
    if not m:return None,None,1
    for ch in m.GetPrim().GetChildren():
        sh=UsdShade.Shader(ch)
        if ch.GetName()=='PreviewSurface':
            i=sh.GetInput('diffuseColor');op=sh.GetInput('opacity');o=op.Get() if op and op.Get() is not None else 1
            if i.HasConnectedSource():
                t=UsdShade.Shader(i.GetConnectedSource()[0].GetPrim());a=t.GetInput('file').Get();sc=t.GetInput('scale');return a.path,(list(sc.Get()) if sc else [1,1,1,1]),('tex' if op and op.HasConnectedSource() else o)
            return None,list(i.Get()),o
    return None,None,1
import zipfile
z=zipfile.ZipFile(F);frames=[float(x) for x in sys.argv[2].split(',')];meshes=[]
for p in s.Traverse():
    if not p.IsA(UsdGeom.Mesh):continue
    g=UsdGeom.Mesh(p);pv=UsdGeom.PrimvarsAPI(p).GetPrimvar('st');sk=cache.GetSkinningQuery(p) if roots else None;isk=bool(sk) and p.HasAPI(UsdSkel.BindingAPI);fr=[]
    for t in frames:
        tc=Usd.TimeCode(t*s.GetTimeCodesPerSecond());P=np.array(g.GetPointsAttr().Get(tc),'f8')
        if isk:
            sq=cache.GetSkelQuery(UsdSkel.Skeleton(s.GetPrimAtPath(UsdSkel.BindingAPI(p).GetSkeletonRel().GetTargets()[0])));X=sq.ComputeSkinningTransforms(tc);V=g.GetPointsAttr().Get();sk.ComputeSkinnedPoints(X,V,tc);P=np.array(V,'f8');M=np.array(UsdGeom.Xformable(sq.GetPrim()).ComputeLocalToWorldTransform(tc))
        else:M=np.array(UsdGeom.Xformable(p).ComputeLocalToWorldTransform(tc))
        W=np.c_[P,np.ones(len(P))]@M;fr.append(base64.b64encode(W[:,:3].astype('<f4').tobytes()).decode())
    f,col,op=tex(p);f=f or tex(p.GetParent())[0];
    if col is None:_,col,op=tex(p.GetParent())
    I=np.array(g.GetFaceVertexIndicesAttr().Get(),'<u4');meshes.append(dict(n=p.GetPath().pathString[-40:],f=fr,i=base64.b64encode(I.tobytes()).decode(),uv=base64.b64encode(np.array(pv.Get(),'<f4').tobytes()).decode() if pv and pv.HasValue() else None,tex=f,col=[float(x) for x in (col or [.6,.6,.6])],op=op if op=='tex' else float(op or 1)))
T={n:'data:image/png;base64,'+base64.b64encode(z.read(n)).decode() for n in z.namelist() if n.startswith('textures')}
json.dump(dict(m=meshes,t=T),open('/tmp/u.json','w'));print(len(meshes),'meshes')
