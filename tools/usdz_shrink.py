"""Shrink a three.js USDZ: geometry files .usda -> binary .usdc; model.usda stays text (the phone page edits its ARsize scale)."""
import sys, os, zipfile, tempfile, shutil, re
from pxr import Sdf, UsdUtils
def shrink(src, dst):
    tmp = tempfile.mkdtemp()
    try:
        z = zipfile.ZipFile(src); z.extractall(tmp); names = z.namelist(); z.close()
        root = os.path.join(tmp, names[0]); assert names[0].endswith('.usda')
        for n in names[1:]:
            if n.endswith('.usda'):
                p = os.path.join(tmp, n); lay = Sdf.Layer.FindOrOpen(p); lay.Export(p[:-5] + '.usdc'); os.remove(p)
        txt = open(root, encoding='utf8').read()
        txt = re.sub(r'@\./?(geometries/[^@]+)\.usda@', r'@./\1.usdc@', txt)
        # animation numbers come with ~17 decimals: 5 are plenty (0.01 mm on a 60 cm model). 8+ decimals only, so the 1.0000001 size value stays
        txt = re.sub(r'(-?\d+\.\d{5})\d{3,}(?:e-?\d+)?', lambda m: m.group(1) if 'e' not in m.group(0) else m.group(0), txt)
        open(root, 'w', encoding='utf8').write(txt)
        out = dst + '.tmp.usdz'
        if not UsdUtils.CreateNewUsdzPackage(Sdf.AssetPath(root), out): raise SystemExit('package failed ' + src)
        os.replace(out, dst)
    finally: shutil.rmtree(tmp, ignore_errors=True)
if __name__ == '__main__':
    for f in sys.argv[1:]: a = os.path.getsize(f); shrink(f, f); print(f, round(a/1e6, 1), '->', round(os.path.getsize(f)/1e6, 1), 'MB')
