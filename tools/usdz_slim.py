"""Smaller iPhone files without a visible change: points stored more than once are kept once, and picture positions go away where a surface has no picture.
Use: python3 tools/usdz_slim.py file.usdz ...   (make_ar.py calls slim() for every file it builds)"""
import os, sys, tempfile, zipfile
import numpy as np
from pxr import Usd, UsdGeom, UsdShade, Sdf, Vt


def slim(f):
    tmp = tempfile.mkdtemp(); z = zipfile.ZipFile(f); names = z.namelist(); z.extractall(tmp); z.close()
    p = os.path.join(tmp, 'model.usdc'); s = Usd.Stage.Open(p); tex = {}
    def has_pic(m):
        k = str(m.GetPath()) if m else ''
        if k not in tex: tex[k] = bool(m) and any(UsdShade.Shader(c) and UsdShade.Shader(c).GetInput('file') for c in Usd.PrimRange(m.GetPrim()))
        return tex[k]
    for q in s.TraverseAll():
        if not q.IsA(UsdGeom.Mesh): continue
        m = UsdGeom.Mesh(q); pa, na, ia = m.GetPointsAttr(), m.GetNormalsAttr(), m.GetFaceVertexIndicesAttr()
        if pa.GetNumTimeSamples() or m.GetNormalsInterpolation() != 'vertex': continue
        P, N, I = np.array(pa.Get(), np.float32), np.array(na.Get(), np.float32), np.array(ia.Get()); st = UsdGeom.PrimvarsAPI(q).GetPrimvar('st'); S = np.array(st.Get(), np.float32) if st and st.HasValue() else None
        if len(N) != len(P) or not len(P): continue
        others = [a for a in UsdGeom.PrimvarsAPI(q).GetPrimvars() if a.HasValue() and a.GetPrimvarName() != 'st']
        if any(a.GetInterpolation() in ('vertex', 'varying') for a in others): continue
        ms = [UsdShade.MaterialBindingAPI(q).ComputeBoundMaterial()[0]] + [UsdShade.MaterialBindingAPI(c).ComputeBoundMaterial()[0] for c in q.GetChildren()]
        if S is not None and not any(has_pic(x) for x in ms): q.RemoveProperty('primvars:st'); S = None
        if S is not None and len(S) != len(P): continue
        size = max(float(np.ptp(P, axis=0).max()), 1e-9); K = np.c_[np.round(P / size * 2e5), np.round(N * 500)] if S is None else np.c_[np.round(P / size * 2e5), np.round(N * 500), np.round(S * 8192)]
        _, first, inv = np.unique(K, axis=0, return_index=True, return_inverse=True)
        if len(first) >= len(P) * 0.98: continue
        order = np.argsort(first); rank = np.empty_like(order); rank[order] = np.arange(len(order)); first = first[order]
        pa.Set(Vt.Vec3fArray.FromNumpy(P[first])); na.Set(Vt.Vec3fArray.FromNumpy(N[first])); ia.Set(Vt.IntArray.FromNumpy(rank[inv.reshape(-1)][I].astype(np.int32)))
        if S is not None: st.Set(Vt.Vec2fArray.FromNumpy(S[first]))
    p2 = os.path.join(tmp, 'slim.usdc'); s.GetRootLayer().Export(p2)
    w = Sdf.ZipFileWriter.CreateNew(f + '.tmp')
    for n in names: w.AddFile(p2 if n == 'model.usdc' else os.path.join(tmp, n), n)
    w.Save(); os.replace(f + '.tmp', f)


if __name__ == '__main__':
    a = b = 0
    for f in sys.argv[1:]:
        x = os.path.getsize(f); slim(f); y = os.path.getsize(f); a += x; b += y; print(f, round(x / 1e6, 1), '->', round(y / 1e6, 1), flush=True)
    print('all', round(a / 1e6), '->', round(b / 1e6), 'MB')
