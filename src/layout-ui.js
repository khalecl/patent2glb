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
function lUnits() { const v = $('#lUnit').value; LY.drawings.forEach((d) => { if (v === 'auto') { d.det = d.det || L2G.detectUnits(d.flat); d.flat.u = d.det.u; d.flat.tagK = d.det.tagK; } else { d.flat.u = LU[v]; d.flat.tagK = v === 'in' || v === 'ft' ? 25.4 : 1; } }); const d = lOn()[0]; $('#lUnitNote').textContent = d ? (v === 'auto' ? `Found: ${unitName(d.flat.u)}${d.det.changed ? ' — the file says ' + unitName(L2G.unitScale(d.flat.units)) + ', but ' + d.det.why : ''}` : '') : ''; }
const L_MARK = ['#ff6a1a', '#1e9bff', '#2fb36a', '#b36bff', '#e0b21a', '#ef5da8', '#19b8b8', '#8a94a0'], lOn = () => LY.drawings.filter((d) => !d.off);
function lKeep() { if (!LY.flat || !LY.own) return; LY.flat.layers.forEach((n, i) => { const o = LY.own[i]; if (o && LY.roles[n] != null) o.d.roles[o.n] = LY.roles[n]; }); }
function lMerge() {
  lKeep(); lUnits(); const on = lOn(); LY.drawings.forEach((d) => { d.roles = d.roles || {}; d.mark = d.mark || L_MARK.find((c) => !LY.drawings.some((o) => o.mark === c)) || L_MARK[0]; });
  if (!LY.drawings.length) LY.crop = null;   // a new drawing starts clean
  LY.roles = {}; LY.flat = on.length ? L2G.merge(on.map((d, i) => ({ tag: 'D' + (i + 1), flat: d.flat }))) : null; LY.paths = null; LY.hover = -1; lDrop3D();
  if (!LY.flat) { LY.own = null; renderDrawings(); renderLayers(); drawPlan(); showCrop(); return; }
  LY.own = on.flatMap((d) => d.flat.layers.map((n) => ({ d, n }))); const u = L2G.unitOf(LY.flat); if (LY.crop && LY.cropU && Math.abs(LY.cropU / u - 1) > 1e-6) LY.crop = LY.crop.map((v) => (v * LY.cropU) / u); LY.cropU = u;
  const auto = !LY.crop; if (auto) LY.crop = L2G.autoCrop(LY.flat);
  LY.stats = L2G.layerStats(LY.flat, LY.crop); const known = {}; LY.flat.layers.forEach((n, i) => { const q = LY.own[i], v = q.d.roles[q.n]; if (v != null) known[n] = v; });
  LY.flat.layers.forEach((n, i) => { LY.roles[n] = known[n] || L2G.guessRole(n, LY.stats[i]); });
  Object.assign(LY.roles, L2G.suggestDucts(LY.flat, LY.crop, LY.roles), known);
  if (auto) { LY.crop = L2G.refineCrop(LY.flat, LY.crop, LY.roles); LY.stats = L2G.layerStats(LY.flat, LY.crop); }
  L2G.suggestWalls(LY.flat, LY.crop, LY.roles).forEach((n) => { if (!known[n]) LY.roles[n] = 'wall'; });
  lKeep(); renderDrawings(); renderLayers(); fitPlan(); drawPlan(); showCrop();
}
function lDrop3D() { if (LY.built) { lScene.remove(LY.built.root); LY.built.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); lLbl.forEach((l) => l.obj.remove(l.o)); lLbl = []; LY.built = null; } $('#lStats').textContent = ''; $('#lWarn').hidden = true; $('#lLegend').hidden = true; if (!$('#lView').hidden) showTab('plan'); }
function renderDrawings() {
  const box = $('#lDrawings'); box.innerHTML = '';
  LY.drawings.forEach((d, i) => {
    const r = document.createElement('div'); r.className = 'arow ldraw' + (d.off ? ' off' : '');
    const c = document.createElement('input'); c.type = 'checkbox'; c.checked = !d.off; c.setAttribute('aria-label', 'Use ' + d.tag); c.title = 'Use this drawing'; c.addEventListener('change', () => { lKeep(); d.off = !c.checked; lMerge(); lTouch(); });
    const m = document.createElement('i'); m.className = 'lmark'; m.style.background = d.mark;
    const t = document.createElement('input'); t.type = 'text'; t.value = d.tag; t.setAttribute('aria-label', 'Name of drawing ' + (i + 1)); t.addEventListener('change', () => { d.tag = t.value.trim() || 'Drawing ' + (i + 1); t.value = d.tag; renderLayers(); lTouch(); });
    const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Remove'; b.setAttribute('aria-label', 'Remove ' + d.tag); b.addEventListener('click', () => { lKeep(); LY.drawings.splice(i, 1); lMerge(); lTouch(); });
    const s = document.createElement('span'); s.className = 'small'; s.textContent = d.name; s.title = `${d.flat.layers.length} layers, ${d.flat.segL.length.toLocaleString()} lines, ${d.flat.ins.length.toLocaleString()} blocks`;
    r.append(c, m, t, b, s); box.appendChild(r);
  });
}
/* layers, one group for each thing they are; what is not used stays folded at the end */
function renderLayers() {
  const box = $('#lLayers'), open = new Set(Array.from(box.querySelectorAll('details[open]'), (d) => d.dataset.k)); box.innerHTML = ''; if (!LY.flat) { $('#lLayerNote').textContent = 'Add a drawing first.'; return; }
  const q = $('#lFilter').value.trim().toUpperCase(), many = LY.drawings.length > 1, rows = LY.flat.layers.map((n, i) => ({ n, i, o: LY.own[i], st: LY.stats[i], tot: LY.stats[i].seg + LY.stats[i].ins + LY.stats[i].txt })).filter((r) => r.tot), used = rows.filter((r) => LY.roles[r.n] !== 'ignore').length;
  $('#lLayerNote').textContent = `${used} layers are used in the 3D model. The other ${rows.length - used} (furniture, text, dimensions…) are left out. Open a group to change a layer.`;
  Object.entries(L2G.ROLES).filter(([k]) => k !== 'ignore').concat([['ignore', L2G.ROLES.ignore]]).forEach(([k, R]) => {
    const G = rows.filter((r) => LY.roles[r.n] === k && (!q || r.o.n.toUpperCase().includes(q))).sort((a, b) => b.tot - a.tot); if (!G.length) return;
    const D = document.createElement('details'); D.className = 'lgrp'; D.dataset.k = k; const S = document.createElement('summary'), sw = document.createElement('i'), ct = document.createElement('span'); sw.style.background = R.color; ct.textContent = G.length; S.append(sw, k === 'ignore' ? 'Not used' : R.label, ct); const B = document.createElement('div'); D.append(S, B);
    let filled = false; const fill = () => { if (filled) return; filled = true; G.slice(0, 300).forEach((r) => B.appendChild(layerRow(r, many, G))); }; D.addEventListener('toggle', () => { if (D.open) fill(); }); if (q || open.has(k)) { D.open = true; fill(); }
    S.addEventListener('mouseenter', () => { LY.hover = G.map((r) => r.i); drawPlan(); }); S.addEventListener('mouseleave', () => { LY.hover = -1; drawPlan(); }); box.appendChild(D);
  });
}
function layerRow(r, many, G) {
  const d = document.createElement('div'); d.className = 'lrow'; const last = (n) => n.split('$0$').pop(), twin = G.some((g) => g !== r && last(g.o.n) === last(r.o.n) && g.o.d === r.o.d);
  const nm = document.createElement('span'); nm.className = 'ln'; nm.textContent = last(r.o.n); nm.title = r.o.n;
  const ct = document.createElement('span'); ct.className = 'small'; ct.textContent = [many && r.o.d.tag, twin && r.o.n.includes('$0$') && 'from ' + r.o.n.split('$0$').slice(0, -1).pop(), r.st.seg && r.st.seg.toLocaleString() + ' lines', r.st.ins && r.st.ins + ' blocks', r.st.txt && r.st.txt + ' texts'].filter(Boolean).join(' · ');
  const sel = document.createElement('select'); sel.setAttribute('aria-label', 'What layer ' + last(r.o.n) + ' is');
  Object.entries(L2G.ROLES).forEach(([k, v]) => { const o = document.createElement('option'); o.value = k; o.textContent = k === 'ignore' ? 'Not used' : v.label; sel.appendChild(o); });
  sel.value = LY.roles[r.n]; sel.addEventListener('change', () => { LY.roles[r.n] = sel.value; lKeep(); lTouch(); renderLayers(); drawPlan(); });
  d.addEventListener('mouseenter', () => { LY.hover = [r.i]; drawPlan(); }); d.addEventListener('mouseleave', () => { LY.hover = -1; drawPlan(); });
  const top = document.createElement('div'); top.className = 'lt'; if (many) { const m = document.createElement('i'); m.className = 'lmark'; m.style.background = r.o.d.mark; top.append(m); } top.append(nm); d.append(top, ct, sel); return d;
}
/* ---- projects: kept in this browser (IndexedDB), or as a file ---- */
const LP = {
  db: null, id: null, dirty: false,
  open() { return this.db || (this.db = new Promise((res, rej) => { const q = indexedDB.open('p2g-layout', 1); q.onupgradeneeded = () => { q.result.createObjectStore('list', { keyPath: 'id' }); q.result.createObjectStore('data', { keyPath: 'id' }); }; q.onsuccess = () => res(q.result); q.onerror = () => { this.db = null; rej(q.error); }; })); },
  async tx(mode, fn) { const db = await this.open(); return new Promise((res, rej) => { const t = db.transaction(['list', 'data'], mode), o = fn(t.objectStore('list'), t.objectStore('data')); t.oncomplete = () => res(o && o.result); t.onerror = t.onabort = () => rej(t.error || new Error('not enough space in this browser')); }); },
  state() { lKeep(); return { v: 1, name: $('#lProj').value.trim() || 'Floor', crop: LY.crop, cropU: LY.cropU, unit: $('#lUnit').value, heights: ['#lCeil', '#lDuct', '#lSlab', '#lCut'].map((i) => +$(i).value), drawings: LY.drawings.map((d) => ({ name: d.name, tag: d.tag, off: !!d.off, mark: d.mark, roles: d.roles, flat: d.flat })) }; }
};
function lTouch(v = true) { LP.dirty = v; $('#lDirty').textContent = LY.drawings.length ? (v ? 'Not saved yet' : 'Saved') : ''; }
function lAsk(title, text, name, btns) {
  return new Promise((res) => { const D = $('#lAsk'), B = $('#lAskB'); $('#lAskT').textContent = title; $('#lAskP').textContent = text; $('#lAskP').hidden = !text; $('#lAskN').hidden = name == null; $('#lAskI').value = name || ''; B.innerHTML = ''; let out = null;
    btns.forEach(([k, t, go]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; if (go) b.className = 'go'; b.addEventListener('click', () => { out = k; D.close(); }); B.appendChild(b); });
    $('#lAskI').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); out = btns[0][0]; D.close(); } }; D.onclose = () => res(out && { k: out, name: $('#lAskI').value.trim() }); D.showModal(); if (name != null) $('#lAskI').select(); });
}
async function lSaveProject(as) {
  if (!LY.drawings.length) { lSt('Add a drawing first, then save the project.', true); return false; }
  const cur = $('#lProj').value.trim() || lName().replace(/_/g, ' '); if (as || !LP.id) { const a = await lAsk(as ? 'Save as a new project' : 'Save project', 'The drawings, the layers, the area and the heights are saved together.', as && LP.id ? cur + ' (copy)' : cur, [['save', 'Save', true], ['no', 'Cancel']]); if (!a || a.k !== 'save') return false; $('#lProj').value = a.name || cur; LP.id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  const s = LP.state(), id = LP.id; try { await LP.tx('readwrite', (l, d) => { l.put({ id, name: s.name, when: Date.now(), drawings: s.drawings.map((q) => q.tag) }); d.put(Object.assign({ id }, s)); }); lTouch(false); lSt(`Project “${s.name}” saved in this browser.`); return true; } catch (e) { lSt('Not saved: ' + ((e && e.message) || e) + '. Download the project file instead (My projects).', true); return false; }
}
async function lLeave() { if (!LY.drawings.length || !LP.dirty) return true; const a = await lAsk('Save this project first?', 'The drawings and settings on screen are not saved yet.', null, [['save', 'Save', true], ['drop', 'Don’t save'], ['no', 'Cancel']]); if (!a || a.k === 'no') return false; return a.k === 'drop' || lSaveProject(); }
function lClear() { LY.drawings = []; LY.flat = null; LY.own = null; LY.crop = null; LY.cropU = null; LP.id = null; $('#lProj').value = ''; $('#lUnit').value = 'auto'; ['2.8', '3.05', '4.2', '1.2'].forEach((v, i) => ($(['#lCeil', '#lDuct', '#lSlab', '#lCut'][i]).value = v)); $('#lFilter').value = ''; lMerge(); lTouch(false); showTab('plan'); }
function lRestore(s, id) { lClear(); LP.id = id || null; LY.drawings = s.drawings.map((d) => Object.assign({}, d)); LY.crop = s.crop; LY.cropU = s.cropU; $('#lProj').value = s.name; $('#lUnit').value = s.unit || 'auto'; (s.heights || []).forEach((v, i) => ($(['#lCeil', '#lDuct', '#lSlab', '#lCut'][i]).value = v)); lMerge(); lTouch(!id); lSt(`Project “${s.name}” opened. Press Build 3D.`); }
const b64 = (a) => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }, un64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;
async function lToFile(s) { const j = JSON.stringify(Object.assign({}, s, { p2g: 'floor', drawings: s.drawings.map((d) => Object.assign({}, d, { flat: Object.assign({}, d.flat, { seg: b64(d.flat.seg), segL: b64(d.flat.segL) }) })) })); await save(s.name.replace(/[^\w.-]+/g, '_').slice(0, 60) + '.p2gfloor', await new Response(new Blob([j]).stream().pipeThrough(new CompressionStream('gzip'))).blob()); }
async function lFromFile(f) { const s = JSON.parse(await new Response(f.stream().pipeThrough(new DecompressionStream('gzip'))).text()); if (s.p2g !== 'floor' || !Array.isArray(s.drawings)) throw new Error('this is not a floor project file'); s.drawings.forEach((d) => { d.flat.seg = new Float64Array(un64(d.flat.seg)); d.flat.segL = new Uint32Array(un64(d.flat.segL)); }); return s; }
async function lListProjects() {
  const box = $('#lPrjL'); let L = []; try { L = (await LP.tx('readonly', (l) => l.getAll())) || []; } catch (e) { $('#lPrjS').textContent = 'This browser does not allow saved projects; use project files.'; } box.innerHTML = ''; if (!L.length) { const p = document.createElement('p'); p.textContent = 'No saved projects yet. Press Save after adding your drawings.'; box.appendChild(p); }
  L.sort((a, b) => b.when - a.when).forEach((p) => {
    const r = document.createElement('div'); r.className = 'arow' + (p.id === LP.id ? ' on' : ''); r.style.cursor = 'default'; r.style.flexWrap = 'wrap'; const t = document.createElement('div'); t.style.cssText = 'flex:1;min-width:12em'; const n = document.createElement('b'); n.textContent = p.name; const i = document.createElement('div'); i.className = 'small'; i.textContent = new Date(p.when).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) + ' · ' + p.drawings.join(', '); t.append(n, i); r.append(t);
    const B = (x, fn, go) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = x; if (go) b.className = 'go'; b.setAttribute('aria-label', x + ' ' + p.name); b.addEventListener('click', () => fn(b).catch((e) => ($('#lPrjS').textContent = String((e && e.message) || e)))); r.append(b); }, get = () => LP.tx('readonly', (l, d) => d.get(p.id));
    B('Open', async () => { $('#lPrj').close(); if (!(await lLeave())) return; lRestore(await get(), p.id); }, true); B('Download', async () => { await lToFile(await get()); $('#lPrjS').textContent = 'Project file downloaded.'; });
    B('Delete', async (b) => { if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Delete for good?'; return; } b.textContent = 'Deleting…'; b.disabled = true; await LP.tx('readwrite', (l, d) => { l.delete(p.id); d.delete(p.id); }); if (LP.id === p.id) { LP.id = null; lTouch(); } lListProjects(); }); box.appendChild(r);
  });
}
$('#lNew').addEventListener('click', async () => { if (!LY.drawings.length) { lClear(); return; } if (!(await lLeave())) return; lClear(); lSt('New project. Add the drawings of the floor.'); });
$('#lSaveP').addEventListener('click', () => lSaveProject()); $('#lSaveAs').addEventListener('click', () => lSaveProject(true));
$('#lOpenP').addEventListener('click', () => { $('#lPrjS').textContent = ''; lListProjects(); $('#lPrj').showModal(); }); $('#lPrjX').addEventListener('click', () => $('#lPrj').close());
$('#lPrjF').addEventListener('change', async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const s = await lFromFile(f); $('#lPrj').close(); if (await lLeave()) lRestore(s); } catch (err) { $('#lPrjS').textContent = 'Not opened: ' + err.message; } });
$('#lProj').addEventListener('input', () => lTouch()); ['#lCeil', '#lDuct', '#lSlab', '#lCut'].forEach((i) => $(i).addEventListener('change', () => lTouch()));
window.addEventListener('beforeunload', (e) => { if (LY.drawings.length && LP.dirty) { e.preventDefault(); e.returnValue = ''; } });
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
  const hv = (i) => Array.isArray(LY.hover) && LY.hover.includes(i); order.forEach((i) => { const r = LY.roles[LY.flat.layers[i]]; g.strokeStyle = hv(i) ? '#ff5ad1' : r === 'ignore' ? 'rgba(120,135,150,.28)' : L2G.ROLES[r].color; g.lineWidth = (hv(i) ? 3 : r === 'ignore' ? 1 : 1.4) / v.s; g.stroke(P[i]); });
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
  c.addEventListener('pointerup', () => { if (drag && drag.box) { LY.drawBox = false; $('#lBox').classList.remove('on'); LY.stats = L2G.layerStats(LY.flat, LY.crop); renderLayers(); lTouch(); lSt('Area set. Build the 3D model when the layers look right.'); } drag = null; });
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
  r.labels.forEach((l) => { const d = document.createElement('div'); d.className = 'lbl' + (l.kind === 'room' ? ' sub' : ''); d.textContent = l.text; if (l.title) d.title = l.title; const o = new THREE.CSS2DObject(d); o.position.set(...l.pos); (l.kind === 'duct' ? r.groups.ducts : r.groups.shell).add(o); lLbl.push({ el: d, obj: o, o, pri: l.kind === 'board' ? 1200 : l.kind === 'duct' ? 1000 : 10, dy: 0 }); });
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
  $('#lStats').textContent = [...pl(s.walls, 'wall piece', 'wall pieces'), ...pl(s.glazing, 'glazing panel', 'glazing panels'), ...pl(s.columns, 'column', 'columns'), ...(s.ducts ? [`${s.ducts} duct runs (${s.ductTagged} sized from their tags, ${s.bod} at their BOD level)`] : []), ...pl(s.fittings, 'duct fitting', 'elbows, reducers and branches'), ...pl((s.flex || 0) + (s.flexDrawn || 0), 'flexible duct', 'flexible ducts'), ...(s.pipes ? [`${s.pipeLen} m of pipe in ${s.pipes} runs`] : []), ...pl(s.pipeFittings, 'pipe fitting', 'pipe elbows and tees'), ...pl(s.risers, 'riser', 'risers'), ...pl(s.valves, 'valve', 'valves and strainers'), ...pl(s.diffusers, 'diffuser or grille', 'diffusers and grilles'), ...pl(s.lights, 'light fitting', 'light fittings'), ...pl(s.cables, 'cable piece', 'cable pieces'), ...(s.trays ? [`${s.trayLen} m of cable tray`] : []), ...Object.entries(s.kinds || {}).map(([k, n]) => n + ' × ' + k.replace(/^[A-Z](?=[a-z])/, (q) => q.toLowerCase())), `built in ${((performance.now() - t0) / 1000).toFixed(1)} s`].join(' · ');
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
    const keep = r.groups.flows.visible, Q = [r.groups.equipment, r.groups.boards].map((E) => [E, E.parent]); r.groups.flows.visible = true; if (noEq) Q.forEach(([E, par]) => par.remove(E));
    lMixer.stopAllAction(); r.root.updateMatrixWorld(true);
    new THREE.GLTFExporter().parse(r.root, (b) => { r.groups.flows.visible = keep; if (noEq) Q.forEach(([E, par]) => par.add(E)); lSync(); res(b); }, (e) => { r.groups.flows.visible = keep; if (noEq) Q.forEach(([E, par]) => par.add(E)); lSync(); rej(e); }, { binary: true, animations: noEq ? r.clips.filter((c) => c.name !== 'Equipment') : r.clips, onlyVisible: true });
  });
}
const lName = () => ($('#lProj').value.trim() ? $('#lProj').value.trim() : LY.drawings[0] ? LY.drawings[0].name.replace(/\.(dwg|dxf)$/i, '') : 'floor').replace(/[^\w.-]+/g, '_').slice(0, 60);
function openLay() { $('#lay').hidden = false; if (!LY.inited) { LY.inited = true; initPlan(); } showTab(LY.built ? '3d' : 'plan'); setTimeout(() => $('#lClose').focus(), 0); }
function closeLay() { $('#lay').hidden = true; $('#bLay').focus(); }
$('#bLay').addEventListener('click', openLay);
$('#lClose').addEventListener('click', closeLay);
$('#lay').addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLay(); });
async function addDrawings(files) {
  for (const f of files) {
    if (/\.pdf$/i.test(f.name)) { lSt(f.name + ': a scanned PDF has no lines to read — please use the DWG of the same sheet.', true); continue; }
    try { lSt(f.name + ': loading the DWG reader…'); $('#lEmpty').querySelector('p').textContent = 'Reading ' + f.name + '… (the status is shown at the bottom left)'; const t0 = performance.now(); const flat = await readDrawing(f); const tag = /CHW|CHILL|PIPE|PIPING|PLUMB/i.test(f.name) ? 'Piping' : /FIRE|SPRINK/i.test(f.name) ? 'Firefighting' : /HVA|HVAC|MECH|DUCT/i.test(f.name) ? 'HVAC' : /POWER|ELE|ELEC/i.test(f.name) ? 'Electrical' : /LIGHT/i.test(f.name) ? 'Lighting' : /ARC|ARCH/i.test(f.name) ? 'Architecture' : 'Drawing ' + (LY.drawings.length + 1);
      LY.drawings.push({ name: f.name, tag: LY.drawings.some((d) => d.tag === tag) ? tag + ' ' + (LY.drawings.length + 1) : tag, flat }); const c0 = LY.crop; lMerge(); lTouch(); const D = LY.drawings[LY.drawings.length - 1]; if (/^Drawing/.test(D.tag)) { const sum = (re) => LY.own.reduce((s, q, i) => s + (q.d === D && re.test(D.roles[q.n] || '') ? LY.stats[i].seg + 20 * LY.stats[i].ins : 0), 0), mep = [['Ducts', sum(/^(duct|flex)/)], ['Piping', sum(/^pipe/)], ['Lighting', sum(/^(light|cable)/)], ['Firefighting', sum(/^sprinkler/)]].sort((x, y) => y[1] - x[1])[0], g = mep[1] > 60 ? mep[0] : sum(/^(wall|glazing|column)/) ? 'Architecture' : ''; if (g) { D.tag = LY.drawings.some((d) => d !== D && d.tag === g) ? g + ' ' + LY.drawings.length : g; renderDrawings(); renderLayers(); } } const cN = L2G.autoCrop(flat), k = flat.u / LY.drawings[0].flat.u, apart = lOn().length > 1 && c0 && (cN[0] * k > c0[2] || cN[2] * k < c0[0] || cN[1] * k > c0[3] || cN[3] * k < c0[1]);
      if (apart) { lSt(`${f.name} lies somewhere else than the first drawing, so it is not the same floor or not the same origin. For another floor, press New / clear at the top.`, true); continue; }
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
$('#lSample').addEventListener('click', async () => {   // a made-up floor: the two drawings are read like any other file, then built
  const b = $('#lSample'), names = ['office-floor-hvac.dxf', 'office-floor-electrical.dxf']; b.disabled = true;
  try { const F = []; for (const n of names) { lSt('Loading the sample drawing ' + n + '…'); const r = await fetch('examples/' + n); if (!r.ok) throw new Error('the sample drawings could not be loaded (' + r.status + '). Open the GitHub Pages version.'); F.push(new File([await r.blob()], n)); } await addDrawings(F); if (LY.drawings.length >= 2) { if (!$('#lProj').value) $('#lProj').value = 'Sample office floor'; build3D(); } } catch (e) { lSt(String((e && e.message) || e), true); }
  b.disabled = false;
});
$('#lFilter').addEventListener('input', renderLayers);
$('#lAuto').addEventListener('click', () => { if (!LY.flat) return; LY.crop = L2G.refineCrop(LY.flat, L2G.autoCrop(LY.flat), LY.roles); LY.stats = L2G.layerStats(LY.flat, LY.crop); fitPlan(); drawPlan(); showCrop(); renderLayers(); });
$('#lBox').addEventListener('click', () => { LY.drawBox = !LY.drawBox; $('#lBox').classList.toggle('on', LY.drawBox); showTab('plan'); lSt(LY.drawBox ? 'Drag a box around the floor on the plan (Shift+drag also works at any time).' : ''); });
$('#lFitPlan').addEventListener('click', () => { fitPlan(); drawPlan(); });
$('#lBuild').addEventListener('click', build3D);
$('#lUnit').addEventListener('change', () => { LY.cropU = null; lMerge(); lTouch(); });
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

window.__l2g = LY; LY.look = (c, t) => { lCam.position.set(...c); lCtl.target.set(...t); lCtl.update(); };   // tests
