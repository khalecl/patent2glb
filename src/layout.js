/* Layout → GLB: turns a building floor drawing (DWG/DXF read by libredwg-web) into a 3D floor
   with walls, glazing, columns, ceiling, ducts (sized from their tags, SMACNA joints), diffusers,
   light fittings and equipment, plus airflow and an exploded-by-trade animation.
   Pure code: runs in the page, in a Web Worker (flatten) and in Node (tests). */
(function (G) {
  const L2G = {};
  const UNITS = { 1: 0.0254, 2: 0.3048, 4: 0.001, 5: 0.01, 6: 1, 14: 0.1 };
  L2G.unitScale = (ins) => UNITS[ins] || 0.001;

  /* ---------- 1. flatten: blocks expanded, everything as segments / inserts / texts in drawing units ---------- */
  L2G.flatten = function (db, onProgress) {
    const layers = [], lix = {}, li = (n) => (lix[n] != null ? lix[n] : (lix[n] = layers.push(n) - 1));
    const seg = [], segL = [], ins = [], txt = [];
    const B = {}; ((db.tables && db.tables.BLOCK_RECORD && db.tables.BLOCK_RECORD.entries) || []).forEach((b) => (B[b.name] = b));
    const ms = (B['*Model_Space'] && B['*Model_Space'].entities && B['*Model_Space'].entities.length ? B['*Model_Space'].entities : db.entities) || [];
    const arc = (c, r, a0, a1, T, L) => {
      if (!(r > 0)) return; if (a1 <= a0) a1 += Math.PI * 2;
      const n = Math.max(3, Math.min(48, Math.ceil((a1 - a0) / 0.26))); let p = T(c.x + r * Math.cos(a0), c.y + r * Math.sin(a0));
      for (let i = 1; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n, q = T(c.x + r * Math.cos(a), c.y + r * Math.sin(a)); seg.push(p[0], p[1], q[0], q[1]); segL.push(L); p = q; }
    };
    const poly = (v, closed, T, L) => {
      if (!v || v.length < 2) return; let p = T(v[0].x, v[0].y);
      for (let i = 1; i < v.length; i++) { const q = T(v[i].x, v[i].y); seg.push(p[0], p[1], q[0], q[1]); segL.push(L); p = q; }
      if (closed && v.length > 2) { const q = T(v[0].x, v[0].y); seg.push(p[0], p[1], q[0], q[1]); segL.push(L); }
    };
    const clean = (t) => String(t || '').replace(/\\P/g, ' ').replace(/\\[A-Za-z][^;\\]*;/g, '').replace(/[{}]/g, '').replace(/%%[cC]/g, 'Ø').replace(/\s+/g, ' ').trim();
    const hidden = new Set(((db.tables && db.tables.LAYER && db.tables.LAYER.entries) || []).filter((l) => l.frozen || l.off).map((l) => l.name));
    let count = 0;
    function walk(ents, T, layer0, depth, rot, par) {
      for (const e of ents) {
        if (!e || e.isVisible === false) continue;
        if (++count % 20000 === 0 && onProgress) onProgress(count);
        const ln = e.layer === '0' && layer0 != null ? layer0 : e.layer; if (hidden.has(ln)) continue; const L = li(ln);
        switch (e.type) {
          case 'LINE': { const a = T(e.startPoint.x, e.startPoint.y), b = T(e.endPoint.x, e.endPoint.y); seg.push(a[0], a[1], b[0], b[1]); segL.push(L); break; }
          case 'LWPOLYLINE': poly(e.vertices, e.flag & 1 || e.closed, T, L); break;
          case 'POLYLINE2D': case 'POLYLINE3D': poly(e.vertices, e.flag & 1, T, L); break;
          case 'ARC': arc(e.center, e.radius, e.startAngle, e.endAngle, T, L); break;
          case 'CIRCLE': arc(e.center, e.radius, 0, Math.PI * 2, T, L); break;
          case 'SPLINE': poly(e.fitPoints && e.fitPoints.length > 1 ? e.fitPoints : e.controlPoints, false, T, L); break;
          case 'TEXT': case 'MTEXT': case 'ATTRIB': {
            const p = e.insertionPoint || e.startPoint || e.alignPoint; const t = clean(e.text);
            if (p && t) { const q = T(p.x, p.y); txt.push({ L, x: q[0], y: q[1], t: t.slice(0, 120) }); }
            break;
          }
          case 'INSERT': {
            if (depth > 7 || !e.insertionPoint) break;
            const b = B[e.name], ip = T(e.insertionPoint.x, e.insertionPoint.y), r = (e.rotation || 0) + rot;
            const rec = { L, n: e.name, x: ip[0], y: ip[1], r, p: par, x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }, me = ins.push(rec) - 1;
            if (!b || !b.entities || !b.entities.length) break;
            const c = Math.cos(e.rotation || 0), s = Math.sin(e.rotation || 0), bp = b.basePoint || { x: 0, y: 0 }, sx = e.xScale || 1, sy = e.yScale || 1, ix = e.insertionPoint.x, iy = e.insertionPoint.y;
            const s0 = seg.length;
            walk(b.entities, (x, y) => { const u = (x - bp.x) * sx, v = (y - bp.y) * sy; return T(ix + u * c - v * s, iy + u * s + v * c); }, ln, depth + 1, r, me);
            for (let k = s0; k < seg.length; k += 2) { const x = seg[k], y = seg[k + 1]; if (x < rec.x0) rec.x0 = x; if (x > rec.x1) rec.x1 = x; if (y < rec.y0) rec.y0 = y; if (y > rec.y1) rec.y1 = y; }
            break;
          }
          default:
        }
      }
    }
    walk(ms, (x, y) => [x, y], null, 0, 0, -1);
    const units = db.header && db.header.INSUNITS;
    return { layers, seg: Float64Array.from(seg), segL: Uint32Array.from(segL), ins, txt, units };
  };

  /* several drawings of the same floor (architecture, HVAC, lighting): one set, layers tagged by drawing, all in the first drawing's units */
  L2G.merge = function (list) {
    if (list.length === 1) return list[0].flat;
    const u0 = L2G.unitScale(list[0].flat.units), layers = [], seg = [], segL = [], ins = [], txt = [];
    list.forEach(({ tag, flat }) => {
      const k = L2G.unitScale(flat.units) / u0, base = layers.length, ib = ins.length;
      flat.layers.forEach((n) => layers.push(tag + ' | ' + n));
      for (let i = 0; i < flat.seg.length; i++) seg.push(flat.seg[i] * k);
      flat.segL.forEach((L) => segL.push(L + base));
      flat.ins.forEach((r) => ins.push(Object.assign({}, r, { L: r.L + base, p: r.p >= 0 ? r.p + ib : -1, x: r.x * k, y: r.y * k, x0: r.x0 * k, x1: r.x1 * k, y0: r.y0 * k, y1: r.y1 * k })));
      flat.txt.forEach((t) => txt.push(Object.assign({}, t, { L: t.L + base, x: t.x * k, y: t.y * k })));
    });
    return { layers, seg: Float64Array.from(seg), segL: Uint32Array.from(segL), ins, txt, units: list[0].flat.units };
  };

  /* ---------- 2. roles ---------- */
  L2G.ROLES = {
    ignore: { label: '—', color: '#3a434c' },
    wall: { label: 'Walls', color: '#e8e2d6', h: 'wall' },
    glazing: { label: 'Glazing / curtain wall', color: '#7fc4ff' },
    column: { label: 'Columns (closed outlines)', color: '#b8b0a2' },
    duct_supply: { label: 'Supply air duct', color: '#4aa3ff', sys: 'supply' },
    duct_return: { label: 'Return air duct', color: '#58c98b', sys: 'return' },
    duct_fresh: { label: 'Fresh air duct', color: '#2fd3d3', sys: 'fresh' },
    duct_exhaust: { label: 'Exhaust air duct', color: '#c9a24a', sys: 'exhaust' },
    diffuser_supply: { label: 'Supply diffusers (blocks)', color: '#9fd0ff' },
    diffuser_return: { label: 'Return / exhaust grilles (blocks)', color: '#9ee6b8' },
    light: { label: 'Light fittings (blocks)', color: '#ffd36b' },
    light_linear: { label: 'Linear lights (lines)', color: '#ffe9a8' },
    equipment: { label: 'HVAC equipment, FCUs (blocks)', color: '#ff9a62' },
    cable: { label: 'Lighting circuits (cable lines)', color: '#ffb347' },
    cable_emergency: { label: 'Emergency lighting circuits', color: '#ff4d4d' },
    sprinkler: { label: 'Sprinklers (blocks)', color: '#ff6b6b' },
    tag: { label: 'Duct tags (text)', color: '#c7a6ff' },
    room: { label: 'Room names (text)', color: '#ffffff' }
  };
  const has = (n, re) => re.test(n);
  L2G.guessRole = function (name, stats) {
    const n = String(name).toUpperCase().split(' | ').pop(), last = n.split('$0$').pop();
    const st = stats || {}, seg = st.seg || 0, ins = st.ins || 0, txt = st.txt || 0;
    if (has(last, /DIM|DEFPOINT|TTB|TLBLK|TITLE|BORDER|VIEWPORT|CLOUD|REV|HATCH|PATT|LEGEND|LEGN|KEY|NOTE|GRID|AXIS|CENTER|LEADER|SYMBOL/)) return has(last, /TEXT|TAG/) && /DUCT|HVAC/.test(n) ? 'tag' : 'ignore';
    if (/OTHER|EXIST/.test(last) && /DUCT/.test(last)) return 'ignore';
    if (has(last, /DUCT.*TEXT|DUCT.*TAG|ACON-.*TEXT|HVAC.*TEXT|DUCT-ANNO/)) return 'tag';
    if (has(last, /(SDFF|SUP-G|SUPPLY.?DIFF|-SAD\b|SA-DIFF|DIFFUSER)/)) return ins ? 'diffuser_supply' : 'ignore';
    if (has(last, /(RDFF|EDFF|RET.*GRILL|RAG|RETURN.?DIFF|EXH.*GRILL|-RAD\b)/)) return ins ? 'diffuser_return' : 'ignore';
    if (has(last, /(FRSH|FRESH|-FA\b|FA-DUCT|FAD)/) && seg) return 'duct_fresh';
    if (has(last, /(EXHS|EXHAUST|EXH-|-EAD\b|KEX)/) && seg) return 'duct_exhaust';
    if (has(last, /(GRILL|DIFF)/)) return ins ? (/RET|EXH|RA/.test(last) ? 'diffuser_return' : 'diffuser_supply') : 'ignore';
    if (has(last, /(RETURN|RET-DUCT|-RA\b|RA-DUCT)/) && !/WATER|PIPE|CHW/.test(last) && seg && /DUCT|HVAC/.test(n)) return 'duct_return';
    if (has(last, /(SUPP|SUPPLY)/) && !/WATER|PIPE|CHW|FIRE|SUPPORT/.test(last) && /DUCT|HVAC/.test(n) && seg) return 'duct_supply';
    if (has(last, /(FCU|AHU|FAHU|EQPM|EQUIP|VAV)/) && /HVAC|MECH|ACON|M-/.test(n) && ins) return 'equipment';
    if (has(last, /(CIRC|HOME.?RUN|CABLE|WIRING)/) && /E-|ELEC|POWR|POWER|LIGHT|EL/.test(last) && seg && !/TAG|TEXT|TRAY|LADDER/.test(last)) return /EMG|EMERG|EM-|ESS/.test(last) ? 'cable_emergency' : 'cable';
    if (has(last, /(STRIP|LINEAR)/) && /LIGHT|EL/.test(n)) return seg ? 'light_linear' : ins ? 'light' : 'ignore';
    if (has(last, /(LIGHT|LIHGT|LUMIN|C-ELEC|EXIT|DOWNL|SPOT)/) && ins) return 'light';
    if (has(last, /(SPRN|SPRINK|FF-SS|RSP|P\.?SPR)/) && ins) return 'sprinkler';
    if (has(last, /(GLAZ|CURTAIN|CW-|GLASS|WINDOW|A-GLAZ|CLAD)/) && seg) return 'glazing';
    if (has(last, /(COLUMN|COLS?\b|S-COL|A-COLS)/) && seg) return 'column';
    if (has(last, /(IDEN|ROOM|RM-|SPACE.?NAME)/) && txt) return 'room';
    if (has(last, /(WALL|PARTITION|STUD|A-WALL|^ARCH$|BLOCKWORK|CORE)/) && seg) return 'wall';
    return 'ignore';
  };
  L2G.layerStats = function (flat, crop) {
    const st = flat.layers.map(() => ({ seg: 0, ins: 0, txt: 0 })), inC = (x, y) => !crop || (x >= crop[0] && x <= crop[2] && y >= crop[1] && y <= crop[3]);
    for (let i = 0, k = 0; i < flat.segL.length; i++, k += 4) if (inC(flat.seg[k], flat.seg[k + 1])) st[flat.segL[i]].seg++;
    flat.ins.forEach((r) => { if (inC(r.x, r.y)) st[r.L].ins++; });
    flat.txt.forEach((t) => { if (inC(t.x, t.y)) st[t.L].txt++; });
    return st;
  };
  /* layers that look like double-line walls (many parallel pairs 90–450 mm apart), for drawings whose layer names say nothing */
  L2G.suggestWalls = function (flat, crop, roles) {
    const u = L2G.unitScale(flat.units), byL = new Map(), skip = /PIPE|WATER|CHW|DRAIN|FIRE|SPRN|SPRINK|FURN|FIXT|EQUIP|KITCHEN|DUCT|HVAC|ELEC|LIGHT|CEIL|DIM|TEXT|ANNO|HATCH|PATT|TREE|PLANT|LAND|GRID|TTB|TITLE|FF-|CDR|SOIL|VENT|SUPPORT|CABLE|TRAY|DOOR|STAIR|FLOOR.?FIN|TILE|PAVING/;
    for (let i = 0, k = 0; i < flat.segL.length; i++, k += 4) {
      const x1 = flat.seg[k], y1 = flat.seg[k + 1]; if (x1 < crop[0] || x1 > crop[2] || y1 < crop[1] || y1 > crop[3]) continue;
      const L = flat.segL[i], dx = (flat.seg[k + 2] - x1) * u, dz = (flat.seg[k + 3] - y1) * u, len = Math.hypot(dx, dz); if (len < 0.45) continue;
      let a = byL.get(L); if (!a) byL.set(L, (a = [])); a.push({ ax: x1 * u, az: y1 * u, bx: x1 * u + dx, bz: y1 * u + dz, dx, dz, len, ux: dx / len, uz: dz / len, L });
    }
    const out = [];
    byL.forEach((S, L) => {
      const n = flat.layers[L]; if (S.length < 60 || (roles[n] && roles[n] !== 'ignore') || skip.test(n.split('$0$').pop().toUpperCase())) return;
      const P = pairs(S.length > 40000 ? S.slice(0, 40000) : S, 0.09, 0.45, 0.45, { noStacks: true, minOv: 0.4 });
      if (P.length >= Math.max(40, 0.12 * S.length)) out.push(n);
    });
    return out;
  };
  /* the floor plate: the densest area of the drawing (drops title blocks, far-away details and stray points) */
  L2G.autoCrop = function (flat) {
    const n = flat.segL.length; if (!n) return [0, 0, 1, 1];
    const step = Math.max(1, Math.floor(n / 60000)), xs = [], ys = [];
    for (let i = 0; i < n; i += step) { xs.push(flat.seg[i * 4]); ys.push(flat.seg[i * 4 + 1]); }
    const q = (a, f) => { const s = Float64Array.from(a).sort(); return s[Math.floor(f * (s.length - 1))]; };
    let x0 = q(xs, 0.1), x1 = q(xs, 0.9), y0 = q(ys, 0.1), y1 = q(ys, 0.9); const px = (x1 - x0) * 0.35, py = (y1 - y0) * 0.35;
    return [x0 - px, y0 - py, x1 + px, y1 + py];
  };

  /* ---------- 3. parallel-pair finder (double-line walls and ducts) ---------- */
  function pairs(S, tmin, tmax, minLen, opt) {
    opt = opt || {};
    const cell = Math.max(tmax, 0.8), grid = new Map(), key = (i, j) => i * 73856093 ^ j * 19349663;
    const segs = S.filter((s) => s.len >= minLen);
    segs.forEach((s, id) => {
      const n = Math.ceil(s.len / (cell * 0.5)) + 1, seen = new Set();
      for (let k = 0; k <= n; k++) { const t = k / n, gx = Math.floor((s.ax + s.dx * t) / cell), gz = Math.floor((s.az + s.dz * t) / cell), h = key(gx, gz); if (seen.has(h)) continue; seen.add(h); let c = grid.get(h); if (!c) grid.set(h, (c = [])); c.push(id); }
      s.cells = seen;
    });
    const sinTol = Math.sin((opt.angTol || 2) * Math.PI / 180), out = [], done = new Set();
    segs.forEach((a, i) => {
      const cand = new Set();
      a.cells.forEach((h) => (grid.get(h) || []).forEach((j) => j !== i && cand.add(j)));
      // neighbours one cell away along the normal (thick ducts)
      if (tmax > cell * 0.5) { const nx = -a.uz * cell, nz = a.ux * cell; [[nx, nz], [-nx, -nz]].forEach(([ox, oz]) => { for (let k = 0; k <= 2; k++) { const t = k / 2, h = key(Math.floor((a.ax + a.dx * t + ox) / cell), Math.floor((a.az + a.dz * t + oz) / cell)); (grid.get(h) || []).forEach((j) => j !== i && cand.add(j)); } }); }
      let best = null, sides = [0, 0];
      cand.forEach((j) => {
        const b = segs[j], cr = a.ux * b.uz - a.uz * b.ux; if (Math.abs(cr) > sinTol) return;
        const mx = (b.ax + b.bx) / 2 - a.ax, mz = (b.az + b.bz) / 2 - a.az, d = a.ux * mz - a.uz * mx, ad = Math.abs(d);
        if (ad < tmin * 0.5 || ad > tmax) return;
        const t1 = (b.ax - a.ax) * a.ux + (b.az - a.az) * a.uz, t2 = (b.bx - a.ax) * a.ux + (b.bz - a.az) * a.uz;
        const lo = Math.max(0, Math.min(t1, t2)), hi = Math.min(a.len, Math.max(t1, t2)), ov = hi - lo;
        if (ov < Math.max(opt.minOv || 0.3, 0.5 * Math.min(a.len, b.len))) return;
        if (ad < tmin) return;
        sides[d > 0 ? 1 : 0]++;
        if (!best || ad < best.ad) best = { j, ad, d, lo, hi };
      });
      if (!best) return;
      if (opt.noStacks && sides[0] && sides[1]) return;   // a line with partners on both sides: stairs, hatching, louvres — not a wall
      const k = i < best.j ? i + ':' + best.j : best.j + ':' + i; if (done.has(k)) return; done.add(k);
      const sgn = best.d > 0 ? 1 : -1, nx = -a.uz * sgn, nz = a.ux * sgn, h = best.ad / 2;
      out.push({ x0: a.ax + a.ux * best.lo + nx * h, z0: a.az + a.uz * best.lo + nz * h, x1: a.ax + a.ux * best.hi + nx * h, z1: a.az + a.uz * best.hi + nz * h, w: best.ad, L: a.L, i, j: best.j });
    });
    return out;
  }
  L2G.pairs = pairs;

  /* ---------- SMACNA rectangular duct schedule, 500 Pa (2 in.) pressure class (K's schedule) ---------- */
  L2G.SMACNA = [
    { max: 400, t: 0.7, joint: 'Hemmed S-slip / drive slip', flange: 0.012, reinf: 'not required' },
    { max: 599, t: 0.7, joint: '35 mm slide-on flange', flange: 0.035, reinf: 'E-0.7 at 1.2 m' },
    { max: 762, t: 0.9, joint: '35 mm slide-on flange', flange: 0.035, reinf: 'G-0.85 at 1.2 m' },
    { max: 1016, t: 1.0, joint: '35 mm slide-on flange', flange: 0.035, reinf: 'H-1.0 at 1.2 m' },
    { max: 1524, t: 1.0, joint: '35 mm slide-on flange', flange: 0.035, reinf: 'J-1.31 H at 1.2 m (51×3.2)' },
    { max: 3000, t: 1.2, joint: 'Companion angle 50×50×5', flange: 0.05, reinf: 'K-1.31 I at 0.75 m (51×4.8); intermediate companion angle 50×50×5 at 600 mm', mid: 0.6 }
  ];
  L2G.smacna = (mm) => L2G.SMACNA.find((r) => mm <= r.max) || L2G.SMACNA[L2G.SMACNA.length - 1];

  /* ---------- 4. build the 3D floor ---------- */
  L2G.DEFAULTS = { ceiling: 2.8, ductBottom: 3.05, slabAbove: 4.2, slab: 0.25, coreWall: 0.2, wallMin: 0.09, wallMax: 0.45, ductMin: 0.12, ductMax: 2.6, airSpeed: 2.5 };
  L2G.build = function (THREE, flat, cfg) {
    const H = Object.assign({}, L2G.DEFAULTS, cfg.heights || {}), u = cfg.unit || L2G.unitScale(flat.units), crop = cfg.crop || L2G.autoCrop(flat);
    const roles = cfg.roles || {}, roleOf = (L) => roles[flat.layers[L]] || 'ignore';
    const cx = (crop[0] + crop[2]) / 2, cy = (crop[1] + crop[3]) / 2, X = (x) => (x - cx) * u, Z = (y) => -(y - cy) * u;
    const inC = (x, y) => x >= crop[0] && x <= crop[2] && y >= crop[1] && y <= crop[3];
    const warn = [], stats = {};
    // segments by role, in metres
    const byRole = {};
    for (let i = 0, k = 0; i < flat.segL.length; i++, k += 4) {
      const r = roleOf(flat.segL[i]); if (r === 'ignore') continue;
      const x1 = flat.seg[k], y1 = flat.seg[k + 1], x2 = flat.seg[k + 2], y2 = flat.seg[k + 3];
      if (!inC(x1, y1) && !inC(x2, y2)) continue;
      const ax = X(x1), az = Z(y1), bx = X(x2), bz = Z(y2), dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz); if (len < 1e-4) continue;
      (byRole[r] = byRole[r] || []).push({ ax, az, bx, bz, dx, dz, len, ux: dx / len, uz: dz / len, L: flat.segL[i] });
    }
    const insBy = {}; flat.ins.forEach((r) => {
      const ro = roleOf(r.L); if (ro === 'ignore' || !inC(r.x, r.y)) return;
      for (let p = r.p; p != null && p >= 0; p = flat.ins[p].p) if (roleOf(flat.ins[p].L) === ro) return;   // nested inside a block of the same kind
      (insBy[ro] = insBy[ro] || []).push(r);
    });
    const txtBy = {}; flat.txt.forEach((t) => { const ro = roleOf(t.L); if (inC(t.x, t.y)) (txtBy[ro] = txtBy[ro] || []).push(t); });

    // merged-mesh builder
    function Mesh(name, mat) {
      const P = [], N = [], I = []; let v = 0;
      return {
        name, mat, count: 0,
        quad(a, b, c, d, n) { P.push(...a, ...b, ...c, ...d); for (let k = 0; k < 4; k++) N.push(...n); I.push(v, v + 1, v + 2, v, v + 2, v + 3); v += 4; },
        // box along a plan segment: centreline (x0,z0)-(x1,z1), width w, from y0 to y1
        box(x0, z0, x1, z1, w, y0, y1) {
          const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz); if (l < 1e-4) return; this.count++;
          const ux = dx / l, uz = dz / l, nx = -uz * w / 2, nz = ux * w / 2;
          const p = (x, z, y) => [x, y, z], A = [x0 + nx, z0 + nz], Bq = [x1 + nx, z1 + nz], C = [x1 - nx, z1 - nz], D = [x0 - nx, z0 - nz];
          const S = [A, Bq, C, D], n = [[-uz, 0, ux], [ux, 0, uz], [uz, 0, -ux], [-ux, 0, -uz]];
          for (let k = 0; k < 4; k++) { const s = S[k], t = S[(k + 1) % 4]; this.quad(p(s[0], s[1], y0), p(t[0], t[1], y0), p(t[0], t[1], y1), p(s[0], s[1], y1), n[k]); }
          this.quad(p(A[0], A[1], y1), p(Bq[0], Bq[1], y1), p(C[0], C[1], y1), p(D[0], D[1], y1), [0, 1, 0]);
          this.quad(p(D[0], D[1], y0), p(C[0], C[1], y0), p(Bq[0], Bq[1], y0), p(A[0], A[1], y0), [0, -1, 0]);
        },
        mesh() {
          if (!I.length) return null;
          const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
          g.setIndex(v > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
          const m = new THREE.Mesh(g, mat); m.name = name; return m;
        }
      };
    }
    const M = (o) => new THREE.MeshStandardMaterial(Object.assign({ metalness: 0.1, roughness: 0.8 }, o));
    const mats = {
      slab: M({ color: 0xa8957a, roughness: 0.85 }), wall: M({ color: 0xe4dfd3, roughness: 0.9 }), core: M({ color: 0x9d988e, roughness: 0.95 }),
      glass: M({ color: 0x9fc6e8, metalness: 0.1, roughness: 0.1, transparent: true, opacity: 0.28, depthWrite: false }), column: M({ color: 0xb3ada2 }),
      ceiling: M({ color: 0xf4f3ef, transparent: (cfg.ceilingOpacity || 0.18) < 1, opacity: cfg.ceilingOpacity || 0.18, depthWrite: (cfg.ceilingOpacity || 0.18) >= 0.6, side: THREE.DoubleSide }),
      supply: M({ color: 0x8fb4d9, metalness: 0.6, roughness: 0.4 }), return: M({ color: 0x9cc7a8, metalness: 0.55, roughness: 0.45 }), fresh: M({ color: 0x8fd0d0, metalness: 0.55, roughness: 0.45 }), exhaust: M({ color: 0xd2b98a, metalness: 0.55, roughness: 0.45 }),
      flange: M({ color: 0x6c7680, metalness: 0.8, roughness: 0.35 }), diffS: M({ color: 0xf4f6f8, metalness: 0.3, roughness: 0.4 }), diffR: M({ color: 0xd9dde0, metalness: 0.3, roughness: 0.5 }),
      light: M({ color: 0xfff3d6, emissive: 0xffe7b0, emissiveIntensity: 1.0, roughness: 0.4 }), equip: M({ color: 0x8f98a1, metalness: 0.5, roughness: 0.5 }), sprink: M({ color: 0xc0392b, metalness: 0.4, roughness: 0.5 })
    };
    const root = new THREE.Group(); root.name = cfg.title || 'Floor layout';
    const gShell = new THREE.Group(), gCeil = new THREE.Group(), gDuct = new THREE.Group();
    gShell.name = 'Floor, walls and glazing'; gCeil.name = 'Ceiling, lights and diffusers'; gDuct.name = 'Ducts and equipment';
    root.add(gShell, gCeil, gDuct);
    const add = (grp, mb) => { const m = mb.mesh(); if (m) grp.add(m); return m; };
    const labels = [];

    // walls
    const wallSegs = byRole.wall || [];
    const W = pairs(wallSegs, H.wallMin, H.wallMax, 0.45, { noStacks: true, minOv: 0.4 });
    const mWall = Mesh('Partitions', mats.wall), mCore = Mesh('Core and thick walls', mats.core), pts = [];
    const cut = cfg.cutWalls > 0 ? cfg.cutWalls : Infinity;
    W.forEach((p) => { const thick = p.w >= H.coreWall; (thick ? mCore : mWall).box(p.x0, p.z0, p.x1, p.z1, p.w, 0, Math.min(cut, thick ? H.slabAbove : H.ceiling)); pts.push([p.x0, p.z0], [p.x1, p.z1]); });
    stats.walls = W.length;
    // glazing: pairs, else single long lines
    const gl = byRole.glazing || [], G2 = pairs(gl, 0.015, 0.35, 0.5, {}), used = new Set();
    const mGlass = Mesh('Glazing', mats.glass);
    G2.forEach((p) => { used.add(p.i); mGlass.box(p.x0, p.z0, p.x1, p.z1, Math.max(0.03, Math.min(p.w, 0.06)), 0, Math.min(cut, H.ceiling)); pts.push([p.x0, p.z0], [p.x1, p.z1]); });
    if (!G2.length) gl.filter((s) => s.len > 0.8).forEach((s) => { mGlass.box(s.ax, s.az, s.bx, s.bz, 0.03, 0, Math.min(cut, H.ceiling)); pts.push([s.ax, s.az], [s.bx, s.bz]); });
    stats.glazing = mGlass.count;
    // columns: closed loops become prisms (bounding box of each connected loop)
    const mCol = Mesh('Columns', mats.column); stats.columns = 0;
    (function () {
      const cs = (byRole.column || []).filter((s) => s.len < 2.5); if (!cs.length) return;
      const keyP = (x, z) => Math.round(x * 50) + ',' + Math.round(z * 50), adj = new Map(), seen = new Set();
      cs.forEach((s, i) => { [keyP(s.ax, s.az), keyP(s.bx, s.bz)].forEach((k) => { if (!adj.has(k)) adj.set(k, []); adj.get(k).push(i); }); });
      cs.forEach((s, i) => {
        if (seen.has(i)) return; const st = [i], loop = []; seen.add(i);
        while (st.length) { const c = st.pop(); loop.push(cs[c]); [keyP(cs[c].ax, cs[c].az), keyP(cs[c].bx, cs[c].bz)].forEach((k) => adj.get(k).forEach((j) => { if (!seen.has(j)) { seen.add(j); st.push(j); } })); }
        let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; loop.forEach((q) => { x0 = Math.min(x0, q.ax, q.bx); x1 = Math.max(x1, q.ax, q.bx); z0 = Math.min(z0, q.az, q.bz); z1 = Math.max(z1, q.az, q.bz); });
        const w = x1 - x0, d = z1 - z0; if (loop.length < 3 || w < 0.15 || d < 0.15 || w > 2.5 || d > 2.5) return;
        mCol.box(x0, (z0 + z1) / 2, x1, (z0 + z1) / 2, d, 0, Math.min(cut, H.slabAbove)); stats.columns++; pts.push([x0, z0], [x1, z1]);
      });
    })();
    // slab and ceiling: convex hull of the building lines (falls back to the area box)
    if (pts.length < 6) Object.keys(byRole).forEach((r) => { const a = byRole[r], st = Math.max(1, Math.floor(a.length / 4000)); for (let i = 0; i < a.length; i += st) pts.push([a[i].ax, a[i].az]); });
    let hull = hull2(pts); if (hull.length < 3) hull = [[X(crop[0]), Z(crop[1])], [X(crop[2]), Z(crop[1])], [X(crop[2]), Z(crop[3])], [X(crop[0]), Z(crop[3])]];
    const shape = new THREE.Shape(hull.map((p) => new THREE.Vector2(p[0], -p[1])));
    const slabG = new THREE.ExtrudeGeometry(shape, { depth: H.slab, bevelEnabled: false }); slabG.rotateX(-Math.PI / 2); slabG.translate(0, -H.slab, 0);
    const slab = new THREE.Mesh(slabG, mats.slab); slab.name = 'Floor slab'; gShell.add(slab);
    const ceilG = new THREE.ShapeGeometry(shape); ceilG.rotateX(-Math.PI / 2); ceilG.translate(0, H.ceiling, 0);
    const ceil = new THREE.Mesh(ceilG, mats.ceiling); ceil.name = 'Suspended ceiling'; ceil.userData.ceiling = true; gCeil.add(ceil);
    add(gShell, mWall); add(gShell, mCore); add(gShell, mGlass); add(gShell, mCol);
    // 600 mm floor tiles and ceiling grid, clipped to the floor plate
    if (cfg.grids !== false) {
      const mT = Mesh('Floor tile joints', M({ color: 0x6f6252, roughness: 0.9 })), mG = Mesh('Ceiling grid (T-bar)', M({ color: 0xd9d9d6, metalness: 0.3, roughness: 0.5 }));
      let xa = Infinity, xb = -Infinity, za = Infinity, zb = -Infinity; hull.forEach((p) => { xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); za = Math.min(za, p[1]); zb = Math.max(zb, p[1]); });
      // clip a line to the convex floor plate (Cyrus–Beck)
      const clip = (ax, az, bx, bz) => { let t0 = 0, t1 = 1; const dx = bx - ax, dz = bz - az; for (let i = 0; i < hull.length; i++) { const p = hull[i], q = hull[(i + 1) % hull.length], nx = q[1] - p[1], nz = p[0] - q[0], den = (nx * dx + nz * dz) * orientS, num = (nx * (ax - p[0]) + nz * (az - p[1])) * orientS; if (Math.abs(den) < 1e-12) { if (num > 0) return null; continue; } const t = -num / den; if (den < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t); if (t0 >= t1) return null; } return [ax + dx * t0, az + dz * t0, ax + dx * t1, az + dz * t1]; };
      let ar = 0; for (let i = 0; i < hull.length; i++) { const p = hull[i], q = hull[(i + 1) % hull.length]; ar += p[0] * q[1] - q[0] * p[1]; } const orientS = ar > 0 ? 1 : -1;
      const lines = (step, fn) => { for (let x = Math.ceil(xa / step) * step; x <= xb; x += step) fn(x, za - 1, x, zb + 1); for (let z = Math.ceil(za / step) * step; z <= zb; z += step) fn(xa - 1, z, xb + 1, z); };
      lines(0.6, (a, b, c, d) => { const L = clip(a, b, c, d); if (L) mT.box(L[0], L[1], L[2], L[3], 0.012, 0.001, 0.004); });
      lines(0.6, (a, b, c, d) => { const L = clip(a, b, c, d); if (L) mG.box(L[0], L[1], L[2], L[3], 0.024, H.ceiling - 0.03, H.ceiling - 0.002); });
      add(gShell, mT); add(gCeil, mG);
    }

    // ducts
    const tags = [];
    (txtBy.tag || []).concat(cfg.allTextTags === false ? [] : Object.keys(txtBy).filter((r) => r !== 'tag').flatMap((r) => txtBy[r])).forEach((t) => {
      const m = /(\d{2,4})\s*[xX×*]\s*(\d{2,4})/.exec(t.t); if (!m) return;
      const fl = /(\d{2,6})\s*L\/S/i.exec(t.t), bod = /BOD\s*\+?\s*(\d+(?:\.\d+)?)/i.exec(t.t);
      tags.push({ x: X(t.x), z: Z(t.y), a: +m[1], b: +m[2], q: fl ? +fl[1] : null, bod: bod && +bod[1] > 1.5 && +bod[1] < 8 ? +bod[1] : null, t: t.t, sys: /\bRAD\b|RETURN|\bRA\b/i.test(t.t) ? 'return' : /\bFAD\b|FRESH|\bFA\b/i.test(t.t) ? 'fresh' : /\bEAD\b|EXH/i.test(t.t) ? 'exhaust' : /\bSAD\b|SUPPLY|\bSA\b/i.test(t.t) ? 'supply' : '' });
    });
    const runs = []; stats.ducts = 0; stats.ductTagged = 0;
    const flanges = Mesh('Duct joints (SMACNA)', mats.flange), dMesh = {};
    ['duct_supply', 'duct_return', 'duct_fresh', 'duct_exhaust'].forEach((role) => {
      const sys = L2G.ROLES[role].sys, segs = byRole[role] || []; if (!segs.length) return;
      const P = pairs(segs, H.ductMin, H.ductMax, 0.25, { minOv: 0.2 });
      const mb = dMesh[sys] = Mesh(sys[0].toUpperCase() + sys.slice(1) + ' air ducts', mats[sys]);
      P.forEach((p) => {
        const wmm = p.w * 1000, mx = (p.x0 + p.x1) / 2, mz = (p.z0 + p.z1) / 2;
        let tg = null, bd = 6;
        tags.forEach((t) => { const d = Math.hypot(t.x - mx, t.z - mz); if (d > bd) return; const okA = Math.abs(t.a - wmm) <= Math.max(60, 0.15 * wmm), okB = Math.abs(t.b - wmm) <= Math.max(60, 0.15 * wmm); if (okA || okB) { bd = d; tg = Object.assign({}, t, { h: okA ? t.b : t.a }); } });
        const hmm = tg ? tg.h : Math.max(150, Math.min(600, Math.round(wmm * 0.5 / 50) * 50)), h = hmm / 1000;
        if (tg) stats.ductTagged++;
        const y0 = tg && tg.bod ? tg.bod : H.ductBottom, y1 = y0 + h, cls = L2G.smacna(Math.max(wmm, hmm));
        stats.ducts++;
        const len = Math.hypot(p.x1 - p.x0, p.z1 - p.z0);
        runs.push({ sys, x0: p.x0, z0: p.z0, x1: p.x1, z1: p.z1, w: p.w, h, y0, y1, y: (y0 + y1) / 2, len, tag: tg, cls, mb });
      });
    });
    stats.bod = runs.filter((r) => r.tag && r.tag.bod).length;
    orient(runs);
    runs.forEach((r) => {
      // run ends that meet another run are carried into the corner, so elbows and tees close up
      const ux = (r.x1 - r.x0) / r.len, uz = (r.z1 - r.z0) / r.len, e0 = Math.min(0.6, r.c0 / 2), e1 = Math.min(0.6, r.c1 / 2);
      r.mb.box(r.x0 - ux * e0, r.z0 - uz * e0, r.x1 + ux * e1, r.z1 + uz * e1, r.w, r.y0, r.y1);
      const f = r.cls.flange;
      for (let s = 1.2; s < r.len - 0.1; s += 1.2) { const x = r.x0 + ux * s, z = r.z0 + uz * s; flanges.box(x - ux * 0.012, z - uz * 0.012, x + ux * 0.012, z + uz * 0.012, r.w + 2 * f, r.y0 - f, r.y1 + f); }
      if (r.cls.mid) for (let s = 0.6; s < r.len - 0.1; s += 1.2) { const x = r.x0 + ux * s, z = r.z0 + uz * s; flanges.box(x - ux * 0.025, z - uz * 0.025, x + ux * 0.025, z + uz * 0.025, r.w + 0.1, r.y0 - 0.05, r.y1 + 0.05); }
    });
    Object.values(dMesh).forEach((mb) => add(gDuct, mb));
    add(gDuct, flanges);
    // one label per tag, on its nearest duct
    const tagUsed = new Set();
    runs.forEach((r) => { if (!r.tag || tagUsed.has(r.tag.t + r.tag.x)) return; tagUsed.add(r.tag.t + r.tag.x); labels.push({ text: r.tag.t, title: `${r.tag.t}\nSMACNA 500 Pa: ${r.cls.t} mm sheet · joints: ${r.cls.joint} every 1.2 m · reinforcement: ${r.cls.reinf}`, pos: [(r.x0 + r.x1) / 2, r.y + r.h / 2 + 0.05, (r.z0 + r.z1) / 2], kind: 'duct' }); });

    // blocks: diffusers, lights, equipment, sprinklers
    const bb = (r, def, max) => { let w = (r.x1 - r.x0) * u, d = (r.y1 - r.y0) * u; if (!(w > 0.05) || w > max) w = def; if (!(d > 0.05) || d > max) d = def; return [w, d]; };
    const mDS = Mesh('Supply diffusers', mats.diffS), mDR = Mesh('Return grilles', mats.diffR), mLt = Mesh('Light fittings', mats.light), mEq = Mesh('HVAC equipment', mats.equip), mSp = Mesh('Sprinklers', mats.sprink);
    const diffs = [];
    [['diffuser_supply', mDS, 'S'], ['diffuser_return', mDR, 'R']].forEach(([ro, mb, k]) => (insBy[ro] || []).forEach((r) => {
      const [w, d] = bb(r, 0.6, 1.25), x = X((r.x0 + r.x1) / 2 || r.x), z = Z((r.y0 + r.y1) / 2 || r.y), xx = isFinite(x) ? x : X(r.x), zz = isFinite(z) ? z : Z(r.y);
      mb.box(xx - w / 2, zz, xx + w / 2, zz, d, H.ceiling - 0.03, H.ceiling + 0.01); diffs.push({ x: xx, z: zz, k });
    }));
    stats.diffusers = diffs.length;
    (insBy.light || []).forEach((r) => {
      let [w, d] = bb(r, 0.15, 3); const x = isFinite(r.x1) ? X((r.x0 + r.x1) / 2) : X(r.x), z = isFinite(r.y1) ? Z((r.y0 + r.y1) / 2) : Z(r.y);
      if (Math.max(w, d) < 0.3) { w = d = Math.max(0.1, Math.min(w, d)); }
      mLt.box(x - w / 2, z, x + w / 2, z, d, H.ceiling - 0.04, H.ceiling - 0.005);
    });
    (byRole.light_linear || []).filter((s) => s.len > 0.3).forEach((s) => mLt.box(s.ax, s.az, s.bx, s.bz, 0.06, H.ceiling - 0.05, H.ceiling - 0.005));
    stats.lights = mLt.count;
    (insBy.equipment || []).forEach((r) => { const [w, d] = bb(r, 1.0, 4); const x = isFinite(r.x1) ? X((r.x0 + r.x1) / 2) : X(r.x), z = isFinite(r.y1) ? Z((r.y0 + r.y1) / 2) : Z(r.y); mEq.box(x - w / 2, z, x + w / 2, z, d, H.ductBottom, H.ductBottom + 0.38); });
    stats.equipment = mEq.count;
    (insBy.sprinkler || []).forEach((r) => { const x = X(r.x), z = Z(r.y); mSp.box(x - 0.025, z, x + 0.025, z, 0.05, H.ceiling - 0.06, H.ceiling + 0.15); });
    add(gCeil, mDS); add(gCeil, mDR); add(gCeil, mLt); add(gDuct, mEq); add(gCeil, mSp);
    // lighting circuits: the drawn circuit lines become cables lying just above the ceiling, linking the fittings
    const cab = [];
    [['cable', M({ color: 0xf0a020, roughness: 0.6 }), 'Lighting cables'], ['cable_emergency', M({ color: 0xd63a3a, roughness: 0.6 }), 'Emergency lighting cables']].forEach(([ro, mt, nm], k) => {
      const segs = (byRole[ro] || []).filter((q) => q.len > 0.02); if (!segs.length) return;
      const mb = Mesh(nm, mt), y = H.ceiling + 0.04 + k * 0.03;
      segs.forEach((q) => { mb.box(q.ax, q.az, q.bx, q.bz, 0.025, y - 0.0125, y + 0.0125); cab.push({ q, y, k }); });
      add(gCeil, mb);
    });
    stats.cables = cab.length;
    // room names
    const rooms = (txtBy.room || []).filter((t) => t.t.length >= 3 && /[A-Za-z]{3}/.test(t.t)).slice(0, 400);
    rooms.forEach((t) => labels.push({ text: t.t, pos: [X(t.x), 1.2, Z(t.y)], kind: 'room' }));

    /* ---------- animations ---------- */
    const clips = [];
    // exploded by trade: ceiling layer and duct layer lift away from the floor
    {
      const T = [0, 1.5, 4.5, 6], up = (g, d) => new THREE.VectorKeyframeTrack(g.uuid + '.position', T, [0, 0, 0, 0, d, 0, 0, d, 0, 0, 0, 0]);
      const e = cfg.explode || 1;
      clips.push(new THREE.AnimationClip('Exploded', 6, [up(gCeil, 2.6 * e), up(gDuct, 5.2 * e)]));
    }
    // airflow: particles along each duct network, from the widest duct outwards (supply/fresh) or inwards (return/exhaust)
    const tracks = [], flows = new THREE.Group(); flows.name = 'Airflow'; gDuct.add(flows);
    const Tf = 1.6, colors = { supply: 0x4aa3ff, return: 0x58c98b, fresh: 0x2fd3d3, exhaust: 0xe0a640 };
    const pm = {}; Object.keys(colors).forEach((k) => (pm[k] = new THREE.MeshBasicMaterial({ color: colors[k] })));
    const pg = new THREE.SphereGeometry(1, 8, 6);
    const order = runs;
    const budget = cfg.maxParticles || 1600, totalLen = runs.reduce((s, r) => s + r.len, 0) || 1, spacing = Math.max(0.9, totalLen / budget);
    order.forEach((r) => {
      const n = Math.max(1, Math.round(r.len / spacing)), rad = Math.max(0.035, Math.min(r.w, r.h) * 0.16);
      const ax = r.flip ? r.x1 : r.x0, az = r.flip ? r.z1 : r.z0, bx = r.flip ? r.x0 : r.x1, bz = r.flip ? r.z0 : r.z1;
      // each particle moves one spacing per loop, so the stream repeats seamlessly
      for (let k = 0; k < n; k++) {
        const m = new THREE.Mesh(pg, pm[r.sys]); m.scale.setScalar(rad); m.name = 'air'; flows.add(m);
        const f0 = k / n, f1 = (k + 1) / n, vals = [ax + (bx - ax) * f0, r.y, az + (bz - az) * f0, ax + (bx - ax) * f1, r.y, az + (bz - az) * f1];
        m.position.set(vals[0], vals[1], vals[2]);
        tracks.push(new THREE.VectorKeyframeTrack(m.uuid + '.position', [0, Tf], vals));
      }
    });
    stats.particles = tracks.length;
    // diffuser puffs: down from supply diffusers, up into return grilles
    const puff = new THREE.SphereGeometry(1, 8, 6), pS = new THREE.MeshBasicMaterial({ color: 0x9fd0ff, transparent: true, opacity: 0.8 }), pR = new THREE.MeshBasicMaterial({ color: 0x9ee6b8, transparent: true, opacity: 0.8 });
    diffs.slice(0, 600).forEach((d, i) => {
      const m = new THREE.Mesh(puff, d.k === 'S' ? pS : pR); m.scale.setScalar(0.07); m.name = 'air'; flows.add(m);
      const y0 = d.k === 'S' ? H.ceiling - 0.05 : H.ceiling - 0.9, y1 = d.k === 'S' ? H.ceiling - 0.9 : H.ceiling - 0.05, ph = (i * 0.37) % Tf;
      const times = [], vals = [], sc = [];
      for (let s = 0; s <= 8; s++) { const t = (s / 8) * Tf, f = ((t + ph) / Tf) % 1; times.push(t); vals.push(d.x, y0 + (y1 - y0) * f, d.z); const g = 0.04 + 0.08 * (d.k === 'S' ? f : 1 - f); sc.push(g, g, g); }
      tracks.push(new THREE.VectorKeyframeTrack(m.uuid + '.position', times, vals), new THREE.VectorKeyframeTrack(m.uuid + '.scale', times, sc));
    });
    // electricity: small sparks running along the circuit cables
    if (cab.length) {
      const sg = new THREE.SphereGeometry(1, 6, 4), sm = [new THREE.MeshBasicMaterial({ color: 0xffe066 }), new THREE.MeshBasicMaterial({ color: 0xff8080 })];
      const tot = cab.reduce((a, c) => a + c.q.len, 0), every = Math.max(1.2, tot / 500); let acc = 0;
      cab.forEach((c) => {
        acc += c.q.len; while (acc >= every) { acc -= every; const f0 = Math.max(0, 1 - acc / c.q.len - 0.5 * every / c.q.len), f1 = Math.min(1, f0 + Math.min(1, every / c.q.len));
          const m = new THREE.Mesh(sg, sm[c.k]); m.scale.setScalar(0.03); m.name = 'electricity'; flows.add(m);
          const v = [c.q.ax + (c.q.bx - c.q.ax) * f0, c.y, c.q.az + (c.q.bz - c.q.az) * f0, c.q.ax + (c.q.bx - c.q.ax) * f1, c.y, c.q.az + (c.q.bz - c.q.az) * f1];
          m.position.set(v[0], v[1], v[2]); tracks.push(new THREE.VectorKeyframeTrack(m.uuid + '.position', [0, Tf], v)); }
      });
    }
    if (tracks.length) clips.push(new THREE.AnimationClip('FlueGas', Tf, tracks));

    const legend = [];
    const LG = { supply: ['#4aa3ff', 'Blue balls in ducts — supply air (cooled air going to the rooms)'], return: ['#58c98b', 'Green balls in ducts — return air (room air going back to the fan coil)'], fresh: ['#2fd3d3', 'Cyan balls — fresh outdoor air'], exhaust: ['#e0a640', 'Brown balls — exhaust air (toilets, pantry) going out'] };
    Object.keys(LG).forEach((k) => { if (runs.some((r) => r.sys === k)) legend.push(LG[k]); });
    if (diffs.some((d) => d.k === 'S')) legend.push(['#9fd0ff', 'Light-blue puffs below the ceiling — air blown into the room by supply diffusers']);
    if (diffs.some((d) => d.k === 'R')) legend.push(['#9ee6b8', 'Light-green puffs rising — room air drawn into return grilles']);
    if (cab.some((c) => !c.k)) legend.push(['#f0a020', 'Orange lines above the ceiling — lighting cables; yellow sparks = current']);
    if (cab.some((c) => c.k)) legend.push(['#d63a3a', 'Red lines — emergency lighting cables']);
    if (stats.lights) legend.push(['#fff3d6', 'Glowing panels and spots — light fittings']);
    const box = new THREE.Box3().setFromObject(root);
    return { root, clips, labels, stats, warn, runs, legend, groups: { shell: gShell, ceiling: gCeil, ducts: gDuct, flows, ceil }, box, crop, heights: H };
  };

  // orient duct runs: connect run ends that touch, start from the widest run of each network
  function orient(runs) {
    const n = runs.length, ends = []; runs.forEach((r, i) => { r.flip = false; r.dist = 0; r.c0 = 0; r.c1 = 0; ends.push([r.x0, r.z0, i, 0], [r.x1, r.z1, i, 1]); });
    const nb = runs.map(() => []);
    for (let a = 0; a < ends.length; a++) for (let b = a + 1; b < ends.length; b++) {
      const A = ends[a], Bq = ends[b]; if (A[2] === Bq[2] || runs[A[2]].sys !== runs[Bq[2]].sys) continue;
      const tol = Math.max(runs[A[2]].w, runs[Bq[2]].w) * 0.75 + 0.35; if (Math.abs(A[0] - Bq[0]) > tol || Math.abs(A[1] - Bq[1]) > tol) continue;
      if (Math.hypot(A[0] - Bq[0], A[1] - Bq[1]) <= tol) { nb[A[2]].push([Bq[2], A[3], Bq[3]]); nb[Bq[2]].push([A[2], Bq[3], A[3]]); const ra = runs[A[2]], rb = runs[Bq[2]]; ra['c' + A[3]] = Math.max(ra['c' + A[3]], rb.w); rb['c' + Bq[3]] = Math.max(rb['c' + Bq[3]], ra.w); }
    }
    const seen = new Array(n).fill(false), idx = runs.map((r, i) => i).sort((a, b) => runs[b].w * runs[b].h - runs[a].w * runs[a].h);
    idx.forEach((s) => {
      if (seen[s]) return; seen[s] = true;
      // the source end of the widest run: the end with fewer neighbours
      const c0 = nb[s].filter((x) => x[1] === 0).length, c1 = nb[s].filter((x) => x[1] === 1).length;
      runs[s].flip = c1 < c0; runs[s].dist = 0; const q = [s];
      while (q.length) {
        const i = q.shift(), r = runs[i], outEnd = r.flip ? 0 : 1;
        nb[i].forEach(([j, myEnd, theirEnd]) => {
          if (seen[j]) return; seen[j] = true; const rj = runs[j];
          rj.flip = theirEnd === 1; rj.dist = r.dist + (myEnd === outEnd ? r.len : 0); q.push(j);
        });
      }
    });
    runs.forEach((r) => { if (r.sys === 'return' || r.sys === 'exhaust') r.flip = !r.flip; });
    return runs;
  }
  function hull2(P) {
    if (P.length < 3) return [];
    const p = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
    for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
    up.pop(); lo.pop(); return lo.concat(up);
  }
  G.L2G = L2G;
  if (typeof module !== 'undefined' && module.exports) module.exports = L2G;
})(typeof self !== 'undefined' ? self : typeof globalThis !== 'undefined' ? globalThis : this);
