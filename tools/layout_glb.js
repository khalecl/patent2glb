// Node check for Layout → GLB: node tools/layout_glb.js drawing.dwg out.glb [settings.json]
// Reads the DWG with libredwg-web (WASM), flattens it, guesses layer roles (or uses settings.json), builds and exports a .glb.
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.join(__dirname, '..'), NM = path.join(ROOT, 'node_modules') + '/';
(async () => {
  const [, , src, outFile, setFile] = process.argv;
  const ctx = { console, setTimeout, clearTimeout, Blob, TextEncoder, TextDecoder, Uint8Array, ArrayBuffer, DataView, Float32Array, Float64Array, Uint16Array, Uint32Array, Math, JSON, Promise, Map, Set,
    FileReader: class { readAsArrayBuffer(b) { b.arrayBuffer().then((r) => { this.result = r; this.onloadend && this.onloadend(); }); } } };
  ctx.globalThis = ctx; ctx.self = ctx; ctx.window = ctx; vm.createContext(ctx);
  for (const f of ['three/build/three.min.js', 'three/examples/js/exporters/GLTFExporter.js']) vm.runInContext(fs.readFileSync(NM + f, 'utf8'), ctx);
  vm.runInContext('THREE.ColorManagement.legacyMode=false', ctx); vm.runInContext(fs.readFileSync(ROOT + '/src/model.js', 'utf8'), ctx); vm.runInContext(fs.readFileSync(ROOT + '/src/layout.js', 'utf8'), ctx);
  const list = [];
  for (const file of src.split(',')) {
    let flat; const cache = file + '.flat.json';
    if (fs.existsSync(cache)) flat = JSON.parse(fs.readFileSync(cache)), flat.seg = Float64Array.from(flat.seg), flat.segL = Uint32Array.from(flat.segL);
    else {
      const { LibreDwg, Dwg_File_Type } = await import('@mlightcad/libredwg-web');
      const lib = await LibreDwg.create(NM + '@mlightcad/libredwg-web/wasm/');
      const t0 = Date.now(), dwg = lib.dwg_read_data(new Uint8Array(fs.readFileSync(file)).buffer, /\.dxf$/i.test(file) ? Dwg_File_Type.DXF : Dwg_File_Type.DWG);
      const db = lib.convert(dwg); lib.dwg_free(dwg);
      flat = ctx.L2G.flatten(db); console.log(file, 'read + flatten', (Date.now() - t0) / 1000, 's');
      fs.writeFileSync(cache, JSON.stringify(Object.assign({}, flat, { seg: Array.from(flat.seg), segL: Array.from(flat.segL) })));
    }
    list.push({ tag: /HVA|HVAC|MECH|DUCT/i.test(file) ? 'HVAC' : /LIGHT|ELE/i.test(file) ? 'Lighting' : 'Drawing ' + (list.length + 1), flat });
  }
  list.forEach((d) => { const q = ctx.L2G.detectUnits(d.flat); d.flat.u = q.u; d.flat.tagK = q.tagK; console.log('unit', q.u, q.why); });
  const flat = ctx.L2G.merge(list);
  const L = ctx.L2G, crop = L.autoCrop(flat), st = L.layerStats(flat, crop), set = setFile ? JSON.parse(fs.readFileSync(setFile)) : {};
  const cr = set.crop || crop, roles = set.roles || {}; if (!set.roles) { flat.layers.forEach((n, i) => { const r = L.guessRole(n, st[i]); if (r !== 'ignore') roles[n] = r; }); Object.assign(roles, L.suggestDucts(flat, cr, roles)); L.suggestWalls(flat, cr, roles).forEach((n) => (roles[n] = 'wall')); }
  const byRole = {}; Object.entries(roles).forEach(([n, r]) => (byRole[r] = byRole[r] || []).push(n));
  console.log('layers', flat.layers.length, 'segs', flat.segL.length, 'inserts', flat.ins.length, 'texts', flat.txt.length, 'crop', crop.map(Math.round).join(','));
  Object.entries(byRole).forEach(([r, ns]) => console.log('  ', r.padEnd(16), ns.length, ns.slice(0, 5).map((s) => s.split('$0$').pop()).join(' | ')));
  ctx.__a = { flat, cfg: Object.assign({}, set, { crop: cr, roles }) };
  const t1 = Date.now();
  const r = vm.runInContext('L2G.build(THREE, __a.flat, __a.cfg)', ctx);
  if (set.title) r.root.name = set.title;
  let tris = 0; r.root.traverse((o) => { if (o.isMesh) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  console.log('build', (Date.now() - t1) / 1000, 's', JSON.stringify(r.stats), 'tris', Math.round(tris), 'clips', JSON.stringify(r.clips.map((c) => [c.name, c.tracks.length])), 'labels', r.labels.length);
  ctx.__r = r;
  vm.runInContext('new THREE.GLTFExporter().parse(__r.root,b=>__done(b),e=>__err(e),{binary:true,animations:__r.clips})', Object.assign(ctx, { __done: (b) => { fs.writeFileSync(outFile, Buffer.from(b)); console.log('wrote', outFile, b.byteLength); }, __err: (e) => { console.error(e); process.exit(1); } }));
})();
