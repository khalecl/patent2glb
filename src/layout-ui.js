/* ---------- Layout → GLB editor (building floor drawings) ---------- */
const LY = { drawings: [], flat: null, roles: {}, crop: null, stats: null, built: null, inited: false, view: { s: 1, ox: 0, oy: 0 }, paths: null, hover: -1, drawBox: false };
const LDWG = 'https://cdn.jsdelivr.net/npm/@mlightcad/libredwg-web@0.9.7';
const L_H = ['#lCeil', '#lDuct', '#lSlab', '#lCut', '#lHsock', '#lHsw', '#lHcall', '#lHexit', '#lHdoor'];   // heights, in the order saved in projects (add new ones at the end)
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
function lUnits() { const v = $('#lUnit').value; LY.drawings.forEach((d) => { if (d.pic) return; if (v === 'auto') { d.det = d.det || L2G.detectUnits(d.flat); d.flat.u = d.det.u; d.flat.tagK = d.det.tagK; } else { d.flat.u = LU[v]; d.flat.tagK = v === 'in' || v === 'ft' ? 25.4 : 1; } }); const d = lOn().find((q) => !q.pic); $('#lUnitNote').textContent = d ? (v === 'auto' ? `Found: ${unitName(d.flat.u)}${d.det.changed ? ' — the file says ' + unitName(L2G.unitScale(d.flat.units)) + ', but ' + d.det.why : ''}` : '') : ''; }
const L_MARK = ['#ff6a1a', '#1e9bff', '#2fb36a', '#b36bff', '#e0b21a', '#ef5da8', '#19b8b8', '#8a94a0'], lOn = () => LY.drawings.filter((d) => !d.off);
function lKeep() { if (!LY.flat || !LY.own) return; LY.flat.layers.forEach((n, i) => { const o = LY.own[i]; if (o && LY.roles[n] != null) o.d.roles[o.n] = LY.roles[n]; }); }
function lMerge() {
  lKeep(); lUnits(); const on = lOn(); LY.drawings.forEach((d) => { d.roles = d.roles || {}; d.mark = d.mark || L_MARK.find((c) => !LY.drawings.some((o) => o.mark === c)) || L_MARK[0]; });
  if (!LY.drawings.length) LY.crop = null;   // a new drawing starts clean
  LY.roles = {}; LY.flat = on.length ? L2G.merge(on.map((d, i) => ({ tag: 'D' + (i + 1), flat: d.flat }))) : null; LY.paths = null; LY.hover = -1; lDrop3D();
  if (!LY.flat) { LY.own = null; renderDrawings(); renderLayers(); drawPlan(); showCrop(); return; }
  LY.own = on.flatMap((d) => d.flat.layers.map((n) => ({ d, n }))); const u = L2G.unitOf(LY.flat); if (LY.crop && LY.cropU && Math.abs(LY.cropU / u - 1) > 1e-6) LY.crop = LY.crop.map((v) => (v * LY.cropU) / u); LY.cropU = u;
  const auto = !LY.crop; if (auto) LY.crop = L2G.autoCrop(LY.flat);
  LY.stats = L2G.layerStats(LY.flat, LY.crop); const known = {}; LY.flat.layers.forEach((n, i) => { const q = LY.own[i], v = (q.d.hand || {})[q.n]; if (v != null) known[n] = v; });
  LY.flat.layers.forEach((n, i) => { LY.roles[n] = known[n] || L2G.guessRole(n, LY.stats[i]); });
  Object.assign(LY.roles, L2G.suggestDucts(LY.flat, LY.crop, LY.roles), known);
  if (auto) { LY.crop = L2G.refineCrop(LY.flat, LY.crop, LY.roles); LY.stats = L2G.layerStats(LY.flat, LY.crop); }
  const gw = new Set(); L2G.suggestWalls(LY.flat, LY.crop, LY.roles).forEach((n) => { if (!known[n]) { LY.roles[n] = 'wall'; gw.add(n); } }); L2G.suggestWalls(LY.flat, LY.crop, LY.roles, true).forEach((n) => { if (!known[n]) LY.roles[n] = 'facade'; });
  Object.assign(LY.roles, L2G.tidyWalls(LY.flat, LY.crop, LY.roles, gw), known);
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
    r.append(c, m, t, b, s);
    if (d.pic) { s.textContent = d.name + ' · ' + (d.ok === 'auto' ? `lined up by itself (${Math.round(d.hit * 100)} % of the lines fall on the picture)` : d.ok === 'hand' ? 'lined up by hand' : d.ok === 'scale' ? 'placed at scale 1:100' : 'not lined up yet'); s.title = '';
      const o = document.createElement('div'); o.className = 'row'; o.style.cssText = 'grid-column:1/-1;margin:4px 0 0;gap:6px;flex-wrap:wrap'; const l = document.createElement('label'); l.className = 'chip'; const k = document.createElement('input'); k.type = 'checkbox'; k.checked = !!d.floor; l.append(k, ' Print it on the floor'); k.addEventListener('change', () => { LY.drawings.forEach((q) => { if (q !== d) q.floor = false; }); d.floor = k.checked; renderDrawings(); lTouch(); if (LY.built) build3D(); });
      const h = document.createElement('button'); h.type = 'button'; h.textContent = 'Line up by hand'; h.addEventListener('click', () => { LY.pick = { d, p: [] }; showTab('plan'); lPickSay(); drawPlan(); }); o.append(l, h); r.append(o); }
    box.appendChild(r);
  });
}
/* layers, one group for each thing they are; what is not used stays folded at the end */
function renderLayers() {
  const box = $('#lLayers'), open = new Set(Array.from(box.querySelectorAll('details[open]'), (d) => d.dataset.k)); box.innerHTML = ''; if (!LY.flat) { $('#lLayerNote').textContent = 'Add a drawing first.'; return; }
  const q = $('#lFilter').value.trim().toUpperCase(), many = LY.drawings.length > 1, rows = LY.flat.layers.map((n, i) => ({ n, i, o: LY.own[i], st: LY.stats[i], tot: LY.stats[i].seg + LY.stats[i].ins + LY.stats[i].txt })).filter((r) => r.tot), used = rows.filter((r) => LY.roles[r.n] !== 'ignore').length;
  $('#lLayerNote').textContent = `${used} layers are used in the 3D model. The other ${rows.length - used} (text, dimensions, details…) are left out. Open a group to change a layer.`;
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
  sel.value = LY.roles[r.n]; sel.addEventListener('change', () => { LY.roles[r.n] = sel.value; (r.o.d.hand = r.o.d.hand || {})[r.o.n] = sel.value; lKeep(); lTouch(); renderLayers(); drawPlan(); });
  d.addEventListener('mouseenter', () => { LY.hover = [r.i]; drawPlan(); }); d.addEventListener('mouseleave', () => { LY.hover = -1; drawPlan(); });
  const top = document.createElement('div'); top.className = 'lt'; if (many) { const m = document.createElement('i'); m.className = 'lmark'; m.style.background = r.o.d.mark; top.append(m); } top.append(nm); d.append(top, ct, sel); return d;
}
/* ---- projects: kept in this browser (IndexedDB), or as a file ---- */
const LP = {
  db: null, id: null, dirty: false,
  open() { return this.db || (this.db = new Promise((res, rej) => { const q = indexedDB.open('p2g-layout', 1); q.onupgradeneeded = () => { q.result.createObjectStore('list', { keyPath: 'id' }); q.result.createObjectStore('data', { keyPath: 'id' }); }; q.onsuccess = () => res(q.result); q.onerror = () => { this.db = null; rej(q.error); }; })); },
  async tx(mode, fn) { const db = await this.open(); return new Promise((res, rej) => { const t = db.transaction(['list', 'data'], mode), o = fn(t.objectStore('list'), t.objectStore('data')); t.oncomplete = () => res(o && o.result); t.onerror = t.onabort = () => rej(t.error || new Error('not enough space in this browser')); }); },
  state() { lKeep(); return { v: 1, name: $('#lProj').value.trim() || 'Floor', crop: LY.crop, cropU: LY.cropU, unit: $('#lUnit').value, heights: L_H.map((i) => +$(i).value), drawings: LY.drawings.map((d) => ({ name: d.name, tag: d.tag, off: !!d.off, mark: d.mark, roles: d.roles, hand: d.hand || {}, flat: d.flat, ...(d.pic ? { pic: d.pic, pw: d.pw, ph: d.ph, mmpp: d.mmpp, M: d.M, loops: d.loops, thin: d.thin || null, rooms: d.rooms || null, plan: d.plan || null, level: d.level ?? null, ok: d.ok, hit: d.hit, floor: !!d.floor } : {}) })) }; }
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
function lClear() { LY.drawings = []; LY.flat = null; LY.own = null; LY.crop = null; LY.cropU = null; LP.id = null; $('#lProj').value = ''; $('#lUnit').value = 'auto'; ['2.8', '3.05', '4.2', '1.4', '0.45', '1.2', '1.1', '2.3', '2.1'].forEach((v, i) => ($(L_H[i]).value = v)); $('#lFilter').value = ''; lMerge(); lTouch(false); showTab('plan'); }
function lRestore(s, id) { lClear(); LP.id = id || null; LY.drawings = s.drawings.map((d) => Object.assign({}, d, { hand: d.hand || Object.assign({}, d.roles) })); LY.crop = s.crop; LY.cropU = s.cropU; $('#lProj').value = s.name; $('#lUnit').value = s.unit || 'auto'; (s.heights || []).forEach((v, i) => ($(L_H[i]).value = v)); lMerge(); lTouch(!id); lSt(`Project “${s.name}” opened. Press Build 3D.`); }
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
$('#lProj').addEventListener('input', () => lTouch()); L_H.forEach((i) => $(i).addEventListener('change', () => lTouch()));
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
  // scanned plans lie under the lines
  { const sc = lOn().filter((d) => d.pic && d.M), one = (LY.pick && LY.pick.d) || sc.find((d) => d.floor) || sc[0]; sc.filter((d) => d === one).forEach((d) => { const im = lPic(d); if (!im.complete || !im.naturalWidth) { im.onload = drawPlan; return; } const uu = L2G.unitOf(LY.flat), k = (dpr * v.s) / uu, M = d.M, q = d.pw / im.naturalWidth, only = LY.pick && LY.pick.d === d; g.save(); g.globalAlpha = only ? 0.85 : 0.4; g.setTransform(M[0] * k * q, -M[3] * k * q, M[1] * k * q, -M[4] * k * q, dpr * v.ox + M[2] * k, dpr * v.oy - M[5] * k); g.drawImage(im, 0, 0); g.restore(); }); }
  g.setTransform(dpr * v.s, 0, 0, -dpr * v.s, dpr * v.ox, dpr * v.oy); g.lineWidth = 1 / v.s;
  const order = P.map((p, i) => i).filter((i) => P[i]).sort((a, b) => (LY.roles[LY.flat.layers[a]] !== 'ignore') - (LY.roles[LY.flat.layers[b]] !== 'ignore'));
  const hv = (i) => Array.isArray(LY.hover) && LY.hover.includes(i); order.forEach((i) => { const r = LY.roles[LY.flat.layers[i]]; g.strokeStyle = hv(i) ? '#ff5ad1' : r === 'ignore' ? 'rgba(120,135,150,.28)' : L2G.ROLES[r].color; g.lineWidth = (hv(i) ? 3 : r === 'ignore' ? 1 : 1.4) / v.s; g.stroke(P[i]); });
  if (LY.pick) { LY.pick.p.forEach((p, i) => { g.strokeStyle = i % 2 ? '#37e08a' : '#ff5ad1'; g.lineWidth = 2.5 / v.s; const s = 9 / v.s; g.beginPath(); g.moveTo(p[0] - s, p[1]); g.lineTo(p[0] + s, p[1]); g.moveTo(p[0], p[1] - s); g.lineTo(p[0], p[1] + s); g.stroke(); }); }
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
  c.addEventListener('pointerup', (e) => { if (drag && LY.pick && Math.hypot(toW(e)[2] - drag.p[2], toW(e)[3] - drag.p[3]) < 4) { const p = toW(e); drag = null; lPick(p[0], p[1]); return; } if (drag && drag.box) { LY.drawBox = false; $('#lBox').classList.remove('on'); LY.stats = L2G.layerStats(LY.flat, LY.crop); renderLayers(); lTouch(); lSt('Area set. Build the 3D model when the layers look right.'); } drag = null; });
  new ResizeObserver(() => { if (!LY.view.s || LY.view.s === 1) fitPlan(); drawPlan(); }).observe(c);
}
/* 3D view */
function init3D() {
  if (lR) return; const host = $('#lView');
  lR = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); lR.setPixelRatio(Math.min(devicePixelRatio, 2)); lR.outputEncoding = THREE.sRGBEncoding; lR.toneMapping = THREE.ACESFilmicToneMapping; host.prepend(lR.domElement);
  lScene = new THREE.Scene(); lScene.background = new THREE.Color(0xdde4e7); lScene.environment = new THREE.PMREMGenerator(lR).fromScene(new THREE.RoomEnvironment(), 0.04).texture;
  lR.toneMappingExposure = 0.82; lR.shadowMap.enabled = true; lR.shadowMap.type = THREE.PCFSoftShadowMap; lR.shadowMap.autoUpdate = false; lScene.add(new THREE.HemisphereLight(0xffffff, 0xb9b4aa, 0.3)); const sn = new THREE.DirectionalLight(0xfff6e8, 1.15); sn.castShadow = true; sn.shadow.mapSize.set(4096, 4096); sn.shadow.bias = -0.0004; sn.shadow.normalBias = 0.03; lScene.add(sn, sn.target); LY.sun = sn;
  lCam = new THREE.PerspectiveCamera(38, 1, 0.1, 3000); lCtl = new THREE.OrbitControls(lCam, lR.domElement); lCtl.enableDamping = true; lClock = new THREE.Clock();
  lLR = new THREE.CSS2DRenderer(); lLR.domElement.className = 'labels'; host.appendChild(lLR.domElement);
  new ResizeObserver(() => { const w = host.clientWidth, h = host.clientHeight; lR.setSize(w, h, false); lLR.setSize(w, h); lCam.aspect = w / Math.max(1, h); lCam.updateProjectionMatrix(); }).observe(host);
  lR.setAnimationLoop(() => { if ($('#lay').hidden || $('#lView').hidden) return; const dt = lClock.getDelta(); if (lMixer) lMixer.update(dt); lCtl.update(); if (LY.built) { const g = LY.built.groups, low = lCam.position.y < LY.built.heights.ceiling; g.ceil.visible = low || $('#lCeilOn').checked; g.ceiling.visible = low || LY.lookMode !== 'in' || $('#lCeilOn').checked; } lR.render(lScene, lCam); lLR.render(lScene, lCam); if (lLbl.length && $('#lLabels').checked && ++lTick % 4 === 0) declutter(lLbl); });
}
async function build3D() {
  if (!LY.flat) { lSt('Add a drawing first.', true); return; }
  const used = Object.values(LY.roles).filter((r) => r !== 'ignore').length; if (!used) { lSt('Give at least one layer a role (walls, ducts, lights…).', true); return; }
  init3D(); showTab('3d');
  if (Object.values(LY.roles).includes('furniture') && P2G.loadProp) { lSt('Loading the furniture…'); await Promise.all(L2G.FURNITURE.map((i) => P2G.loadProp(i).catch(() => 0))); }
  const t0 = performance.now(), num = (id) => parseFloat($(id).value);
  const cfg = { crop: LY.crop, roles: LY.roles, heights: { ceiling: num('#lCeil'), ductBottom: num('#lDuct'), slabAbove: num('#lSlab'), socket: num('#lHsock'), switch: num('#lHsw'), callPoint: num('#lHcall'), exit: num('#lHexit'), door: num('#lHdoor') }, cutWalls: num('#lCut'), title: LY.drawings.map((d) => d.name.replace(/\.(dwg|dxf|pdf|jpe?g|png|webp)$/i, '')).join(' + '), floorPic: lFloorPic(), scanOnly: LY.drawings.every((d) => d.pic) };
  if (LY.built) { lScene.remove(LY.built.root); LY.built.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); lLbl.forEach((l) => l.obj.remove(l.o)); }
  const r = L2G.build(THREE, LY.flat, cfg); LY.built = r; lScene.add(r.root);
  lLbl = []; const anchor = new THREE.Group(); r.root.add(anchor);
  r.labels.forEach((l) => { const d = document.createElement('div'); d.className = 'lbl' + (l.kind === 'room' ? ' sub' : ''); d.textContent = l.text; if (l.title) d.title = l.title; const o = new THREE.CSS2DObject(d); if (l.kind === 'room') o.name = 'Room: ' + l.text; o.position.set(...l.pos); (l.kind === 'duct' ? r.groups.ducts : r.groups.shell).add(o); lLbl.push({ el: d, obj: o, o, q: l, pri: l.kind === 'board' ? 1200 : l.kind === 'duct' ? 1000 : 10, dy: 0 }); });
  lMixer = new THREE.AnimationMixer(r.root); lActions = {}; r.clips.forEach((c) => (lActions[c.name] = lMixer.clipAction(c)));
  lSync(); r.groups.ceil.visible = $('#lCeilOn').checked; lLR.domElement.style.display = $('#lLabels').checked ? '' : 'none';
  { const b = r.box, c0 = b.getCenter(new THREE.Vector3()), R = b.getSize(new THREE.Vector3()).length() / 2, sn = LY.sun; sn.target.position.copy(c0); sn.position.copy(c0).add(new THREE.Vector3(0.45, 1.5, 0.6).normalize().multiplyScalar(R * 2)); Object.assign(sn.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: R * 4 }); sn.shadow.camera.updateProjectionMatrix(); sn.target.updateMatrixWorld(); r.root.traverse((o) => { if (!o.isMesh || o.name === 'air') return; o.receiveShadow = true; o.castShadow = !(o.material && o.material.transparent) && !o.userData.ceiling; }); }
  $('#lLook').hidden = false; lLook(LY.lookMode || 'in');
  const sz = r.box.getSize(new THREE.Vector3()), c = r.box.getCenter(new THREE.Vector3()), dir = new THREE.Vector3(0.3, 0.8, 0.75).normalize();
  // the whole floor fits the window: step back until all corners of the box are inside
  lCam.aspect = $('#lView').clientWidth / Math.max(1, $('#lView').clientHeight); lCam.updateProjectionMatrix();
  let d = 5; for (; d < 2500; d *= 1.04) { lCam.position.copy(c).addScaledVector(dir, d); lCam.lookAt(c); lCam.updateMatrixWorld(); let ok = true; for (let i = 0; i < 4 && ok; i++) { const q = new THREE.Vector3(c.x + (i & 1 ? 0.5 : -0.5) * sz.x, c.y, c.z + (i & 2 ? 0.5 : -0.5) * sz.z).project(lCam); ok = Math.abs(q.x) < 0.96 && Math.abs(q.y) < 0.9 && q.z < 1; } if (ok) break; }
  lCam.near = Math.max(0.1, d / 800); lCam.updateProjectionMatrix(); lCtl.target.copy(c); lCtl.update();
  const s = r.stats; $('#lWarn').innerHTML = ''; r.warn.forEach((w) => { const e = document.createElement('li'); e.textContent = w; $('#lWarn').appendChild(e); }); $('#lWarn').hidden = !r.warn.length;
  const pl = (n, one, many) => (n ? [n + ' ' + (n === 1 ? one : many)] : []);
  $('#lStats').textContent = [...pl(s.walls, 'wall piece', 'wall pieces'), ...pl(s.glazing, 'glazing panel', 'glazing panels'), ...pl(s.columns, 'column', 'columns'), ...pl(s.doors, 'door', 'doors'), ...pl(s.solid, 'solid wall or column from the scan', 'solid walls and columns from the scan'), ...(s.furniture && Object.keys(s.furniture).length ? [Object.entries(s.furniture).map(([k, n]) => n + ' ' + k + (n > 1 ? 's' : '')).join(', ')] : []), ...(s.ducts ? [`${s.ducts} duct runs (${s.ductTagged} sized from their tags, ${s.bod} at their BOD level)`] : []), ...pl(s.fittings, 'duct fitting', 'elbows, reducers and branches'), ...pl((s.flex || 0) + (s.flexDrawn || 0), 'flexible duct', 'flexible ducts'), ...(s.pipes ? [`${s.pipeLen} m of pipe in ${s.pipes} runs`] : []), ...pl(s.pipeFittings, 'pipe fitting', 'pipe elbows and tees'), ...pl(s.risers, 'riser', 'risers'), ...pl(s.valves, 'valve', 'valves and strainers'), ...pl(s.diffusers, 'diffuser or grille', 'diffusers and grilles'), ...pl(s.lights, 'light fitting', 'light fittings'), ...pl(s.cables, 'cable piece', 'cable pieces'), ...(s.trays ? [`${s.trayLen} m of cable tray`] : []), ...Object.entries(s.kinds || {}).map(([k, n]) => n + ' × ' + k.replace(/^[A-Z](?=[a-z])/, (q) => q.toLowerCase())), `built in ${((performance.now() - t0) / 1000).toFixed(1)} s`].join(' · ');
  lSt('Built. Check the model, change roles or heights and build again, then download the .glb.');
}
// three ways to look at the floor: rooms with furniture · air and ducts · lux
function lLook(v) {
  LY.lookMode = v; document.querySelectorAll('#lLook button').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); const r = LY.built; if (!r) return;
  r.groups.ducts.visible = v === 'air'; if (r.stats.luxMesh) r.stats.luxMesh.visible = v === 'lux'; lR.shadowMap.needsUpdate = true;
  lLbl.forEach((l) => { const q = l.q; l.obj.visible = q.kind === 'room' || v === 'air'; l.el.textContent = v === 'lux' && q.kind === 'room' && q.lux != null ? `${q.text} · ${q.lux} lux` : q.text; if (!l.obj.visible) l.el.style.display = 'none'; });
  if (v === 'lux') lLux(r); else if (v === 'air') showKey('#lLegend', r.legend); else $('#lLegend').hidden = true; ['#lExplode', '#lAir'].forEach((i) => ($(i).closest('label').hidden = v !== 'air')); lSync();
}
function lLux(r) {
  const L = $('#lLegend'), x = r.lux; L.replaceChildren(); L.hidden = false; const p = (t, st) => { const e = document.createElement('p'); e.textContent = t; e.style.cssText = 'margin:4px 0;' + (st || ''); L.append(e); return e; };
  if (!x) { p('No light fittings were found in the drawings.'); return; }
  p('Light level at desk height (0.75 m)', 'font-weight:700'); const bar = document.createElement('div'), S = L2G.LUX; bar.style.cssText = 'height:14px;border-radius:4px;background:linear-gradient(90deg,' + S.map((q, i) => `rgb(${q[1]}) ${(i * 100) / 6}%`).join(',') + ')'; L.append(bar); const t = p(''); t.style.cssText = 'display:flex;justify-content:space-between;margin:2px 0 8px;font-size:12px'; S.forEach((q, i) => { const e = document.createElement('span'); e.textContent = q[0] + (i === 6 ? '+' : ''); t.append(e); });
  p(x.legend ? 'Lamps, read from the drawing legend:' : 'No lamp data in the drawing: typical lumens are used.', 'font-weight:600'); Object.entries(x.bill).forEach(([k, b]) => p(`${k}: ${b.perM || k === 'LED strip' ? b.m.toFixed(0) + ' m' + (k === 'LED strip' ? '' : ` in ${b.n}`) : b.n + ' ×'}${b.w ? `, ${b.w} W${b.perM ? '/m' : ''}, ${b.lm} lm${b.perM ? '/m' : ''}${b.sure ? '' : ' (assumed)'}` : ', typical lumens assumed'}`));
  if (x.watt > 0) p(`Lighting power: ${(x.watt / 1000).toFixed(1)} kW, ${(x.watt / x.area).toFixed(1)} W/m²`, 'font-weight:600;margin-top:8px'); p('Estimate without daylight: maintenance factor 0.8, assumed beam angles. Not a replacement for a lighting design program. Where a room is not closed in the drawing, its number is the light around the room name.', 'font-size:12px');
}
function lSync() {
  const ex = $('#lExplode').checked, air = $('#lAir').checked;
  ['Exploded', 'FlueGas', 'Equipment'].forEach((n) => { const a = lActions[n]; if (!a) return; const on = n === 'Exploded' ? ex : air && !ex; if (on && !a.isRunning()) { a.reset(); a.play(); } else if (!on && a.isRunning()) a.stop(); });
  if (LY.built) LY.built.groups.flows.visible = air && LY.lookMode === 'air';
}
function showTab(t) { $('#lPlanWrap').hidden = t !== 'plan'; $('#lView').hidden = t !== '3d'; $('#lTabPlan').classList.toggle('on', t === 'plan'); $('#lTab3d').classList.toggle('on', t === '3d'); if (t === 'plan') requestAnimationFrame(drawPlan); }
function lGlb(noEq) {
  return new Promise((res, rej) => {
    const r = LY.built; if (!r) return rej(new Error('Build the 3D model first.'));
    const D0 = r.groups.ducts.visible, C0 = r.groups.ceiling.visible; r.groups.ducts.visible = r.groups.ceiling.visible = true; setTimeout(() => { r.groups.ducts.visible = D0; r.groups.ceiling.visible = C0; }, 0); const keep = r.groups.flows.visible, Q = [r.groups.equipment, r.groups.boards].map((E) => [E, E.parent]); r.groups.flows.visible = true; if (noEq) Q.forEach(([E, par]) => par.remove(E));
    lMixer.stopAllAction(); r.root.updateMatrixWorld(true);
    new THREE.GLTFExporter().parse(r.root, (b) => { r.groups.flows.visible = keep; if (noEq) Q.forEach(([E, par]) => par.add(E)); lSync(); res(b); }, (e) => { r.groups.flows.visible = keep; if (noEq) Q.forEach(([E, par]) => par.add(E)); lSync(); rej(e); }, { binary: true, animations: noEq ? r.clips.filter((c) => c.name !== 'Equipment') : r.clips, onlyVisible: true });
  });
}
const lName = () => ($('#lProj').value.trim() ? $('#lProj').value.trim() : LY.drawings[0] ? LY.drawings[0].name.replace(/\.\w+$/i, '') : 'floor').replace(/[^\w.-]+/g, '_').slice(0, 60);
function openLay() { $('#lay').hidden = false; if (!LY.inited) { LY.inited = true; initPlan(); } showTab(LY.built ? '3d' : 'plan'); setTimeout(() => $('#lClose').focus(), 0); }
function closeLay() { $('#lay').hidden = true; $('#bLay').focus(); }
$('#bLay').addEventListener('click', openLay);
$('#lClose').addEventListener('click', closeLay);
$('#lay').addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (LY.pick) { LY.pick = null; lSt(''); drawPlan(); } else closeLay(); } });
/* ---- scanned plans: PDF sheets, photos ---- */
const L_SCAN = /\.(pdf|jpe?g|png|webp)$/i, lPic = (d) => { if (!d._im) { d._im = new Image(); d._im.src = d.pic; } return d._im; };
async function lReadScan(f) {
  let cv = document.createElement('canvas'), mmpp = 0, shot = null, close = () => {}; const g = () => cv.getContext('2d', { willReadFrequently: true }), BIG = 5000;
  if (/\.pdf$/i.test(f.name)) {
    if (!window.pdfjsLib) { lSt(f.name + ': loading the PDF reader…'); await loadScript(PDFJS + 'pdf.worker.min.js'); await loadScript(PDFJS + 'pdf.min.js'); pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js'; }
    const doc = await pdfjsLib.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise, pg = await doc.getPage(1), v1 = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: BIG / Math.max(v1.width, v1.height) }); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height); g().fillStyle = '#fff'; g().fillRect(0, 0, cv.width, cv.height); await pg.render({ canvasContext: g(), viewport: vp }).promise; mmpp = ((v1.width / 72) * 25.4) / cv.width;
    shot = async ([x0, x1, y0, y1], k) => { const c = document.createElement('canvas'), v = pg.getViewport({ scale: vp.scale * k, offsetX: -x0 * k, offsetY: -y0 * k }); c.width = Math.round((x1 - x0) * k); c.height = Math.round((y1 - y0) * k); const q = c.getContext('2d'); q.fillStyle = '#fff'; q.fillRect(0, 0, c.width, c.height); await pg.render({ canvasContext: q, viewport: v }).promise; return c; }; close = () => doc.destroy();
  } else { const im = await createImageBitmap(f), k = Math.min(1, BIG / Math.max(im.width, im.height)); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); g().imageSmoothingQuality = 'high'; g().drawImage(im, 0, 0, cv.width, cv.height); shot = async ([x0, x1, y0, y1], z) => { const c = document.createElement('canvas'); c.width = Math.round((x1 - x0) * z); c.height = Math.round((y1 - y0) * z); c.getContext('2d').drawImage(im, x0 / k, y0 / k, (x1 - x0) / k, (y1 - y0) / k, 0, 0, c.width, c.height); return c; }; }
  const im = g().getImageData(0, 0, cv.width, cv.height), maps = L2G.scan.maps(im), pic = cv.toDataURL('image/jpeg', 0.72); return { pic, pw: cv.width, ph: cv.height, mmpp, maps, _raw: { w: cv.width, h: cv.height, data: im.data }, _shot: shot, _close: close };
}
// place a scan on the drawings: scale and position are found by matching walls, columns and glazing with the dark lines of the picture
function lPlace(d, M, how, hit) { const b = LY.drawings.find((q) => !q.pic), u = b ? L2G.unitOf(b.flat) : 0.001; d.M = M; d.ok = how; d.hit = hit || 0; const mpp = Math.hypot(M[0], M[3]), lead = lLead();
  if (d.maps) d.loops = L2G.scan.solids(b ? d.maps : Object.assign({}, d.maps, { gr: d.maps.gc2 }), mpp);
  if (!b && d._raw && (!lead || lead === d)) { const q = L2G.scan.area(d.loops, 11 / mpp); if (q) { const m = 3 / mpp; d.plan = [Math.max(0, q[0] - m), Math.min(d.pw, q[1] + m), Math.max(0, q[2] - m), Math.min(d.ph, q[3] + m)]; const t = L2G.scan.thin(d._raw, mpp, d.plan); d.thin = t.walls.length + t.glass.length > 11 ? t : null; } }
  // with a DWG, or beside a first scan, only the solid parts are used / nothing is built twice
  const own = !b && d.thin && (!lead || lead === d); d.flat = L2G.scan.flat(!how || (!b && lead && lead !== d) ? [] : d.loops || [], M, u, own ? d.thin : null, own ? d.rooms : null); }
