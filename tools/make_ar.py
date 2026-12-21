"""Make the short-link AR pages: ar/<id>/index.html + model.glb (Android and the 3D view) + model.usdz (iPhone, still model),
and ar/index.html (all models with QR codes, for printing).
Run after tools/build.py:  python3 tools/make_ar.py [id ...]     (no ids = all in MODELS)
Uses Playwright + Chromium (swiftshader) to run the real page, so the files match what the tool itself exports.
A model is rebuilt only when its example JSON or src/model.js changed (ar/<id>/.hash).
Short link: https://khalecl.github.io/patent2glb/ar/<id>
"""
import asyncio, base64, hashlib, html, json, os, shutil, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import usdz_shrink, usdz_pack   # noqa: E402
from playwright.async_api import async_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
PUBLIC = 'https://khalecl.github.io/patent2glb/'
MV = 'https://cdn.jsdelivr.net/npm/@google/model-viewer@4.1.0/dist/model-viewer.min.js'   # 4.2-4.4 throw on a scale change (needed for the AR size choice)
SIZE, LABELS = 0.6, 'phone4'
GLTF = shutil.which('gltf-transform') or os.path.expanduser('~/.npm-global/bin/gltf-transform')   # npm i -g @gltf-transform/cli
# id -> example JSON (the steel-course set, plus pumps and motors)
MODELS = {'eafd': 'eaf-detailed.json', 'eaf': 'eaf-operating-cycle.json', 'dri': 'dri-plant.json', 'whr': 'eaf-heat-recovery.json',
          'lp': 'ladle-preheater.json', 'ca': 'compressed-air.json', 'site': 'plant-q-site.json', 'lfc': 'ladle-caster.json', 'sub': 'plant-substation.json',
          'eco': '../src/example.json'}
NM = os.path.join(ROOT, 'node_modules', 'three') + '/'
# three r186 (USDZ exporter) is loaded by the page from jsDelivr; offline, point THREE186 at a local copy of the npm package
N186 = os.environ.get('THREE186', '/home/claude/work/t186/node_modules/three') + '/'


def course_entries():
    """every model button on the course page, in teaching order: day, section, model, topic"""
    js = ("const s=require('fs').readFileSync(process.argv[1],'utf8');const a=s.indexOf('const MODELS'),b=s.indexOf('function',s.indexOf('const COURSE'));"
          "eval(s.slice(a,b).replace('const MODELS','var MODELS').replace('const m =','var m =').replace('const COURSE','var COURSE'));const o=[];"
          "COURSE.forEach(d=>d.modules.forEach(mo=>mo.sections.forEach(sec=>sec.models.forEach(x=>o.push({day:d.day,dayTitle:d.title,sec:sec.no,ex:x.ex,topic:x.topic||''})))));console.log(JSON.stringify(o))")
    return json.loads(subprocess.run(['node', '-e', js, os.path.join(ROOT, 'course', 'index.html')], capture_output=True, text=True, check=True).stdout)


def course_views():
    """(model, topic) pairs the course page uses, read from course/index.html"""
    js = ("const s=require('fs').readFileSync(process.argv[1],'utf8');const a=s.indexOf('const MODELS'),b=s.indexOf('function',s.indexOf('const COURSE'));"
          "eval(s.slice(a,b).replace('const MODELS','var MODELS').replace('const m =','var m =').replace('const COURSE','var COURSE'));const u=new Set();"
          "COURSE.forEach(d=>d.modules.forEach(mo=>mo.sections.forEach(sec=>sec.models.forEach(x=>{if(x.topic)u.add(x.ex+'/'+x.topic)}))));console.log([...u].join(' '))")
    out = subprocess.run(['node', '-e', js, os.path.join(ROOT, 'course', 'index.html')], capture_output=True, text=True, check=True).stdout.split()
    return [tuple(v.split('/')) for v in out]


real_factor = usdz_pack.real_factor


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


