"""iPhone AR files: turn the exporter's usdz (one usda + hundreds of small geometry files) into
model.usda (a few lines, the model as a sub-layer so materials at /Materials come along) + model.usdc (the whole model, flattened, binary). Many iPhones fail to open a usdz
with hundreds of referenced files; one binary file opens on far more of them and is smaller.
The small usda keeps the ARsize scale as text (1.0000001) so the phone page can still rewrite it to 30 cm / real size.
Use: python3 tools/usdz_pack.py in.usdz out.usdz
"""
import os, sys, tempfile
from pxr import Usd, UsdGeom, Sdf


def ar_path(stage):
    for p in stage.Traverse():
        if p.GetName() == 'ARsize': return p.GetPath()
    raise SystemExit('no ARsize node')


def real_factor(usdz):
    """scale from the 60 cm file to real size: 1 / the model's own scale just under the ARsize node"""
    s = Usd.Stage.Open(usdz); a = s.GetPrimAtPath(ar_path(s))
    for c in Usd.PrimRange(a):
        if c == a: continue
        m = UsdGeom.Xformable(c).GetLocalTransformation() if c.IsA(UsdGeom.Xformable) else None
        if m is not None and abs(m[0][0] - 1) > 1e-5: return 1 / m[0][0]
    return 1.0


def pack(src, dst):
    s = Usd.Stage.Open(src); ap = ar_path(s)
    tmp = tempfile.mkdtemp(); usdc = os.path.join(tmp, 'model.usdc'); usda = os.path.join(tmp, 'model.usda')
    lay = s.Flatten(); lay.Export(usdc)
    names = [str(x) for x in ap.GetPrefixes()]   # /Root, /Root/Scenes, ...
    root = names[0].strip('/'); chain = [Sdf.Path(n).name for n in names[1:]]
    body = '\t' * len(chain) + 'matrix4d xformOp:transform = ( (1.0000001, 0, 0, 0), (0, 1.0000001, 0, 0), (0, 0, 1.0000001, 0), (0, 0, 0, 1) )\n'
    for d in range(len(chain) - 1, -1, -1):
        ind = '\t' * (d + 1); body = f'{ind}over "{chain[d]}"\n{ind}{{\n{body}{ind}}}\n'
    open(usda, 'w').write(f'#usda 1.0\n(\n\tdefaultPrim = "{root}"\n\tmetersPerUnit = 1\n\tupAxis = "Y"\n\tsubLayers = [@./model.usdc@]\n)\n\n'
                          f'over "{root}"\n{{\n{body}}}\n')
    if os.path.exists(dst): os.remove(dst)
    w = Sdf.ZipFileWriter.CreateNew(dst); w.AddFile(usda, 'model.usda'); w.AddFile(usdc, 'model.usdc'); w.Save()


if __name__ == '__main__':
    pack(sys.argv[1], sys.argv[2])
