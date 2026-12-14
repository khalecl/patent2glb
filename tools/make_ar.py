"""Make the short-link AR pages: ar/<id>/index.html + model.glb (Android, 3D view) + explode.usdz / run.usdz (iPhone),
and ar/index.html (all models with QR codes, for printing).
Run after tools/build.py:  python3 tools/make_ar.py [id ...]     (no ids = all in MODELS)
Uses Playwright + Chromium (swiftshader) to run the real page, so the files match what the tool itself exports.
A model is rebuilt only when its example JSON or src/model.js changed (ar/<id>/.hash).
Short link: https://khalecl.github.io/patent2glb/ar/<id>
"""
import asyncio, base64, hashlib, html, json, os, shutil, subprocess, sys
from playwright.async_api import async_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
PUBLIC = 'https://khalecl.github.io/patent2glb/'
MV = 'https://cdn.jsdelivr.net/npm/@google/model-viewer@4.4.0/dist/model-viewer.min.js'
SIZE, LABELS = 0.6, 'full'
GLTF = shutil.which('gltf-transform') or os.path.expanduser('~/.npm-global/bin/gltf-transform')   # npm i -g @gltf-transform/cli
# id -> example JSON (the steel-course set, plus pumps and motors)
MODELS = {'eafd': 'eaf-detailed.json', 'eaf': 'eaf-operating-cycle.json', 'dri': 'dri-plant.json', 'whr': 'eaf-heat-recovery.json',
          'lp': 'ladle-preheater.json', 'ca': 'compressed-air.json', 'site': 'plant-q-site.json', 'lfc': 'ladle-caster.json', 'sub': 'plant-substation.json',
          'eco': '../src/example.json'}
NM = os.path.join(ROOT, 'node_modules', 'three') + '/'
# three r186 (USDZ exporter) is loaded by the page from jsDelivr; offline, point THREE186 at a local copy of the npm package
N186 = os.environ.get('THREE186', '/home/claude/work/t186/node_modules/three') + '/'


SW_JS = r'''// Keeps the AR models on the phone: the first visit downloads a model, later visits open it from the phone (also offline).
const C = 'p2g-ar-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  const model = u.origin === location.origin && u.pathname.endsWith('/model.glb');
  const lib = u.hostname === 'cdn.jsdelivr.net';
  const page = u.origin === location.origin && !u.pathname.endsWith('.usdz') && !model;
  if (model || lib) {          // cache first: the file name carries a version (?v=...), so a rebuilt model is a new entry
    e.respondWith(caches.open(C).then(async (c) => {
      const hit = await c.match(e.request); if (hit) return hit;
      const net = await fetch(e.request);
      if (net.ok) {
        if (model) (await c.keys()).forEach((k) => { const ku = new URL(k.url); if (ku.pathname === u.pathname && ku.search !== u.search) c.delete(k); });
        c.put(e.request, net.clone());
      }
      return net;
    }));
  } else if (page) {           // network first so text updates arrive; the saved copy is used when there is no connection
    e.respondWith(fetch(e.request).then((net) => { if (net.ok) { const cp = net.clone(); caches.open(C).then((c) => c.put(e.request, cp)); } return net; })
      .catch(() => caches.match(e.request, { ignoreSearch: true })));
  }
});
'''


def page_html(id, meta, sizes, parts=(), ver=''):
    t = html.escape(meta.get('title', id)); note = html.escape(meta.get('exNote') or meta.get('notes') or '')
    src = html.escape(meta.get('source', ''))
    keyrows = ''.join(f'<li><i style="background:{html.escape(c)}"></i>{html.escape(x)}</li>' for c, x in (meta.get('key') or []))
    seen, rows = set(), []
    for q in parts:
        r = str(q.get('ref') or '').strip()
        if r and r not in seen and q.get('label'): seen.add(r); rows.append((r, q['label']))
    rows.sort(key=lambda r: (0, int(r[0])) if r[0].isdigit() else (1, r[0]))
    side = ''.join(f'<li><b>{html.escape(r)}</b> {html.escape(lab)}</li>' for r, lab in rows)
    mb = lambda n: f'{sizes[n] / 1048576:.0f} MB' if sizes[n] >= 1048576 else '<1 MB'
    return f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{t} — AR</title>