// without a DWG the first scan that shows walls gives the building; other scans are lined up with it
const lLead = () => LY.drawings.find((q) => q.pic && !q.off && q.thin);
/* room names and floor level are read from the scan in this browser (tesseract.js); the drawing is not sent anywhere */
async function lOcr(d) {
  if (!d.thin || !d._shot) return; const V = 'https://cdn.jsdelivr.net/npm/'; lSt(d.name + ': reading the room names (up to a minute)…'); if (!window.Tesseract) await loadScript(V + 'tesseract.js@5.1.1/dist/tesseract.min.js');
  const k = 1.95, c = await d._shot(d.plan, k), w = await Tesseract.createWorker('eng', 1, { workerPath: V + 'tesseract.js@5.1.1/dist/worker.min.js', corePath: V + 'tesseract.js-core@5.1.1', langPath: V + '@tesseract.js-data/eng@1.0.0/4.0.0_best_int' });
  try { await w.setParameters({ tessedit_pageseg_mode: '11' }); const r = await w.recognize(c), W = r.data.words.map((q) => ({ t: q.text.trim(), c: q.confidence, x0: d.plan[0] + q.bbox.x0 / k, x1: d.plan[0] + q.bbox.x1 / k, y0: d.plan[2] + q.bbox.y0 / k, y1: d.plan[2] + q.bbox.y1 / k })), o = L2G.scan.rooms(W, Math.hypot(d.M[0], d.M[3])); d.rooms = o.rooms; d.level = o.level; } finally { w.terminate(); }
}
function lAlign(d) {
  const ref = LY.drawings.filter((q) => !q.pic && !q.off), s0 = (d.mmpp ? d.mmpp * 100 : 60000 / d.pw) / 1000; if (!ref.length) {
    const lead = lLead(); if (lead && lead !== d && d.maps) { const s = Math.hypot(lead.M[0], lead.M[3]), at = (x, y) => [lead.M[0] * x + lead.M[2], lead.M[4] * y + lead.M[5]], S = lead.thin.walls.concat(lead.thin.glass).map((q) => [...at(q.x0, q.y0), ...at(q.x1, q.y1)]); (lead.loops || []).forEach((Q) => Q.forEach((p, i) => { const z = Q[(i + 1) % Q.length]; S.push([...at(...p), ...at(...z)]); })); const a = L2G.scan.align(d.maps, S, d.pw, d.ph, d.mmpp); if (a && a.hit > 0.38 && a.hit > 1.8 * a.base) { lPlace(d, a.M, 'auto', a.hit); return true; } lPlace(d, [s0, 0, 0, 0, -s0, d.ph * s0], ''); return false; }
    lPlace(d, [s0, 0, 0, 0, -s0, d.ph * s0], 'scale'); return true; }
  lUnits(); const fl = ref.length > 1 ? L2G.merge(ref.map((q, i) => ({ tag: 'R' + i, flat: q.flat }))) : ref[0].flat, crop = L2G.autoCrop(fl), st = L2G.layerStats(fl, crop), roles = {}; let k = 0; ref.forEach((q) => q.flat.layers.forEach((n) => { const m = fl.layers[k]; roles[m] = (q.roles && q.roles[n]) || L2G.guessRole(m, st[k]); k++; }));
  const S = L2G.scan.ref(fl, LY.crop && LY.cropU ? LY.crop.map((v) => (v * LY.cropU) / L2G.unitOf(fl)) : crop, roles), a = S.length && d.maps ? L2G.scan.align(d.maps, S, d.pw, d.ph, d.mmpp) : null;
  if (a && a.hit > 0.38 && a.hit > 2 * a.base) { lPlace(d, a.M, 'auto', a.hit); return true; }
  const b = LY.crop || crop, uu = L2G.unitOf(fl), s = s0; d.why = S.length ? '' : 'The drawings have no walls to compare it with. '; lPlace(d, [s, 0, ((b[0] + b[2]) / 2) * uu - (d.pw * s) / 2, 0, -s, ((b[1] + b[3]) / 2) * uu + (d.ph * s) / 2], ''); return false;
}
async function addScan(f) {
  lSt(f.name + ': reading the picture…'); const s = await lReadScan(f), n = f.name; let tag = /FURN/i.test(n) ? 'Furniture plan' : 'Scanned plan'; if (LY.drawings.some((d) => d.tag === tag)) tag += ' ' + (LY.drawings.filter((d) => d.pic).length + 1);
  const d = Object.assign({ name: n, tag, roles: {}, flat: L2G.scan.flat([], [1, 0, 0, 0, 1, 0], 0.001), floor: !LY.drawings.length }, s); lSt(f.name + ': lining it up with the drawings…'); await new Promise((r) => setTimeout(r, 30)); const only = !LY.drawings.length, ok = lAlign(d); if (only && d.thin) { d.floor = false; try { await lOcr(d); lPlace(d, d.M, d.ok); } catch (e) { d.noNames = true; } } if (d._close) d._close(); delete d._raw; delete d._shot; delete d._close; LY.drawings.push(d); if (only) { LY.crop = null; } lMerge(); if (only && d.pic) { const s = Math.abs(d.M[0]), q = L2G.scan.area(d.loops || [], 11 / s), m = 5 / s, b = q ? [Math.max(0, q[0] - m), Math.min(d.pw, q[1] + m), Math.max(0, q[2] - m), Math.min(d.ph, q[3] + m)] : [0, d.pw, 0, d.ph]; LY.crop = [b[0], d.ph - b[3], b[1], d.ph - b[2]].map((v) => (v * s) / 0.001); LY.cropU = 0.001; LY.stats = L2G.layerStats(LY.flat, LY.crop); fitPlan(); drawPlan(); showCrop(); } lTouch();
  if (only && d.thin) lSt(`${f.name}: read without a DWG, at scale 1:100. Found ${d.thin.walls.length} wall pieces, ${d.thin.glass.length} pieces of glass${d.noNames ? '. The room names could not be read' : ` and ${(d.rooms || []).length} room names`}. Check them on the plan, then Build 3D.`); else if (only) lSt(f.name + ' placed at scale 1:100. Add the DWG of the same floor to line it up, or drag a box around the plan and build.'); else if (ok) lSt(`${f.name} lined up with the drawing by itself. ${d.loops.length ? 'Its solid grey walls and columns are used where the drawing has none.' : 'No solid grey walls found on it.'}`); else { lSt(f.name + ' is not lined up yet. ' + (d.why || '') + 'Add the DWG that shows the walls, or press “Line up by hand” next to it.', true); }
}
function lPickSay() { const n = LY.pick.p.length; lSt(['Click a corner on the picture that you also see in the drawing (pink cross).', 'Now click the same corner in the drawing (green cross).', 'Second point, far from the first: click it on the picture.', 'Last: click the same point in the drawing.'][n] + ' Wheel = zoom, drag = move.'); }
function lPick(x, y) {
  const k = LY.pick; k.p.push([x, y]); if (k.p.length < 4) { lPickSay(); drawPlan(); return; }
  const u = L2G.unitOf(LY.flat), [a, A, b, B] = k.p.map((p) => [p[0] * u, p[1] * u]), dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, ex = B[0] - A[0], ey = B[1] - A[1]; LY.pick = null; if (l2 < 0.25) { lSt('The two points are too close together. Try again.', true); drawPlan(); return; }
  const c = (ex * dx + ey * dy) / l2, s = (ey * dx - ex * dy) / l2, M = k.d.M, T = (px, py) => [A[0] + c * (px - a[0]) - s * (py - a[1]), A[1] + s * (px - a[0]) + c * (py - a[1])], o = T(M[2], M[5]), N = [c * M[0] - s * M[3], c * M[1] - s * M[4], o[0], s * M[0] + c * M[3], s * M[1] + c * M[4], o[1]]; if (!k.d.maps) k.d.loops = k.d.loops || []; lPlace(k.d, N, 'hand'); lMerge(); lTouch(); lSt('Lined up by hand. Build the 3D model again.');
}
function lFloorPic() {
  const d = lOn().find((q) => q.pic && q.floor && q.M && q.ok); if (!d) return null; const im = lPic(d); if (!im.complete || !im.naturalWidth) { im.onload = () => build3D(); return null; }
  const u = L2G.unitOf(LY.flat), b = LY.crop.map((v) => v * u), W = 4096, k = W / (b[2] - b[0]), cv = document.createElement('canvas'); cv.width = W; cv.height = Math.min(4096, Math.round((b[3] - b[1]) * k)); const ky = cv.height / (b[3] - b[1]), g = cv.getContext('2d'), M = d.M, q = d.pw / im.naturalWidth; g.fillStyle = '#fff'; g.fillRect(0, 0, W, cv.height); g.imageSmoothingQuality = 'high'; g.setTransform(M[0] * k * q, -M[3] * ky * q, M[1] * k * q, -M[4] * ky * q, (M[2] - b[0]) * k, (b[3] - M[5]) * ky); g.drawImage(im, 0, 0);
  const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 8; tex.userData = { mimeType: 'image/jpeg' }; return { tex, box: b };
}
async function addDrawings(files) {
  files = files.filter((f) => !L_SCAN.test(f.name)).concat(files.filter((f) => L_SCAN.test(f.name)));   // scans last: they are lined up with the drawings
  for (const f of files) {
    if (L_SCAN.test(f.name)) { try { await addScan(f); } catch (err) { lSt(f.name + ': ' + ((err && err.message) || err), true); } continue; }
    try { lSt(f.name + ': loading the DWG reader…'); $('#lEmpty').querySelector('p').textContent = 'Reading ' + f.name + '… (the status is shown at the bottom left)'; const t0 = performance.now(); const flat = await readDrawing(f); const tag = /CHW|CHILL|PIPE|PIPING|PLUMB/i.test(f.name) ? 'Piping' : /FIRE|SPRINK/i.test(f.name) ? 'Firefighting' : /HVA|HVAC|MECH|DUCT/i.test(f.name) ? 'HVAC' : /POWER|ELE|ELEC/i.test(f.name) ? 'Electrical' : /LIGHT/i.test(f.name) ? 'Lighting' : /ARC|ARCH/i.test(f.name) ? 'Architecture' : 'Drawing ' + (LY.drawings.length + 1);
      LY.drawings.push({ name: f.name, tag: LY.drawings.some((d) => d.tag === tag) ? tag + ' ' + (LY.drawings.length + 1) : tag, flat }); const D = LY.drawings[LY.drawings.length - 1], sc = LY.drawings.filter((q) => q.pic); if (sc.length) { LY.drawings = LY.drawings.filter((q) => !q.pic).concat(sc); if (LY.drawings.length - sc.length === 1) LY.crop = null; } const c0 = LY.crop; lMerge(); if (sc.some((q) => q.ok !== 'auto' && q.ok !== 'hand' && (lAlign(q), true))) lMerge(); lTouch(); if (/^Drawing/.test(D.tag)) { const sum = (re) => LY.own.reduce((s, q, i) => s + (q.d === D && re.test(D.roles[q.n] || '') ? LY.stats[i].seg + 20 * LY.stats[i].ins : 0), 0), mep = [['Ducts', sum(/^(duct|flex)/)], ['Piping', sum(/^pipe/)], ['Lighting', sum(/^(light|cable)/)], ['Firefighting', sum(/^sprinkler/)]].sort((x, y) => y[1] - x[1])[0], g = mep[1] > 60 ? mep[0] : sum(/^(wall|glazing|column)/) ? 'Architecture' : ''; if (g) { D.tag = LY.drawings.some((d) => d !== D && d.tag === g) ? g + ' ' + LY.drawings.length : g; renderDrawings(); renderLayers(); } } const cN = L2G.autoCrop(flat), k = flat.u / LY.drawings[0].flat.u, apart = lOn().length > 1 && c0 && (cN[0] * k > c0[2] || cN[2] * k < c0[0] || cN[1] * k > c0[3] || cN[3] * k < c0[1]);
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
$('#lUnit').addEventListener('change', () => { LY.cropU = null; lUnits(); LY.drawings.forEach((q) => { if (q.pic && q.maps) lAlign(q); }); lMerge(); lTouch(); });
$('#lTabPlan').addEventListener('click', () => showTab('plan')); $('#lTab3d').addEventListener('click', () => { if (!LY.built) build3D(); else showTab('3d'); });
['#lExplode', '#lAir'].forEach((id) => $(id).addEventListener('change', lSync));
$('#lCeilOn').addEventListener('change', () => { if (LY.built) LY.built.groups.ceil.visible = $('#lCeilOn').checked; });
document.querySelectorAll('#lLook button').forEach((b) => b.addEventListener('click', () => lLook(b.dataset.v)));
$('#lLabels').addEventListener('change', () => { if (lLR) lLR.domElement.style.display = $('#lLabels').checked ? '' : 'none'; });
$('#lGlb').addEventListener('click', async () => { try { const b = await lGlb(); await save(lName() + '.glb', new Blob([b], { type: 'model/gltf-binary' })); lSt('Downloaded ' + lName() + '.glb (' + (b.byteLength / 1048576).toFixed(1) + ' MB).'); } catch (e) { lSt(e.message, true); } });
/* ---- Add to building: hands the floor to the private "Building in 3D" page (same site, other folder). It waits in this browser (IndexedDB) until it is saved there. ---- */
const LB = { site: /(^|\.)github\.io$/.test(location.hostname) || location.hostname === 'localhost', url: (c) => new URL('/demo/tower/' + (c ? '?c=' + c : ''), location.origin).href, ch: null, here: {}, win: {} };
try { LB.ch = new BroadcastChannel('bld3d'); LB.ch.onmessage = (e) => { if (e.data && e.data.here) LB.here[e.data.c] = Date.now(); }; } catch (e) { /* the page takes the floor when it opens */ }
const lbList = () => { let L = []; try { L = JSON.parse(localStorage.getItem('bld3d.list') || '[]'); } catch (e) { /* first time */ } L = (Array.isArray(L) ? L : []).filter((q) => q && typeof q.name === 'string' && /^[a-z0-9-]{0,30}$/.test(q.c)); if (!L.some((q) => q.c === '')) L.unshift({ c: '', name: 'Building in 3D (main page)' }); return L; };
const lbPut = (rec) => new Promise((res, rej) => { const q = indexedDB.open('bld3d', 1); q.onupgradeneeded = () => q.result.createObjectStore('in', { keyPath: 'id' }); q.onerror = () => rej(q.error); q.onsuccess = () => { const d = q.result, t = d.transaction('in', 'readwrite'); t.objectStore('in').put(rec); t.oncomplete = () => { d.close(); res(); }; t.onerror = t.onabort = () => { d.close(); rej(t.error || new Error('not enough space in this browser')); }; }; });
$('#lBld').addEventListener('click', () => {
  if (!LY.built) { lSt('Build the 3D model first, then add it to the building.', true); return; } if (!LB.site) { lSt('This works on the GitHub Pages version. Here, download the .glb and choose it on the building page.', true); return; }
  const C = $('#lBdC'), was = C.value, nm = [$('#lProj').value, ...LY.drawings.map((d) => d.name)].map((t) => /(?:floor|level|fl|f|l)[ _-]*0*(\d{1,3})(?!\d)/i.exec(t) || /0*(\d{1,3})(?=(?:st|nd|rd|th)\b)/i.exec(t)).find(Boolean); C.innerHTML = ''; lbList().forEach((q) => { const o = document.createElement('option'); o.value = q.c; o.textContent = q.name; C.appendChild(o); }); if (was) C.value = was; if (C.selectedIndex < 0) C.selectedIndex = 0;
  $('#lBdN').value = nm ? +nm[1] : ''; $('#lBdL').value = (LY.drawings.find((d) => d.level != null) || {}).level ?? ''; $('#lBdE').textContent = ''; C.onchange = () => LB.ch && LB.ch.postMessage({ c: C.value, ask: true }); LB.here = {}; if (LB.ch) lbList().forEach((q) => LB.ch.postMessage({ c: q.c, ask: true })); $('#lBd').showModal(); $('#lBdN').focus();
});
$('#lBdX').addEventListener('click', () => $('#lBd').close());
$('#lBdGo').addEventListener('click', async () => {
  const c = $('#lBdC').value, n = +$('#lBdN').value, L = $('#lBdL').value.trim(); if (!Number.isInteger(n) || n < 1 || n > 200) { $('#lBdE').textContent = 'Please give the floor number, 1 to 200.'; return; }
  // the tab must open inside the click; a building page that is already open keeps its unsaved floors
  let w = null; const open = !!LB.here[c]; if (!open) w = window.open('', '_blank'); else if (LB.win[c] && !LB.win[c].closed) LB.win[c].focus(); $('#lBd').close();
  try { lSt('Preparing floor ' + n + ' for the building…'); const b = await lGlb(); await lbPut({ id: c + ':' + n, c, n, level: L === '' ? null : +L, name: lName() + '.glb', glb: new Blob([b], { type: 'model/gltf-binary' }), when: Date.now() }); if (open) LB.ch.postMessage({ c, sent: true }); else if (w) { w.location.href = LB.url(c); LB.win[c] = w; }
    lSt(`Floor ${n} (${(b.byteLength / 1048576).toFixed(1)} MB) is on the building page` + (open ? ', in the tab that is already open' : '') + (open || w ? '. Press Save there.' : '. Your browser blocked the new tab: open the building page yourself.')); } catch (e) { if (w) w.close(); lSt('Not added: ' + ((e && e.message) || e), true); }
});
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