def page_html(id, meta, sizes, parts=(), ver='', real=1.0, up='../', tour=None):
    """phone-first page: big viewer, one row of large buttons, AR button on the model, parts list and notes folded below"""
    t = html.escape(meta.get('title', id)); note = html.escape(meta.get('exNote') or meta.get('notes') or '')
    src = html.escape(meta.get('source', ''))
    keyrows = ''.join(f'<li><i style="background:{html.escape(c)}"></i>{html.escape(x)}</li>' for c, x in (meta.get('key') or []))
    seen, rows = set(), []
    for q in parts:
        r = str(q.get('ref') or '').strip()
        if r and r not in seen and q.get('label'): seen.add(r); rows.append((r, q['label']))
    rows.sort(key=lambda r: (0, int(r[0])) if r[0].isdigit() else (1, r[0]))
    plist = ''.join(f'<li><b>{html.escape(r)}</b>{html.escape(lab)}</li>' for r, lab in rows)
    mb = lambda n: f'{sizes[n] / 1048576:.0f} MB' if sizes[n] >= 1048576 else 'under 1 MB'
    hasrun = 'true' if sizes.get('rglb') else 'false'; tourjs = json.dumps(tour or {'parts': []}).replace('</', '<\\/')
    return f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#14181d"><title>{t} — AR</title>
