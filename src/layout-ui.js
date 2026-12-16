/* ---------- Layout → GLB editor (building floor drawings) ---------- */
const LY = { drawings: [], flat: null, roles: {}, crop: null, stats: null, built: null, inited: false, view: { s: 1, ox: 0, oy: 0 }, paths: null, hover: -1, drawBox: false };
const LDWG = 'https://cdn.jsdelivr.net/npm/@mlightcad/libredwg-web@0.9.7';
let lR, lScene, lCam, lCtl, lLR, lMixer, lActions = {}, lClock, lLbl = [], lTick = 0;
const lSt = (t, bad) => { const e = $('#lStatus'); e.textContent = t || ''; e.style.color = bad ? 'var(--bad, #c0392b)' : ''; };
function lWorker() {
  if (LY.worker) return LY.worker;
  // the DWG reader: this site's own copy first (vendor/), then jsdelivr. Paths have no trailing slash: the library adds "/libredwg-web.wasm".
  const bases = JSON.stringify([new URL('vendor/libredwg-web', location.href).href, LDWG]);
  const src = `${$('#l2g-src').textContent}\nlet lib, Dwg_File_Type;\nasync function load() { let last; for (const b of ${bases}) { try { const m = await import(b + '/dist/libredwg-web.js'); const l = await m.LibreDwg.create(b + '/wasm'); Dwg_File_Type = m.Dwg_File_Type; return l; } catch (e) { last = e; } } throw new Error('the DWG reader could not be loaded (' + ((last && last.message) || last) + ')'); }\nself.onmessage = async (e) => { try { lib = lib || await load(); const { buf, name } = e.data; self.postMessage({ stage: 'Reading the drawing…' }); const dwg = lib.dwg_read_data(buf, /\\.dxf$/i.test(name) ? Dwg_File_Type.DXF : Dwg_File_Type.DWG); if (!dwg) throw new Error('the file could not be read'); self.postMessage({ stage: 'Expanding blocks and xrefs…' }); const db = lib.convert(dwg); lib.dwg_free(dwg); const flat = self.L2G.flatten(db, (n) => self.postMessage({ stage: 'Expanding blocks and xrefs… ' + n.toLocaleString() + ' objects' })); self.postMessage({ flat }, [flat.seg.buffer, flat.segL.buffer]); } catch (err) { self.postMessage({ error: String((err && err.message) || err) }); } };`;
  LY.worker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })), { type: 'module' });
  return LY.worker;
}
function readDrawing(file) {
  return new Promise(async (res, rej) => {
    const w = lWorker(), buf = await file.arrayBuffer();
    w.onmessage = (e) => { const m = e.data; if (m.stage) lSt(file.name + ': ' + m.stage); else if (m.error) rej(new Error(m.error)); else if (m.flat) res(m.flat); };
    w.onerror = (e) => rej(new Error((e && e.message) || 'the DWG reader could not start (it loads from cdn.jsdelivr.net; inside Claude use the GitHub Pages version)'));
    w.postMessage({ buf, name: file.name }, [buf]);
  });
}
/* units: checked against the duct tags and the plan size when a file is read; the list in step 2 can force another one */
const LU = { mm: 0.001, cm: 0.01, m: 1, in: 0.0254, ft: 0.3048 }, unitName = (u) => Object.keys(LU).find((k) => Math.abs(LU[k] - u) < 1e-9) || '?';
function lUnits() { const v = $('#lUnit').value; LY.drawings.forEach((d) => { if (v === 'auto') { d.det = d.det || L2G.detectUnits(d.flat); d.flat.u = d.det.u; d.flat.tagK = d.det.tagK; } else { d.flat.u = LU[v]; d.flat.tagK = v === 'in' || v === 'ft' ? 25.4 : 1; } }); const d = LY.drawings[0]; $('#lUnitNote').textContent = d ? (v === 'auto' ? `Found: ${unitName(d.flat.u)}${d.det.changed ? ' — the file says ' + unitName(L2G.unitScale(d.flat.units)) + ', but ' + d.det.why : ''}` : '') : ''; }
function lMerge() {
  lUnits(); if (!LY.drawings.length) { LY.crop = null; LY.roles = {}; }   // a new drawing starts clean
  LY.flat = LY.drawings.length ? L2G.merge(LY.drawings) : null; LY.paths = null; LY.built = null;
  if (!LY.flat) { renderLayers(); drawPlan(); return; }
  const auto = !LY.crop; if (auto) LY.crop = L2G.autoCrop(LY.flat);
  LY.stats = L2G.layerStats(LY.flat, LY.crop);
  LY.flat.layers.forEach((n, i) => { if (LY.roles[n] == null) LY.roles[n] = L2G.guessRole(n, LY.stats[i]); });
  Object.assign(LY.roles, L2G.suggestDucts(LY.flat, LY.crop, LY.roles));
  if (auto) { LY.crop = L2G.refineCrop(LY.flat, LY.crop, LY.roles); LY.stats = L2G.layerStats(LY.flat, LY.crop); }
  L2G.suggestWalls(LY.flat, LY.crop, LY.roles).forEach((n) => (LY.roles[n] = 'wall'));
  renderDrawings(); renderLayers(); fitPlan(); drawPlan(); showCrop();
}
function renderDrawings() {
  const box = $('#lDrawings'); box.innerHTML = '';
  LY.drawings.forEach((d, i) => {
    const r = document.createElement('div'); r.className = 'arow';
    const t = document.createElement('span'); t.textContent = `${d.tag} — ${d.name} (${d.flat.layers.length} layers, ${(d.flat.segL.length / 1000).toFixed(0)}k lines, ${d.flat.ins.length} blocks)`;
    const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Remove'; b.addEventListener('click', () => { LY.drawings.splice(i, 1); lMerge(); });
    r.append(t, b); box.appendChild(r);
  });
}
function renderLayers() {
  const box = $('#lLayers'); box.innerHTML = ''; if (!LY.flat) return;
  const q = $('#lFilter').value.trim().toUpperCase(), only = $('#lUsed').checked;
  const rows = LY.flat.layers.map((n, i) => ({ n, i, st: LY.stats[i], tot: LY.stats[i].seg + LY.stats[i].ins + LY.stats[i].txt }))
    .filter((r) => r.tot && (!q || r.n.toUpperCase().includes(q)) && (!only || LY.roles[r.n] !== 'ignore'))
    .sort((a, b) => (LY.roles[b.n] !== 'ignore') - (LY.roles[a.n] !== 'ignore') || b.tot - a.tot).slice(0, 400);
  $('#lLayerNote').textContent = `${rows.length} of ${LY.flat.layers.length} layers shown · ${Object.values(LY.roles).filter((r) => r !== 'ignore').length} in use`;
  rows.forEach((r) => {
    const d = document.createElement('div'); d.className = 'lrow';
    const sw = document.createElement('i'); sw.style.background = L2G.ROLES[LY.roles[r.n]].color;
    const nm = document.createElement('span'); nm.className = 'ln'; nm.textContent = r.n.split('$0$').pop(); nm.title = r.n;
    const ct = document.createElement('span'); ct.className = 'small'; ct.textContent = [r.st.seg && r.st.seg + ' lines', r.st.ins && r.st.ins + ' blocks', r.st.txt && r.st.txt + ' texts'].filter(Boolean).join(' · ');
    const sel = document.createElement('select'); sel.setAttribute('aria-label', 'Role of layer ' + r.n);
    Object.entries(L2G.ROLES).forEach(([k, v]) => { const o = document.createElement('option'); o.value = k; o.textContent = v.label; sel.appendChild(o); });
    sel.value = LY.roles[r.n]; sel.addEventListener('change', () => { LY.roles[r.n] = sel.value; sw.style.background = L2G.ROLES[sel.value].color; drawPlan(); });
    d.addEventListener('mouseenter', () => { LY.hover = r.i; drawPlan(); }); d.addEventListener('mouseleave', () => { LY.hover = -1; drawPlan(); });
    const top = document.createElement('div'); top.className = 'lt'; top.append(sw, nm); d.append(top, ct, sel); box.appendChild(d);
  });
}
/* plan view */
function planPaths() {
  if (LY.paths) return LY.paths;
  const f = LY.flat, P = f.layers.map(() => null);
  for (let i = 0, k = 0; i < f.segL.length; i++, k += 4) { const L = f.segL[i]; const p = P[L] || (P[L] = new Path2D()); p.moveTo(f.seg[k], f.seg[k + 1]); p.lineTo(f.seg[k + 2], f.seg[k + 3]); }
  f.ins.forEach((r) => { if (r.p >= 0) return; const p = P[r.L] || (P[r.L] = new Path2D()); const s = 250 / (L2G.unitOf(f) * 1000) * 0.4; p.moveTo(r.x - s, r.y); p.lineTo(r.x + s, r.y); p.moveTo(r.x, r.y - s); p.lineTo(r.x, r.y + s); });
  return (LY.paths = P);
}
function fitPlan() {
  const c = $('#lPlan'), w = c.clientWidth, h = c.clientHeight, b = LY.crop; if (!b || !w) return;
  const s = Math.min(w / (b[2] - b[0]), h / (b[3] - b[1])) * 0.92; LY.view = { s, ox: w / 2 - s * (b[0] + b[2]) / 2, oy: h / 2 + s * (b[1] + b[3]) / 2 };
}
function drawPlan() {
  const c = $('#lPlan'), dpr = Math.min(devicePixelRatio, 2), w = c.clientWidth, h = c.clientHeight; if (!w) return;
  if (c.width !== w * dpr) { c.width = w * dpr; c.height = h * dpr; }
  const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#12161a'; g.fillRect(0, 0, w, h);
  $('#lEmpty').hidden = !!LY.flat; if (!LY.flat) return;
  const v = LY.view, P = planPaths();
  g.setTransform(dpr * v.s, 0, 0, -dpr * v.s, dpr * v.ox, dpr * v.oy); g.lineWidth = 1 / v.s;
  const order = P.map((p, i) => i).filter((i) => P[i]).sort((a, b) => (LY.roles[LY.flat.layers[a]] !== 'ignore') - (LY.roles[LY.flat.layers[b]] !== 'ignore'));
  order.forEach((i) => { const r = LY.roles[LY.flat.layers[i]]; g.strokeStyle = i === LY.hover ? '#ff5ad1' : r === 'ignore' ? 'rgba(120,135,150,.28)' : L2G.ROLES[r].color; g.lineWidth = (i === LY.hover ? 3 : r === 'ignore' ? 1 : 1.4) / v.s; g.stroke(P[i]); });
  const b = LY.crop; if (b) { g.strokeStyle = '#ff8a1e'; g.lineWidth = 2 / v.s; g.setLineDash([8 / v.s, 6 / v.s]); g.strokeRect(b[0], b[1], b[2] - b[0], b[3] - b[1]); g.setLineDash([]); }
}
function showCrop() { const b = LY.crop, u = LY.flat ? L2G.unitOf(LY.flat) : 0.001; $('#lCrop').textContent = b ? `${((b[2] - b[0]) * u).toFixed(1)} m × ${((b[3] - b[1]) * u).toFixed(1)} m` : '—'; }
function initPlan() {
  const c = $('#lPlan'); let drag = null;
  const toW = (e) => { const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; return [(x - LY.view.ox) / LY.view.s, (LY.view.oy - y) / LY.view.s, x, y]; };
  c.addEventListener('wheel', (e) => { if (!LY.flat) return; e.preventDefault(); const [wx, wy, x, y] = toW(e), k = Math.exp(-e.deltaY * 0.0015); LY.view.s *= k; LY.view.ox = x - wx * LY.view.s; LY.view.oy = y + wy * LY.view.s; drawPlan(); }, { passive: false });
  c.addEventListener('pointerdown', (e) => { if (!LY.flat) return; c.setPointerCapture(e.pointerId); const p = toW(e); drag = { box: LY.drawBox || e.shiftKey, p, ox: LY.view.ox, oy: LY.view.oy }; });
  c.addEventListener('pointermove', (e) => {
    if (!drag) return; const p = toW(e);
    if (drag.box) { LY.crop = [Math.min(drag.p[0], p[0]), Math.min(drag.p[1], p[1]), Math.max(drag.p[0], p[0]), Math.max(drag.p[1], p[1])]; drawPlan(); showCrop(); }
    else { LY.view.ox = drag.ox + (p[2] - drag.p[2]); LY.view.oy = drag.oy + (p[3] - drag.p[3]); drawPlan(); }
  });
  c.addEventListener('pointerup', () => { if (drag && drag.box) { LY.drawBox = false; $('#lBox').classList.remove('on'); LY.stats = L2G.layerStats(LY.flat, LY.crop); renderLayers(); lSt('Area set. Build the 3D model when the layers look right.'); } drag = null; });
  new ResizeObserver(() => { if (!LY.view.s || LY.view.s === 1) fitPlan(); drawPlan(); }).observe(c);
}
/* 3D view */
function init3D() {
  if (lR) return; const host = $('#lView');
  lR = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); lR.setPixelRatio(Math.min(devicePixelRatio, 2)); lR.outputEncoding = THREE.sRGBEncoding; lR.toneMapping = THREE.ACESFilmicToneMapping; host.prepend(lR.domElement);
  lScene = new THREE.Scene(); lScene.background = new THREE.Color(0x161b20); lScene.environment = new THREE.PMREMGenerator(lR).fromScene(new THREE.RoomEnvironment(), 0.04).texture;
  lScene.add(new THREE.HemisphereLight(0xffffff, 0x2a3440, 0.6)); const sn = new THREE.DirectionalLight(0xffffff, 0.9); sn.position.set(30, 60, 40); lScene.add(sn);
  lCam = new THREE.PerspectiveCamera(38, 1, 0.1, 3000); lCtl = new THREE.OrbitControls(lCam, lR.domElement); lCtl.enableDamping = true; lClock = new THREE.Clock();
  lLR = new THREE.CSS2DRenderer(); lLR.domElement.className = 'labels'; host.appendChild(lLR.domElement);
  new ResizeObserver(() => { const w = host.clientWidth, h = host.clientHeight; lR.setSize(w, h, false); lLR.setSize(w, h); lCam.aspect = w / Math.max(1, h); lCam.updateProjectionMatrix(); }).observe(host);
  lR.setAnimationLoop(() => { if ($('#lay').hidden || $('#lView').hidden) return; const dt = lClock.getDelta(); if (lMixer) lMixer.update(dt); lCtl.update(); lR.render(lScene, lCam); lLR.render(lScene, lCam); if (lLbl.length && $('#lLabels').checked && ++lTick % 4 === 0) declutter(lLbl); });
}
function build3D() {
  if (!LY.flat) { lSt('Add a drawing first.', true); return; }
  const used = Object.values(LY.roles).filter((r) => r !== 'ignore').length; if (!used) { lSt('Give at least one layer a role (walls, ducts, lights…).', true); return; }
  init3D(); showTab('3d');
  const t0 = performance.now(), num = (id) => parseFloat($(id).value);
  const cfg = { crop: LY.crop, roles: LY.roles, heights: { ceiling: num('#lCeil'), ductBottom: num('#lDuct'), slabAbove: num('#lSlab') }, cutWalls: num('#lCut'), title: LY.drawings.map((d) => d.name.replace(/\.(dwg|dxf)$/i, '')).join(' + ') };
  if (LY.built) { lScene.remove(LY.built.root); LY.built.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); lLbl.forEach((l) => l.obj.remove(l.o)); }
  const r = L2G.build(THREE, LY.flat, cfg); LY.built = r; lScene.add(r.root);
  lLbl = []; const anchor = new THREE.Group(); r.root.add(anchor);
  r.labels.forEach((l) => { const d = document.createElement('div'); d.className = 'lbl' + (l.kind === 'room' ? ' sub' : ''); d.textContent = l.text; if (l.title) d.title = l.title; const o = new THREE.CSS2DObject(d); o.position.set(...l.pos); (l.kind === 'duct' ? r.groups.ducts : r.groups.shell).add(o); lLbl.push({ el: d, obj: o, o, pri: l.kind === 'duct' ? 1000 : 10, dy: 0 }); });
  lMixer = new THREE.AnimationMixer(r.root); lActions = {}; r.clips.forEach((c) => (lActions[c.name] = lMixer.clipAction(c)));
  lSync(); r.groups.ceil.visible = $('#lCeilOn').checked; lLR.domElement.style.display = $('#lLabels').checked ? '' : 'none';
  const sz = r.box.getSize(new THREE.Vector3()), c = r.box.getCenter(new THREE.Vector3()), dir = new THREE.Vector3(0.3, 0.8, 0.75).normalize();
  // the whole floor fits the window: step back until all corners of the box are inside
  lCam.aspect = $('#lView').clientWidth / Math.max(1, $('#lView').clientHeight); lCam.updateProjectionMatrix();
  let d = 5; for (; d < 2500; d *= 1.04) { lCam.position.copy(c).addScaledVector(dir, d); lCam.lookAt(c); lCam.updateMatrixWorld(); let ok = true; for (let i = 0; i < 4 && ok; i++) { const q = new THREE.Vector3(c.x + (i & 1 ? 0.5 : -0.5) * sz.x, c.y, c.z + (i & 2 ? 0.5 : -0.5) * sz.z).project(lCam); ok = Math.abs(q.x) < 0.96 && Math.abs(q.y) < 0.9 && q.z < 1; } if (ok) break; }
  lCam.near = Math.max(0.1, d / 800); lCam.updateProjectionMatrix(); lCtl.target.copy(c); lCtl.update();
  const s = r.stats; $('#lWarn').innerHTML = ''; r.warn.forEach((w) => { const e = document.createElement('li'); e.textContent = w; $('#lWarn').appendChild(e); }); $('#lWarn').hidden = !r.warn.length;
  showKey('#lLegend', r.legend);
  const pl = (n, one, many) => (n ? [n + ' ' + (n === 1 ? one : many)] : []);
  $('#lStats').textContent = [...pl(s.walls, 'wall piece', 'wall pieces'), ...pl(s.glazing, 'glazing panel', 'glazing panels'), ...pl(s.columns, 'column', 'columns'), ...(s.ducts ? [`${s.ducts} duct runs (${s.ductTagged} sized from their tags, ${s.bod} at their BOD level)`] : []), ...pl(s.fittings, 'duct fitting', 'elbows, reducers and branches'), ...pl((s.flex || 0) + (s.flexDrawn || 0), 'flexible duct', 'flexible ducts'), ...pl(s.pipes, 'pipe run', 'pipe runs'), ...pl(s.pipeFittings, 'pipe fitting', 'pipe elbows and tees'), ...pl(s.valves, 'valve', 'valves and strainers'), ...pl(s.diffusers, 'diffuser or grille', 'diffusers and grilles'), ...pl(s.lights, 'light fitting', 'light fittings'), ...pl(s.cables, 'cable piece', 'cable pieces'), ...Object.entries(s.kinds || {}).map(([k, n]) => n + ' × ' + k.replace(/^[A-Z](?=[a-z])/, (q) => q.toLowerCase())), `built in ${((performance.now() - t0) / 1000).toFixed(1)} s`].join(' · ');
  lSt('Built. Check the model, change roles or heights and build again, then download the .glb.');
}
function lSync() {
  const ex = $('#lExplode').checked, air = $('#lAir').checked;
  ['Exploded', 'FlueGas', 'Equipment'].forEach((n) => { const a = lActions[n]; if (!a) return; const on = n === 'Exploded' ? ex : air && !ex; if (on && !a.isRunning()) { a.reset(); a.play(); } else if (!on && a.isRunning()) a.stop(); });
  if (LY.built) LY.built.groups.flows.visible = air;
}
function showTab(t) { $('#lPlanWrap').hidden = t !== 'plan'; $('#lView').hidden = t !== '3d'; $('#lTabPlan').classList.toggle('on', t === 'plan'); $('#lTab3d').classList.toggle('on', t === '3d'); if (t === 'plan') requestAnimationFrame(drawPlan); }
function lGlb(noEq) {
  return new Promise((res, rej) => {
    const r = LY.built; if (!r) return rej(new Error('Build the 3D model first.'));
    const keep = r.groups.flows.visible, E = r.groups.equipment, par = E.parent; r.groups.flows.visible = true; if (noEq) par.remove(E);
    lMixer.stopAllAction(); r.root.updateMatrixWorld(true);
    new THREE.GLTFExporter().parse(r.root, (b) => { r.groups.flows.visible = keep; if (noEq) par.add(E); lSync(); res(b); }, (e) => { r.groups.flows.visible = keep; if (noEq) par.add(E); lSync(); rej(e); }, { binary: true, animations: noEq ? r.clips.filter((c) => c.name !== 'Equipment') : r.clips, onlyVisible: true });
  });
}
const lName = () => (LY.drawings[0] ? LY.drawings[0].name.replace(/\.(dwg|dxf)$/i, '') : 'floor').replace(/[^\w.-]+/g, '_').slice(0, 60);
function openLay() { $('#lay').hidden = false; if (!LY.inited) { LY.inited = true; initPlan(); } showTab(LY.built ? '3d' : 'plan'); setTimeout(() => $('#lClose').focus(), 0); }
function closeLay() { $('#lay').hidden = true; $('#bLay').focus(); }
$('#bLay').addEventListener('click', openLay);
$('#lClose').addEventListener('click', closeLay);
$('#lay').addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLay(); });
async function addDrawings(files) {
  for (const f of files) {
    if (/\.pdf$/i.test(f.name)) { lSt(f.name + ': a scanned PDF has no lines to read — please use the DWG of the same sheet.', true); continue; }
    try { lSt(f.name + ': loading the DWG reader…'); $('#lEmpty').querySelector('p').textContent = 'Reading ' + f.name + '… (the status is shown at the bottom left)'; const t0 = performance.now(); const flat = await readDrawing(f); const tag = /HVA|HVAC|MECH|DUCT/i.test(f.name) ? 'HVAC' : /LIGHT|ELE|ELEC/i.test(f.name) ? 'Lighting' : /ARC|ARCH/i.test(f.name) ? 'Architecture' : 'Drawing ' + (LY.drawings.length + 1);
      LY.drawings.push({ name: f.name, tag: LY.drawings.some((d) => d.tag === tag) ? tag + ' ' + (LY.drawings.length + 1) : tag, flat }); const c0 = LY.crop; lMerge(); const cN = L2G.autoCrop(flat), k = flat.u / LY.drawings[0].flat.u, apart = LY.drawings.length > 1 && c0 && (cN[0] * k > c0[2] || cN[2] * k < c0[0] || cN[1] * k > c0[3] || cN[3] * k < c0[1]);
      if (apart) { lSt(`${f.name} lies somewhere else than the first drawing, so it is not the same floor or not the same origin. For a new floor, remove the first drawing in step 1.`, true); continue; }
      lSt(`${f.name} read in ${((performance.now() - t0) / 1000).toFixed(1)} s. Check the area (orange box) and the layer roles, then Build 3D.`);
    } catch (err) { lSt(f.name + ': ' + err.message, true); $('#lEmpty').querySelector('p').textContent = f.name + ': ' + err.message; }
  }
}
$('#lFile').addEventListener('change', async (e) => { await addDrawings(Array.from(e.target.files || [])); e.target.value = ''; });
$('#lFile2').addEventListener('change', async (e) => { await addDrawings(Array.from(e.target.files || [])); e.target.value = ''; });
(function () {
  const w = $('#lPlanWrap');
  ['dragenter', 'dragover'].forEach((t) => w.addEventListener(t, (e) => { e.preventDefault(); w.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((t) => w.addEventListener(t, () => w.classList.remove('over')));
  w.addEventListener('drop', (e) => { e.preventDefault(); addDrawings(Array.from(e.dataTransfer.files || [])); });
})();
$('#lSample').addEventListener('click', () => { closeLay(); loadFloor(); });
$('#lFilter').addEventListener('input', renderLayers); $('#lUsed').addEventListener('change', renderLayers);
$('#lAuto').addEventListener('click', () => { if (!LY.flat) return; LY.crop = L2G.refineCrop(LY.flat, L2G.autoCrop(LY.flat), LY.roles); LY.stats = L2G.layerStats(LY.flat, LY.crop); fitPlan(); drawPlan(); showCrop(); renderLayers(); });
$('#lBox').addEventListener('click', () => { LY.drawBox = !LY.drawBox; $('#lBox').classList.toggle('on', LY.drawBox); showTab('plan'); lSt(LY.drawBox ? 'Drag a box around the floor on the plan (Shift+drag also works at any time).' : ''); });
$('#lFitPlan').addEventListener('click', () => { fitPlan(); drawPlan(); });
$('#lBuild').addEventListener('click', build3D);
$('#lUnit').addEventListener('change', () => { lMerge(); });
$('#lTabPlan').addEventListener('click', () => showTab('plan')); $('#lTab3d').addEventListener('click', () => { if (!LY.built) build3D(); else showTab('3d'); });
['#lExplode', '#lAir'].forEach((id) => $(id).addEventListener('change', lSync));
$('#lCeilOn').addEventListener('change', () => { if (LY.built) LY.built.groups.ceil.visible = $('#lCeilOn').checked; });
$('#lLabels').addEventListener('change', () => { if (lLR) lLR.domElement.style.display = $('#lLabels').checked ? '' : 'none'; });
$('#lGlb').addEventListener('click', async () => { try { const b = await lGlb(); await save(lName() + '.glb', new Blob([b], { type: 'model/gltf-binary' })); lSt('Downloaded ' + lName() + '.glb (' + (b.byteLength / 1048576).toFixed(1) + ' MB).'); } catch (e) { lSt(e.message, true); } });
$('#lAsm').addEventListener('click', async () => {
  const w = window.open('', 'p2g-ae');   // inside the click, so it is not blocked; openAE() reuses it
  try {
    const b = await lGlb(true); let s = ''; const u = new Uint8Array(b); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    const key = lName().replace(/[^\w-]+/g, '_').slice(0, 40) || 'floor';
    await openAE({ meta: { title: lName(), units: 'm' }, parts: [{ id: key, type: 'glb', label: lName(), size: [], pos: [0, 0, 0], params: { asset: key } }].concat(LY.built.eqParts.map((p, i) => Object.assign({ id: p.type + '_' + (i + 1) }, p))), flows: {}, assets: { [key]: 'data:model/gltf-binary;base64,' + btoa(s) } }, w);
    lSt('Opened in the Assembly editor (its own tab).');
  } catch (e) { if (w) w.close(); lSt(e.message, true); }
});
$('#lSave').addEventListener('click', () => { const o = { crop: LY.crop, roles: Object.fromEntries(Object.entries(LY.roles).filter(([, v]) => v !== 'ignore')), heights: { ceiling: +$('#lCeil').value, ductBottom: +$('#lDuct').value, slabAbove: +$('#lSlab').value }, cutWalls: +$('#lCut').value, drawings: LY.drawings.map((d) => d.name) }; save(lName() + '-layout-settings.json', new Blob([JSON.stringify(o, null, 1)], { type: 'application/json' })); });
$('#lLoad').addEventListener('change', async (e) => {
  const f = e.target.files && e.target.files[0]; if (!f) return;
  try { const o = JSON.parse(await f.text()); if (o.crop) LY.crop = o.crop; if (o.roles) { Object.keys(LY.roles).forEach((k) => (LY.roles[k] = 'ignore')); Object.assign(LY.roles, o.roles); } if (o.heights) { $('#lCeil').value = o.heights.ceiling; $('#lDuct').value = o.heights.ductBottom; $('#lSlab').value = o.heights.slabAbove; } if (o.cutWalls != null) $('#lCut').value = o.cutWalls;
    if (LY.flat) { LY.stats = L2G.layerStats(LY.flat, LY.crop); renderLayers(); fitPlan(); drawPlan(); showCrop(); } lSt('Settings loaded' + (o.drawings ? ' (made for ' + o.drawings.join(', ') + ')' : '') + '.'); } catch (err) { lSt('Settings not loaded: ' + err.message, true); }
  e.target.value = '';
});
window.__l2g = LY; LY.look = (c, t) => { lCam.position.set(...c); lCtl.target.set(...t); lCtl.update(); };   // tests