<script>self.ModelViewerElement=self.ModelViewerElement||{{}};self.ModelViewerElement.meshoptDecoderLocation="https://cdn.jsdelivr.net/npm/meshoptimizer@0.22.0/meshopt_decoder.js";</script>
<script type="module" src="{MV}"></script>
<style>
*{{box-sizing:border-box}}body{{margin:0;font:16px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#14181d;color:#e9edf1}}
header{{padding:14px 16px 6px}}h1{{font-size:19px;margin:0 0 4px}}.sub{{color:#a9b4bf;font-size:14px;margin:0}}
model-viewer{{width:100%;height:62vh;min-height:320px;background:#1d232a;--poster-color:#1d232a}}
.bar{{display:flex;gap:8px;flex-wrap:wrap;padding:10px 16px}}button,.btn{{font:inherit;border:1px solid #3a4652;background:#222a33;color:#e9edf1;border-radius:10px;padding:9px 14px;text-decoration:none}}
button.on{{background:#ff6a2a;border-color:#ff6a2a;color:#111}}#arBtn{{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);background:#ff6a2a;color:#111;border:0;font-weight:600;padding:12px 20px;border-radius:24px;box-shadow:0 2px 10px #0008}}
main{{padding:0 16px 24px}}p{{margin:8px 0}}.small{{font-size:13px;color:#a9b4bf}}ul.key{{list-style:none;padding:0;margin:8px 0}}ul.key li{{display:flex;gap:8px;align-items:flex-start;margin:4px 0;font-size:14px}}
ul.key i{{flex:0 0 14px;height:14px;border-radius:50%;margin-top:3px}}#msg{{color:#ffb38a}}details{{margin-top:10px}}
.wrap{{position:relative}}#side{{position:absolute;top:8px;right:8px;bottom:84px;width:min(46%,300px);overflow:auto;background:#14181dd9;border:1px solid #3a4652;border-radius:10px;padding:8px 10px;font-size:13px;line-height:1.35}}#side ol{{list-style:none;margin:0;padding:0}}#side li{{margin:3px 0}}#side b{{display:inline-block;min-width:22px;color:#ffb000}}.lab{{display:flex;gap:6px;align-items:center;flex-wrap:wrap}}.lab span{{color:#a9b4bf;font-size:14px}}button.sm{{padding:6px 10px;font-size:14px}}#load{{position:absolute;left:0;right:0;top:45%;text-align:center;color:#a9b4bf;font-size:15px;pointer-events:none}}
</style></head><body>
<header><h1>{t}</h1><p class="sub">Turn it with one finger, zoom with two (zoom in to look inside). <b>X-ray</b> makes the outer shells see-through.<span id="arHint" hidden> Tap <b>View in your space</b> to put it on a table.</span></p></header>
<div class="wrap"><model-viewer id="mv" src="model.glb?v={ver}" ios-src="explode.usdz" ar ar-modes="webxr scene-viewer quick-look" ar-scale="auto" camera-controls touch-action="pan-y"
  autoplay animation-name="Exploded view" shadow-intensity="1" exposure="1.05" min-camera-orbit="auto auto 0.02m" max-camera-orbit="auto auto 4m" interaction-prompt="auto" alt="{t}">
  <button slot="ar-button" id="arBtn">View in your space (AR)</button>
</model-viewer><div id="load">Loading the model ({mb('glb')})…</div><div id="side" hidden><ol>{side}</ol></div></div>
<div class="bar"><button id="bExp" class="on" type="button">Exploded view</button><button id="bRun" type="button">Running</button><button id="bPause" type="button">Pause</button><button id="bXray" type="button">X-ray</button></div>
<div class="bar lab"><span>Labels:</span><button class="sm" id="lOn" type="button">On the parts</button><button class="sm" id="lSide" type="button">List at the side</button><button class="sm on" id="lOff" type="button">Off</button></div>
<main>
<p id="msg" role="status"></p><p class="small" id="saved"></p>
<p>{note}</p>
<ul class="key">{keyrows}</ul>
<p class="small">The label switch works on this screen and in Android AR. iPhone: AR opens in Apple's viewer with the labels on the parts, and plays the animation chosen above (exploded view {mb('explode')}, running {mb('run')} to download). Android: AR needs Chrome and Google Play Services for AR (ARCore); file {mb('glb')}. The model is about {int(SIZE * 100)} cm long on the table; pinch to resize.</p>
<details><summary class="small">Sources</summary><p class="small">{src}</p></details>
<p class="small">Short link: <a href="{PUBLIC}ar/{id}" style="color:#9ccfff">{PUBLIC.replace('https://', '')}ar/{id}</a></p>
</main>
<script>
const mv=document.getElementById('mv'),bE=document.getElementById('bExp'),bR=document.getElementById('bRun'),bP=document.getElementById('bPause'),msg=document.getElementById('msg');
function pick(run){{mv.animationName=run?'Running':'Exploded view';mv.iosSrc=run?'run.usdz':'explode.usdz';bE.classList.toggle('on',!run);bR.classList.toggle('on',run);mv.play();bP.textContent='Pause';}}
bE.onclick=()=>pick(false);bR.onclick=()=>pick(true);
bP.onclick=()=>{{if(mv.paused){{mv.play();bP.textContent='Pause';}}else{{mv.pause();bP.textContent='Play';}}}};
mv.addEventListener('ar-status',(e)=>{{if(e.detail.status==='failed')msg.textContent='AR could not start on this phone. You can still turn and zoom the model here.';}});
mv.addEventListener('error',()=>{{document.getElementById('load').textContent='The model could not be loaded. Check the connection and reload the page.';}});
if('serviceWorker' in navigator)navigator.serviceWorker.register('../sw.js').catch(()=>{{}});
async function savedNote(){{try{{const c=await caches.open('p2g-ar-v1');const hit=await c.match(new URL('model.glb?v={ver}',location.href).href);
  document.getElementById('saved').textContent=hit?'Saved on this phone: next time it opens straight away, even without internet.':'';}}catch(e){{}}}}
let labMats=[],orig=new Map(),xrMats=[],xrOrig=new Map(),xr=false;
mv.addEventListener('load',()=>{{document.getElementById('load').remove();setTimeout(savedNote,1500);if(mv.canActivateAR)document.getElementById('arHint').hidden=false;
  labMats=mv.model.materials.filter(m=>m.name==='labels'||m.name==='label leader'||/^label /.test(m.name));
  labMats.forEach(m=>orig.set(m,m.pbrMetallicRoughness.baseColorFactor.slice()));labels(cur);
  xrMats=mv.model.materials.filter(m=>/ ~xr$/.test(m.name));xrMats.forEach(m=>xrOrig.set(m,[m.getAlphaMode(),m.pbrMetallicRoughness.baseColorFactor.slice()]));
  document.getElementById('bXray').hidden=!xrMats.length;}});
document.getElementById('bXray').onclick=()=>{{xr=!xr;document.getElementById('bXray').classList.toggle('on',xr);
  xrMats.forEach(m=>{{const [mode,c]=xrOrig.get(m);if(xr){{m.setAlphaMode('BLEND');m.pbrMetallicRoughness.setBaseColorFactor([c[0],c[1],c[2],Math.min(c[3],0.2)]);}}else{{m.setAlphaMode(mode);m.pbrMetallicRoughness.setBaseColorFactor(c);}}}});}};
const lOn=document.getElementById('lOn'),lSide=document.getElementById('lSide'),lOff=document.getElementById('lOff'),side=document.getElementById('side');
let cur='off';function labels(mode){{cur=mode;const show=mode==='on';labMats.forEach(m=>{{const c=orig.get(m);m.setAlphaMode('MASK');m.setAlphaCutoff(0.5);m.pbrMetallicRoughness.setBaseColorFactor([c[0],c[1],c[2],show?1:0]);}});
  side.hidden=mode!=='side';[[lOn,'on'],[lSide,'side'],[lOff,'off']].forEach(([b,k])=>b.classList.toggle('on',k===mode));}}
lOn.onclick=()=>labels('on');lSide.onclick=()=>labels('side');lOff.onclick=()=>labels('off');
</script></body></html>'''


def index_html(entries, vers=None):
    vers = vers or {}
    cards = ''.join(f'''<div class="card"><div class="qr" data-u="{PUBLIC}ar/{id}"></div><div><h2>{html.escape(t)}</h2>
<p><a href="{id}/">{PUBLIC.replace('https://', '')}ar/{id}</a></p></div></div>''' for id, t in entries)
    return f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Patent2GLB — models in AR (iPhone and Android)</title>
<script src="https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js"></script>
<style>body{{margin:0;font:16px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1d232a;background:#fff}}main{{max-width:900px;margin:auto;padding:20px}}
h1{{font-size:22px}}.grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(400px,1fr));gap:14px}}.card{{display:flex;gap:14px;align-items:center;border:1px solid #d5dbe1;border-radius:12px;padding:12px;break-inside:avoid}}
.qr{{flex:0 0 120px;width:120px;height:120px}}.qr svg{{width:100%;height:100%}}h2{{font-size:16px;margin:0 0 6px}}a{{color:#0b62c4}}@media print{{.np{{display:none}}}}</style></head><body><main>
<h1>Models in AR — scan with an iPhone or Android camera</h1>
<p class="np">All models by day and module: <a href="../course/">khalecl.github.io/patent2glb/course</a></p>
<p class="np"><button id="saveAll" type="button" style="font:inherit;padding:10px 16px;border-radius:10px;border:0;background:#ff6a2a;color:#111;font-weight:600">Save all models on this phone</button> <span id="saveMsg"></span></p>
<p class="np">Each code opens a page where the model can be turned and zoomed, then placed on a table with <b>View in your space</b>. Print this page to hand the codes out.</p>
<div class="grid">{cards}</div></main>
<script>var V={json.dumps(vers)};if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
document.getElementById('saveAll').onclick=async function(){{var m=document.getElementById('saveMsg'),ids=Object.keys(V),n=0;
  try{{await navigator.serviceWorker.ready;var c=await caches.open('p2g-ar-v1');
  for(var i=0;i<ids.length;i++){{m.textContent='Saving '+(i+1)+' of '+ids.length+'…';var u=new URL(ids[i]+'/model.glb?v='+V[ids[i]],location.href).href;
    if(!(await c.match(u))){{var r=await fetch(u);if(r.ok)await c.put(u,r);}} await fetch(ids[i]+'/');n++;}}
  m.textContent='All '+n+' models are saved on this phone.';}}catch(e){{m.textContent='Could not save: '+e.message;}}}};
document.querySelectorAll('.qr').forEach(function(b){{var q=qrcode(0,'M');q.addData(b.dataset.u);q.make();b.innerHTML=q.createSvgTag({{cellSize:4,margin:1,scalable:true}});}});</script>
</body></html>'''


async def main(ids):
    mj = open(os.path.join(ROOT, 'src', 'model.js'), 'rb').read()
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'])
        for id in ids:
            fn = MODELS[id]; raw = open(os.path.join(ROOT, 'examples', fn), 'rb').read(); meta = json.loads(raw)['meta']
            d = os.path.join(ROOT, 'ar', id); os.makedirs(d, exist_ok=True)
            h = hashlib.sha256(raw + mj + f'{SIZE}{LABELS}'.encode()).hexdigest()[:16]; hp = os.path.join(d, '.hash')
            if not (os.path.exists(hp) and open(hp).read() == h and all(os.path.exists(os.path.join(d, f)) for f in ('model.glb', 'explode.usdz', 'run.usdz'))):
                pg = await b.new_page(viewport={'width': 1200, 'height': 800}); errs = []
                pg.on('pageerror', lambda e: errs.append(str(e)))
                async def route(r):
                    u = r.request.url
                    for tag, base in (('three@0.147.0/', NM), ('three@0.186.1/', N186)):
                        if tag in u:
                            f = base + u.split(tag)[1]
                            if os.path.exists(f): return await r.fulfill(path=f, content_type='application/javascript')
                    if u.startswith('file:'): return await r.continue_()
                    return await r.fulfill(status=200, body='', content_type='application/javascript')   # other CDN files are not needed to export
                await pg.route('**/*', route)
                await pg.goto('file://' + ROOT + '/index.html#ex=' + id); await pg.wait_for_function('window.P2G_AR && document.querySelector("#mStats").textContent.includes("parts")', timeout=120000)
                await pg.wait_for_timeout(1500)
                for name, js in (('model.glb', f'P2G_AR.makeARGLB({SIZE},"{LABELS}")'), ('explode.usdz', f'P2G_AR.makeUSDZ("explode",{SIZE},"{LABELS}")'), ('run.usdz', f'P2G_AR.makeUSDZ("run",{SIZE},"{LABELS}")')):
                    b64 = await pg.evaluate(f'(async()=>{{const bl=await {js};const u=new Uint8Array(await bl.arrayBuffer());let s="";for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s);}})()')
                    open(os.path.join(d, name), 'wb').write(base64.b64decode(b64))
                await pg.close()
                if errs: raise SystemExit(f'{id}: page errors {errs}')
                # phone-friendly file: meshopt compression, lossless keyframe dedup; materials kept (the page switches labels by material name)
                g = os.path.join(d, 'model.glb'); tmp = g + '.tmp.glb'
                subprocess.run([GLTF, 'optimize', g, tmp, '--compress', 'meshopt', '--texture-compress', 'false', '--simplify', 'false', '--palette', 'false',
                                '--join', 'false', '--flatten', 'false', '--instance', 'false'], check=True, capture_output=True)
                os.replace(tmp, g)
                open(hp, 'w').write(h)
            sizes = {'glb': os.path.getsize(os.path.join(d, 'model.glb')), 'explode': os.path.getsize(os.path.join(d, 'explode.usdz')), 'run': os.path.getsize(os.path.join(d, 'run.usdz'))}
            open(os.path.join(d, 'index.html'), 'w').write(page_html(id, meta, sizes, json.loads(raw).get('parts', []), h))
            print(id, {k: f'{v / 1048576:.1f} MB' for k, v in sizes.items()})
        await b.close()
    done = [i for i in MODELS if os.path.exists(os.path.join(ROOT, 'ar', i, 'model.glb'))]
    open(os.path.join(ROOT, 'ar', 'index.html'), 'w').write(index_html([(i, json.load(open(os.path.join(ROOT, 'examples', MODELS[i])))['meta'].get('title', i)) for i in done],
                                                                     {i: open(os.path.join(ROOT, 'ar', i, '.hash')).read().strip() for i in done}))
    open(os.path.join(ROOT, 'ar', 'sw.js'), 'w').write(SW_JS)


if __name__ == '__main__':
    asyncio.run(main(sys.argv[1:] or list(MODELS)))