<script>self.ModelViewerElement=self.ModelViewerElement||{{}};self.ModelViewerElement.meshoptDecoderLocation="https://cdn.jsdelivr.net/npm/meshoptimizer@0.22.0/meshopt_decoder.js";</script>
<script type="module" src="{MV}"></script>
<style>
*{{box-sizing:border-box;-webkit-tap-highlight-color:transparent}}html,body{{margin:0;background:#14181d;color:#e9edf1;font:16px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}}
header{{display:flex;align-items:center;gap:10px;padding:10px 14px;padding-top:max(10px,env(safe-area-inset-top))}}
header a{{color:#a9b4bf;text-decoration:none;font-size:22px;line-height:1;padding:4px 6px}}h1{{font-size:17px;margin:0;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}}
.wrap{{position:relative}}model-viewer{{display:block;width:100%;height:calc(100svh - 230px);min-height:280px;background:radial-gradient(#2a323b,#1a1f25);--poster-color:transparent}}
#arBtn{{display:block;width:calc(100% - 24px);margin:10px 12px 0;background:#ff6a2a;color:#111;border:0;font:600 17px system-ui,sans-serif;min-height:50px;border-radius:14px}}#arBtn[hidden]{{display:none}}
#load{{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#a9b4bf;font-size:15px;pointer-events:none;text-align:center;padding:20px}}
#hint{{position:absolute;top:10px;left:50%;transform:translateX(-50%);background:#000a;color:#e9edf1;font-size:13px;padding:6px 12px;border-radius:16px;pointer-events:none;transition:opacity .6s;white-space:nowrap}}
.bar{{display:flex;gap:8px;padding:10px 12px;overflow-x:auto;scrollbar-width:none}}.bar::-webkit-scrollbar{{display:none}}
.seg{{display:flex;background:#222a33;border:1px solid #3a4652;border-radius:12px;overflow:hidden;flex:0 0 auto}}
button{{font:inherit;color:#e9edf1;background:#222a33;border:1px solid #3a4652;border-radius:12px;min-height:44px;padding:0 14px;flex:0 0 auto}}
.seg button{{border:0;border-radius:0;background:none}}.seg button+button{{border-left:1px solid #3a4652}}button.on,.seg button.on{{background:#ff6a2a;color:#111;border-color:#ff6a2a}}
main{{padding:4px 14px calc(24px + env(safe-area-inset-bottom))}}#msg{{color:#ffb38a;margin:6px 0}}#msg:empty{{display:none}}
details{{border-top:1px solid #2a323b;padding:10px 0}}summary{{cursor:pointer;font-weight:600;min-height:32px;list-style:none}}summary::after{{content:" ▾";color:#a9b4bf}}details[open] summary::after{{content:" ▴"}}
ol.parts{{list-style:none;margin:8px 0 0;padding:0;columns:2 220px;column-gap:16px}}ol.parts li{{break-inside:avoid;padding:4px 0;font-size:14px;display:flex;gap:8px}}ol.parts b{{flex:0 0 auto;min-width:26px;height:22px;padding:0 5px;border-radius:11px;background:#ffb000;color:#14181d;font-size:12px;text-align:center;line-height:22px}}
ul.key{{list-style:none;padding:0;margin:8px 0}}ul.key li{{display:flex;gap:8px;margin:5px 0;font-size:14px}}ul.key i{{flex:0 0 14px;height:14px;border-radius:50%;margin-top:3px}}
.small{{font-size:13px;color:#a9b4bf}}a{{color:#9ccfff}}
#sheet{{position:fixed;left:0;right:0;bottom:0;z-index:9;background:#1d232a;border-top:1px solid #3a4652;border-radius:16px 16px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom));box-shadow:0 -6px 20px #0008}}
#sheet p{{margin:0 0 10px;font-weight:600}}#sheet .row{{display:flex;gap:8px;flex-wrap:wrap}}#sheet .row button{{flex:1 1 30%}}#sheet .go{{background:#ff6a2a;color:#111;border:0;font-weight:600;width:100%;margin-top:10px}}
#cap{{position:absolute;left:10px;right:10px;bottom:12px;background:#0f1317e8;border:1px solid #3a4652;border-radius:14px;padding:10px 12px;display:flex;gap:10px;align-items:flex-start;transition:opacity .4s}}
#cap .n{{flex:0 0 auto;min-width:34px;height:34px;padding:0 7px;border-radius:17px;background:#ffb000;color:#14181d;font-weight:700;text-align:center;line-height:34px}}#cap .t{{flex:1;min-width:0}}#cap b{{display:block;font-size:15px}}#cap span{{font-size:13px;color:#a9b4bf}}
#tctl{{position:absolute;top:10px;right:10px;display:flex;gap:6px}}#tctl button{{min-height:40px;padding:0 12px;background:#0f1317d9}}#tbar{{position:absolute;top:0;left:0;height:3px;background:#ff6a2a;width:0}}
@media (orientation:landscape) and (max-height:500px){{model-viewer{{height:calc(100svh - 140px)}}header{{display:none}}}}
</style></head><body>
<header><a href="{up}" aria-label="All models">‹</a><h1>{t}</h1></header>
<div class="wrap"><model-viewer id="mv" src="model.glb?v={ver}" ios-src="model.usdz?v={ver}" ar ar-modes="scene-viewer webxr quick-look" ar-placement="floor" ar-scale="auto"
  camera-controls touch-action="none" animation-name="Still" shadow-intensity="0.8" exposure="1.05" interpolation-decay="120"
  min-camera-orbit="auto auto 0.004m" max-camera-orbit="auto auto 4m" interaction-prompt="none" alt="{t}">
  <div slot="ar-button" style="display:none"></div><div slot="progress-bar"></div>
</model-viewer><div id="load">Loading the model ({mb('glb')})…</div><div id="hint">One finger: turn · Two fingers: zoom</div><div id="tbar" hidden></div><div id="tctl" hidden><button id="tPrev" type="button">‹</button><button id="tPause" type="button">❚❚</button><button id="tNext" type="button">›</button><button id="tX" type="button">✕</button></div><div id="cap" hidden><div class="n" id="capN"></div><div class="t"><b id="capT"></b><span id="capS"></span></div></div></div>
<button id="arBtn" type="button" hidden>View in your room (AR)</button>
<div class="bar"><button id="bTour" type="button" hidden>▶ Tour</button><div class="seg"><button id="aStill" class="on" type="button">Still</button><button id="aExp" type="button">Exploded</button><button id="aRun" type="button">Running</button></div>
<button id="bNum" type="button">Numbers</button><button id="bXray" type="button" hidden>X-ray</button></div>
<main><p id="msg" role="status"></p>
{f'<details><summary>Parts ({len(rows)})</summary><ol class="parts">{plist}</ol></details>' if rows else ''}
<details><summary>About this model</summary><p>{note}</p><ul class="key">{keyrows}</ul>
<p class="small">AR: iPhone opens Apple's viewer ({mb('usdz')}). Android opens Google's viewer and needs Google Play Services for AR (ARCore); file {mb('glb')}. In AR the model has no labels and no list (the phone's AR viewer cannot show them); it stands still, or runs if you chose Running before tapping View in your room. Use Tour, Numbers and the parts list here.</p>
<p class="small" id="saved"></p><p class="small">Sources: {src}</p><p class="small">Short link: <a href="{PUBLIC}ar/{id}">{PUBLIC.replace('https://', '')}ar/{id}</a></p></details>
</main>
<div id="sheet" hidden><p>How big in your room?</p><div class="row"><button type="button" data-f="0.5">30 cm</button><button type="button" data-f="1">60 cm</button><button type="button" data-f="{real:.6g}">Real size<br><span class="small">{SIZE * real:.1f} m</span></button></div>
<button type="button" class="go" id="sGo" hidden>Start AR</button><p class="small" id="sWait" style="font-weight:400;margin-top:8px"></p><button type="button" id="sX" style="width:100%;background:none;border:0;color:#a9b4bf">Cancel</button></div>
<script>
const $=(i)=>document.getElementById(i),mv=$('mv'),msg=$('msg');
const isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),isAndroid=/Android/i.test(navigator.userAgent);
const A={{aStill:'Still',aExp:'Exploded view',aRun:'Running'}};
Object.keys(A).forEach(k=>$(k).onclick=()=>{{Object.keys(A).forEach(j=>$(j).classList.toggle('on',j===k));mv.animationName=A[k];mv.currentTime=0;
  if(k==='aStill')mv.pause();else mv.play(k==='aExp'?{{repetitions:1}}:{{}});}});
setTimeout(()=>{{$('hint').style.opacity=0;}},4000);
mv.addEventListener('error',()=>{{$('load').textContent='The model could not be loaded. Check the connection and reload the page.';}});
let nums=[],xrM=[],xrO=new Map(),xr=false,numOn=false;
mv.addEventListener('load',()=>{{$('load').remove();
  nums=mv.model.materials.filter(m=>m.name==='numbers'||m.name==='number leader');$('bNum').hidden=!nums.length;showNums(false);
  xrM=mv.model.materials.filter(m=>/ ~xr$/.test(m.name));xrM.forEach(m=>xrO.set(m,[m.getAlphaMode(),m.pbrMetallicRoughness.baseColorFactor.slice()]));$('bXray').hidden=!xrM.length;
  $('arBtn').hidden=false;setTimeout(savedNote,1500);}});
function showNums(on){{numOn=on;$('bNum').classList.toggle('on',on);nums.forEach(m=>{{const c=m.pbrMetallicRoughness.baseColorFactor;m.setAlphaMode('MASK');m.setAlphaCutoff(0.5);m.pbrMetallicRoughness.setBaseColorFactor([c[0],c[1],c[2],on?1:0]);}});}}
$('bNum').onclick=()=>showNums(!numOn);
$('bXray').onclick=()=>{{xr=!xr;$('bXray').classList.toggle('on',xr);xrM.forEach(m=>{{const [mode,c]=xrO.get(m);if(xr){{m.setAlphaMode('BLEND');m.pbrMetallicRoughness.setBaseColorFactor([c[0],c[1],c[2],Math.min(c[3],0.2)]);}}else{{m.setAlphaMode(mode);m.pbrMetallicRoughness.setBaseColorFactor(c);}}}});}};
const NOAR='AR does not start on this phone. On Android it needs Chrome and "Google Play Services for AR" from the Play Store. You can still turn and zoom the model here.';
mv.addEventListener('ar-status',(e)=>{{if(e.detail.status==='failed')msg.textContent=NOAR;}});
// iPhone: size choice (the page rewrites the size in the file); Android: Google's viewer, pinch to resize there
const sheet=$('sheet'),sWait=$('sWait'),sGo=$('sGo');let cache={{}};
const HASRUN={hasrun},running=()=>HASRUN&&$('aRun').classList.contains('on');
function sceneViewer(file){{   // Android: open Google's AR viewer on the chosen file (it plays that file's first animation)
  const abs=new URL(file,location.href).href,fb=location.href.split('#')[0]+'#no-ar';
  location.href='intent://arvr.google.com/scene-viewer/1.0?file='+encodeURIComponent(abs)+'&mode=ar_preferred&title='+encodeURIComponent(document.title)+'#Intent;scheme=https;package=com.google.android.googlequicksearchbox;action=android.intent.action.VIEW;S.browser_fallback_url='+encodeURIComponent(fb)+';end;';}}
if(location.hash==='#no-ar'){{msg.textContent=NOAR;history.replaceState(null,'',location.pathname);}}
$('arBtn').onclick=()=>{{msg.textContent='';stopTour();
  if(isAndroid&&running()){{sceneViewer('run.glb?v={ver}');return;}}
  if(isIOS){{sheet.hidden=false;sWait.textContent='';sGo.hidden=true;return;}}
  if(isAndroid&&!mv.canActivateAR){{msg.textContent=NOAR;return;}}
  if(!isAndroid&&!mv.canActivateAR){{msg.textContent='AR works on a phone. Open this page on an iPhone or Android phone (scan the code on the models page).';return;}}
  mv.activateAR();}};
$('sX').onclick=()=>{{sheet.hidden=true;}};
sheet.querySelectorAll('button[data-f]').forEach(bt=>bt.onclick=async()=>{{const f=+bt.dataset.f,base=(running()?'run':'model')+'.usdz?v={ver}';
  if(f===1){{mv.iosSrc=base;sheet.hidden=true;mv.activateAR();return;}}
  sWait.textContent='Preparing…';sGo.hidden=true;
  try{{mv.iosSrc=await sized(base,f);sWait.textContent='';sGo.hidden=false;}}catch(err){{sWait.textContent='Could not resize. Use 60 cm and pinch to resize.';}}}});
sGo.onclick=()=>{{sheet.hidden=true;mv.activateAR();}};
function crc32(u){{let c,t=crc32.t;if(!t){{t=crc32.t=new Uint32Array(256);for(let n=0;n<256;n++){{c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c;}}}}c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=t[(c^u[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0;}}
function fmt9(f){{return f<10?f.toFixed(7):f<100?f.toFixed(6):f<1000?f.toFixed(5):f.toFixed(4);}}
async function sized(url,f){{   // rewrite the ARsize scale (1.0000001) in model.usda in place, then fix the zip checksums
  const key=url+'|'+f;if(cache[key])return cache[key];
  const b=new Uint8Array(await (await fetch(url)).arrayBuffer()),dv=new DataView(b.buffer);
  const nl=dv.getUint16(26,true),el=dv.getUint16(28,true),sz=dv.getUint32(18,true),st=30+nl+el;
  if(new TextDecoder().decode(b.subarray(30,30+nl))!=='model.usda'||dv.getUint16(8,true)!==0)throw new Error('unexpected file');
  const enc=new TextEncoder(),find=(pat,from)=>{{const p=enc.encode(pat);outer:for(let i=from;i<st+sz-p.length;i++){{for(let j=0;j<p.length;j++)if(b[i+j]!==p[j])continue outer;return i;}}return -1;}};
  let i=find('"ARsize"',st);if(i<0)throw new Error('no size node');const s9=enc.encode(fmt9(f));
  for(let n=0;n<3;n++){{i=find('1.0000001',i);if(i<0)throw new Error('no size value');b.set(s9,i);i+=9;}}
  const crc=crc32(b.subarray(st,st+sz));dv.setUint32(14,crc,true);
  let e=b.length-22;while(e>0&&dv.getUint32(e,true)!==0x06054b50)e--;let c=dv.getUint32(e+16,true);const ne=dv.getUint16(e+10,true);
  for(let k=0;k<ne;k++){{const n2=dv.getUint16(c+28,true);if(new TextDecoder().decode(b.subarray(c+46,c+46+n2))==='model.usda'){{dv.setUint32(c+16,crc,true);break;}}c+=46+n2+dv.getUint16(c+30,true)+dv.getUint16(c+32,true);}}
  return cache[key]=URL.createObjectURL(new Blob([b],{{type:'model/vnd.usdz+zip'}}));}}
// Tour: the camera flies to each numbered part in turn, from changing sides, and drifts slowly while the caption is read
const TOUR={tourjs},cap=$('cap'),tctl=$('tctl'),tbar=$('tbar');let tI=-1,tOn=false,tPaused=false,tT0=0,tLeft=0,tRaf=0,tView=null;const DWELL=7000;
const deg=(a)=>a.toFixed(1)+'deg';
function split(l){{const m=l.match(/^([^(:]+?)\\s*(?:\\((.*)\\)|:\\s*(.*))?\\s*$/);return m?[m[1],m[2]||m[3]||'']:[l,''];}}
function stops(){{return [{{ref:'',label:'The whole system',c:TOUR.all.c,r:TOUR.all.r,all:1}}].concat(TOUR.parts);}}
function fit(size){{   // camera distance so a thing of this size fills about 60% of the narrower side of the view
  const rect=mv.getBoundingClientRect(),asp=rect.width/rect.height,v=mv.getFieldOfView()*Math.PI/180,h=2*Math.atan(Math.tan(v/2)*asp);
  return size*0.5/Math.tan(Math.min(v,h)/2)/0.5;}}
function go(i){{const S=stops();tI=(i+S.length)%S.length;const p=S[tI];
  if(p.all)tView={{c:p.c,th:-25,ph:62,a0:0,a1:30,rad:Math.max(fit(p.w||p.r)*0.5,fit(p.h||p.r)*0.8)}};
  else tView={{c:p.c,th:p.th,ph:p.ph,a0:p.a0,a1:p.a1,rad:Math.max(fit(p.r),0.02)}};
  mv.cameraTarget=p.c.map(v=>v+'m').join(' ');mv.cameraOrbit=deg(tView.th+tView.a0)+' '+deg(tView.ph)+' '+tView.rad+'m';
  if(xrM.length&&!!p.xr!==xr)$('bXray').click();const [a,b]=split(p.label);$('capN').textContent=p.ref||'';$('capN').style.display=p.ref?'':'none';$('capT').textContent=a;$('capS').textContent=b;
  cap.style.opacity=0;setTimeout(()=>cap.style.opacity=1,350);tT0=performance.now();tLeft=DWELL;}}
function tick(now){{if(!tOn)return;tRaf=requestAnimationFrame(tick);if(tPaused||!tView)return;const k=Math.min(1,(now-tT0)/tLeft);
  const e=k<0.25?0:(k-0.25)/0.75,sm=e*e*(3-2*e);   // first quarter: glide in; then a slow sweep across the free side
  tbar.style.width=(100*(tI+k)/stops().length)+'%';mv.cameraOrbit=deg(tView.th+tView.a0+(tView.a1-tView.a0)*sm)+' '+deg(tView.ph)+' '+(tView.rad*(1-0.1*sm))+'m';
  if(k>=1)go(tI+1);}}
function startTour(){{tOn=true;tPaused=false;$('tPause').textContent='❚❚';cap.hidden=tctl.hidden=tbar.hidden=false;$('bTour').classList.add('on');
  mv.interpolationDecay=200;showNums(false);go(0);tRaf=requestAnimationFrame(tick);}}
function stopTour(){{if(!tOn)return;tOn=false;cancelAnimationFrame(tRaf);cap.hidden=tctl.hidden=tbar.hidden=true;$('bTour').classList.remove('on');
  mv.interpolationDecay=120;mv.cameraTarget='auto auto auto';mv.cameraOrbit='auto auto auto';showNums(false);if(xr)$('bXray').click();}}
$('bTour').onclick=()=>tOn?stopTour():startTour();$('tX').onclick=stopTour;$('tNext').onclick=()=>go(tI+1);$('tPrev').onclick=()=>go(tI-1);
$('tPause').onclick=()=>{{tPaused=!tPaused;$('tPause').textContent=tPaused?'▶':'❚❚';if(!tPaused)tT0=performance.now()-0;}};
mv.addEventListener('camera-change',(e)=>{{if(tOn&&e.detail.source==='user'){{tPaused=true;$('tPause').textContent='▶';}}}});
mv.addEventListener('load',()=>{{$('bTour').hidden=!TOUR.parts.length;}});
if('serviceWorker' in navigator)navigator.serviceWorker.register('{up}sw.js').catch(()=>{{}});
async function savedNote(){{try{{const c=await caches.open('p2g-ar-v1');const hit=await c.match(new URL('model.glb?v={ver}',location.href).href);
  $('saved').textContent=hit?'Saved on this phone: next time it opens straight away, even offline.':'';}}catch(e){{}}}}
</script></body></html>'''


def index_html(entries, vers=None):
    """entries: (path, title, day, dayTitle, [sections]) in teaching order"""
    vers = vers or {}; cards = ''; day = None
    for path, t, d, dt, secs in entries:
        if d != day: day = d; cards += f'<h2 class="day">Day {d} — {html.escape(dt)}</h2>'
        where = 'Section ' + secs[0] + (' (also ' + ', '.join(secs[1:]) + ')' if len(secs) > 1 else '')
        cards += f'''<div class="card"><div class="qr" data-u="{PUBLIC}ar/{path}/"></div><div><h3>{html.escape(t)}</h3><p class="w">{where}</p>
<p><a href="{path}/">{PUBLIC.replace('https://', '')}ar/{path}/</a></p></div></div>'''
    cards = cards.replace('<h2 class="day">', '</div><h2 class="day">').replace('</h2>', '</h2><div class="grid">') + '</div>'
    cards = cards[len('</div>'):] if cards.startswith('</div>') else cards
    return f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Patent2GLB — models in AR (iPhone and Android)</title>
<script src="https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js"></script>
<style>body{{margin:0;font:16px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1d232a;background:#fff}}main{{max-width:900px;margin:auto;padding:20px}}
h1{{font-size:22px}}.grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,400px),1fr));gap:14px}}.card{{display:flex;gap:14px;align-items:center;border:1px solid #d5dbe1;border-radius:12px;padding:12px;break-inside:avoid}}
.qr{{flex:0 0 120px;width:120px;height:120px}}.qr svg{{width:100%;height:100%}}h3{{font-size:16px;margin:0 0 4px}}.w{{margin:0 0 4px;color:#5a6570;font-size:14px}}h2.day{{font-size:18px;margin:26px 0 10px;border-bottom:2px solid #ff6a2a;padding-bottom:4px}}a{{color:#0b62c4}}@media print{{.np{{display:none}}}}</style></head><body><main>
<h1>Models in AR — scan with an iPhone or Android camera</h1>
<p class="np">All models by day and module: <a href="../course/">khalecl.github.io/patent2glb/course</a></p>
<p class="np"><button id="saveAll" type="button" style="font:inherit;padding:10px 16px;border-radius:10px;border:0;background:#ff6a2a;color:#111;font-weight:600">Save all models on this phone</button> <span id="saveMsg"></span></p>
<p class="np">Each code opens the part of a model used in that section: turn and zoom it, then placed on a table with <b>View in your space</b>. Print this page to hand the codes out.</p>
{cards}</main>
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
    pj = open(os.path.join(ROOT, 'src', 'page.html'), 'rb').read()   # the AR exporters live here
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'])
        jobs = [(i, '') for i in ids] + [(i, t) for i, t in course_views() if i in ids]
        for id, topic in jobs:
            fn = MODELS[id]; raw = open(os.path.join(ROOT, 'examples', fn), 'rb').read(); full = json.loads(raw); meta = dict(full['meta']); parts = full.get('parts', [])
            d = os.path.join(ROOT, 'ar', id, topic) if topic else os.path.join(ROOT, 'ar', id); os.makedirs(d, exist_ok=True)
            if topic:   # one section view ("Show only" in the tool): its own title, explanation, legend and parts
                tp = next(t for t in full.get('topics', []) if t['id'] == topic)
                meta['title'] = f"{meta.get('title', id)} — {tp['name']}"; meta['exNote'] = tp.get('note') or meta.get('exNote'); meta['key'] = tp.get('key') or meta.get('key')
                keep = set(tp.get('parts', [])); parts = [q for q in parts if q['id'] in keep]
            h = hashlib.sha256(raw + mj + pj + f'{SIZE}{LABELS}{topic}'.encode()).hexdigest()[:16]; hp = os.path.join(d, '.hash')
            if not (os.path.exists(hp) and open(hp).read() == h and all(os.path.exists(os.path.join(d, f)) for f in ('model.glb', 'model.usdz', 'tour.json') + (() if topic else ('run.glb', 'run.usdz')))):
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
                if topic:
                    await pg.evaluate(f"(()=>{{const s=document.querySelector('#topicSel');s.value='{topic}';if(s.value!=='{topic}')throw new Error('no topic {topic}');s.dispatchEvent(new Event('change'));}})()")
                    await pg.wait_for_timeout(1500)
                files = [('model.glb', f'P2G_AR.makePhoneGLB({SIZE})'), ('model.usdz', f'P2G_AR.makePhoneUSDZ({SIZE})')]
                if not topic: files += [('run.glb', f'P2G_AR.makePhoneRunGLB({SIZE})'), ('run.usdz', f'P2G_AR.makePhoneRunUSDZ({SIZE})')]
                for name, js in files:
                    b64 = await pg.evaluate(f'(async()=>{{const bl=await {js};const u=new Uint8Array(await bl.arrayBuffer());let s="";for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s);}})()')
                    open(os.path.join(d, name), 'wb').write(base64.b64decode(b64))
                tour = await pg.evaluate(f'P2G_AR.phoneTour({SIZE})')
                refs = {str(q.get('ref') or '').strip() for q in parts}
                tour['parts'] = [x for x in tour['parts'] if x['ref'] in refs]
                open(os.path.join(d, 'tour.json'), 'w').write(json.dumps(tour))
                await pg.close()
                if errs: raise SystemExit(f'{id}/{topic}: page errors {errs}')
                # phone-friendly file: meshopt compression, lossless keyframe dedup; materials kept (the page switches labels by material name)
                for gn in ('model.glb', 'run.glb'):
                    g = os.path.join(d, gn); tmp = g + '.tmp.glb'
                    if not os.path.exists(g): continue
                    subprocess.run([GLTF, 'optimize', g, tmp, '--compress', 'meshopt', '--texture-compress', 'false', '--simplify', 'false', '--palette', 'false',
                                    '--join', 'false', '--flatten', 'false', '--instance', 'false'], check=True, capture_output=True)
                    os.replace(tmp, g)
                for un in ('model.usdz', 'run.usdz'):   # iPhone: binary geometry, then one flattened file (opens on more iPhones)
                    u = os.path.join(d, un)
                    if os.path.exists(u): usdz_shrink.shrink(u, u); usdz_pack.pack(u, u + '.tmp'); os.replace(u + '.tmp', u)
                for f in ('explode.usdz',) + (('run.usdz', 'run.glb') if topic else ()):   # old files
                    if os.path.exists(os.path.join(d, f)): os.remove(os.path.join(d, f))
                open(hp, 'w').write(h)
            sz = lambda f: os.path.getsize(os.path.join(d, f)) if os.path.exists(os.path.join(d, f)) else 0
            sizes = {'glb': sz('model.glb'), 'usdz': sz('model.usdz'), 'rglb': sz('run.glb'), 'rusdz': sz('run.usdz')}
            tour = json.load(open(os.path.join(d, 'tour.json')))
            open(os.path.join(d, 'index.html'), 'w').write(page_html(id, meta, sizes, parts, h, real_factor(os.path.join(d, 'model.usdz')), '../../' if topic else '../', tour))
            print(id, {k: f'{v / 1048576:.1f} MB' for k, v in sizes.items()})
        await b.close()
    done = [i for i in MODELS if os.path.exists(os.path.join(ROOT, 'ar', i, 'model.glb'))]
    seen, ents = {}, []
    for e in course_entries():
        path = e['ex'] + ('/' + e['topic'] if e['topic'] else '')
        if not os.path.exists(os.path.join(ROOT, 'ar', path, 'model.glb')): continue
        if path in seen: seen[path][4].append(e['sec']); continue
        full = json.load(open(os.path.join(ROOT, 'examples', MODELS[e['ex']]))); t = full['meta'].get('title', e['ex'])
        if e['topic']: t += ' — ' + next(x['name'] for x in full['topics'] if x['id'] == e['topic'])
        seen[path] = (path, t, e['day'], e['dayTitle'], [e['sec']]); ents.append(seen[path])
    open(os.path.join(ROOT, 'ar', 'index.html'), 'w').write(index_html(ents, {p[0]: open(os.path.join(ROOT, 'ar', p[0], '.hash')).read().strip() for p in ents}))
    open(os.path.join(ROOT, 'ar', 'sw.js'), 'w').write(SW_JS)


if __name__ == '__main__':
    asyncio.run(main(sys.argv[1:] or list(MODELS)))
