"""iPhone AR files: turn the exporter's usdz (one usda + hundreds of small geometry files) into
model.usda (a few lines, the model as a sub-layer so materials at /Materials come along) + model.usdc (the whole model, flattened, binary). Many iPhones fail to open a usdz
with hundreds of referenced files; one binary file opens on far more of them and is smaller.
The small usda keeps the ARsize scale as text (1.0000001) so the phone page can still rewrite it to 30 cm / real size.
Use: python3 tools/usdz_pack.py in.usdz out.usdz
"""
import os, re, sys, tempfile, zipfile
from pxr import Usd, UsdGeom, UsdUtils, Sdf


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


def check(usdz):
    """every picture (labels, board) must be inside the file: a missing one shows as a grey plate on the iPhone"""
    s = Usd.Stage.Open(usdz); names = set(zipfile.ZipFile(usdz).namelist()); n = 0
    for p in s.TraverseAll():
        for a in p.GetAttributes():
            v = a.Get()
            if isinstance(v, Sdf.AssetPath) and v.path:
                n += 1
                if os.path.normpath(v.path) not in names: raise SystemExit(f'{usdz}: picture not in the file: {v.path}')
    if not n: raise SystemExit(f'{usdz}: no pictures at all (labels would be grey)')
    return n


def pack(src, dst):
    s = Usd.Stage.Open(src); ap = ar_path(s)
    tmp = tempfile.mkdtemp(); usdc = os.path.join(tmp, 'model.usdc'); usda = os.path.join(tmp, 'model.usda')
    lay = s.Flatten(); pics = {}
    def local(path):   # flatten writes "<in.usdz>[0/Texture_5.png]": carry the picture along and point at the copy beside model.usdc
        if not path: return path
        n = re.sub(r'^.*\[(.*)\]$', r'\1', path); n = n[2:] if n.startswith('./') else n; pics[n] = os.path.basename(n); return './' + pics[n]
    UsdUtils.ModifyAssetPaths(lay, local); lay.Export(usdc)
    with zipfile.ZipFile(src) as z:
        for n, b in pics.items(): open(os.path.join(tmp, b), 'wb').write(z.read(n))   # fails loudly if a picture is missing
    names = [str(x) for x in ap.GetPrefixes()]   # /Root, /Root/Scenes, ...
    root = names[0].strip('/'); chain = [Sdf.Path(n).name for n in names[1:]]
    body = '\t' * len(chain) + 'matrix4d xformOp:transform = ( (1.0000001, 0, 0, 0), (0, 1.0000001, 0, 0), (0, 0, 1.0000001, 0), (0, 0, 0, 1) )\n'
    for d in range(len(chain) - 1, -1, -1):
        ind = '\t' * (d + 1); body = f'{ind}over "{chain[d]}"\n{ind}{{\n{body}{ind}}}\n'
    open(usda, 'w').write(f'#usda 1.0\n(\n\tdefaultPrim = "{root}"\n\tmetersPerUnit = 1\n\tupAxis = "Y"\n\tsubLayers = [@./model.usdc@]\n)\n\n'
                          f'over "{root}"\n{{\n{body}}}\n')
    if os.path.exists(dst): os.remove(dst)
    w = Sdf.ZipFileWriter.CreateNew(dst); w.AddFile(usda, 'model.usda'); w.AddFile(usdc, 'model.usdc')
    for b in pics.values(): w.AddFile(os.path.join(tmp, b), b)
    w.Save()
    check(dst)


if __name__ == '__main__':
    pack(sys.argv[1], sys.argv[2])
