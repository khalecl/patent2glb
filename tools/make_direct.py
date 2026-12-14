"""Direct model pages for QR codes: m/<id>/ opens straight on the model, full screen, already running.
No title, no text: turn and zoom with the fingers, one button for AR, one small switch Running / Exploded.
Uses the AR files built by make_ar.py (ar/<id>/model.glb, run.usdz, explode.usdz).
Run: python3 tools/make_direct.py [id ...]   (no ids = every model that has AR files)"""
import os, sys, json, html

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = """<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title}</title>
<script type="module" src="https://cdn.jsdelivr.net/npm/@google/model-viewer@4.4.0/dist/model-viewer.min.js"></script>
<style>
html,body{{margin:0;height:100%;background:#1d232a;overflow:hidden;font:15px system-ui,-apple-system,Segoe UI,Roboto,sans-serif}}
model-viewer{{position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;background:#1d232a;--poster-color:#1d232a}}
#ar{{position:absolute;right:14px;bottom:calc(16px + env(safe-area-inset-bottom));background:#ff6a2a;color:#111;border:0;border-radius:24px;font-weight:700;padding:12px 18px;font-size:15px}}
#sw{{position:fixed;left:14px;bottom:calc(16px + env(safe-area-inset-bottom));display:flex;border:1px solid #3a4652;border-radius:24px;overflow:hidden;z-index:2}}
#sw button{{font:inherit;border:0;background:#222a33cc;color:#e9edf1;padding:11px 14px}}#sw button.on{{background:#e9edf1;color:#111}}
#bar{{position:fixed;left:0;top:0;height:3px;background:#ff6a2a;width:0;transition:width .2s;z-index:3}}
</style></head><body>
<div id="bar"></div>
<model-viewer id="mv" src="../../ar/{id}/model.glb" ios-src="../../ar/{id}/run.usdz" ar ar-modes="webxr scene-viewer quick-look" ar-scale="auto"
  camera-controls touch-action="none" autoplay animation-name="Running" shadow-intensity="1" exposure="1.05"
  min-camera-orbit="auto auto 0.02m" max-camera-orbit="auto auto 4m" interaction-prompt="none" alt="{title}">
  <button slot="ar-button" id="ar">AR</button>
</model-viewer>
<div id="sw"><button id="r" class="on" type="button">Running</button><button id="e" type="button">Exploded</button></div>
<script>
const mv=document.getElementById('mv'),r=document.getElementById('r'),e=document.getElementById('e'),bar=document.getElementById('bar');
function pick(run){{mv.animationName=run?'Running':'Exploded view';mv.iosSrc='../../ar/{id}/'+(run?'run':'explode')+'.usdz';r.classList.toggle('on',run);e.classList.toggle('on',!run);mv.play();}}
r.onclick=()=>pick(true);e.onclick=()=>pick(false);
mv.addEventListener('progress',ev=>{{const p=ev.detail.totalProgress;bar.style.width=(p*100)+'%';if(p>=1)setTimeout(()=>bar.style.opacity=0,300);}});
</script></body></html>
"""


def title_of(i):
    p = os.path.join(ROOT, 'ar', i, 'index.html')
    s = open(p, encoding='utf-8').read()
    t = s.split('<title>', 1)[1].split('</title>', 1)[0]
    return t[:-5] if t.endswith(' — AR') else t


ids = sys.argv[1:] or sorted(d for d in os.listdir(os.path.join(ROOT, 'ar')) if os.path.isfile(os.path.join(ROOT, 'ar', d, 'model.glb')))
for i in ids:
    out = os.path.join(ROOT, 'm', i)
    os.makedirs(out, exist_ok=True)
    open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(PAGE.format(id=i, title=html.escape(title_of(i), quote=True)))
    print('m/' + i + '/')
