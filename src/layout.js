/* Layout → GLB: turns a building floor drawing (DWG/DXF read by libredwg-web) into a 3D floor
   with walls, glazing, columns, ceiling, ducts (sized from their tags, SMACNA joints), diffusers,
   light fittings and equipment, plus airflow and an exploded-by-trade animation.
   Pure code: runs in the page, in a Web Worker (flatten) and in Node (tests). */
(function (G) {
  const L2G = {};
  const UNITS = { 1: 0.0254, 2: 0.3048, 4: 0.001, 5: 0.01, 6: 1, 14: 0.1 };
  L2G.unitScale = (ins) => UNITS[ins] || 0.001;
  L2G.unitOf = (flat) => (flat && flat.u) || L2G.unitScale(flat && flat.units);   // metres per drawing unit; flat.u = checked or chosen by the user
  const TAG = /(\d{1,4}(?:\.\d+)?)\s*["”]?\s*[xX×*]\s*(\d{1,4}(?:\.\d+)?)/;
  /* the header unit is often wrong (inches or mm in a file drawn in metres). Check it against the duct tags (the drawn width must equal the tag) and the size of the plan */
  L2G.detectUnits = function (flat) {
    const hdr = L2G.unitScale(flat.units), c = L2G.autoCrop(flat), ext = Math.max(c[2] - c[0], c[3] - c[1]), cand = [hdr, 0.001, 0.01, 1, 0.0254, 0.3048].filter((v, i, a) => a.indexOf(v) === i);
    const tags = []; for (const x of flat.txt) { const m = TAG.exec(x.t); if (m && +m[1] >= 4 && +m[2] >= 4 && x.x >= c[0] && x.x <= c[2] && x.y >= c[1] && x.y <= c[3]) { tags.push({ x: x.x, y: x.y, a: +m[1], b: +m[2] }); if (tags.length >= 30) break; } }
    let best = null, hs = 0;
    if (tags.length >= 2) cand.forEach((u) => {
      const R = 1.6 / u, near = tags.map(() => []);
      for (let i = 0, k = 0; i < flat.segL.length; i++, k += 4) { const x1 = flat.seg[k], y1 = flat.seg[k + 1], x2 = flat.seg[k + 2], y2 = flat.seg[k + 3], l = Math.hypot(x2 - x1, y2 - y1); if (l * u < 0.5) continue; tags.forEach((g, j) => { if (near[j].length > 60) return; const s = Math.max(0, Math.min(1, ((g.x - x1) * (x2 - x1) + (g.y - y1) * (y2 - y1)) / (l * l))); if (Math.hypot(x1 + (x2 - x1) * s - g.x, y1 + (y2 - y1) * s - g.y) < R) near[j].push([x1, y1, (x2 - x1) / l, (y2 - y1) / l]); }); }
      [1, 10, 25.4].forEach((tk) => { let n = 0; tags.forEach((g, j) => { const S = near[j]; for (let a = 0; a < S.length; a++) for (let b = a + 1; b < S.length; b++) { if (Math.abs(S[a][2] * S[b][3] - S[a][3] * S[b][2]) > 0.03) continue; const w = Math.abs((S[b][0] - S[a][0]) * S[a][3] - (S[b][1] - S[a][1]) * S[a][2]) * u * 1000; if (w > 90 && (Math.abs(w - g.a * tk) < 0.04 * w || Math.abs(w - g.b * tk) < 0.04 * w)) { n++; return; } } }); if (u === hdr) hs = Math.max(hs, n); if (!best || n > best.n) best = { u, tk, n }; });
    });
    if (best && best.n >= 2 && (best.n > hs * 1.5 || best.u === hdr)) return { u: best.u, tagK: best.tk, changed: best.u !== hdr, why: best.n + ' duct tags match the drawn widths' };
    const ok = (u) => ext * u >= 6 && ext * u <= 1200, d = (u) => Math.abs(Math.log((ext * u) / 45)); const tk = hdr === 0.0254 || hdr === 0.3048 ? 25.4 : 1;
    if (ok(hdr)) return { u: hdr, tagK: tk, changed: false, why: 'from the file' };
    const p = cand.filter(ok).sort((a, b) => d(a) - d(b))[0]; return p ? { u: p, tagK: 1, changed: true, why: 'the plan would be ' + (ext * hdr).toPrecision(2) + ' m long with the unit written in the file' } : { u: hdr, tagK: tk, changed: false, why: 'from the file' };
  };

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
    // closed outlines are also kept as a list (layer, first segment, number of segments): walls, columns and tables are often drawn that way
    const ring = [];
    const poly = (v, closed, T, L) => {
      if (!v || v.length < 2) return; const s0 = segL.length, n = v.length, m = closed && (n > 2 || v.some((q) => q.bulge)) ? n : n - 1; let p = T(v[0].x, v[0].y);
      const to = (x, y) => { const q = T(x, y); seg.push(p[0], p[1], q[0], q[1]); segL.push(L); p = q; };
      for (let i = 0; i < m; i++) {
        const A = v[i], C = v[(i + 1) % n], bu = A.bulge || 0;   // bulge = tan(quarter of the arc angle): a curved piece
        if (Math.abs(bu) > 1e-4) { const th = 4 * Math.atan(bu), dx = C.x - A.x, dy = C.y - A.y, d = Math.hypot(dx, dy), k = Math.max(2, Math.min(32, Math.ceil(Math.abs(th) / 0.3))); if (d > 1e-9) { const h = (1 - bu * bu) / (4 * bu), cx = (A.x + C.x) / 2 - dy * h, cy = (A.y + C.y) / 2 + dx * h, a0 = Math.atan2(A.y - cy, A.x - cx), R = Math.hypot(A.x - cx, A.y - cy); for (let j = 1; j < k; j++) to(cx + R * Math.cos(a0 + (th * j) / k), cy + R * Math.sin(a0 + (th * j) / k)); } }
        to(C.x, C.y);
      }
      if (segL.length - s0 > 2 && (closed || Math.hypot(seg[s0 * 4] - p[0], seg[s0 * 4 + 1] - p[1]) < 1e-6 * (Math.abs(p[0]) + Math.abs(p[1]) + 1))) ring.push([L, s0, segL.length - s0]);
    };
    const clean = (t) => String(t || '').replace(/\\P/g, ' ').replace(/\\[A-Za-z][^;\\]*;/g, '').replace(/[{}]/g, '').replace(/%%[cC]/g, 'Ø').replace(/\s+/g, ' ').trim();
    const hidden = new Set(((db.tables && db.tables.LAYER && db.tables.LAYER.entries) || []).filter((l) => l.frozen || l.off).map((l) => l.name));
    let count = 0;
    function walk(ents, T, layer0, depth, rot, par) {
      for (const e of ents) {
        if (!e || e.isVisible === false) continue;
        if (++count % 20000 === 0 && onProgress) onProgress(count);
        const ln = e.layer === '0' && layer0 != null ? layer0 : e.layer; if (hidden.has(ln)) continue; const L = li(ln);
        // mirrored objects carry an extrusion of (0,0,-1): their coordinates are written back to front (x negated)
        const T0 = T, ocs = e.extrusionDirection && e.extrusionDirection.z < -0.5 && /^(INSERT|ARC|CIRCLE|LWPOLYLINE|POLYLINE2D|TEXT|ATTRIB)$/.test(e.type); if (ocs) T = (x, y) => T0(-x, y);
        switch (e.type) {
          case 'ELLIPSE': { const a = e.majorAxisEndPoint || e.majorAxis, k = e.axisRatio || 1, A0 = e.startAngle || 0; let A1 = e.endAngle == null ? Math.PI * 2 : e.endAngle; if (!e.center || !a) break; if (A1 <= A0) A1 += Math.PI * 2; const v = []; for (let i = 0; i <= 24; i++) { const q = A0 + ((A1 - A0) * i) / 24, c = Math.cos(q), s = Math.sin(q); v.push({ x: e.center.x + a.x * c - a.y * k * s, y: e.center.y + a.y * c + a.x * k * s }); } poly(v, false, T, L); break; }
          case 'LINE': { const a = T(e.startPoint.x, e.startPoint.y), b = T(e.endPoint.x, e.endPoint.y); seg.push(a[0], a[1], b[0], b[1]); segL.push(L); break; }
          case 'LWPOLYLINE': poly(e.vertices, e.flag & 512 || e.closed, T, L); break;   // 512 = closed in the DWG file itself (1 = "has an extrusion")
          case 'POLYLINE2D': case 'POLYLINE3D': poly(e.vertices, e.flag & 1, T, L); break;
          case 'ARC': arc(e.center, e.radius, e.startAngle, e.endAngle, T, L); break;
          case 'CIRCLE': arc(e.center, e.radius, 0, Math.PI * 2, T, L); break;
          case 'SPLINE': poly(e.fitPoints && e.fitPoints.length > 1 ? e.fitPoints : e.controlPoints, false, T, L); break;
          case 'TEXT': case 'MTEXT': case 'ATTRIB': {
            const p = e.insertionPoint || e.startPoint || e.alignPoint; const t = clean(e.text);
            if (p && t) { const q = T(p.x, p.y); txt.push({ L, x: q[0], y: q[1], t: t.slice(0, 120) }); }
            break;
          }
          case '3DFACE': case 'FACE3D': case '3DSOLID': break;
          case 'INSERT': {
            if (depth > 7 || !e.insertionPoint) break;
            const b = B[e.name], c = Math.cos(e.rotation || 0), s = Math.sin(e.rotation || 0), bp = (b && b.basePoint) || { x: 0, y: 0 }, sx = e.xScale || 1, sy = e.yScale || 1, nc = Math.max(1, Math.min(60, e.columnCount || 1)), nr = Math.max(1, Math.min(60, e.rowCount || 1)), Tp = T;
            for (let ci = 0; ci < nc; ci++) for (let ri = 0; ri < nr; ri++) {
              const du = ci * (e.columnSpacing || 0), dv = ri * (e.rowSpacing || 0), ix = e.insertionPoint.x + du * c - dv * s, iy = e.insertionPoint.y + du * s + dv * c, ip = Tp(ix, iy);
              const Tc = (x, y) => { const p = (x - bp.x) * sx, q = (y - bp.y) * sy; return Tp(ix + p * c - q * s, iy + p * s + q * c); };
              const o = Tc(bp.x, bp.y), ax = Tc(bp.x + 1, bp.y), r = Math.atan2(ax[1] - o[1], ax[0] - o[0]);   // the real direction of the block's own x axis on the plan
              const rec = { L, n: e.name, x: ip[0], y: ip[1], r, p: par, x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }, me = ins.push(rec) - 1;
              if (!b || !b.entities || !b.entities.length) continue;
              const s0 = seg.length; rec.s0 = s0 / 4; walk(b.entities, Tc, ln, depth + 1, r, me);
              if (b.f3 === undefined) { b.f3 = null; b.entities.forEach((q) => { if (q.type === '3DFACE') Object.values(q).concat(q.corners || q.vertices || []).forEach((c) => { if (c && typeof c === 'object' && isFinite(c.x) && isFinite(c.y) && !('appName' in c)) { if (c === q.extrusionDirection) return; const g = b.f3 || (b.f3 = [Infinity, Infinity, -Infinity, -Infinity]); g[0] = Math.min(g[0], c.x); g[1] = Math.min(g[1], c.y); g[2] = Math.max(g[2], c.x); g[3] = Math.max(g[3], c.y); } }); }); }
              if (b.f3) { const g = b.f3; rec.f3 = true; poly([{ x: g[0], y: g[1] }, { x: g[2], y: g[1] }, { x: g[2], y: g[3] }, { x: g[0], y: g[3] }], true, Tc, li(ln)); }
              rec.s1 = seg.length / 4;
              // size and centre measured along the block's own axes (right for blocks turned by any angle)
              let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity; const cr = Math.cos(r), sr = Math.sin(r);
              for (let k = s0; k < seg.length; k += 2) { const x = seg[k], y = seg[k + 1], uu = x * cr + y * sr, vv = -x * sr + y * cr; if (x < rec.x0) rec.x0 = x; if (x > rec.x1) rec.x1 = x; if (y < rec.y0) rec.y0 = y; if (y > rec.y1) rec.y1 = y; if (uu < u0) u0 = uu; if (uu > u1) u1 = uu; if (vv < v0) v0 = vv; if (vv > v1) v1 = vv; }
              if (u1 >= u0) { rec.lw = u1 - u0; rec.lh = v1 - v0; const um = (u0 + u1) / 2, vm = (v0 + v1) / 2; rec.cx = um * cr - vm * sr; rec.cy = um * sr + vm * cr; }
            }
            break;
          }
          default:
        }
        T = T0;
      }
    }
    walk(ms, (x, y) => [x, y], null, 0, 0, -1);
    const units = db.header && db.header.INSUNITS;
    return { layers, seg: Float64Array.from(seg), segL: Uint32Array.from(segL), ins, txt, ring, units };
  };

  /* several drawings of the same floor (architecture, HVAC, lighting): one set, layers tagged by drawing, all in the first drawing's units */
  L2G.merge = function (list) {
    if (list.length === 1) return list[0].flat;
    const u0 = L2G.unitOf(list[0].flat), layers = [], seg = [], segL = [], ins = [], txt = [], ring = [];
    list.forEach(({ tag, flat }) => {
      const sb = segL.length;
      const k = L2G.unitOf(flat) / u0, base = layers.length, ib = ins.length;
      flat.layers.forEach((n) => layers.push(tag + ' | ' + n));
      for (let i = 0; i < flat.seg.length; i++) seg.push(flat.seg[i] * k);
      flat.segL.forEach((L) => segL.push(L + base));
      flat.ins.forEach((r) => ins.push(Object.assign({}, r, { L: r.L + base, p: r.p >= 0 ? r.p + ib : -1, x: r.x * k, y: r.y * k, x0: r.x0 * k, x1: r.x1 * k, y0: r.y0 * k, y1: r.y1 * k, lw: r.lw * k, lh: r.lh * k, cx: r.cx * k, cy: r.cy * k, s0: r.s0 + sb, s1: r.s1 + sb })));
      (flat.ring || []).forEach((q) => ring.push([q[0] + base, q[1] + sb, q[2]]));
      flat.txt.forEach((t) => txt.push(Object.assign({}, t, { L: t.L + base, x: t.x * k, y: t.y * k })));
    });
    return { layers, seg: Float64Array.from(seg), segL: Uint32Array.from(segL), ins, txt, ring, units: list[0].flat.units, u: u0, tagK: (list.find((d) => d.flat.tagK && d.flat.tagK !== 1) || list[0]).flat.tagK };
  };

  /* ---------- 2. roles ---------- */
  /* real objects that a furnished floor may use (props/) */
  L2G.FURNITURE = ['desk', 'task_chair', 'manager_chair', 'visitor_sofa', 'low_table', 'plant_floor', 'office_monitor', 'printer'];
  L2G.ROLES = {
    ignore: { label: '—', color: '#3a434c' },
    wall: { label: 'Walls', color: '#e8e2d6', h: 'wall' },
    glazing: { label: 'Glazing / curtain wall', color: '#7fc4ff' },
    column: { label: 'Columns and concrete core (closed outlines)', color: '#b8b0a2' },
    facade: { label: 'Façade details, slab edge (building outline only)', color: '#8ea6c8' },
    solid: { label: 'Solid walls and columns (filled areas)', color: '#d8c7a0' },
    door: { label: 'Doors (swing arcs)', color: '#c07a3c' },
    column_only: { label: 'Background plan (only its columns are used)', color: '#6f7d8a' },
    furniture: { label: 'Furniture', color: '#8fd06a' },
    duct_supply: { label: 'Supply air duct', color: '#4aa3ff', sys: 'supply' },
    duct_return: { label: 'Return air duct', color: '#58c98b', sys: 'return' },
    duct_fresh: { label: 'Fresh air duct', color: '#2fd3d3', sys: 'fresh' },
    duct_exhaust: { label: 'Exhaust air duct', color: '#c9a24a', sys: 'exhaust' },
    duct_mixed: { label: 'Ducts, several systems (read from the tags)', color: '#8fb4ff' },
    flex: { label: 'Flexible ducts', color: '#b9c2ca' },
    damper: { label: 'Dampers (blocks)', color: '#ff7a7a' },
    pipe_chws: { label: 'Chilled water supply pipe', color: '#2f8fff', sys: 'chws' },
    pipe_chwr: { label: 'Chilled water return pipe', color: '#ff7d5c', sys: 'chwr' },
    pipe_drain: { label: 'Condensate drain pipe', color: '#5fd35f', sys: 'drain' },
    pipe_other: { label: 'Other water pipe', color: '#d8c65a', sys: 'water' },
    diffuser_supply: { label: 'Supply diffusers (blocks)', color: '#9fd0ff' },
    diffuser_return: { label: 'Return / exhaust grilles (blocks)', color: '#9ee6b8' },
    light: { label: 'Light fittings (blocks)', color: '#ffd36b' },
    light_linear: { label: 'Linear lights (lines)', color: '#ffe9a8' },
    equipment: { label: 'Equipment: HVAC units, electrical boards (blocks)', color: '#ff9a62' },
    tray: { label: 'Cable trays, ladders, busbar trunking', color: '#c9a6ff' },
    device: { label: 'Sockets, switches, detectors (blocks)', color: '#7fe0c8' },
    thermostat: { label: 'Thermostats (letter T)', color: '#ffa7d1' },
    cable: { label: 'Circuits: lighting and power (cable lines)', color: '#ffb347' },
    cable_emergency: { label: 'Emergency lighting circuits', color: '#ff4d4d' },
    sprinkler: { label: 'Sprinklers (blocks)', color: '#ff6b6b' },
    tag: { label: 'Duct tags (text)', color: '#c7a6ff' },
    room: { label: 'Room names (text)', color: '#ffffff' }
  };
  const has = (n, re) => re.test(n);
  L2G.guessRole = function (name, stats) {
    const n = String(name).toUpperCase().split(' | ').pop(), last = n.split('$0$').pop();
    const st = stats || {}, seg = st.seg || 0, ins = st.ins || 0, txt = st.txt || 0;
    if (/(^|[^A-Z])(WOOD|FABRIC|FBRC|LEATHER|STONE)?[ -]*CLAD/.test(last) && !/GLA[SZ]/.test(last)) return 'ignore';   // cladding is a finish, not glass
    if (/(^| \| |\$0\$)FURN\w*\$0\$/.test(n) && (seg || ins) && !/DIM|HATCH|PATT|TEXT|ANNO|TAG|NOTE|WALL|DOOR|GRID/.test(last)) return 'furniture';   // everything inside a furniture xref
    if (has(last, /DIM|DEFPOINT|TTB|TLBLK|TITLE|BORDER|VIEWPORT|CLOUD|REV|HATCH|PATT|LEGEND|LEGN|KEY|NOTE|GRID|AXIS|CENTER|LEADER|SYMBOL/)) return has(last, /TEXT|TAG/) && /DUCT|HVAC/.test(n) ? 'tag' : 'ignore';
    const el = /(^|[^A-Z])E[-_]|ELEC|POWR|POWER|^EL[-_]|LITE|LIGHT|FIRE.?ALARM|(^|[^A-Z])FA[-_]/.test(n), word = !/TEXT|TXT|ANNO|TAG|NOTE/.test(last);
    if (word && el && seg && /LITE.?COND|LIGHT.?COND|POWR.?COND|ELEC.?COND|CONDUIT/.test(last)) return /EMG|EMERG|EM-|ESS/.test(last) ? 'cable_emergency' : 'cable';
    if (word && (seg || ins) && /DOOR|(^|[^A-Z])DRS?\b/.test(last) && !/DIM|HATCH|PATT|OUTDOOR|INDOOR|DUCT|HVAC|SCHED/.test(last)) return 'door';
    if (/FURN|(^|[^A-Z])(CHAIRS?|DESKS?|SOFAS?|TABLES?|SEATING)\b/.test(last) && word && (seg || ins) && !/HATCH|DIM/.test(last)) return 'furniture';
    if (word && seg && /TRAY|LADDER|TRUNKING|BUS.?WAY|BUS.?DUCT|BUS.?BAR|RACEWAY/.test(last)) return 'tray';
    if (word && el && (ins || seg) && /PANE?L|(^|[^A-Z])[ESM]*DBS?\b|BOARD|SWGR|SWITCH.?GEAR|TRAFO|XFMR|TRANSFORMER|GENSET|GENERATOR|\bUPS\b|\bMCC\b|E-?EQ[UP]/.test(last) && !/LED|LIGHT.?PANEL/.test(last)) return 'equipment';
    if (word && ins && ((el && /SOCKET|OUTLET|RECEPT|SWCH|SWITCH|FLOOR.?BOX|POWR-(WALL|CLNG|FLOR)|DEVICE/.test(last)) || /SOCKET|SMOKE|DETECTOR|CALL.?POINT|FIRE.?ALARM|DATA.?(OUTLET|POINT)|TELECOM|COMM-(WALL|DEV)/.test(last))) return 'device';
    if (word && ins && el && /LITE|LUMIN/.test(last) && !/CIRC|CTRL/.test(last)) return 'light';
    if (/CL(?:E|G)?I?NG\b|CEIL|CENT(?:ER|RE) ?LINE|FURN|BEAM|CHANNEL/.test(last)) return 'ignore';
    if (seg && !/TEXT|TXT|ANNO|ARROW|INSU|SUPPORT|FIRE|VALVE|DUCT|TAG/.test(last)) {
      if (/CDR|CONDENSATE|CONP|COND.*(DRAIN|PIPE)|DRAIN.*AC\b/.test(last)) return 'pipe_drain';
      if (/CHILL|CHW|CWTR|\bCWS|\bCWR|\bCHS|\bCHR/.test(last)) return /RET|CHWR|CWR|CHR|RPIP/.test(last) ? 'pipe_chwr' : /SUP|CHWS|CWS|CHS|SPIP/.test(last) ? 'pipe_chws' : 'pipe_other';
      if (/HEAT.*WATER|HOT.*WATER|\bHW[SR]|\bLPHW|\bLTHW/.test(last)) return 'pipe_other';
    }
    if (/FLEX/.test(last) && seg) return 'flex'; if (/DMPR|DAMPER/.test(last) && ins) return 'damper';
    if (/HVAC|DUCT|MECH/.test(n) && /EXST|EXIST/.test(last) && seg && !/TEXT|TXT/.test(last)) return 'duct_mixed';
    if (/\bSLSD|SLSD|\bSAO\b|-SAO-/.test(last)) return 'diffuser_supply'; if (/RLSD|\bRAO\b|-RAO-|-EAO-/.test(last)) return 'diffuser_return'; if (/^VAV$|-VAV\b/.test(last) && seg) return 'equipment';
    if (n === 'SOLID GREY AREAS' || / \| SOLID GREY AREAS$/.test(n)) return 'solid'; { const f = /(WALLS|GLASS|ROOM NAMES) FROM THE SCAN$/.exec(n); if (f) return { WALLS: 'wall', GLASS: 'glazing', 'ROOM NAMES': 'room' }[f[1]]; }
    if (word && seg && /SLAB.?(EDGE|OUTLINE|LINE)|BUILDING.?(OUTLINE|EDGE|LINE)/.test(last)) return 'facade';
    if (/GYPS|DRY.?(LIN|WALL)/.test(last) && word && seg && !/CEIL|CLNG|HATCH|PATT/.test(last)) return 'wall';
    if (/OTHER|EXIST/.test(last) && /DUCT/.test(last)) return 'ignore';
    if (has(last, /DUCT.*TEXT|DUCT.*TAG|ACON-.*TEXT|HVAC.*TEXT|DUCT-ANNO/)) return 'tag';
    if (has(last, /(SDFF|SUP-G|SUPPLY.?DIFF|SA-DIFF|DIFFUSER)/)) return ins ? 'diffuser_supply' : 'ignore';
    if (has(last, /(RDFF|EDFF|RET.*GRILL|RAG|RETURN.?DIFF|EXH.*GRILL)/)) return ins ? 'diffuser_return' : 'ignore';
    if (has(last, /(FRSH|FRESH|-FA\b|FA-DUCT|FAD)/) && seg) return 'duct_fresh';
    if (has(last, /(EXHS|EXHAUST|EXH-|-EAD\b|KEX)/) && seg) return 'duct_exhaust';
    if (has(last, /(GRILL|DIFF)/)) return ins ? (/RET|EXH|RA/.test(last) ? 'diffuser_return' : 'diffuser_supply') : 'ignore';
    if (has(last, /(RETURN|RET-DUCT|-RA\b|RA-DUCT)/) && !/WATER|PIPE|CHW/.test(last) && seg && /DUCT|HVAC/.test(n)) return 'duct_return';
    if (has(last, /(SUPP|SUPPLY)/) && !/WATER|PIPE|CHW|FIRE|SUPPORT/.test(last) && /DUCT|HVAC/.test(n) && seg) return 'duct_supply';
    if (/\bUNITS?\b/.test(last) && !/TEXT|TXT|DIM|TAG/.test(last) && (seg || ins)) return 'equipment';
    if (has(last, /(FCU|AHU|FAHU|EQPM|EQUIP|VAV)/) && /HVAC|MECH|ACON|M-/.test(n) && (ins || seg)) return 'equipment';
    if (txt && /TH?ERMOS/.test(last)) return 'thermostat';
    if (has(last, /(CIRC|HOME.?RUN|CABLE|WIRING)/) && /E-|ELEC|POWR|POWER|LIGHT|EL/.test(last) && seg && !/TAG|TEXT|TRAY|LADDER/.test(last)) return /EMG|EMERG|EM-|ESS/.test(last) ? 'cable_emergency' : 'cable';
    if (word && el && seg && !ins && /LIGHT|LUMIN/.test(last) && !/COND|CIRC|CTRL|SW[I]?T?CH|CABLE|WIR|PANEL/.test(last)) return 'light_linear';
    if (has(last, /(STRIP|LINEAR)/) && /LIGHT|EL/.test(n) && !/METAL|WEATHER/.test(last)) return seg ? 'light_linear' : ins ? 'light' : 'ignore';
    if (has(last, /(LIGHT|LIHGT|LUMIN|C-ELEC|EXIT|DOWNL|SPOT)/) && ins) return 'light';
    if (has(last, /(SPRN|SPRINK|FF-SS|RSP|P\.?SPR)/) && ins) return 'sprinkler';
    if (has(last, /(GLAZ|CURTAIN|CW-|GLASS|WINDOW|A-GLAZ|CLAD)/) && seg) return 'glazing';
    if (word && seg && /(^|[^A-Z])R\.?C\.?[ -]?WALL|SHEAR.?WALL|CORE.?WALL|CONC[A-Z]*[ -]?WALL/.test(last) && !/PATT|HATCH/.test(last)) return 'column';
    if (has(last, /(COLUMN|COLS?\b|S-COL|A-COLS)/) && seg) return 'column';
    if (has(last, /(IDEN|ROOM|RM-|SPACE.?NAME)/) && txt) return 'room';
    if (has(last, /(WALL|PARTITION|STUD|A-WALL|^ARCH$|BLOCKWORK|CORE)/) && seg) return 'wall';
    // second look, by whole words: AC-SA, M-RA-DUCT, "S.A DUCT", HVAC_OUTLET …
    const tk = new Set(last.replace(/S\.A\.?/g, 'SA').replace(/R\.A\.?/g, 'RA').split(/[^A-Z0-9]+/)), any = (...a) => a.some((x) => tk.has(x)), hv = /DUCT|HVAC|MECH|ACON|VENT/.test(n) || any('AC', 'M', 'HV', 'ME'), wet = /WATER|PIPE|CHW|DRAIN|FIRE|SUPPORT|COND|REFRIG|GAS|STAIR/.test(last);
    if (!wet && (hv || any('SAD', 'RAD', 'EAD', 'FAD'))) {
      if (/OUTLET|TERMINAL|REGISTER|GRILL|DIFFUS|LOUV/.test(last) && ins) return any('RA', 'RAD', 'RETURN', 'EA', 'EXHAUST') ? 'diffuser_return' : 'diffuser_supply';
      if (any('UNIT', 'UNITS', 'EQUIPMENT', 'EQUIP', 'EQPT', 'EQPM', 'EQMT', 'FCU', 'AHU', 'DAMPER', 'DAMPERS', 'VD', 'VCD', 'FD') && ins) return 'equipment';
      if (any('TXT', 'TEXT', 'TAG', 'TAGS', 'ANNO') && txt) return 'tag';
      if (seg) { if (any('RA', 'RAD', 'RETURN', 'RET')) return 'duct_return'; if (any('FA', 'FAD', 'OA', 'OAD', 'FRESH', 'OUTDOOR')) return 'duct_fresh'; if (any('EA', 'EAD', 'EXH', 'EXHAUST', 'KEA', 'TEA')) return 'duct_exhaust'; if (any('SA', 'SAD', 'SUPPLY', 'SUP', 'SUPP')) return 'duct_supply'; if (/DUCT/.test(last) && !/TEXT|TAG|CL$|CENT|INSUL|FLEX|ROOM|SHAFT|OPEN/.test(last)) return 'duct_supply'; }
    }
    if (any('COL', 'COLS', 'COLUMN') && seg) return 'column'; if (any('WIN', 'WINDOW', 'WINDOWS', 'GLASS') && seg) return 'glazing';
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
  L2G.suggestWalls = function (flat, crop, roles, facade) {
    const u = L2G.unitOf(flat), byL = new Map(), skip = /DEFPOINT|(^|[^A-Z])C[-_ ]?LINE|REFLECT|\bRCP\b|SOFFIT|COVE|CENT(?:ER|RE)|CL(?:E|G)?I?NG|CHANNEL|BEAM|CHILL|GRID|AXIS|SKIN|SCREEN|FUR\b|FURNITURE|PIPE|WATER|CHW|DRAIN|FIRE|SPRN|SPRINK|FURN|FIXT|EQUIP|KITCHEN|DUCT|HVAC|ELEC|LIGHT|CEIL|DIM|TEXT|ANNO|HATCH|PATT|TREE|PLANT|LAND|GRID|TTB|TITLE|FF-|CDR|SOIL|VENT|SUPPORT|CABLE|TRAY|DOOR|STAIR|STRS|EVTR|ELEV|LIFT|FLOOR.?(FIN|OPEN)|TILE|PAVING|SCREW|GASKET|SEALANT|FASTEN|DETAIL|VIEWPORT/, pen = /\d\.\d\d\W?_[A-Z]$/;   // pen = layers named after a pen width: shop drawings of the façade
    for (let i = 0, k = 0; i < flat.segL.length; i++, k += 4) {
      const x1 = flat.seg[k], y1 = flat.seg[k + 1]; if (x1 < crop[0] || x1 > crop[2] || y1 < crop[1] || y1 > crop[3]) continue;
      const L = flat.segL[i], dx = (flat.seg[k + 2] - x1) * u, dz = (flat.seg[k + 3] - y1) * u, len = Math.hypot(dx, dz); if (len < 0.45) continue;
      let a = byL.get(L); if (!a) byL.set(L, (a = [])); a.push({ ax: x1 * u, az: y1 * u, bx: x1 * u + dx, bz: y1 * u + dz, dx, dz, len, ux: dx / len, uz: dz / len, L });
    }
    const out = [];
    byL.forEach((S, L) => {
      const n = flat.layers[L]; if (S.length < 60 || (roles[n] && roles[n] !== 'ignore') || skip.test(n.split('$0$').pop().toUpperCase()) || pen.test(n) !== !!facade) return;
      const P = pairs(S.length > 40000 ? S.slice(0, 40000) : S, 0.09, 0.45, 0.45, { noStacks: true, minOv: 0.4 });
      if (P.length >= Math.max(40, 0.12 * S.length)) out.push(n);
    });
    return out;
  };
  /* a drawing set with properly named walls: the unnamed "whole plan" backgrounds and the stud details would only break them up */
  L2G.tidyWalls = function (flat, crop, roles, guessed) {
    const u = L2G.unitOf(flat), len = {}; for (let i = 0, k = 0; i < flat.segL.length; i++, k += 4) { const n = flat.layers[flat.segL[i]]; if (roles[n] !== 'wall') continue; const x = flat.seg[k], y = flat.seg[k + 1]; if (x < crop[0] || x > crop[2] || y < crop[1] || y > crop[3]) continue; const l = Math.hypot(flat.seg[k + 2] - x, flat.seg[k + 3] - y) * u; if (l > 0.45) len[n] = (len[n] || 0) + l; }
    const last = (n) => n.split('$0$').pop().toUpperCase(), stud = (n) => /STUD|FRAMING/.test(last(n)), named = Object.keys(len).filter((n) => !guessed.has(n) && !stud(n)), sum = named.reduce((a, n) => a + len[n], 0), out = {}; if (sum < 150) return out;
    Object.keys(roles).forEach((n) => { if (roles[n] !== 'wall') return; if (guessed.has(n)) out[n] = 'column_only'; else if (stud(n)) out[n] = 'ignore'; }); return out;
  };
  L2G.LUX = [[0, [38, 42, 92]], [100, [44, 92, 178]], [200, [38, 160, 178]], [300, [70, 182, 96]], [500, [222, 205, 62]], [750, [236, 138, 44]], [1000, [205, 48, 42]]];
  L2G.luxColor = function (v) { const S = L2G.LUX; if (v >= 1000) return S[6][1]; let i = 1; while (v > S[i][0]) i++; const a = S[i - 1], b = S[i], f = (v - a[0]) / (b[0] - a[0]); return a[1].map((q, k) => Math.round(q + (b[1][k] - q) * f)); };
  /* the legend of a lighting drawing: code (S1, M1 …) → watt and lumen as written there */
  L2G.lampLegend = function (flat) {
    const u = L2G.unitOf(flat), T = flat.txt.map((t) => ({ t: String(t.t).replace(/\s+/g, ' ').trim(), x: t.x * u, y: t.y * u })), codes = T.filter((t) => /^[A-Z]{1,2}\d{0,2}$/.test(t.t) && !/^(E|N|W|S|JB|PB|DB|UP|DN)$/.test(t.t)), out = {}, use = [];
    T.forEach((t) => {
      const W = /(\d+(?:\.\d+)?) ?(?:W|WATT)S?\b/i.exec(t.t), L = /(\d{3,5}) ?(?:LM|LUM|LUMENS?)\b/i.exec(t.t), e = /(\d+(?:\.\d+)?) ?LM ?\/ ?W/i.exec(t.t); if (!W || /EXIT/i.test(t.t)) return; const perM = /W(?:ATT)?S? ?\/ ?M/i.test(t.t), strip = /STRIP|COVE/i.test(t.t); if (!L && !e && !strip) return;
      const d = { w: +W[1], lm: L ? +L[1] : e ? Math.round(+W[1] * +e[1]) : +W[1] * 100, sure: !!(L || e), perM, strip, lin: perM || /^SUSPENDED|LINEAR|BATTEN/i.test(t.t), n: /PROJECTOR|SPOT|NARROW|ADJUST/i.test(t.t) ? 10 : /DOWN ?LIGHT/i.test(t.t) ? 2.5 : 1, text: t.t };
      if (strip) { if (!out.strip || d.w < out.strip.w) out.strip = d; return; } codes.forEach((c) => { const dx = t.x - c.x, dy = Math.abs(t.y - c.y); if (dx > 0 && dx < 4 && dy < 1.3) use.push({ c: c.t, d, s: dy + dx * 0.05 }); });
    });
    const td = new Set(); use.sort((a, b) => a.s - b.s).forEach((q) => { if (out[q.c] || td.has(q.d)) return; out[q.c] = q.d; td.add(q.d); }); return out;
  };
  /* layers with nameless ducts: parallel lines whose distance equals a duct tag (900x400) written next to them */
  L2G.suggestDucts = function (flat, crop, roles) {
    const u = L2G.unitOf(flat), K = flat.tagK || 1, inC = (x, y) => x >= crop[0] && x <= crop[2] && y >= crop[1] && y <= crop[3], tags = [], out = {};
    flat.txt.forEach((x) => { const m = TAG.exec(x.t); if (m && inC(x.x, x.y)) tags.push({ x: x.x * u, z: x.y * u, a: m[1] * K, b: m[2] * K, t: x.t }); }); if (tags.length < 3) return out; if (Object.values(roles).some((r) => /^duct_/.test(r))) return out;   // the layer names already tell which are the ducts
    const byL = new Map(); for (let i = 0, k = 0; i < flat.segL.length; i++, k += 4) { const L = flat.segL[i], r = roles[flat.layers[L]]; if (r && r !== 'ignore') continue; const x1 = flat.seg[k], y1 = flat.seg[k + 1]; if (!inC(x1, y1)) continue; const dx = (flat.seg[k + 2] - x1) * u, dz = (flat.seg[k + 3] - y1) * u, len = Math.hypot(dx, dz); if (len < 0.4) continue; let a = byL.get(L); if (!a) byL.set(L, (a = [])); if (a.length < 20000) a.push({ ax: x1 * u, az: y1 * u, bx: x1 * u + dx, bz: y1 * u + dz, dx, dz, len, ux: dx / len, uz: dz / len, L }); }
    byL.forEach((S, L) => { if (S.length < 4 || S.length > 6000 || /DIM|GRID|TITLE|HATCH|WALL|STAIR|ARCH|FUR|C(?:E|G)?I?LI?NG|PIPE|WATER|CHILL|DRAIN|CDR|GLAZ|DOOR/i.test(flat.layers[L].split('$0$').pop())) return; const hit = new Set(); let sy = { supply: 0, return: 0, fresh: 0, exhaust: 0 };
      pairs(S, 0.1, 2.6, 0.4, { minOv: 0.3 }).forEach((p) => { const w = p.w * 1000; tags.forEach((g, j) => { const lx = p.x1 - p.x0, lz = p.z1 - p.z0, l2 = lx * lx + lz * lz, s = Math.max(0, Math.min(1, ((g.x - p.x0) * lx + (g.z - p.z0) * lz) / l2)); if (Math.hypot(p.x0 + lx * s - g.x, p.z0 + lz * s - g.z) > 1.5 + p.w || hit.has(j)) return; if (Math.abs(g.a - w) < 0.05 * w || Math.abs(g.b - w) < 0.05 * w) { hit.add(j); sy[sysOf(g.t) || 'supply']++; } }); });
      if (hit.size >= 3 && hit.size >= 0.15 * tags.length && hit.size >= 0.04 * S.length) out[flat.layers[L]] = 'duct_' + Object.keys(sy).sort((a, b) => sy[b] - sy[a])[0]; });
    return out;
  };
  const sysOf = (s) => (/\bRAD?\b|RETURN/i.test(s) ? 'return' : /\bFAD?\b|\bOAD?\b|FRESH/i.test(s) ? 'fresh' : /\bEAD?\b|EXH/i.test(s) ? 'exhaust' : /\bSAD?\b|SUPPLY/i.test(s) ? 'supply' : '');
  /* what a block is, from its name (works whatever layer it sits on); null = the name says nothing */
  L2G.blockKind = function (name) {
    const n = ' ' + String(name || '').split('$0$').pop().toUpperCase().replace(/([A-Z])(\d)/g, '$1 $2').replace(/(\d)([A-Z])/g, '$1 $2').replace(/[^A-Z0-9]+/g, ' ') + ' ', w = (re) => new RegExp(' (' + re + ') ').test(n);
    // electrical equipment, small devices and lights
    if (!/DOOR|WINDOW|DIFFUS|DAMPER/.test(n)) {
      if (/TRANSFORMER/.test(n) && !/CURRENT|VOLTAGE/.test(n) || w('TRAFO|XFMR')) return 'transformer'; if (w('GENSET|DG ?SET') || /GENERATOR/.test(n)) return 'genset'; if (w('UPS') || /UNINTERRUPT/.test(n)) return 'ups';
      if (w('RMU|HVSG|MVSG') || /RING ?MAIN|MV ?SWITCH ?GEAR|HV ?SWITCH ?GEAR|13 8 ?KV/.test(n)) return 'mv_board'; if (w('E?MDB|E?SMDB|E?MSB|MCC|MCCP|ATS|LVSG|LVP|SWGR') || /SWITCH ?(GEAR|BOARD)|MAIN ?(DIST|DISTRIBUTION|PANEL|BOARD)|MOTOR ?CONTROL/.test(n)) return 'lv_board';
      if (w('CAPACITOR|PFC|APFC')) return 'cap_bank'; if (w('VFD|VSD')) return 'vsd'; if (w('DDC|PLC|BMS|FACP|MFACP') || /CONTROL ?PANEL|FIRE ?ALARM ?PANEL/.test(n)) return 'ctrl_panel';
      if (w('E?DB|E?FDB|E?LDB|E?PDB|[A-Z]{1,2} ?DB|[LP]P \\d+') && !/\$0\$P+$/.test(String(name)) || /DISTRIBUTION ?(BOARD|BOX|PANEL)|PANEL ?BOARD|(LIGHTING|POWER|ELEC\w*) ?PANEL/.test(n) && !/LED/.test(n)) return 'db';
      if (/FLOOR ?(BOX|OUTLET|SOCKET)/.test(n)) return 'floor_box'; if (/SOCKET|RECEPTACLE|POWER ?OUTLET|TWIN ?OUTLET/.test(n) || w('SSO|TSO')) return 'socket'; if (/DATA|TELEPHONE|RJ 45/.test(n) && !/DATABASE/.test(n)) return 'data'; if (/SMOKE|(HEAT|FIRE|MULTI) ?DETECT|DETECTOR/.test(n)) return 'smoke'; if (/CALL ?POINT|BREAK ?GLASS/.test(n) || w('MCP')) return 'call_point'; if (/(LIGHT|GANG|WAY) ?SWITCH|SWITCH ?\d? ?(GANG|WAY)|DIMMER/.test(n) || w('SWITCH')) return 'switch';
      if (/EXIT ?(SIGN|LIGHT)/.test(n)) return 'exit'; if (/LUMINAIRE|DOWN ?LIGHT|LED ?PANEL|LIGHT ?FITTING|HIGH ?BAY|BATTEN ?L|TROFFER/.test(n)) return 'light';
    }
    if (w('F?AHU|PAU|MAU|RTU|ERV|HRU') || /AIR ?HANDL/.test(n)) return 'ahu';
    if (/CASSETTE/.test(n)) return 'cassette'; if (w('FCU|FC') || /FAN ?COIL/.test(n)) return 'fcu'; if (w('VAV|CAV|VAVR|FPB')) return 'vav';
    if (w('FD|FSD|SFD|MFD|MSFD|MFSD') || /FIRE ?DAMP/.test(n)) return 'fire_damper'; if (w('M?VCD|VD|MD|MVD|NRD|BDD') || /DAMPER/.test(n)) return 'damper';
    if (/CHILLER/.test(n)) return 'chiller'; if (/COOLING ?TOWER/.test(n)) return 'cooling_tower'; if (/BOILER/.test(n)) return 'boiler'; if (w('CHWP|CWP|HWP|PUMP')) return 'pump';
    if (w('RG|RAG|RAR|RD|EG|EAG|EAR|ED|RAD|EAD|RSD|RLD|ELD') || /RETURN|EXHAUST ?(AIR|GRIL|DIFF)|EGG ?CRATE/.test(n)) return 'return'; if (w('LSD|LBD|LD|LBG|SLD|SSD') || /LINEAR|SLOT ?DIFF|BAR ?GRIL/.test(n)) return 'linear';
    if (w('SWD') || /SWIRL/.test(n)) return 'swirl'; if (w('SD|SAD|SG|SAG|SAR|CD|CSD|SQD|FAG|FAD') || /DIFFUSER|SUPPLY ?(AIR|GRIL|DIFF)/.test(n)) return 'supply';
    return null;
  };
  /* the floor plate: the densest area of the drawing (drops title blocks, far-away details and stray points) */
  L2G.autoCrop = function (flat) {
    const n = flat.segL.length; if (!n) return [0, 0, 1, 1];
    const step = Math.max(1, Math.floor(n / 60000)), xs = [], ys = [];
    for (let i = 0; i < n; i += step) { xs.push(flat.seg[i * 4]); ys.push(flat.seg[i * 4 + 1]); }
    const q = (a, f) => { const s = Float64Array.from(a).sort(); return s[Math.floor(f * (s.length - 1))]; };
    let x0 = q(xs, 0.1), x1 = q(xs, 0.9), y0 = q(ys, 0.1), y1 = q(ys, 0.9); const px = (x1 - x0) * 0.35, py = (y1 - y0) * 0.35;
    // look a little wider (whole plan), unless far-away bits would make the box much bigger
    let old = [x0 - px, y0 - py, x1 + px, y1 + py]; const a0 = q(xs, 0.01), a1 = q(xs, 0.99), b0 = q(ys, 0.01), b1 = q(ys, 0.99), ex = (a1 - a0) * 0.06, ey = (b1 - b0) * 0.06; if (a1 - a0 < 2.5 * (old[2] - old[0]) && b1 - b0 < 2.5 * (old[3] - old[1])) old = [Math.min(old[0], a0 - ex), Math.min(old[1], b0 - ey), Math.max(old[2], a1 + ex), Math.max(old[3], b1 + ey)];
    const N = 90, W = old[2] - old[0], Hh = old[3] - old[1]; if (!(W > 0) || !(Hh > 0)) return old;
    const g = new Float64Array(N * N); let tot = 0; for (let i = 0; i < n; i += step) { const k = i * 4, l = Math.hypot(flat.seg[k + 2] - flat.seg[k], flat.seg[k + 3] - flat.seg[k + 1]); if (l > 0.5 * Math.max(W, Hh)) continue; const m = Math.max(1, Math.min(60, Math.ceil(l / (Math.max(W, Hh) / N)))); for (let j = 0; j < m; j++) { const f = (j + 0.5) / m, a = Math.floor(((flat.seg[k] + (flat.seg[k + 2] - flat.seg[k]) * f - old[0]) / W) * N), b = Math.floor(((flat.seg[k + 1] + (flat.seg[k + 3] - flat.seg[k + 1]) * f - old[1]) / Hh) * N); if (a >= 0 && b >= 0 && a < N && b < N) { g[b * N + a] += 1 / m; tot += 1 / m; } } }
    const id = new Int32Array(N * N).fill(-1), comp = []; for (let s = 0; s < N * N; s++) { if (!g[s] || id[s] >= 0) continue; const c = { w: 0, x0: N, x1: 0, y0: N, y1: 0 }, st = [s]; id[s] = comp.length; while (st.length) { const q = st.pop(), a = q % N, b = (q - a) / N; c.w += g[q]; c.x0 = Math.min(c.x0, a); c.x1 = Math.max(c.x1, a); c.y0 = Math.min(c.y0, b); c.y1 = Math.max(c.y1, b); for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const A = a + dx, Bb = b + dy; if (A < 0 || Bb < 0 || A >= N || Bb >= N) continue; const z = Bb * N + A; if (g[z] && id[z] < 0) { id[z] = comp.length; st.push(z); } } } comp.push(c); }
    comp.sort((a, b) => b.w - a.w); const big = comp[0]; if (!big || big.w < 0.2 * tot) return old;
    // keep everything that belongs to this plan; leave out another plan of similar size and tiny far-away bits
    const bb = Object.assign({}, big), bw = big.x1 - big.x0 + 1, bh = big.y1 - big.y0 + 1; comp.slice(1).forEach((c) => { const cw = c.x1 - c.x0 + 1, ch = c.y1 - c.y0 + 1, rival = c.w > 0.3 * big.w && cw > 0.45 * bw && ch > 0.45 * bh, near = c.x0 < big.x1 + 0.05 * bw && c.x1 > big.x0 - 0.05 * bw && c.y0 < big.y1 + 0.05 * bh && c.y1 > big.y0 - 0.05 * bh; if (rival || c.w < (near ? 0.004 : 0.1) * big.w) return; bb.x0 = Math.min(bb.x0, c.x0); bb.x1 = Math.max(bb.x1, c.x1); bb.y0 = Math.min(bb.y0, c.y0); bb.y1 = Math.max(bb.y1, c.y1); });
    const m = 1.5; return [old[0] + ((bb.x0 - m) / N) * W, old[1] + ((bb.y0 - m) / N) * Hh, old[0] + ((bb.x1 + 1 + m) / N) * W, old[1] + ((bb.y1 + 1 + m) / N) * Hh];
  };

  /* second look once the layers are known: the sheet often also holds details, a legend and a key plan. Keep the area around the main cluster of ducts / pipes */
  L2G.refineCrop = function (flat, crop, roles) {
    const u = L2G.unitOf(flat), c = 2 / u, on = flat.layers.map((n) => /^(duct|pipe|flex)/.test(roles[n] || '')), g = new Map();
    for (let i = 0, k = 0; i < flat.segL.length; i++, k += 4) { if (!on[flat.segL[i]]) continue; const x = (flat.seg[k] + flat.seg[k + 2]) / 2, y = (flat.seg[k + 1] + flat.seg[k + 3]) / 2; if (x < crop[0] || x > crop[2] || y < crop[1] || y > crop[3]) continue; const l = Math.min(20, Math.hypot(flat.seg[k + 2] - flat.seg[k], flat.seg[k + 3] - flat.seg[k + 1]) * u), q = Math.floor(x / c) + ',' + Math.floor(y / c); g.set(q, (g.get(q) || 0) + l); }
    const seen = new Set(), comp = []; let tot = 0; g.forEach((w, s) => { tot += w; if (seen.has(s)) return; const o = { w: 0, b: [1e9, 1e9, -1e9, -1e9] }, st = [s]; seen.add(s); while (st.length) { const q = st.pop(), [a, b] = q.split(',').map(Number); o.w += g.get(q); o.b = [Math.min(o.b[0], a), Math.min(o.b[1], b), Math.max(o.b[2], a + 1), Math.max(o.b[3], b + 1)]; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const z = (a + i) + ',' + (b + j); if (g.has(z) && !seen.has(z)) { seen.add(z); st.push(z); } } } comp.push(o); });
    comp.sort((a, b) => b.w - a.w); if (!comp.length || tot < 60 || comp[0].w < 0.4 * tot) return crop; const B = comp[0].b.slice(), m = 14 / u;
    comp.slice(1).forEach((o) => { if (o.w < 0.01 * tot) return; const gap = Math.max(o.b[0] - B[2], B[0] - o.b[2], o.b[1] - B[3], B[1] - o.b[3]); if (gap > 5) return; B[0] = Math.min(B[0], o.b[0]); B[1] = Math.min(B[1], o.b[1]); B[2] = Math.max(B[2], o.b[2]); B[3] = Math.max(B[3], o.b[3]); });
    const N = [Math.max(crop[0], B[0] * c - m), Math.max(crop[1], B[1] * c - m), Math.min(crop[2], B[2] * c + m), Math.min(crop[3], B[3] * c + m)], A = (q) => (q[2] - q[0]) * (q[3] - q[1]);
    return A(N) < 0.8 * A(crop) ? N : crop;
  };

  /* ---------- scanned plans (PDF sheet or photo): line up with the drawing, find the solid grey walls and columns ----------
     img = { w, h, data (RGBA or RGB) }, about 5000 px wide for an A1 sheet */
  L2G.scan = {
    // dark pixels (lines) and flat mid-grey pixels (solid fill), as small maps
    maps(img, lim) { lim = lim || 150;   // lim = how dark a line must be (light grey furniture needs about 232)
      const w = img.w || img.width, h = img.h || img.height, data = img.data, st = data.length / (w * h), c = 2, iw = Math.ceil(w / c), ih = Math.ceil(h / c), ink = new Float32Array(iw * ih), gc = 3, gw = Math.ceil(w / gc), gh = Math.ceil(h / gc), gr = new Uint8Array(gw * gh), gc2 = new Uint8Array(gw * gh);
      for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k += st) { const r = data[k], g = data[k + 1], b = data[k + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), L = (r + g + b) / 3; if (mn < lim) ink[(y >> 1) * iw + (x >> 1)] += (lim - mn) / lim / 4; if (L > 105 && L < 224 && mx - mn < 22) { const q = ((y / gc) | 0) * gw + ((x / gc) | 0); gr[q]++; if (L < 188) gc2[q]++; } }
      for (let i = 0; i < ink.length; i++) ink[i] = Math.min(1, ink[i] * 2.5); return { ink, iw, ih, c, gr, gw, gh, gc, gc2 };
    },
    // S = reference lines in metres (y up), mmpp = millimetres of paper per pixel (0 = unknown). Returns M: metres = [a, b, c, d, e, f] · (px, py, 1)
    align(m, S, w, h, mmpp) {
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, tot = 0; S = S.filter((s) => Math.hypot(s[2] - s[0], s[3] - s[1]) > 0.4); if (S.length < 8) return null; S.forEach((s) => { x0 = Math.min(x0, s[0], s[2]); x1 = Math.max(x1, s[0], s[2]); y0 = Math.min(y0, s[1], s[3]); y1 = Math.max(y1, s[1], s[3]); tot += Math.hypot(s[2] - s[0], s[3] - s[1]); });
      const W = x1 - x0, Hh = y1 - y0, N = 256, cell = Math.max(w, h) / 200, I = new Float32Array(N * N), cn = new Float32Array(N * N);
      for (let j = 0; j < m.ih; j++) for (let i = 0; i < m.iw; i++) { const k = ((j * m.c / cell) | 0) * N + ((i * m.c / cell) | 0); I[k] += m.ink[j * m.iw + i]; cn[k]++; } const gx = Math.ceil(w / cell), gy = Math.ceil(h / cell); let mu = 0, va = 0; for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) { const k = j * N + i; I[k] = Math.min(0.25, I[k] / (cn[k] || 1)); mu += I[k]; } mu /= gx * gy; for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) { const k = j * N + i; I[k] -= mu; va += I[k] * I[k]; } const sd = Math.sqrt(va / (gx * gy)) || 1;
      // fast Fourier transform, N × N
      const cs = new Float64Array(N / 2), sn = new Float64Array(N / 2); for (let i = 0; i < N / 2; i++) { cs[i] = Math.cos((2 * Math.PI * i) / N); sn[i] = Math.sin((2 * Math.PI * i) / N); }
      const f1 = (re, im, o, d, inv) => { for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { const p = o + i * d, q = o + j * d; let z = re[p]; re[p] = re[q]; re[q] = z; z = im[p]; im[p] = im[q]; im[q] = z; } } for (let L = 2; L <= N; L <<= 1) { const H2 = L >> 1, s = N / L; for (let i = 0; i < N; i += L) for (let k = 0; k < H2; k++) { const p = o + (i + k) * d, q = p + H2 * d, c = cs[k * s], z = inv ? sn[k * s] : -sn[k * s], a = re[q] * c - im[q] * z, b = re[q] * z + im[q] * c; re[q] = re[p] - a; im[q] = im[p] - b; re[p] += a; im[p] += b; } } };
      const f2 = (re, im, inv) => { for (let i = 0; i < N; i++) f1(re, im, i * N, 1, inv); for (let i = 0; i < N; i++) f1(re, im, i, N, inv); };
      const Ir = Float64Array.from(I), Ii = new Float64Array(N * N); f2(Ir, Ii);
      const cand = []; if (mmpp > 0) [20, 25, 50, 75, 100, 125, 150, 200, 250, 300, 400, 500].forEach((k) => { for (let f = 0.95; f < 1.045; f += 0.01) cand.push((k * mmpp * f) / 1000); }); const wide = () => { for (let f = 0.2; f < 1.02; f *= 1.012) cand.push(Math.max(W / (w * f), 0)); }; if (!cand.length) wide();   // metres per pixel
      const best = []; const run = (L) => L.forEach((s) => { const cw = W / s / cell, ch = Hh / s / cell; if (cw > gx * 1.04 || ch > gy * 1.04 || Math.max(cw, ch) < 25) return; const R = new Float64Array(N * N), Ri = new Float64Array(N * N); S.forEach((q) => { const ax = (q[0] - x0) / s / cell, ay = (y1 - q[1]) / s / cell, bx = (q[2] - x0) / s / cell, by = (y1 - q[3]) / s / cell, n = Math.ceil(Math.hypot(bx - ax, by - ay) * 2) + 1; for (let i = 0; i <= n; i++) R[((ay + ((by - ay) * i) / n) | 0) * N + ((ax + ((bx - ax) * i) / n) | 0)] = 1; }); let nr = 0; for (let i = 0; i < R.length; i++) nr += R[i]; f2(R, Ri); for (let i = 0; i < R.length; i++) { const a = Ir[i] * R[i] + Ii[i] * Ri[i], b = Ii[i] * R[i] - Ir[i] * Ri[i]; R[i] = a; Ri[i] = b; } f2(R, Ri, true);
        let m0 = -1e9, at = 0; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const dx = i > N / 2 ? i - N : i, dy = j > N / 2 ? j - N : j; if (dx < -3 || dy < -3 || dx + cw > gx + 3 || dy + ch > gy + 3) continue; const v = R[j * N + i]; if (v > m0) { m0 = v; at = [dx, dy]; } } if (at) best.push({ v: m0 / (N * N) / sd / Math.sqrt(nr), s, dx: at[0] * cell, dy: at[1] * cell }); }); run(cand); best.sort((a, b) => b.v - a.v); if (!best.length) return null;
      // fine step: points along the lines, each must fall on a dark pixel
      const P = [], step = Math.max(0.1, tot / 5000); S.forEach((s) => { const l = Math.hypot(s[2] - s[0], s[3] - s[1]), n = Math.max(1, Math.round(l / step)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; P.push([s[0] + (s[2] - s[0]) * t - (x0 + x1) / 2, s[1] + (s[3] - s[1]) * t - (y0 + y1) / 2]); } });
      const blur = (r) => { const { iw, ih } = m, A = new Float32Array(iw * ih), B = new Float32Array(iw * ih), k = 2 * r + 1; for (let j = 0; j < ih; j++) { let s = 0; for (let i = -r; i < iw; i++) { if (i + r < iw) s += m.ink[j * iw + i + r]; if (i - r - 1 >= 0) s -= m.ink[j * iw + i - r - 1]; if (i >= 0) A[j * iw + i] = s / k; } } for (let i = 0; i < iw; i++) { let s = 0; for (let j = -r; j < ih; j++) { if (j + r < ih) s += A[(j + r) * iw + i]; if (j - r - 1 >= 0) s -= A[(j - r - 1) * iw + i]; if (j >= 0) B[j * iw + i] = s / k; } } return B; };
      const score = (B, q) => { const c = Math.cos(q[4]), s = Math.sin(q[4]); let v = 0; for (let i = 0; i < P.length; i++) { const X = P[i][0] / q[2], Y = -P[i][1] / q[3], x = ((q[0] + X * c - Y * s) / m.c) | 0, y = ((q[1] + X * s + Y * c) / m.c) | 0; if (x >= 0 && y >= 0 && x < m.iw && y < m.ih) v += Math.min(0.6, B[y * m.iw + x]); } return v / P.length; };
      const B16 = blur(10), B5 = blur(4), B1 = blur(1), opt = (q, B, d) => { let v = score(B, q); for (let it = 0; it < 60; it++) { let up = false; for (let a = 0; a < 5; a++) for (const g of [-1, 1]) { const z = q.slice(); z[a] += g * d[a]; const e = score(B, z); if (e > v) { v = e; q = z; up = true; } } for (const g of [-1, 1]) { const z = q.slice(); z[2] *= 1 + g * d[5]; z[3] *= 1 + g * d[5]; const e = score(B, z); if (e > v) { v = e; q = z; up = true; } } if (!up) { d = d.map((x) => x / 2); if (d[0] < 0.4) break; } } return { q, v }; };
      const top = []; best.forEach((b) => { if (top.length < 24 && !top.some((k) => Math.abs(k.s / b.s - 1) < 0.025 && Math.hypot(k.dx - b.dx, k.dy - b.dy) < 5 * cell)) top.push(b); });
      const avg = (q) => { const ax = Math.max(0, ((q[0] - W / q[2] / 2) / m.c) | 0), bx = Math.min(m.iw, ((q[0] + W / q[2] / 2) / m.c) | 0), ay = Math.max(0, ((q[1] - Hh / q[3] / 2) / m.c) | 0), by = Math.min(m.ih, ((q[1] + Hh / q[3] / 2) / m.c) | 0); let k = 0, s = 0; for (let j = ay; j < by; j += 4) for (let i = ax; i < bx; i += 4) { k++; s += Math.min(0.6, B5[j * m.iw + i]); } return s / (k || 1) + 0.01; };
      let R0 = null; top.map((b) => { const r = opt([b.dx + W / b.s / 2, b.dy + Hh / b.s / 2, b.s, b.s, 0], B16, [cell, cell, b.s * 0.004, b.s * 0.004, 0.003, 0.006]), a = avg(r.q); return { b, z: (score(B5, r.q) - a) / Math.sqrt(a) }; }).sort((x, y) => y.z - x.z).slice(0, 6).forEach(({ b }) => { const s = b.s, q0 = [b.dx + W / s / 2, b.dy + Hh / s / 2, s, s, 0], d = [cell, cell, s * 0.004, s * 0.004, 0.003, 0.006]; let r = opt(q0, B16, d); r = opt(r.q, B5, d.map((x) => x / 4)); r = opt(r.q, B1, d.map((x) => x / 12)); { const a = avg(r.q); r.z = (r.v - a) / Math.sqrt(a); } if (!R0 || r.z > R0.z) R0 = r; });
      const q = R0.q; let hit = 0, n = 0, base = 0; { const c = Math.cos(q[4]), s = Math.sin(q[4]); P.forEach((p) => { const X = p[0] / q[2], Y = -p[1] / q[3], x = ((q[0] + X * c - Y * s) / m.c) | 0, y = ((q[1] + X * s + Y * c) / m.c) | 0; if (x < 0 || y < 0 || x >= m.iw || y >= m.ih) return; n++; if (B1[y * m.iw + x] > 0.1) hit++; }); const ax = Math.max(0, (q[0] - W / q[2] / 2) / m.c | 0), bx = Math.min(m.iw, (q[0] + W / q[2] / 2) / m.c | 0), ay = Math.max(0, (q[1] - Hh / q[3] / 2) / m.c | 0), by = Math.min(m.ih, (q[1] + Hh / q[3] / 2) / m.c | 0); let k = 0; for (let j = ay; j < by; j += 3) for (let i = ax; i < bx; i += 3) { k++; if (B1[j * m.iw + i] > 0.1) base++; } base /= k || 1; }
      // pixels → metres
      const c = Math.cos(q[4]), s = Math.sin(q[4]), mx = (x0 + x1) / 2, my = (y0 + y1) / 2; return { M: [q[2] * c, q[2] * s, mx - q[2] * (q[0] * c + q[1] * s), q[3] * s, -q[3] * c, my + q[3] * (q[1] * c - q[0] * s)], hit: hit / (n || 1), base, scale: mmpp ? ((q[2] + q[3]) / 2 * 1000) / mmpp : 0, mpp: (q[2] + q[3]) / 2, rot: (q[4] * 180) / Math.PI };
    },
    /* thin walls and glass of a plan that has no DWG. img = { w, h, data }, mpp = metres per pixel, B = [x0, x1, y0, y1] in pixels round the plan.
       Gypsum and block walls are drawn as dark or pale grey strips, glass as blue lines. Every strip becomes a centre line with a width (pixels; w, l in metres). */
    thin(img, mpp, B) {
      const st = img.data.length / (img.w * img.h), X0 = Math.max(0, B[0] | 0), Y0 = Math.max(0, B[2] | 0), w = Math.min(img.w, Math.ceil(B[1])) - X0, h = Math.min(img.h, Math.ceil(B[3])) - Y0, N = w * h, px = (m) => m / mpp;
      const dark = new Uint8Array(N), blue = new Uint8Array(N), pale = new Uint8Array(N), D = img.data;
      for (let y = 0; y < h; y++) for (let x = 0, k = ((y + Y0) * img.w + X0) * st, i = y * w; x < w; x++, k += st, i++) { const r = D[k], g = D[k + 1], b = D[k + 2], L = (r + g + b) / 3, mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (b - r > 28 && b >= g && g > r + 8 && b > 110) blue[i] = 1; else if (L < 165 && mx - mn < 40) dark[i] = 1; else if (L < 228 && mx - mn < 16) pale[i] = 1; }
      const sum = (a) => { const S = new Uint32Array((w + 1) * (h + 1)); for (let y = 0; y < h; y++) { let r = 0; for (let x = 0; x < w; x++) { r += a[y * w + x]; S[(y + 1) * (w + 1) + x + 1] = S[y * (w + 1) + x + 1] + r; } } return S; }, box = (S, x, y, r) => { const a = Math.max(0, x - r), b = Math.min(w, x + r + 1), c = Math.max(0, y - r), d = Math.min(h, y + r + 1); return (S[d * (w + 1) + b] - S[c * (w + 1) + b] - S[d * (w + 1) + a] + S[c * (w + 1) + a]) / ((b - a) * (d - c)); };
      const dil = (a, r, v = 1) => { let s = a; for (let k = 0; k < r; k++) { const o = s.slice(), dg = k & 1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (s[i] === v) continue; if ((x && s[i - 1] === v) || (x < w - 1 && s[i + 1] === v) || (y && s[i - w] === v) || (y < h - 1 && s[i + w] === v) || (dg && ((x && y && s[i - w - 1] === v) || (x < w - 1 && y && s[i - w + 1] === v) || (x && y < h - 1 && s[i + w - 1] === v) || (x < w - 1 && y < h - 1 && s[i + w + 1] === v)))) o[i] = v; } s = o; } return s; };
      const open = (a, r) => dil(dil(a, r, 0), r, 1), close = (a, r) => dil(dil(a, r, 1), r, 0);
      // strips → centre lines: straight lines are found group by group (Hough), then each piece is fitted again
      const lines = (M, o) => {
        const id = new Int32Array(N).fill(-1), out = [], T = 180, cs = [], sn = []; for (let t = 0; t < T; t++) { cs[t] = Math.cos((t * Math.PI) / T); sn[t] = Math.sin((t * Math.PI) / T); }
        for (let s0 = 0; s0 < N; s0++) { if (!M[s0] || id[s0] >= 0) continue; const P = [s0]; id[s0] = s0; for (let q = 0; q < P.length; q++) { const k = P[q], x = k % w; for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { const z = k + dy * w + dx; if (x + dx < 0 || x + dx >= w || z < 0 || z >= N || !M[z] || id[z] >= 0) continue; id[z] = s0; P.push(z); } }
          let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1; P.forEach((k) => { const x = k % w, y = (k / w) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }); if (Math.hypot(x1 - x0, y1 - y0) < px(o.min)) continue;
          const R = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) + 2, H = new Float32Array(T * (2 * R + 1)), left = new Set(P), vote = (k, v) => { const x = (k % w) - x0, y = ((k / w) | 0) - y0; for (let t = 0; t < T; t++) H[t * (2 * R + 1) + Math.round(x * cs[t] + y * sn[t]) + R] += v; }; P.forEach((k) => vote(k, 1)); const hw = Math.max(1, Math.round(px(o.w) / 2)), W2 = 2 * R + 1;
          for (let it = 0; it < 400 && left.size > px(o.min) * 2; it++) {
            let bv = 0, bt = 0, br = 0; for (let t = 0; t < T; t++) { let s = 0; const q = t * W2; for (let r = 0; r < W2; r++) { s += H[q + r]; if (r > 2 * hw) s -= H[q + r - 2 * hw - 1]; if (s > bv) { bv = s; bt = t; br = r - hw - R; } } } if (bv < px(o.min) * 1.5) break;
            const near = []; left.forEach((k) => { const x = (k % w) - x0, y = ((k / w) | 0) - y0; if (Math.abs(x * cs[bt] + y * sn[bt] - br) <= hw + 1) near.push([k, -x * sn[bt] + y * cs[bt]]); }); near.sort((a, b) => a[1] - b[1]);
            let a = 0, best = null; for (let i = 1; i <= near.length; i++) if (i === near.length || near[i][1] - near[i - 1][1] > px(o.gap)) { const l = near[i - 1][1] - near[a][1]; if (!best || l > best.l) best = { a, b: i, l }; a = i; } if (!best) break; let run = near.slice(best.a, best.b);
            // fit again: principal axis, then the points beside it
            const fit = (Q) => { let mx = 0, my = 0; Q.forEach(([k]) => { mx += k % w; my += (k / w) | 0; }); mx /= Q.length; my /= Q.length; let xx = 0, yy = 0, xy = 0; Q.forEach(([k]) => { const x = (k % w) - mx, y = ((k / w) | 0) - my; xx += x * x; yy += y * y; xy += x * y; }); const g = 0.5 * Math.atan2(2 * xy, xx - yy); return { mx, my, c: Math.cos(g), s: Math.sin(g) }; };
            let f = best.l > 3 * hw ? fit(run) : null, U = null; if (f) { const all = []; left.forEach((k) => { const x = (k % w) - f.mx, y = ((k / w) | 0) - f.my, u = x * f.c + y * f.s, v = -x * f.s + y * f.c; if (Math.abs(v) <= hw + 1) all.push([k, u, v]); }); all.sort((a, b) => a[1] - b[1]); let a = 0, bb = null; for (let i = 1; i <= all.length; i++) if (i === all.length || all[i][1] - all[i - 1][1] > px(o.gap)) { const l = all[i - 1][1] - all[a][1]; if (!bb || l > bb.l) bb = { a, b: i, l }; a = i; } U = bb && all.slice(bb.a, bb.b); }
            const gone = U && U.length ? U : run; gone.forEach(([k]) => { left.delete(k); vote(k, -1); }); if (!gone.length) break; if (!U || U.length < 4) continue;
            const u0 = U[0][1], u1 = U[U.length - 1][1], len = u1 - u0, wd = U.length / Math.max(1, len); if (len < px(o.min) || wd < px(o.tmin) || wd > px(o.tmax)) continue; const vs = U.map((q) => q[2]).sort((a, b) => a - b), vm = (vs[Math.floor(vs.length * 0.05)] + vs[Math.floor(vs.length * 0.95)]) / 2;
            const at = (u) => [f.mx + u * f.c - vm * f.s, f.my + u * f.s + vm * f.c], A = at(u0), C = at(u1); out.push({ x0: A[0] + X0, y0: A[1] + Y0, x1: C[0] + X0, y1: C[1] + Y0, w: wd * mpp, l: len * mpp });
          }
        } return out;
      };
      const G = lines(close(blue, Math.max(1, Math.round(px(0.035)))), { min: 0.45, gap: 0.25, w: 0.1, tmin: 0.015, tmax: 0.2 });
      // dense dark strips: at least half dark in a small window, so letters and thin lines are left out; block walls: pale grey, filled
      const S = sum(dark), dense = new Uint8Array(N), r = Math.max(2, Math.round(px(0.045))), Sp = sum(pale), Sd = sum(dark), blk = new Uint8Array(N), gy = new Uint8Array(N);
        for (let y = 0; y < h; y++) for (let x = 0, k = ((y + Y0) * img.w + X0) * st, i = y * w; x < w; x++, k += st, i++) { const r = D[k], g = D[k + 1], b = D[k + 2], L = (r + g + b) / 3; if (L > 105 && L < 192 && Math.max(r, g, b) - Math.min(r, g, b) < 24) gy[i] = 1; }
        const Sg = sum(gy), rk = Math.max(2, Math.round(px(0.1))); let K = new Uint8Array(N); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (box(Sg, x, y, rk) > 0.72) K[y * w + x] = 1; K = dil(K, Math.round(px(0.24)));   // concrete with its cladding
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (K[i]) continue; if (box(S, x, y, r) > 0.5) dense[i] = 1; if (box(Sp, x, y, rk) > 0.68) blk[i] = 1; }
      const near = (x, y) => { const i = Math.round(x) - X0, j = Math.round(y) - Y0; return i >= 0 && j >= 0 && i < w && j < h && (K[j * w + i] || dense[j * w + i] || blk[j * w + i] || blue[j * w + i]); };
      // straight on the sheet = exactly straight; pieces of one wall become one; ends reach the wall they stop at
      const tidy = (Q, grow) => {
        Q.forEach((q) => { const dx = Math.abs(q.x1 - q.x0), dy = Math.abs(q.y1 - q.y0); if (dy < 0.03 * dx) q.y0 = q.y1 = (q.y0 + q.y1) / 2; else if (dx < 0.03 * dy) q.x0 = q.x1 = (q.x0 + q.x1) / 2; });
        for (let go = true; go; ) { go = false; for (let i = 0; i < Q.length && !go; i++) for (let j = 0; j < Q.length && !go; j++) { if (i === j) continue; const a = Q[i], b = Q[j], l = Math.hypot(a.x1 - a.x0, a.y1 - a.y0), ux = (a.x1 - a.x0) / l, uy = (a.y1 - a.y0) / l, P = [[b.x0, b.y0], [b.x1, b.y1]].map(([x, y]) => [(x - a.x0) * ux + (y - a.y0) * uy, Math.abs((y - a.y0) * ux - (x - a.x0) * uy)]), lb = Math.hypot(b.x1 - b.x0, b.y1 - b.y0); if (lb > l || P[0][1] > px(0.05) || P[1][1] > px(0.05)) continue; const lo = Math.min(P[0][0], P[1][0]), hi = Math.max(P[0][0], P[1][0]); if (lo > l + px(0.35) || hi < -px(0.35)) continue; const e0 = Math.min(0, lo), e1 = Math.max(l, hi), x = a.x0, y = a.y0; a.x0 = x + ux * e0; a.y0 = y + uy * e0; a.x1 = x + ux * e1; a.y1 = y + uy * e1; a.w = Math.max(a.w, b.w); Q.splice(j, 1); go = true; } }
        Q.forEach((q) => { const l = Math.hypot(q.x1 - q.x0, q.y1 - q.y0), ux = (q.x1 - q.x0) / l, uy = (q.y1 - q.y0) / l; [[0, -1], [1, 1]].forEach(([e, s]) => { let hit = 0; for (let d = px(0.06); d <= px(grow); d += 1) if (near(q['x' + e] + ux * s * d, q['y' + e] + uy * s * d)) { hit = d; break; } if (hit) { hit += px(0.04); q['x' + e] += ux * s * hit; q['y' + e] += uy * s * hit; } }); q.l = Math.hypot(q.x1 - q.x0, q.y1 - q.y0) * mpp; }); return Q.map(({ x0, y0, x1, y1, w, l }) => ({ x0, y0, x1, y1, w: +w.toFixed(3), l }));
      };
      return { glass: tidy(G, 0.2), walls: tidy(lines(dense, { min: 0.5, gap: 0.12, w: 0.12, tmin: 0.03, tmax: 0.24 }), 0.35).concat(tidy(lines(dil(blk, 1), { min: 0.45, gap: 0.12, w: 0.2, tmin: 0.05, tmax: 0.36 }), 0.35)) };
    },
    /* words = [{ t, c (sure, 0 to 100), x0, y0, x1, y1 }] in pixels → room names, and the finished floor level if it is written on the plan */
    rooms(words, mpp) {
      // a letter lost or added at the edge of a word (a line runs through it) is repaired with the usual words for rooms
      const V = 'ROOM OFFICE LOBBY TOILET PANTRY JANITOR SHAFT STAIR CORRIDOR STORE STORAGE KITCHEN LABORATORY MEETING EMERGENCY EXIT ENTRANCE WAITING SERVICE ELECTRICAL MECHANICAL CENTER CENTRE BUSINESS HANDLING UNIT DATA LIBRARY AREA WORKSTATION WORKSHOP HUDDLE QUIET DESK CLOSED OPEN DIGITAL CERTIFICATION RECEPTION PRAYER ARCHIVE TRAINING CONFERENCE BOARD MANAGER SECRETARY FIREMEN METER LIFT ELEVATOR SECURITY CONTROL PRINT COPY'.split(' '), one = (a, b) => { if (Math.abs(a.length - b.length) > 1 || a.length < 4) return false; let i = 0, j = 0, e = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; } else { if (++e > 1) return false; if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++; } } } return e + (a.length - i) + (b.length - j) <= 1; }, fix = (t) => (V.includes(t) ? t : V.find((v) => one(t, v)) || t);
      const ok = words.filter((q) => q.c > 72 && /^[A-Z][A-Z.&/-]{2,}$|^(UP|IT|WC|AV|LV|MV)$/.test(q.t.replace(/[^A-Z.&/-]/g, '')) && !/^(FFL|SSL|SFL|FCL|FEL|KW|CRAC|SCALE|LEV|ELEV|DN)\b|\d/.test(q.t)).map((q) => ({ t: fix(q.t.replace(/[^A-Z.&/-]/g, '').replace(/[-/]+$/, '')), x0: q.x0, y0: q.y0, x1: q.x1, y1: q.y1 })), used = new Set(), out = [];
      const lines = []; ok.sort((a, b) => a.x0 - b.x0).forEach((q) => { const H = q.y1 - q.y0, l = lines.find((k) => Math.abs((k.y0 + k.y1) / 2 - (q.y0 + q.y1) / 2) < H * 0.6 && q.x0 - k.x1 < H * 1.6 && q.x0 - k.x1 > -H); if (l) { l.t += ' ' + q.t; l.x1 = Math.max(l.x1, q.x1); l.y0 = Math.min(l.y0, q.y0); l.y1 = Math.max(l.y1, q.y1); } else lines.push({ ...q }); });
      lines.sort((a, b) => a.y0 - b.y0).forEach((q, i) => { if (used.has(i)) return; used.add(i); const g = { ...q }; for (let j = i + 1; j < lines.length; j++) { const k = lines[j], H = g.y1 - g.y0; if (used.has(j) || k.y0 - g.y1 > (q.y1 - q.y0) * 1.7 || k.y0 < g.y1 - 2) continue; if (Math.abs((k.x0 + k.x1) / 2 - (g.x0 + g.x1) / 2) > (q.y1 - q.y0) * 1.6 || H > 6 * (q.y1 - q.y0)) continue; used.add(j); g.t += ' ' + k.t; g.y1 = k.y1; g.x0 = Math.min(g.x0, k.x0); g.x1 = Math.max(g.x1, k.x1); }
        const no = words.find((n) => n.c > 60 && /^\d{1,3}-\d{1,3}[A-Z]?$/.test(n.t) && n.y0 > g.y1 - 4 && n.y0 - g.y1 < 1.1 / mpp && Math.abs((n.x0 + n.x1) / 2 - (g.x0 + g.x1) / 2) < 0.6 / mpp); if (g.t.replace(/[^A-Z]/g, '').length < 3) return; if (!no && !/ROOM|OFFICE|LOBBY|TOILET|PANTRY|JANITOR|SHAFT|STAIR|CORRIDOR|STORE|KITCHEN|LAB|HALL|WC|DATA|UNIT|EXIT|AREA/.test(g.t)) return; out.push({ t: g.t + (no ? ' ' + no.t : ''), x: (g.x0 + g.x1) / 2, y: (g.y0 + g.y1) / 2 }); });
      const L = {}; words.forEach((q) => { if (q.c < 60 || !/^\+?-?\d{1,3}\.\d{2}$/.test(q.t)) return; const f = words.find((n) => n.t === 'FFL' && Math.abs(n.y0 - q.y0) < 12 && n.x0 > q.x0 && n.x0 - q.x1 < 1.2 / mpp); if (f) { const v = +q.t; L[v] = (L[v] || 0) + 1; } }); const top = Object.entries(L).sort((a, b) => b[1] - a[1])[0];
      return { rooms: out, level: top && top[1] > 1 ? +top[0] : null };
    },
    // solid grey areas → outlines in pixels (outer edges and holes)
    solids(m, mpp) {
      const { gr, gw, gh, gc } = m, n0 = gc * gc * 0.8, K = gw * gh; let g = new Uint8Array(K); for (let i = 0; i < K; i++) g[i] = gr[i] >= n0 ? 1 : 0;
      const pass = (a, v, r) => { let s = a; for (let k = 0; k < r; k++) { const o = s.slice(); for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const q = j * gw + i; if (s[q] === v) continue; if ((i && s[q - 1] === v) || (i < gw - 1 && s[q + 1] === v) || (j && s[q - gw] === v) || (j < gh - 1 && s[q + gw] === v)) o[q] = v; } s = o; } return s; };
      const px = mpp * gc, r = Math.max(1, Math.round(0.06 / px)); g = pass(pass(g, 1, 1), 0, 1); g = pass(pass(g, 0, r), 1, r);   // close pin holes, then drop text and lines thinner than ~15 cm
      const id = new Int32Array(K).fill(-1), A = []; for (let s = 0; s < K; s++) { if (!g[s] || id[s] >= 0) continue; const st = [s]; let n = 0, e = 0; id[s] = A.length; while (st.length) { const k = st.pop(), i = k % gw; n++; [[i > 0, k - 1], [i < gw - 1, k + 1], [k >= gw, k - gw], [k < K - gw, k + gw]].forEach(([ok, q]) => { if (!ok || !g[q]) { e++; return; } if (id[q] < 0) { id[q] = A.length; st.push(q); } }); } A.push({ n, e }); }
      for (let i = 0; i < K; i++) if (g[i]) { const a = A[id[i]]; if (a.n * px * px < 0.09 || (2 * a.n * px) / (a.e * 0.9) < 0.1) g[i] = 0; }
      const nxt = new Map(), P = (i, j) => j * (gw + 1) + i, put = (a, b) => { const l = nxt.get(a); if (l) l.push(b); else nxt.set(a, [b]); }, G = (i, j) => i >= 0 && j >= 0 && i < gw && j < gh && g[j * gw + i]; for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { if (!g[j * gw + i]) continue; if (!G(i, j - 1)) put(P(i, j), P(i + 1, j)); if (!G(i + 1, j)) put(P(i + 1, j), P(i + 1, j + 1)); if (!G(i, j + 1)) put(P(i + 1, j + 1), P(i, j + 1)); if (!G(i - 1, j)) put(P(i, j + 1), P(i, j)); }
      const simp = (Q, e) => { const keep = new Uint8Array(Q.length), st = [[0, Q.length - 1]]; keep[0] = keep[Q.length - 1] = 1; while (st.length) { const [a, b] = st.pop(), p = Q[a], q = Q[b], l = Math.hypot(q[0] - p[0], q[1] - p[1]); let m1 = 0, k = -1; for (let i = a + 1; i < b; i++) { const d = l < 1e-9 ? Math.hypot(Q[i][0] - p[0], Q[i][1] - p[1]) : Math.abs((q[0] - p[0]) * (Q[i][1] - p[1]) - (q[1] - p[1]) * (Q[i][0] - p[0])) / l; if (d > m1) { m1 = d; k = i; } } if (m1 > e) { keep[k] = 1; st.push([a, k], [k, b]); } } return Q.filter((_, i) => keep[i]); };
      const out = []; while (nxt.size) { const s = nxt.keys().next().value, Q = []; let k = s; do { Q.push([(k % (gw + 1)) * gc, Math.floor(k / (gw + 1)) * gc]); const l = nxt.get(k); if (!l) break; const q = l.pop(); if (!l.length) nxt.delete(k); k = q; } while (k !== s); if (Q.length < 8) continue; let f = 0, m1 = 0; Q.forEach((p, i) => { const d = Math.hypot(p[0] - Q[0][0], p[1] - Q[0][1]); if (d > m1) { m1 = d; f = i; } }); const e = Math.max(1.3 * gc, 0.05 / mpp), R = simp(Q.slice(0, f + 1), e).slice(0, -1).concat(simp(Q.slice(f).concat([Q[0]]), e).slice(0, -1)); if (R.length >= 4) { const S2 = this.square(R, 0.13 / mpp); if (S2) out.push(S2); } }
      // paper folds: a thin strip that touches the sheet edge, and every thin strip on the same line
      const bb = (Q) => [0, 1].flatMap((k) => [Math.min(...Q.map((p) => p[k])), Math.max(...Q.map((p) => p[k]))]), W = gw * gc, H = gh * gc, e = 0.006 * W, thin = 0.25 / mpp, folds = [], B = out.map(bb);
      B.forEach((b) => { if (b[1] - b[0] < thin && (b[2] < e || b[3] > H - e)) folds.push([0, (b[0] + b[1]) / 2]); if (b[3] - b[2] < thin && (b[0] < e || b[1] > W - e)) folds.push([2, (b[2] + b[3]) / 2]); });
      return out.filter((_, i) => { const b = B[i]; return !folds.some(([k, c]) => b[k + 1] - b[k] < thin && Math.abs((b[k] + b[k + 1]) / 2 - c) < thin); });
    },
    // box (in pixels) around the largest group of solids, so the key plan, the legend and the title block are left out
    area(loops, gap) {
      const B = loops.map((Q) => [0, 1].flatMap((k) => [Math.min(...Q.map((p) => p[k])), Math.max(...Q.map((p) => p[k]))])), done = new Set(); let best = null, bn = 0;
      B.forEach((_, i) => { if (done.has(i)) return; const st = [i], g = []; done.add(i); while (st.length) { const a = B[st.pop()]; g.push(a); B.forEach((b, j) => { if (!done.has(j) && Math.max(b[0] - a[1], a[0] - b[1], 0) < gap && Math.max(b[2] - a[3], a[2] - b[3], 0) < gap) { done.add(j); st.push(j); } }); } const n = g.reduce((s, b) => s + (b[1] - b[0] + b[3] - b[2]), 0); if (g.length > 3 && n > bn) { bn = n; best = [Math.min(...g.map((b) => b[0])), Math.max(...g.map((b) => b[1])), Math.min(...g.map((b) => b[2])), Math.max(...g.map((b) => b[3]))]; } });
      return best;
    },
    // edges close to horizontal or vertical on the sheet are made exactly so; steps smaller than e disappear
    square(R, e) {
      const n = R.length; let E = R.map((a, i) => { const b = R[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return { a, b, l, k: Math.abs(dy) < 0.36 * Math.abs(dx) ? 'H' : Math.abs(dx) < 0.36 * Math.abs(dy) ? 'V' : 'O' }; });
      const grp = (E) => { const G = []; E.forEach((q) => { const g = G[G.length - 1]; if (g && g.k === q.k && q.k !== 'O') g.e.push(q); else G.push({ k: q.k, e: [q] }); }); if (G.length > 2 && G[0].k === G[G.length - 1].k && G[0].k !== 'O') { const l = G.pop(); G[0].e = l.e.concat(G[0].e); } G.forEach((g) => { g.l = g.e.reduce((s, q) => s + q.l, 0); const j = g.k === 'H' ? 1 : 0; g.c = g.e.reduce((s, q) => s + (q.l * (q.a[j] + q.b[j])) / 2, 0) / (g.l || 1); g.a = g.e[0].a; g.b = g.e[g.e.length - 1].b; }); return G; };
      let G = grp(E); for (let it = 0; it < 12; it++) { if (G.length <= 4) break; let m = -1; G.forEach((g, i) => { if (g.l < e && (m < 0 || g.l < G[m].l)) m = i; }); if (m < 0) break; E = G.flatMap((g, i) => (i === m ? [] : g.e)); G = grp(E); }
      for (let it = 0; it < 60; it++) { if (G.length <= 4) break; let m = -1; G.forEach((g, i) => { if (g.l < e && (m < 0 || g.l < G[m].l)) m = i; }); if (m < 0) break; E = G.flatMap((g, i) => (i === m ? [] : g.e)); G = grp(E); }
      if (G.length < 3) return null; const out = []; G.forEach((g, i) => { const h = G[(i + 1) % G.length], p = g.b, q = h.a;
        if (g.k === 'H' && h.k === 'V') out.push([h.c, g.c]); else if (g.k === 'V' && h.k === 'H') out.push([g.c, h.c]); else if (g.k === h.k && g.k !== 'O') { const x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2; if (g.k === 'H') out.push([x, g.c], [x, h.c]); else out.push([g.c, y], [h.c, y]); } else if (g.k === 'H') out.push([q[0], g.c]); else if (g.k === 'V') out.push([g.c, q[1]]); else if (h.k === 'H') out.push([p[0], h.c]); else if (h.k === 'V') out.push([h.c, p[1]]); else out.push([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]); });
      return out.length >= 3 ? out : null;
    },
    // a drawing made of the solid outlines, in the drawing unit of the reference (u metres)
    flat(loops, M, u, thin, rooms) { const seg = [], segL = [], ring = [], txt = [], at = (x, y) => [(M[0] * x + M[1] * y + M[2]) / u, (M[3] * x + M[4] * y + M[5]) / u], k0 = Math.hypot(M[0], M[3]), face = (q, L, w) => { const l = Math.hypot(q.x1 - q.x0, q.y1 - q.y0) || 1, nx = (-(q.y1 - q.y0) / l) * (w / 2 / k0), ny = ((q.x1 - q.x0) / l) * (w / 2 / k0); [1, -1].forEach((s) => { const a = at(q.x0 + nx * s, q.y0 + ny * s), b = at(q.x1 + nx * s, q.y1 + ny * s); seg.push(a[0], a[1], b[0], b[1]); segL.push(L); }); }; loops.forEach((Q) => { const p = Q.map(([x, y]) => [(M[0] * x + M[1] * y + M[2]) / u, (M[3] * x + M[4] * y + M[5]) / u]); ring.push([0, segL.length, p.length]); p.forEach((a, i) => { const b = p[(i + 1) % p.length]; seg.push(a[0], a[1], b[0], b[1]); segL.push(0); }); }); if (thin) { thin.walls.forEach((q) => face(q, 1, Math.max(0.1, q.w))); thin.glass.forEach((q) => face(q, 2, 0.05)); } (rooms || []).forEach((r) => { const p = at(r.x, r.y); txt.push({ t: r.t, x: p[0], y: p[1], L: 3, h: 0.25 / u }); }); return { layers: ['Solid grey areas'].concat(thin ? ['Walls from the scan', 'Glass from the scan', 'Room names from the scan'] : []), seg: Float64Array.from(seg), segL: Uint32Array.from(segL), ins: [], txt, ring, units: 0, u, tagK: 1 }; },
    ref(flat, crop, roles) { const u = L2G.unitOf(flat), S = []; let len = 0; for (let i = 0, k = 0; i < flat.segL.length; i++, k += 4) { const n = flat.layers[flat.segL[i]]; if (!/^(wall|column|glazing|facade)$/.test(roles[n] || '')) continue; const a = flat.seg; if (a[k] < crop[0] || a[k] > crop[2] || a[k + 1] < crop[1] || a[k + 1] > crop[3]) continue; len += Math.hypot(a[k + 2] - a[k], a[k + 3] - a[k + 1]) * u; S.push([a[k] * u, a[k + 1] * u, a[k + 2] * u, a[k + 3] * u]); } return len < 80 ? [] : S; }   // too few walls: grid and furniture alone can match one bay off, so the user lines it up by hand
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
      // the partner may lie in the next cell: look sideways along the whole line, as far as the largest distance
      { const nx = -a.uz * tmax, nz = a.ux * tmax, n = Math.ceil(a.len / (cell * 0.5)) + 1, seen = new Set(a.cells); for (let k = 0; k <= n; k++) for (const f of [1, -1, 0.5, -0.5]) { if (Math.abs(f) < 1 && tmax <= cell) continue; const t = k / n, h = key(Math.floor((a.ax + a.dx * t + nx * f) / cell), Math.floor((a.az + a.dz * t + nz * f) / cell)); if (seen.has(h)) continue; seen.add(h); (grid.get(h) || []).forEach((j) => j !== i && cand.add(j)); } }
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
      out.push({ x0: a.ax + a.ux * best.lo + nx * h, z0: a.az + a.uz * best.lo + nz * h, x1: a.ax + a.ux * best.hi + nx * h, z1: a.az + a.uz * best.hi + nz * h, w: best.ad, L: a.L, i, j: best.j, a, b: segs[best.j] });
    });
    return out;
  }
  /* duct pairs → clean runs: no "ducts" in the gap between two ducts, centre lines understood, pieces of one duct joined */
  function tidy(P) {
    const by = new Map(), side = (l, p) => Math.sign(l.ux * ((p.z0 + p.z1) / 2 - l.az) - l.uz * ((p.x0 + p.x1) / 2 - l.ax));
    const ov = (p, q) => { const L = Math.hypot(p.x1 - p.x0, p.z1 - p.z0) || 1, ux = (p.x1 - p.x0) / L, uz = (p.z1 - p.z0) / L, a = (q.x0 - p.x0) * ux + (q.z0 - p.z0) * uz, b = (q.x1 - p.x0) * ux + (q.z1 - p.z0) * uz; return (Math.min(L, Math.max(a, b)) - Math.max(0, Math.min(a, b))) / L; };
    P.forEach((p) => [p.a, p.b].forEach((l) => { if (!by.has(l)) by.set(l, []); by.get(l).push(p); }));
    const other = (l, p) => by.get(l).filter((q) => q !== p && !q.gap && side(l, q) !== side(l, p) && ov(p, q) > 0.5);
    P.forEach((p) => { if (other(p.a, p).length && other(p.b, p).length) p.gap = true; });
    const out = []; P.filter((p) => !p.gap).forEach((p) => { if (p.used) return; for (const l of [p.a, p.b]) { const q = other(l, p).find((x) => !x.used && Math.abs(x.w - p.w) < 0.06 * p.w && ov(p, x) > 0.7); if (q) { const m = { w: p.w + q.w, x0: 0, z0: 0, x1: 0, z1: 0, L: p.L }; const u0 = (p.x0 - l.ax) * l.ux + (p.z0 - l.az) * l.uz, u1 = (p.x1 - l.ax) * l.ux + (p.z1 - l.az) * l.uz; m.x0 = l.ax + l.ux * u0; m.z0 = l.az + l.uz * u0; m.x1 = l.ax + l.ux * u1; m.z1 = l.az + l.uz * u1; p.used = q.used = true; out.push(m); return; } } out.push(p); });
    const len = (p) => Math.hypot(p.x1 - p.x0, p.z1 - p.z0); let R = out;
    for (let pass = 0; pass < 4; pass++) {
      const src = R.slice().sort((a, b) => len(b) - len(a)), n0 = src.length; R = [];
      src.forEach((p) => {
        for (const q of R) {
          const L = len(q), ux = (q.x1 - q.x0) / L, uz = (q.z1 - q.z0) / L, l = len(p) || 1; if (Math.abs(((p.x1 - p.x0) * uz - (p.z1 - p.z0) * ux) / l) > 0.035) continue;
          const off = Math.abs(-((p.x0 + p.x1) / 2 - q.x0) * uz + ((p.z0 + p.z1) / 2 - q.z0) * ux), a = (p.x0 - q.x0) * ux + (p.z0 - q.z0) * uz, b = (p.x1 - q.x0) * ux + (p.z1 - q.z0) * uz, lo = Math.min(a, b), hi = Math.max(a, b);
          if (off < 0.5 * q.w && p.w < q.w * 1.02 && lo > -0.05 && hi < L + 0.05) return;   // inside a duct that is already there
          if (off < 0.12 * q.w && Math.abs(p.w - q.w) < 0.06 * q.w && lo < L + 0.08 && hi > -0.08) { const n0 = Math.min(0, lo), n1 = Math.max(L, hi), x = q.x0, z = q.z0; q.x0 = x + ux * n0; q.z0 = z + uz * n0; q.x1 = x + ux * n1; q.z1 = z + uz * n1; return; }
        }
        R.push(p);
      });
      if (R.length === n0) break;
    }
    return R;
  }
  /* bundles of parallel lines drawn close together (a pipe with its insulation and centre line, a slot diffuser): one centre line + total width. gap = largest step between two lines of one bundle */
  function bundles(S, gap, minLen, maxW) {
    const segs = S.filter((s) => s.len >= Math.min(0.12, minLen)).sort((a, b) => b.len - a.len), cell = 1, grid = new Map(), K = (x, z) => Math.floor(x / cell) + ',' + Math.floor(z / cell);
    segs.forEach((s, i) => { const n = Math.ceil(s.len / 0.5); let last = ''; for (let k = 0; k <= n; k++) { const q = K(s.ax + (s.dx * k) / n, s.az + (s.dz * k) / n); if (q === last) continue; last = q; let c = grid.get(q); if (!c) grid.set(q, (c = new Set())); c.add(i); } });
    const used = new Uint8Array(segs.length), out = [];
    segs.forEach((s, i) => {
      if (used[i] || s.len < minLen) return; used[i] = 1; const cand = new Set(), n = Math.ceil(s.len / 0.5);
      for (let k = 0; k <= n; k++) { const x = s.ax + (s.dx * k) / n, z = s.az + (s.dz * k) / n; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const c = grid.get(K(x + a * 0.5, z + b * 0.5)); if (c) c.forEach((j) => { if (!used[j]) cand.add(j); }); } }
      const L = []; cand.forEach((j) => { const q = segs[j]; if (Math.abs(s.ux * q.uz - s.uz * q.ux) > 0.03) return; const d = s.ux * ((q.az + q.bz) / 2 - s.az) - s.uz * ((q.ax + q.bx) / 2 - s.ax), a = (q.ax - s.ax) * s.ux + (q.az - s.az) * s.uz, b = (q.bx - s.ax) * s.ux + (q.bz - s.az) * s.uz, lo = Math.min(a, b), hi = Math.max(a, b); if (Math.min(hi, s.len) - Math.max(lo, 0) < 0.5 * q.len || Math.abs(d) > maxW) return; L.push({ j, d, lo, hi }); });
      L.sort((a, b) => Math.abs(a.d) - Math.abs(b.d)); // only lines that run along a good part of the pipe count for its width; hangers, valves and marks do not
      const cov = (d) => L.reduce((a, q) => a + (Math.abs(q.d - d) < 0.008 ? Math.min(q.hi, s.len) - Math.max(q.lo, 0) : 0), 0) > 0.3 * s.len;
      let d0 = 0, d1 = 0, lo = 0, hi = s.len, m = 1; L.forEach((q) => { if ((q.d > d1 + gap || q.d < d0 - gap) || Math.max(d1, q.d) - Math.min(d0, q.d) > maxW) return; used[q.j] = 1; if (!cov(q.d)) return; m++; d0 = Math.min(d0, q.d); d1 = Math.max(d1, q.d); lo = Math.min(lo, q.lo); hi = Math.max(hi, q.hi); });
      const c = (d0 + d1) / 2, nx = -s.uz * c, nz = s.ux * c; out.push({ x0: s.ax + s.ux * lo + nx, z0: s.az + s.uz * lo + nz, x1: s.ax + s.ux * hi + nx, z1: s.az + s.uz * hi + nz, w: d1 - d0, n: m, L: s.L });
    });
    return out;
  }
  /* groups of touching lines → box turned along its longest line */
  function clusters(S, tol) {
    const P = S.map((_, i) => i), f = (i) => { while (P[i] !== i) i = P[i] = P[P[i]]; return i; }, grid = new Map();
    S.forEach((s, i) => { const n = Math.ceil(s.len / tol); for (let k = 0; k <= n; k++) { const gx = Math.round((s.ax + (s.dx * k) / Math.max(1, n)) / tol), gz = Math.round((s.az + (s.dz * k) / Math.max(1, n)) / tol); for (let a = 0; a <= 1; a++) for (let b = 0; b <= 1; b++) { const q = (gx + a) + ',' + (gz + b), j = grid.get(q); if (j === undefined) grid.set(q, i); else { const x = f(i), y = f(j); if (x !== y) P[x] = y; } } } });
    const M = new Map(); S.forEach((s, i) => { const q = f(i); if (!M.has(q)) M.set(q, []); M.get(q).push(s); });
    return Array.from(M.values(), (G) => { const l = G.reduce((a, b) => (b.len > a.len ? b : a)), ux = l.ux, uz = l.uz; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; G.forEach((s) => [[s.ax, s.az], [s.bx, s.bz]].forEach(([x, z]) => { const a = x * ux + z * uz, b = -x * uz + z * ux; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); })); const a = (a0 + a1) / 2, b = (b0 + b1) / 2; return { x: a * ux - b * uz, z: a * uz + b * ux, w: a1 - a0, d: b1 - b0, ux, uz, n: G.length, G }; });
  }
  /* outline of the building from its wall lines: cells within reach of walls, gaps up to ~6 m closed, holes filled */
  function outline(W) {
    const c = 0.5, R = 6; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; W.forEach((p) => { x0 = Math.min(x0, p.x0, p.x1); x1 = Math.max(x1, p.x0, p.x1); z0 = Math.min(z0, p.z0, p.z1); z1 = Math.max(z1, p.z0, p.z1); });
    const o = (R + 2) * c; x0 -= o; z0 -= o; const nx = Math.ceil((x1 + o - x0) / c), nz = Math.ceil((z1 + o - z0) / c); if (nx * nz > 4e6) return null; let g = new Uint8Array(nx * nz);
    W.forEach((p) => { const l = Math.hypot(p.x1 - p.x0, p.z1 - p.z0), n = Math.ceil(l / (c / 2)); for (let k = 0; k <= n; k++) g[Math.floor((p.z0 + ((p.z1 - p.z0) * k) / n - z0) / c) * nx + Math.floor((p.x0 + ((p.x1 - p.x0) * k) / n - x0) / c)] = 1; });
    // distance to the nearest set cell (two-pass, near-Euclidean)
    const dist = (h, v) => { const D = new Float32Array(nx * nz).fill(1e6); for (let i = 0; i < D.length; i++) if (h[i] === v) D[i] = 0; const q = Math.SQRT2; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; if (i) D[k] = Math.min(D[k], D[k - 1] + 1); if (j) { D[k] = Math.min(D[k], D[k - nx] + 1); if (i) D[k] = Math.min(D[k], D[k - nx - 1] + q); if (i < nx - 1) D[k] = Math.min(D[k], D[k - nx + 1] + q); } } for (let j = nz - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) { const k = j * nx + i; if (i < nx - 1) D[k] = Math.min(D[k], D[k + 1] + 1); if (j < nz - 1) { D[k] = Math.min(D[k], D[k + nx] + 1); if (i) D[k] = Math.min(D[k], D[k + nx - 1] + q); if (i < nx - 1) D[k] = Math.min(D[k], D[k + nx + 1] + q); } } return D; };
    const flood = (h) => { const st = [0], out = new Uint8Array(nx * nz); out[0] = 1; while (st.length) { const k = st.pop(), i = k % nx; [[i > 0, k - 1], [i < nx - 1, k + 1], [k >= nx, k - nx], [k < nx * (nz - 1), k + nx]].forEach(([ok, q]) => { if (ok && !out[q] && !h[q]) { out[q] = 1; st.push(q); } }); } return out; };
    let D = dist(g, 1); g = Uint8Array.from(D, (v) => (v <= R ? 1 : 0)); let ou = flood(g); g = Uint8Array.from(ou, (v) => 1 - v); D = dist(g, 0); g = Uint8Array.from(D, (v) => (v > R - 0.5 ? 1 : 0));
    // keep the main parts
    const id = new Int32Array(nx * nz).fill(-1), A = []; for (let s = 0; s < g.length; s++) { if (!g[s] || id[s] >= 0) continue; const st = [s]; let n = 0; id[s] = A.length; while (st.length) { const k = st.pop(); n++; [k - 1, k + 1, k - nx, k + nx].forEach((q) => { if (g[q] && id[q] < 0) { id[q] = A.length; st.push(q); } }); } A.push(n); }
    const mx = Math.max(0, ...A); if (mx * c * c < 30) return null; for (let i = 0; i < g.length; i++) if (g[i] && A[id[i]] < 0.12 * mx) g[i] = 0;
    // trace the cell borders, then straighten
    const nxt = new Map(), P = (i, j) => j * (nx + 1) + i, put = (a, b) => { if (!nxt.has(a)) nxt.set(a, []); nxt.get(a).push(b); }; for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { if (!g[j * nx + i]) continue; if (!g[(j - 1) * nx + i]) put(P(i, j), P(i + 1, j)); if (!g[j * nx + i + 1]) put(P(i + 1, j), P(i + 1, j + 1)); if (!g[(j + 1) * nx + i]) put(P(i + 1, j + 1), P(i, j + 1)); if (!g[j * nx + i - 1]) put(P(i, j + 1), P(i, j)); }
    const simp = (Q, e) => { if (Q.length < 3) return Q; const [a, b] = [Q[0], Q[Q.length - 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let m = 0, k = 0; for (let i = 1; i < Q.length - 1; i++) { const d = l < 1e-6 ? Math.hypot(Q[i][0] - a[0], Q[i][1] - a[1]) : Math.abs((b[0] - a[0]) * (Q[i][1] - a[1]) - (b[1] - a[1]) * (Q[i][0] - a[0])) / l; if (d > m) { m = d; k = i; } } return m <= e ? [a, b] : simp(Q.slice(0, k + 1), e).slice(0, -1).concat(simp(Q.slice(k), e)); };
    const polys = []; while (nxt.size) { const s = nxt.keys().next().value, Q = []; let k = s; do { Q.push([x0 + (k % (nx + 1)) * c, z0 + Math.floor(k / (nx + 1)) * c]); const l = nxt.get(k); if (!l) break; const q = l.pop(); if (!l.length) nxt.delete(k); k = q; } while (k !== s); if (Q.length < 8) continue; let ar = 0; Q.forEach((p, i) => { const q = Q[(i + 1) % Q.length]; ar += p[0] * q[1] - q[0] * p[1]; }); if (ar <= 0) continue; const h = Q.length >> 1, S = simp(Q.slice(0, h + 1), 0.55).slice(0, -1).concat(simp(Q.slice(h).concat([Q[0]]), 0.55).slice(0, -1)); if (S.length >= 3) polys.push(S); }
    return polys.length ? { polys, has: (x, z) => { const i = Math.floor((x - x0) / c), j = Math.floor((z - z0) / c); return i >= 0 && j >= 0 && i < nx && j < nz && !!g[j * nx + i]; } } : null;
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
  L2G.DEFAULTS = { ceiling: 2.8, ductBottom: 3.05, slabAbove: 4.2, slab: 0.25, coreWall: 0.2, wallMin: 0.09, wallMax: 0.45, ductMin: 0.12, ductMax: 2.6, airSpeed: 2.5, socket: 0.45, switch: 1.2, callPoint: 1.1, exit: 2.3, door: 2.1 };   // socket, switch, call point: centre above the finished floor (SBC 801 907.4.2.2: call points 1.00 to 1.20 m; SBC 201 1010.1.1: doors at least 2.00 m clear)
  L2G.build = function (THREE, flat, cfg) {
    const H = Object.assign({}, L2G.DEFAULTS, cfg.heights || {}), u = cfg.unit || L2G.unitOf(flat), crop = cfg.crop || L2G.autoCrop(flat);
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
      (byRole[r] = byRole[r] || []).push({ i, ax, az, bx, bz, dx, dz, len, ux: dx / len, uz: dz / len, L: flat.segL[i] });
    }
    const near = (x, y, R, re) => { let b = null, bd = R / u; flat.txt.forEach((q) => { const d = Math.hypot(q.x - x, q.y - y); if (d < bd && re.test(q.t)) { bd = d; b = q; } }); return b; };
    const DEV = { socket: 1, switch: 1, data: 1, floor_box: 1, smoke: 1, call_point: 1 }, ELK = { transformer: 1, genset: 1, ups: 1, mv_board: 1, lv_board: 1, cap_bank: 1, vsd: 1, ctrl_panel: 1, db: 1 }, insBy = {}, KR = { socket: 'device', switch: 'device', data: 'device', floor_box: 'device', smoke: 'device', call_point: 'device', exit: 'light', light: 'light', return: 'diffuser_return', supply: 'diffuser_supply', linear: 'diffuser_supply', swirl: 'diffuser_supply' }, kindOf = flat.ins.map((r) => L2G.blockKind(r.n));
    const effRole = (i) => { const r = flat.ins[i], ro = roleOf(r.L), k = kindOf[i]; if (ro === 'device') return ELK[k] ? 'equipment' : ro; if (!k || cfg.blocks === false) return ro; if (ro === 'light' && (DEV[k] || ELK[k])) return DEV[k] ? 'device' : 'equipment'; if (/^(light|sprinkler|room|tag|wall|glazing|column|solid|door|furniture|pipe|flex)/.test(ro)) return ro; if (ro === 'damper') return 'equipment'; if ((k === 'linear' || k === 'swirl') && ro === 'diffuser_return') return ro; return KR[k] || 'equipment'; };
    flat.ins.forEach((r, i) => {
      const ro = effRole(i); if (ro === 'ignore') return;
      if (ro === 'furniture') { if (!isFinite(r.lw) || !(Math.max(r.lw, r.lh) * u < 8) || !inC(r.cx, r.cy)) return; const big = (q) => isFinite(q.lw) && Math.max(q.lw, q.lh) * u < 8; let up = null; for (let p = r.p; p != null && p >= 0; p = flat.ins[p].p) if (effRole(p) === ro && big(flat.ins[p])) up = flat.ins[p]; if (up) { if (Math.max(up.lw, up.lh) * u < 1.1 || r.s1 - r.s0 < 100) return; up.desk = true; } r.kind = null; r.role = ro; (insBy[ro] = insBy[ro] || []).push(r); return; }
      if (!inC(r.x, r.y)) return;
      for (let p = r.p; p != null && p >= 0; p = flat.ins[p].p) { const q = effRole(p); if (q === ro || (q === 'equipment' && kindOf[p])) return; }   // nested inside a block that is already used
      r.kind = kindOf[i] || (ro === 'equipment' ? (roleOf(r.L) === 'damper' ? 'damper' : L2G.blockKind(flat.layers[r.L])) : null); if (roleOf(r.L) === 'damper' && r.lw * u > 0.7) return; r.role = ro; (insBy[ro] = insBy[ro] || []).push(r);
    });
    const txtBy = {}; flat.txt.forEach((t) => { const ro = roleOf(t.L); if (inC(t.x, t.y)) (txtBy[ro] = txtBy[ro] || []).push(t); });

    // merged-mesh builder
    function Mesh(name, mat) {
      const P = [], N = [], I = [], C = []; let v = 0;
      return {
        name, mat, count: 0, shade: null,   // shade(x, y, z, nx, nz) → brightness of a point, from the light fittings
        quad(a, b, c, d, n) { if (this.shade) [a, b, c, d].forEach((p) => { const s = this.shade(p[0], p[1], p[2], n[0], n[2]); C.push(s, s, s); }); P.push(...a, ...b, ...c, ...d); for (let k = 0; k < 4; k++) N.push(...n); I.push(v, v + 1, v + 2, v, v + 2, v + 3); v += 4; },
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
        // flat polygon with holes → prism (points [x, z])
        prism(P0, holes, y0, y1) {
          const V = (a) => a.map((p) => new THREE.Vector2(p[0], -p[1])), A = V(P0), Hs = (holes || []).map(V); if (THREE.ShapeUtils.isClockWise(A)) A.reverse(); Hs.forEach((h) => { if (!THREE.ShapeUtils.isClockWise(h)) h.reverse(); });
          const all = A.concat(...Hs), F = THREE.ShapeUtils.triangulateShape(A, Hs); F.forEach((f) => { [[f, y1, 1], [[f[0], f[2], f[1]], y0, -1]].forEach(([g, y, s]) => { g.forEach((i) => { P.push(all[i].x, y, -all[i].y); N.push(0, s, 0); I.push(v++); if (this.shade) { const k = this.shade(all[i].x, y, -all[i].y, 0, 0); C.push(k, k, k); } }); }); });
          [A, ...Hs].forEach((L) => L.forEach((a, i) => { const b = L[(i + 1) % L.length], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy); if (l < 1e-5) return; this.quad([a.x, y0, -a.y], [b.x, y0, -b.y], [b.x, y1, -b.y], [a.x, y1, -a.y], [dy / l, 0, dx / l]); })); this.count++;
        },
        // quad with its own normal
        q4(a, b, c, d) { const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n); if (l < 1e-12) { const g = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; n = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]]; l = Math.hypot(...n); if (l < 1e-12) return; } this.quad(a, b, c, d, n.map((x) => x / l)); },
        // duct skin through sections {x, y, z, nx, nz, w, h}: (nx, nz) = width direction on the plan, height is vertical (or up: [ux, uy, uz])
        loft(S, round, caps) {
          const ring = (s) => { const up = s.up || [0, 1, 0], pt = (a, b) => [s.x + s.nx * a * s.w / 2 + up[0] * b * s.h / 2, s.y + (s.ny || 0) * a * s.w / 2 + up[1] * b * s.h / 2, s.z + s.nz * a * s.w / 2 + up[2] * b * s.h / 2]; if (!round) return [pt(1, 1), pt(1, -1), pt(-1, -1), pt(-1, 1)]; const o = []; for (let i = 0; i < 14; i++) { const a = -(i / 14) * Math.PI * 2; o.push(pt(Math.cos(a), Math.sin(a))); } return o; };
          const R = S.map(ring), n = R[0].length; for (let i = 0; i + 1 < R.length; i++) for (let k = 0; k < n; k++) this.q4(R[i][k], R[i][(k + 1) % n], R[i + 1][(k + 1) % n], R[i + 1][k]);
          if (caps !== false) [[R[0], 1], [R[R.length - 1], 0]].forEach(([q, f]) => { for (let k = 1; k + 1 < n; k += 2) { const z = q[Math.min(k + 2, n - 1)]; f ? this.q4(q[0], z, q[k + 1], q[k]) : this.q4(q[0], q[k], q[k + 1], z); } });
          this.count++;
        },
        mesh() {
          if (!I.length) return null;
          const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); if (C.length) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
          g.setIndex(v > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
          const m = new THREE.Mesh(g, mat); m.name = name; return m;
        }
      };
    }
    const M = (o) => new THREE.MeshStandardMaterial(Object.assign({ metalness: 0.1, roughness: 0.8 }, o));
    const mats = {
      slab: M({ color: 0x9c9a95, roughness: 0.9 }), floor: M({ color: 0x8f8d89, roughness: 0.92, metalness: 0 }), joint: M({ color: 0x7c7a76, roughness: 0.9 }), wall: M({ color: 0xf0ede6, roughness: 0.88, metalness: 0 }), core: M({ color: 0xa9adaf, roughness: 0.92, metalness: 0 }),
      glass: M({ color: 0x9cc3cf, metalness: 0.05, roughness: 0.08, transparent: true, opacity: 0.24, depthWrite: false }), column: M({ color: 0xb4b2ad, metalness: 0 }),
      door: M({ color: 0x6b4a33, roughness: 0.5, metalness: 0 }), frame: M({ color: 0x2b3138, metalness: 0.5, roughness: 0.4 }), doorGlass: M({ color: 0x9cc3cf, metalness: 0.1, roughness: 0.06, transparent: true, opacity: 0.32, depthWrite: false }), lift: M({ color: 0x8d99a6, metalness: 0.85, roughness: 0.28 }),
      ceiling: M({ color: 0xe2d9c6, metalness: 0, roughness: 0.9, emissive: 0x5c5546, side: THREE.FrontSide }), tbar: M({ color: 0x8f959b, metalness: 0.3, roughness: 0.5 }),
      supply: M({ color: 0x1f74c9, metalness: 0.35, roughness: 0.45, transparent: true, opacity: 0.8, side: THREE.DoubleSide }), return: M({ color: 0x1f9350, metalness: 0.35, roughness: 0.45, transparent: true, opacity: 0.8, side: THREE.DoubleSide }), fresh: M({ color: 0x0f9da5, metalness: 0.35, roughness: 0.45, transparent: true, opacity: 0.8, side: THREE.DoubleSide }), exhaust: M({ color: 0xc27a12, metalness: 0.35, roughness: 0.45, transparent: true, opacity: 0.8, side: THREE.DoubleSide }),
      plenum: M({ color: 0x6f808f, metalness: 0.55, roughness: 0.45 }), flange: M({ color: 0x414a54, metalness: 0.7, roughness: 0.4 }), flex: M({ color: 0x6b7681, metalness: 0.6, roughness: 0.45, side: THREE.DoubleSide }), diffS: M({ color: 0xe6edf4, metalness: 0.2, roughness: 0.45, side: THREE.DoubleSide }), diffR: M({ color: 0xb4bfc9, metalness: 0.25, roughness: 0.5, side: THREE.DoubleSide }),
      light: M({ color: 0xfff0c8, emissive: 0xffdf9a, emissiveIntensity: 1.0, roughness: 0.4 }), equip: M({ color: 0x56708a, metalness: 0.4, roughness: 0.5 }), fitting: M({ color: 0xd5dade, metalness: 0.3, roughness: 0.45 }), tray: M({ color: 0x98a3ad, metalness: 0.7, roughness: 0.4 }), power: M({ color: 0x1f2328, roughness: 0.6 }), powerR: M({ color: 0xd0631a, roughness: 0.6 }), top: M({ color: 0xe9e6df, roughness: 0.5, metalness: 0 }), planter: M({ color: 0xf2f1ed, roughness: 0.6, metalness: 0 }), wood: M({ color: 0xb98d62, roughness: 0.55, metalness: 0 }), fabric: M({ color: 0x3d4650, roughness: 0.95, metalness: 0 }), sofa: M({ color: 0x5b6770, roughness: 0.95, metalness: 0 }), steelF: M({ color: 0x87919b, metalness: 0.75, roughness: 0.32 }), leaf: M({ color: 0x2f7d2a, roughness: 0.9 }), pot: M({ color: 0xa65a34, roughness: 0.8 }), screen: M({ color: 0x0e1114, roughness: 0.2 }), sprink: M({ color: 0xc0281a, metalness: 0.4, roughness: 0.5 })
    };
    mats.floor.userData.lit = 0xb9b6b0;   // colour of the fully lit floor
    const root = new THREE.Group(); root.name = cfg.title || 'Floor layout';
    const gShell = new THREE.Group(), gCeil = new THREE.Group(), gDuct = new THREE.Group();
    gShell.name = 'Floor, walls and glazing'; gCeil.name = 'Ceiling, lights and diffusers'; gDuct.name = 'Ducts and equipment';
    root.add(gShell, gCeil, gDuct); const gPow = new THREE.Group(), gDev = new THREE.Group(); gPow.name = 'Electrical boards (real parts)'; gDev.name = 'Sockets, switches, detectors'; gShell.add(gPow, gDev);
    const add = (grp, mb) => { const m = mb.mesh(); if (m) grp.add(m); return m; };
    const labels = [];

    // walls
    const wallSegs = byRole.wall || [];
    const W = pairs(wallSegs, H.wallMin, H.wallMax, 0.45, { noStacks: true, minOv: 0.4 }), wallLines = W.slice();
    const mWall = Mesh('Partitions', mats.wall), mCore = Mesh('Core and thick walls', mats.core), pts = [];
    const cut = cfg.cutWalls > 0 ? cfg.cutWalls : Infinity;
    const glassLines = [], lintels = []; W.forEach((p) => { p.thick = p.w >= H.coreWall; pts.push([p.x0, p.z0], [p.x1, p.z1]); });
    stats.walls = W.length;
    // glazing: pairs, else single long lines
    const gl = byRole.glazing || [], G2 = pairs(gl, 0.015, 0.35, 0.5, {}), used = new Set();
    const mGlass = Mesh('Glazing', mats.glass), mRail = Mesh('Glazing rails', mats.frame);
    G2.forEach((p) => { used.add(p.i); glassLines.push({ x0: p.x0, z0: p.z0, x1: p.x1, z1: p.z1, w: Math.max(0.03, Math.min(p.w, 0.06)) }); pts.push([p.x0, p.z0], [p.x1, p.z1]); });
    if (!G2.length) gl.filter((s) => s.len > 0.8).forEach((s) => { glassLines.push({ x0: s.ax, z0: s.az, x1: s.bx, z1: s.bz, w: 0.03 }); pts.push([s.ax, s.az], [s.bx, s.bz]); });
    stats.glazing = glassLines.length;
    // columns: closed loops become prisms (bounding box of each connected loop)
    const mCol = Mesh('Columns', mats.column), colBox = []; stats.columns = 0;
    (function () {
      const cs = (byRole.column || []).filter((s) => s.len < 2.5);
      const keyP = (x, z) => Math.round(x * 50) + ',' + Math.round(z * 50), adj = new Map(), seen = new Set();
      cs.forEach((s, i) => { [keyP(s.ax, s.az), keyP(s.bx, s.bz)].forEach((k) => { if (!adj.has(k)) adj.set(k, []); adj.get(k).push(i); }); });
      cs.forEach((s, i) => {
        if (seen.has(i)) return; const st = [i], loop = []; seen.add(i);
        while (st.length) { const c = st.pop(); loop.push(cs[c]); [keyP(cs[c].ax, cs[c].az), keyP(cs[c].bx, cs[c].bz)].forEach((k) => adj.get(k).forEach((j) => { if (!seen.has(j)) { seen.add(j); st.push(j); } })); }
        let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; loop.forEach((q) => { x0 = Math.min(x0, q.ax, q.bx); x1 = Math.max(x1, q.ax, q.bx); z0 = Math.min(z0, q.az, q.bz); z1 = Math.max(z1, q.az, q.bz); });
        const w = x1 - x0, d = z1 - z0; if (loop.length < 3 || w < 0.15 || d < 0.15 || w > 2.5 || d > 2.5) return;
        loop.forEach((q) => (q.col = true)); if (colBox.some((c) => Math.abs(c[0] - x0) < 0.1 && Math.abs(c[1] - x1) < 0.1 && Math.abs(c[2] - z0) < 0.1 && Math.abs(c[3] - z1) < 0.1)) return; colBox.push([x0, x1, z0, z1]); stats.columns++; pts.push([x0, z0], [x1, z1]);
      });
    })();
    ringsOf('column_only', 1.4).forEach((q) => { if (q.p.length !== 4) return; const e = [0, 1].map((i) => Math.hypot(q.p[i + 1][0] - q.p[i][0], q.p[i + 1][1] - q.p[i][1])), a = Math.min(...e), b = Math.max(...e); if (a < 0.68 || a > 0.97 || b > 3.4 || Math.abs(a * b - q.a) > 0.05) return; const xs = q.p.map((p) => p[0]), zs = q.p.map((p) => p[1]), c = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]; if (Math.abs((c[1] - c[0]) * (c[3] - c[2]) - q.a) > 0.1 || colBox.some((k) => Math.abs(k[0] + k[1] - c[0] - c[1]) < 0.4 && Math.abs(k[2] + k[3] - c[2] - c[3]) < 0.4)) return; colBox.push(c); stats.columns++; pts.push([c[0], c[2]], [c[1], c[3]]); });
    { const rest = (byRole.column || []).filter((s) => !s.col), Wc = rest.length > 3 ? pairs(rest, 0.12, 0.85, 0.3, { noStacks: true, minOv: 0.25 }) : []; Wc.forEach((p) => { p.thick = true; wallLines.push(p); pts.push([p.x0, p.z0], [p.x1, p.z1]); stats.walls++; }); }
    // filled areas (solid grey on a scanned plan): exact shape, an outline inside another one is a hole
    const hull0 = stats.walls > 30 ? hull2(pts) : null;   // marks outside the walls of the drawing (sections, key plan) are not part of the floor
    const solids = nest(ringsOf('solid', 0.02)).filter((q) => { if (hull0 && !inPoly(hull0, q.p.reduce((s, p) => s + p[0], 0) / q.p.length, q.p.reduce((s, p) => s + p[1], 0) / q.p.length)) return false; let n = 0, c = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; q.p.forEach((p) => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }); const st = Math.max(0.1, Math.sqrt(((x1 - x0) * (z1 - z0)) / 6000)); for (let x = x0 + st / 2; x < x1; x += st) for (let z = z0 + st / 2; z < z1; z += st) { if (!inPoly(q.p, x, z) || q.h.some((h) => inPoly(h, x, z))) continue; n++; if (colBox.some((k) => x > k[0] - 0.05 && x < k[1] + 0.05 && z > k[2] - 0.05 && z < k[3] + 0.05) || wallLines.some((p) => { const dx = p.x1 - p.x0, dz = p.z1 - p.z0, l = Math.hypot(dx, dz), a = ((x - p.x0) * dx + (z - p.z0) * dz) / l, b = Math.abs((x - p.x0) * dz - (z - p.z0) * dx) / l; return a > -p.w / 2 - 0.05 && a < l + p.w / 2 + 0.05 && b < p.w / 2 + 0.06; })) c++; } return n && c < 0.6 * n; });
    stats.solid = solids.length; if (solids.length) { solids.forEach((q) => { q.p.forEach((a, i) => { const b = q.p[(i + 1) % q.p.length]; pts.push(a); if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.4) wallLines.push({ x0: a[0], z0: a[1], x1: b[0], z1: b[1], w: 0.02, line: true }); }); q.h.forEach((h) => h.forEach((a, i) => { const b = h[(i + 1) % h.length]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.4) wallLines.push({ x0: a[0], z0: a[1], x1: b[0], z1: b[1], w: 0.02, line: true }); })); }); }
    const doors = findDoors(); doors.forEach(openWall); liftDoors(); stats.doors = doors.length;
    function ringsOf(role, minA, skip) { const out = []; (flat.ring || []).forEach(([L, s0, n]) => { if (roleOf(L) !== role || n < 3 || (skip && skip(s0))) return; const p = []; for (let i = 0; i < n; i++) p.push([X(flat.seg[(s0 + i) * 4]), Z(flat.seg[(s0 + i) * 4 + 1])]); if (!inC(flat.seg[s0 * 4], flat.seg[s0 * 4 + 1])) return; const q = p.filter((a, i) => { const b = p[(i + 1) % n]; return Math.hypot(a[0] - b[0], a[1] - b[1]) > 1e-4; }); if (q.length < 3) return; let a = 0; q.forEach((c, i) => { const d = q[(i + 1) % q.length]; a += c[0] * d[1] - d[0] * c[1]; }); a = Math.abs(a / 2); if (a >= minA) out.push({ p: q, a, s0, n }); }); return out.sort((a, b) => b.a - a.a); }
    function inPoly(P, x, z) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < ((P[j][0] - P[i][0]) * (z - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; }
    function nest(R) { const top = []; R.forEach((q) => { const o = R.filter((k) => k.a > q.a * 1.0001 && inPoly(k.p, q.p[0][0], q.p[0][1])); q.d = o.length; q.up = o[o.length - 1]; q.h = []; if (q.d % 2 === 0) top.push(q); else q.up.h.push(q.p); }); return top; }
    // slab and ceiling: convex hull of the building lines (falls back to the area box)
    if (pts.length < 6) Object.keys(byRole).forEach((r) => { const a = byRole[r], st = Math.max(1, Math.floor(a.length / 4000)); for (let i = 0; i < a.length; i += st) pts.push([a[i].ax, a[i].az]); });
    const bare = !stats.walls && !stats.glazing; let hull = hull2(pts); if (hull.length < 3 || (bare && cfg.floorPic)) hull = [[X(crop[0]), Z(crop[1])], [X(crop[2]), Z(crop[1])], [X(crop[2]), Z(crop[3])], [X(crop[0]), Z(crop[3])]];
    const edge = pairs(byRole.facade || [], 0.09, 0.45, 0.45, { noStacks: true, minOv: 0.4 }).concat((byRole.facade || []).filter((s) => s.len > 2.5).map((s) => ({ x0: s.ax, z0: s.az, x1: s.bx, z1: s.bz, w: 0.02 }))); edge.forEach((p) => pts.push([p.x0, p.z0], [p.x1, p.z1]));
    colBox.forEach((c) => edge.push({ x0: c[0], z0: (c[2] + c[3]) / 2, x1: c[1], z1: (c[2] + c[3]) / 2, w: c[3] - c[2] }));
    const plate = !bare && wallLines.length >= 12 ? outline(wallLines.concat(edge, G2, G2.length ? [] : gl.filter((s) => s.len > 0.8).map((s) => ({ x0: s.ax, z0: s.az, x1: s.bx, z1: s.bz, w: 0.1 })))) : null, shape = (plate ? plate.polys : [hull]).map((P) => new THREE.Shape(P.map((p) => new THREE.Vector2(p[0], -p[1]))));
    const outside = (x, z) => plate && ![[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].some(([a, b]) => plate.has(x + a, z + b));   // legends and details next to the plan
    // the outer edge of the floor: glass wherever no wall, column or glazing is drawn within reach (curtain walls are often drawn as thin details only)
    stats.facade = 0; if (plate && cfg.facade !== false && wallLines.length > 30) {
      const cell = 1, g = new Map(), put = (x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.3); for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / Math.max(1, n), z = z0 + ((z1 - z0) * i) / Math.max(1, n), k = Math.floor(x / cell) + ',' + Math.floor(z / cell); (g.get(k) || g.set(k, []).get(k)).push([x, z]); } }; wallLines.forEach((p) => put(p.x0, p.z0, p.x1, p.z1)); G2.forEach((p) => put(p.x0, p.z0, p.x1, p.z1)); colBox.forEach((c) => put(c[0], (c[2] + c[3]) / 2, c[1], (c[2] + c[3]) / 2)); if (!G2.length) gl.filter((s) => s.len > 0.8).forEach((s) => put(s.ax, s.az, s.bx, s.bz));
      const busy = (x, z) => { const i = Math.floor(x / cell), j = Math.floor(z / cell); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if ((g.get((i + a) + ',' + (j + b)) || []).some((q) => Math.hypot(q[0] - x, q[1] - z) < 0.75)) return true; return false; };
      plate.polys.forEach((P) => P.forEach((a, i) => { const b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 0.25)); let s = -1; for (let k = 0; k <= n; k++) { const t0 = (k + 0.5) / n, free = k < n && !busy(a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0); if (free && s < 0) s = k; if (!free && s >= 0) { const f0 = Math.max(0, s - 3) / n, f1 = Math.min(n, k + 3) / n; if (((k - s) * l) / n > 0.5) { mGlass.box(a[0] + (b[0] - a[0]) * f0, a[1] + (b[1] - a[1]) * f0, a[0] + (b[0] - a[0]) * f1, a[1] + (b[1] - a[1]) * f1, 0.04, 0, Math.min(cut, H.ceiling)); stats.facade += (f1 - f0) * l; } s = -1; } } })); stats.facade = Math.round(stats.facade);
    }
    const slabG = new THREE.ExtrudeGeometry(shape, { depth: H.slab, bevelEnabled: false }); slabG.rotateX(-Math.PI / 2); slabG.translate(0, -H.slab - 0.02, 0);
    const slab = new THREE.Mesh(slabG, mats.slab); slab.name = 'Floor slab'; gShell.add(slab);
    const ceilPart = new THREE.Group(); ceilPart.name = 'Suspended ceiling and grid'; gCeil.add(ceilPart); let plant = null, light = null, gridLines = null;
    // the scanned plan printed on the floor: cfg.floorPic = { tex, box: [x0, y0, x1, y1] in metres of the drawing }
    // 600 mm floor tiles and ceiling grid, clipped to the floor plate
    if (cfg.grids !== false) {
      const mT = Mesh('Floor tile joints', mats.joint);
      let xa = Infinity, xb = -Infinity, za = Infinity, zb = -Infinity; hull.forEach((p) => { xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); za = Math.min(za, p[1]); zb = Math.max(zb, p[1]); });
      // clip a line to the convex floor plate (Cyrus–Beck)
      const clip = (ax, az, bx, bz) => { let t0 = 0, t1 = 1; const dx = bx - ax, dz = bz - az; for (let i = 0; i < hull.length; i++) { const p = hull[i], q = hull[(i + 1) % hull.length], nx = q[1] - p[1], nz = p[0] - q[0], den = (nx * dx + nz * dz) * orientS, num = (nx * (ax - p[0]) + nz * (az - p[1])) * orientS; if (Math.abs(den) < 1e-12) { if (num > 0) return null; continue; } const t = -num / den; if (den < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t); if (t0 >= t1) return null; } return [ax + dx * t0, az + dz * t0, ax + dx * t1, az + dz * t1]; };
      let ar = 0; for (let i = 0; i < hull.length; i++) { const p = hull[i], q = hull[(i + 1) % hull.length]; ar += p[0] * q[1] - q[0] * p[1]; } const orientS = ar > 0 ? 1 : -1;
      const inside = (L, fn) => { if (!plate) return fn(L); const l = Math.hypot(L[2] - L[0], L[3] - L[1]), n = Math.max(1, Math.ceil(l / 0.5)), at = (i) => [L[0] + ((L[2] - L[0]) * i) / n, L[1] + ((L[3] - L[1]) * i) / n]; let s = -1; for (let i = 0; i <= n; i++) { const ok = i < n && plate.has(...at(i + 0.5)); if (ok && s < 0) s = i; if (!ok && s >= 0) { fn([...at(s), ...at(i)]); s = -1; } } };
      const lines = (step, fn) => { for (let x = Math.ceil(xa / step) * step; x <= xb; x += step) fn(x, za - 1, x, zb + 1); for (let z = Math.ceil(za / step) * step; z <= zb; z += step) fn(xa - 1, z, xb + 1, z); };
      lines(0.6, (a, b, c, d) => { const L = clip(a, b, c, d); if (L) inside(L, (q) => mT.box(q[0], q[1], q[2], q[3], 0.012, 0.001, 0.004)); });
      gridLines = (fn) => lines(0.6, (a, b, c, d) => { const L = clip(a, b, c, d); if (L) inside(L, fn); });
      if (!cfg.floorPic) add(gShell, mT);
    }

    // ducts
    // a level text → metres above the floor: +3.28 = from the floor, -650 = below the slab above
    const level = (m) => { if (!m) return null; let v = +m[2]; if (m[1] === '-' || v === 0) { v = v > 20 ? v / 1000 : v; return v < 2.5 ? H.slabAbove - Math.max(0.05, v) : null; } if (v > 1000) v /= 1000; return v > 1.5 && v < 8 ? v : null; };
    const tags = [];
    (txtBy.tag || []).concat(cfg.allTextTags === false ? [] : Object.keys(txtBy).filter((r) => r !== 'tag').flatMap((r) => txtBy[r])).forEach((t) => {
      if (/\bA\.?T\.?G\b|\bTG\b|\bSAT\b|ATTEN|LXWXH|FLEX|CHW|CHS|CDR|CWS|\bSL-|\bRL-|FDR|TRUNK|JUNCTION|PULL.?BOX|\bBOX\b|\bTCD\b|\b[SER]R\b|\b[SRE]\.?A\.?G\b|\b[SR]\.?C\.?D\b|GRILL|LOUV|DIFFUS|REGISTER|\bTYPE\b|\bLED\b|LUMEN|OPENING|SLEEVE|TRAY|LADDER/i.test(t.t)) return;   // transfer grilles, silencers, pipes and schedules are not duct sizes
      const K = flat.tagK || 1, m = TAG.exec(t.t), dm = m ? null : /(?:Ø|∅|DIA\.?|%%C|\bD\s*=)\s*(\d{1,4})|(\d{2,4})\s*(?:Ø|∅|DIA\b|MM\s*DIA)/i.exec(t.t); if (!m && !dm) return;
      if (dm) { const D = +(dm[1] || dm[2]) * K; if (D >= 80 && D <= 1600) tags.push({ x: X(t.x), z: Z(t.y), a: D, b: D, round: true, q: null, bod: null, t: t.t, sys: sysOf(t.t) }); return; }
      if (m[1] * K < 80 || m[2] * K < 80 || m[1] * K > 4000 || m[2] * K > 4000) return;
      // the flow and the level are often on their own text lines under the size
      const nb = flat.txt.filter((q) => q !== t && Math.abs(q.x - t.x) * u < 1.1 && (t.y - q.y) * u > -0.05 && (t.y - q.y) * u < 0.95 && /L\/S|B\.?O\.?D/i.test(q.t)).sort((a, b) => b.y - a.y), all = t.t + ' ' + nb.map((q) => q.t).join(' '), fl = /(\d{2,6})\s*L\/S/i.exec(all), bod = level(/B\.?O\.?D\.?\s*=?\s*([-+]?)\s*(\d+(?:\.\d+)?)/i.exec(all));
      tags.push({ x: X(t.x), z: Z(t.y), a: +m[1] * K, b: +m[2] * K, q: fl ? +fl[1] : null, bod, t: t.t, sys: /\bRAD\b|RETURN|\bRA\b/i.test(t.t) ? 'return' : /\bFAD\b|FRESH|\bFA\b/i.test(t.t) ? 'fresh' : /\bS?EAD\b|EXH/i.test(t.t) ? 'exhaust' : /\bSAD\b|SUPPLY|\bSA\b/i.test(t.t) ? 'supply' : '' });
    });
    const runs = []; stats.ducts = 0; stats.ductTagged = 0;
    const flanges = Mesh('Duct joints (SMACNA)', mats.flange), dMesh = {};
    const DR = ['duct_supply', 'duct_return', 'duct_fresh', 'duct_exhaust'], drawn = {}; DR.forEach((role) => { drawn[role] = tidy(pairs(byRole[role] || [], H.ductMin, H.ductMax, 0.25, { minOv: 0.2 })); });
    const away = (t, p) => { const l2 = (p.x1 - p.x0) ** 2 + (p.z1 - p.z0) ** 2 || 1, s = Math.max(0, Math.min(1, ((t.x - p.x0) * (p.x1 - p.x0) + (t.z - p.z0) * (p.z1 - p.z0)) / l2)); return Math.hypot(t.x - p.x0 - (p.x1 - p.x0) * s, t.z - p.z0 - (p.z1 - p.z0) * s); };
    // a tag belongs to the system of the closest duct that has its size
    tags.forEach((t) => { if (t.sys) { t.own = t.sys; return; } let b = 6; DR.forEach((role) => drawn[role].forEach((p) => { const w = p.w * 1000; if (Math.abs(t.a - w) > Math.max(30, 0.06 * w) && Math.abs(t.b - w) > Math.max(30, 0.06 * w)) return; const d = away(t, p); if (d < b) { b = d; t.own = L2G.ROLES[role].sys; } })); });
    { // a layer with several systems: each duct takes the system of its tag, then of the duct it touches
      const mix = tidy(pairs(byRole.duct_mixed || [], H.ductMin, H.ductMax, 0.25, { minOv: 0.2 })), of = Object.fromEntries(DR.map((q) => [L2G.ROLES[q].sys, q])), end = (a, b) => Math.min(away({ x: a.x0, z: a.z0 }, b) - b.w / 2, away({ x: a.x1, z: a.z1 }, b) - b.w / 2, away({ x: b.x0, z: b.z0 }, a) - a.w / 2, away({ x: b.x1, z: b.z1 }, a) - a.w / 2);
      mix.forEach((p) => { let b = 3, w = p.w * 1000; tags.forEach((g) => { if (!g.sys || (Math.abs(g.a - w) > 0.06 * w + 10 && Math.abs(g.b - w) > 0.06 * w + 10)) return; const d = away(g, p); if (d < b) { b = d; p.sys = g.sys; } }); });
      for (let n = 0; n < 12; n++) { let ch = false; mix.forEach((p) => { if (p.sys) return; let b = 0.6, s = null; mix.forEach((q) => { if (q === p || !q.sys) return; const d = end(p, q); if (d < b) { b = d; s = q.sys; } }); if (s) { p.sys = s; ch = true; } }); if (!ch) break; }
      mix.forEach((p) => { if (!p.sys) { let b = 0.5; DR.forEach((q) => drawn[q].forEach((z) => { const d = end(p, z); if (d < b) { b = d; p.sys = L2G.ROLES[q].sys; } })); } (p.sys ? drawn[of[p.sys]] : drawn.duct_exhaust).push(p); });
      DR.forEach((q) => { drawn[q] = drawn[q].filter((p) => p.w <= 2 * Math.hypot(p.x1 - p.x0, p.z1 - p.z0) || p.w < 0.5); });
    }
    // which size text belongs to which duct: the first number is the width seen on the plan; a duct standing on edge (second number = width) only when no flat duct uses that text
    const tagOf = new Map(), usedTag = new Set(), tagFor = (p) => tagOf.get(p) || null;
    [0, 1].forEach((pass) => DR.forEach((role) => drawn[role].forEach((p) => {
      if (tagOf.has(p)) return; const sys = L2G.ROLES[role].sys, wmm = p.w * 1000, mx = (p.x0 + p.x1) / 2, mz = (p.z0 + p.z1) / 2; let b = null, bd = 6;
      tags.forEach((g) => { if ((g.own && g.own !== sys) || (pass && usedTag.has(g))) return; let e = Math.abs((pass ? g.b : g.a) - wmm); if (!pass && Math.abs(wmm - g.a - 50) < 9) e = 24;   // drawn with 25 mm insulation on both sides
        if (e > (pass ? Math.max(12, 0.03 * wmm) : Math.max(26, 0.06 * wmm)) || (pass && (g.a > 2.2 * g.b || away(g, p) > p.w / 2 + 0.35))) return; const d = away(g, p) + 0.1 * Math.hypot(g.x - mx, g.z - mz) + e / 40; if (d < bd) { bd = d; b = g; } });
      if (b) { usedTag.add(b); tagOf.set(p, Object.assign({}, b, { h: pass ? b.a : b.b, edge: !!pass })); }
    })));
    DR.forEach((role) => {
      const sys = L2G.ROLES[role].sys, P = drawn[role]; if (!P.length) return;
      const mb = dMesh[sys] = Mesh(sys[0].toUpperCase() + sys.slice(1) + ' air ducts', mats[sys]);
      P.forEach((p) => {
        const wmm = p.w * 1000, mx = (p.x0 + p.x1) / 2, mz = (p.z0 + p.z1) / 2;
        const tg = tagFor(p);
        const hmm = tg ? tg.h : Math.max(150, Math.min(600, Math.round(wmm * 0.5 / 50) * 50)), h = hmm / 1000;
        if (tg) stats.ductTagged++;
        const y0 = tg && tg.bod ? tg.bod : H.ductBottom, y1 = y0 + h, cls = L2G.smacna(Math.max(wmm, hmm));
        stats.ducts++;
        const len = Math.hypot(p.x1 - p.x0, p.z1 - p.z0);
        runs.push({ sys, x0: p.x0, z0: p.z0, x1: p.x1, z1: p.z1, w: p.w, h, y0, y1, y: (y0 + y1) / 2, len, tag: tg, cls, mb, round: !!(tg && tg.round), g0: 0, g1: 0, gaps: [] });
      });
    });
    { // a duct without its own tag keeps the height and level of the duct it continues
      const E = runs.map((q) => [[q.x0, q.z0], [q.x1, q.z1]]), touch = (a, b) => { const R = 0.6 * Math.max(runs[a].w, runs[b].w) + 0.5; return E[a].some((p) => away({ x: p[0], z: p[1] }, runs[b]) < R) || E[b].some((p) => away({ x: p[0], z: p[1] }, runs[a]) < R); };
      const nb = runs.map(() => []); for (let a = 0; a < runs.length; a++) for (let b = a + 1; b < runs.length; b++) if (runs[a].sys === runs[b].sys && touch(a, b)) { nb[a].push(b); nb[b].push(a); }
      const lev = runs.map((q) => (q.tag && q.tag.bod ? q.y0 : null)), hh = runs.map((q) => (q.tag ? q.h : null)); for (let n = 0; n < 40; n++) { let ch = false; runs.forEach((q, i) => { if (lev[i] == null) { const j = nb[i].filter((k) => lev[k] != null).sort((a, b) => runs[b].w - runs[a].w)[0]; if (j != null) { lev[i] = lev[j]; ch = true; } } if (hh[i] == null) { const j = nb[i].filter((k) => hh[k] != null).sort((a, b) => Math.abs(runs[a].w - q.w) - Math.abs(runs[b].w - q.w))[0]; if (j != null) { hh[i] = Math.min(hh[j], Math.max(0.1, Math.round(q.w * 20) / 20)); ch = true; } } }); if (!ch) break; }
      runs.forEach((q, i) => { if (hh[i] != null) q.h = hh[i]; if (lev[i] != null) { q.y0 = Math.max(H.ceiling + 0.06, Math.min(lev[i], H.slabAbove - 0.05 - q.h)); q.lev = true; } else q.y0 = Math.max(H.ceiling + 0.06, Math.min(q.y0, H.slabAbove - 0.05 - q.h)); q.y1 = q.y0 + q.h; q.y = (q.y0 + q.y1) / 2; });
    }
    // different systems that cross at the same level (no BOD in the tags): the later one passes above
    ['duct_return', 'duct_fresh', 'duct_exhaust'].forEach((role) => {
      const sys = L2G.ROLES[role].sys, mine = runs.filter((q) => q.sys === sys && !q.lev); if (!mine.length) return; let top = 0;
      const hit = (a, b) => { const d1x = a.x1 - a.x0, d1z = a.z1 - a.z0, d2x = b.x1 - b.x0, d2z = b.z1 - b.z0, c = d1x * d2z - d1z * d2x; if (Math.abs(c) < 1e-6) return false; const gx = b.x0 - a.x0, gz = b.z0 - a.z0, s = (gx * d2z - gz * d2x) / c, v = (gx * d1z - gz * d1x) / c; return s > 0 && s < 1 && v > 0 && v < 1; };
      runs.forEach((b) => { if (b.sys !== sys && (b.up || b.sys === 'supply') && mine.some((a) => hit(a, b))) top = Math.max(top, b.y1); }); const up = top ? Math.min(top + 0.08, Math.max(H.ductBottom, H.slabAbove - 0.05 - Math.max(...mine.map((a) => a.h)))) - H.ductBottom : 0;
      mine.forEach((a) => { a.y0 += up; a.y1 += up; a.y += up; a.up = true; });
    });
    stats.bod = runs.filter((r) => r.lev).length;
    orient(runs);
    const branchPaths0 = []; const eq = equipmentList();
    const ahuSize = (o) => { const W = o.sized ? Math.max(0.6, Math.min(o.w, o.d)) : 1.4; return { W, Hc: Math.max(0.6, Math.min(1.8, 0.85 * W, (H.slabAbove - 1.05) / 1.13)) }; };   // the unit and the duct above it must fit under the slab
    plant = plantRooms(); ductwork(runs);
    const pipes = pipework();
    Object.values(dMesh).forEach((mb) => add(gDuct, mb));
    add(gDuct, flanges); const flexMesh = Mesh('Flexible ducts to the diffusers', mats.flex), branchPaths = [];
    // one label per tag, on its nearest duct
    const tagUsed = new Set();
    runs.forEach((r) => { if (!r.tag || tagUsed.has(r.tag.t + r.tag.x)) return; tagUsed.add(r.tag.t + r.tag.x); labels.push({ text: r.tag.t, title: `${r.tag.t}\nSMACNA 500 Pa: ${r.cls.t} mm sheet · joints: ${r.cls.joint} every 1.2 m · reinforcement: ${r.cls.reinf}`, pos: [(r.x0 + r.x1) / 2, r.y + r.h / 2 + 0.05, (r.z0 + r.z1) / 2], kind: 'duct' }); });

    // blocks: diffusers, lights, equipment, sprinklers
    const bb = (r, def, max) => { let w = (r.x1 - r.x0) * u, d = (r.y1 - r.y0) * u; if (!(w > 0.05) || w > max) w = def; if (!(d > 0.05) || d > max) d = def; return [w, d]; };
    const mDS = Mesh('Supply diffusers', mats.diffS), mDR = Mesh('Return grilles', mats.diffR), mLt = Mesh('Light fittings', mats.light), mEq = Mesh('HVAC equipment', mats.equip), mSp = Mesh('Sprinklers', mats.sprink);
    const mPl = Mesh('Plenum boxes', mats.plenum), diffs = [], owned = new Set();
    [['diffuser_supply', mDS, 'S'], ['diffuser_return', mDR, 'R']].forEach(([ro, mb, k]) => (insBy[ro] || []).forEach((r) => { if (!r.kind && (!(r.lw > 0) || Math.max(r.lw, r.lh) * u < 0.28 || Math.min(r.lw, r.lh) * u < 0.14 || Math.max(r.lw, r.lh) > 1.6 * Math.min(r.lw, r.lh))) return; for (let q = r.s0; q < r.s1; q++) owned.add(q); const d = place(r, 0.6, 3.5); if (outside(d.x, d.z)) return; terminal(mb, Object.assign(d, { k, kind: k === 'R' ? (d.w / d.d > 3.5 || d.d / d.w > 3.5 ? 'linear' : 'return') : r.kind === 'swirl' ? 'swirl' : r.kind === 'linear' || d.w / d.d > 3.5 || d.d / d.w > 3.5 ? 'linear' : /ROUND|CIRC/i.test(r.n) ? 'round' : 'square' })); diffs.push(d); }));
    lineTerminals(); flexDrawn(); connectTerminals(); add(gDuct, flexMesh);
    stats.diffusers = diffs.length;
    const LEG = L2G.lampLegend(flat), codes = Object.keys(LEG).filter((k) => k !== 'strip').sort((a, b) => b.length - a.length), hitCode = new Set(), codeOf = (...N) => { for (const n of N) { const t = String(n || '').split('$0$').pop().toUpperCase().trim(); const k = codes.find((c) => new RegExp('(^|[^A-Z0-9])' + c + '$').test(t)); if (k) { hitCode.add(k); return k; } } return null; }, bill = {}, book = (k, d, n, m) => { const b = bill[k] || (bill[k] = { n: 0, w: d ? d.w : 0, lm: d ? d.lm : 0, W: 0, m: 0, sure: !!(d && d.sure), perM: !!(d && d.perM), text: d ? d.text : 'type not in the legend' }); b.n += n; b.m += m || 0; b.W += d ? d.w * (d.perM ? m || 0 : n) : 0; };
    const lamps = [], mFr = Mesh('Light fitting bodies', mats.fitting), gLt = new THREE.Group(); gLt.name = 'Exit signs and special lights'; gCeil.add(gLt); stats.lightKinds = {};
    (insBy.light || []).filter((r) => !outside(X(r.x), Z(r.y))).forEach((r) => lightFitting(place(r, /60|PANEL|RECESS|TROFFER/i.test(r.n) ? 0.6 : /EXIT/i.test(r.n) ? 0.35 : 0.15, 3), /EXIT/i.test(flat.layers[r.L].split('$0$').pop()) ? 'EXIT' : codeOf(flat.layers[r.L], r.n)));
    byRole.light_linear = (byRole.light_linear || []).filter((s) => !outside((s.ax + s.bx) / 2, (s.az + s.bz) / 2));
    // linear lights: a strip is one line; a profile or a suspended lamp is a narrow rectangle (two long lines)
    { const by = new Map(), lin = []; (byRole.light_linear || []).forEach((q) => { const a = by.get(q.L); a ? a.push(q) : by.set(q.L, [q]); });
      by.forEach((S, L) => { const nm = flat.layers[L]; if (/STRIP|COVE/i.test(nm)) { S.filter((q) => q.len > 0.3).forEach((q) => { const d = LEG.strip; mLt.box(q.ax, q.az, q.bx, q.bz, 0.04, H.ceiling - 0.04, H.ceiling - 0.012); lamps.push({ x: (q.ax + q.bx) / 2, z: (q.az + q.bz) / 2, c: q.ux, s: q.uz, long: q.len, kd: 'strip', y: H.ceiling - 0.05, lm: (d ? d.lm : 1000) * q.len * 0.45, n: 1 }); book('LED strip', d, 1, q.len); }); return; }
        const P = pairs(S, 0.04, 0.35, 0.9, { minOv: 0.8 }), done = []; if (!P.length) { S.filter((q) => q.len > 0.6).forEach((q) => lin.push({ x0: q.ax, z0: q.az, x1: q.bx, z1: q.bz, w: 0.06, L })); return; } P.forEach((p) => { const x = (p.x0 + p.x1) / 2, z = (p.z0 + p.z1) / 2; if (done.some((k) => Math.hypot(k[0] - x, k[1] - z) < 0.12)) return; done.push([x, z]); lin.push({ x0: p.x0, z0: p.z0, x1: p.x1, z1: p.z1, w: Math.min(0.12, p.w), L }); }); });
      lin.forEach((p) => (p.code = codeOf(flat.layers[p.L]))); const free = codes.filter((k) => !hitCode.has(k) && LEG[k].lin);
      lin.forEach((p) => { const k = p.code || (free.length === 1 ? free[0] : null), d = k && LEG[k], l = Math.hypot(p.x1 - p.x0, p.z1 - p.z0), sus = d && /^SUSPENDED/i.test(d.text), y = H.ceiling - (sus ? 0.25 : 0.012); (sus ? mFr : mLt).box(p.x0, p.z0, p.x1, p.z1, Math.max(0.05, p.w), y - (sus ? 0.05 : 0.012), y); if (sus) { mLt.box(p.x0, p.z0, p.x1, p.z1, Math.max(0.04, p.w - 0.02), y - 0.058, y - 0.05); [[p.x0, p.z0], [p.x1, p.z1]].forEach(([x, z]) => mFr.box(x - 0.004, z, x + 0.004, z, 0.008, y, H.ceiling)); } lamps.push({ x: (p.x0 + p.x1) / 2, z: (p.z0 + p.z1) / 2, c: (p.x1 - p.x0) / l, s: (p.z1 - p.z0) / l, long: l, kd: 'batten', y: y - 0.05, lm: d ? (d.perM ? d.lm * l : d.lm) : 2200 * l, n: 1 }); book(k || 'linear light', d, 1, l); });
      stats.lights = Object.values(stats.lightKinds).reduce((a, n) => a + n, 0) + lin.length; }
    light = lightField(); finishShell();
    const gEq = new THREE.Group(); gEq.name = 'Equipment (real parts)'; gDuct.add(gEq); const eqTracks = [], eqParts = []; const trays = cableTrays(); placeEquipment(); placeDevices(); placeFurniture();
    stats.equipment = eq.length; stats.parts = eqParts.length;
    (insBy.sprinkler || []).forEach((r) => { const x = X(r.x), z = Z(r.y); mSp.box(x - 0.025, z, x + 0.025, z, 0.05, H.ceiling - 0.06, H.ceiling + 0.15); });
    add(gCeil, mDS); add(gCeil, mDR); add(gCeil, mPl); add(gCeil, mFr); add(gCeil, mLt); add(gDuct, mEq); add(gCeil, mSp);
    // lighting circuits: the drawn circuit lines become cables lying just above the ceiling, linking the fittings
    const cab = [];
    [['cable', M({ color: 0xf0a020, roughness: 0.6 }), 'Lighting cables'], ['cable_emergency', M({ color: 0xd63a3a, roughness: 0.6 }), 'Emergency lighting cables']].forEach(([ro, mt, nm], k) => {
      const segs = (byRole[ro] || []).filter((q) => q.len > 0.02); if (!segs.length) return;
      const mb = Mesh(nm, mt), y = H.ceiling + 0.04 + k * 0.03;
      segs.forEach((q) => { mb.box(q.ax, q.az, q.bx, q.bz, 0.025, y - 0.0125, y + 0.0125); cab.push({ q, y, k }); });
      add(gCeil, mb);
    });
    stats.cables = cab.length; trays.forEach((q) => cab.push({ q, y: q.y + 0.06, k: 2 }));
    // room names
    const rooms = (txtBy.room || []).filter((t) => t.t.length >= 3 && /[A-Za-z]{3}/.test(t.t) && !/\b(FFL|SSL|FCL|SFL|EMT|CONDUIT|CABLE|\d+ ?NOS)\b|\dNOS/i.test(t.t)).filter((t, i, A) => A.findIndex((k) => k.t.replace(/\W/g, '') === t.t.replace(/\W/g, '') && Math.hypot(k.x - t.x, k.y - t.y) * u < 3) === i).slice(0, 400);
    const lux = light ? luxMap(rooms) : null; rooms.forEach((t) => { labels.push({ text: t.t, lux: lux ? lux.ofRoom(t) : null, pos: [X(t.x), 1.2, Z(t.y)], kind: 'room' }); });

    /* ---------- animations ---------- */
    const clips = [];
    // exploded by trade: ceiling layer and duct layer lift away from the floor
    {
      const T = [0, 1.5, 4.5, 6], up = (g, d) => new THREE.VectorKeyframeTrack(g.uuid + '.position', T, [0, 0, 0, 0, d, 0, 0, d, 0, 0, 0, 0]);
      const e = cfg.explode || 1;
      clips.push(new THREE.AnimationClip('Exploded', 6, [up(gCeil, 2.6 * e), up(gDuct, 5.2 * e)]));
    }
    // airflow: particles along each duct network, from the widest duct outwards (supply/fresh) or inwards (return/exhaust)
    if (eqTracks.length) clips.push(new THREE.AnimationClip('Equipment', eqTracks.T, eqTracks));
    const tracks = [], flows = new THREE.Group(); flows.name = 'Airflow'; gDuct.add(flows);
    const Tf = 1.6, colors = { chws: 0x9fd0ff, chwr: 0xffc2a8, drain: 0xb6f5b0, water: 0xfff0a0, supply: 0x4aa3ff, return: 0x58c98b, fresh: 0x2fd3d3, exhaust: 0xe0a640 };
    const pm = {}; Object.keys(colors).forEach((k) => (pm[k] = new THREE.MeshBasicMaterial({ color: colors[k] })));
    const pg = new THREE.SphereGeometry(1, 8, 6);
    const order = runs.concat(pipes);
    const budget = cfg.maxParticles || 1600, totalLen = order.reduce((s, r) => s + r.len, 0) || 1, spacing = Math.max(0.9, totalLen / budget);
    order.forEach((r) => {
      const n = Math.max(1, Math.round(r.len / spacing)), rad = r.round ? Math.max(0.04, r.w * 0.72) : Math.max(0.035, Math.min(r.w, r.h) * 0.16);
      if (r.hidden) return;
      const ax = r.flip ? r.x1 : r.x0, az = r.flip ? r.z1 : r.z0, bx = r.flip ? r.x0 : r.x1, bz = r.flip ? r.z0 : r.z1;
      // each particle moves one spacing per loop, so the stream repeats seamlessly
      for (let k = 0; k < n; k++) {
        const m = new THREE.Mesh(pg, pm[r.sys]); m.scale.setScalar(rad); m.name = 'air'; flows.add(m);
        const f0 = k / n, f1 = (k + 1) / n, vals = [ax + (bx - ax) * f0, r.y, az + (bz - az) * f0, ax + (bx - ax) * f1, r.y, az + (bz - az) * f1];
        m.position.set(vals[0], vals[1], vals[2]);
        tracks.push(new THREE.VectorKeyframeTrack(m.uuid + '.position', [0, Tf], vals));
      }
    });
    // air through the elbows, reducers, branches and flexible ducts
    branchPaths.slice(0, 500).forEach(({ P, sys, rad }) => { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2])); const T = L[L.length - 1]; if (T < 0.15) return; const n = Math.max(1, Math.round(T / spacing)), at = (s) => { let i = 1; while (i < L.length - 1 && L[i] < s) i++; const f = (s - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]); return [0, 1, 2].map((c) => P[i - 1][c] + (P[i][c] - P[i - 1][c]) * f); };
      for (let k = 0; k < n; k++) { const m = new THREE.Mesh(pg, pm[sys]); m.scale.setScalar(rad); m.name = 'air'; flows.add(m); const ts = [], vs = []; for (let j = 0; j <= 6; j++) { ts.push((Tf * j) / 6); vs.push(...at((T * (k + j / 6)) / n)); } m.position.set(vs[0], vs[1], vs[2]); tracks.push(new THREE.VectorKeyframeTrack(m.uuid + '.position', ts, vs)); } });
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
      const sg = new THREE.SphereGeometry(1, 6, 4), sm = [new THREE.MeshBasicMaterial({ color: 0xffe066 }), new THREE.MeshBasicMaterial({ color: 0xff8080 }), new THREE.MeshBasicMaterial({ color: 0xffd23f })];
      const tot = cab.reduce((a, c) => a + c.q.len, 0), every = Math.max(1.2, tot / 500); let acc = 0;
      cab.forEach((c) => {
        acc += c.q.len; while (acc >= every) { acc -= every; const f0 = Math.max(0, 1 - acc / c.q.len - 0.5 * every / c.q.len), f1 = Math.min(1, f0 + Math.min(1, every / c.q.len));
          const m = new THREE.Mesh(sg, sm[c.k]); m.scale.setScalar(c.k === 2 ? 0.045 : 0.03); m.name = 'electricity'; flows.add(m);
          const v = [c.q.ax + (c.q.bx - c.q.ax) * f0, c.y, c.q.az + (c.q.bz - c.q.az) * f0, c.q.ax + (c.q.bx - c.q.ax) * f1, c.y, c.q.az + (c.q.bz - c.q.az) * f1];
          m.position.set(v[0], v[1], v[2]); tracks.push(new THREE.VectorKeyframeTrack(m.uuid + '.position', [0, Tf], v)); }
      });
    }
    if (tracks.length) clips.push(new THREE.AnimationClip('FlueGas', Tf, tracks));

    const legend = [];
    if (stats.pipeOpen) warn.push(stats.pipeOpen + ' pipe ends stop in the drawing itself (no unit, riser or other pipe within 1 m); they are closed with a cap.');
    if (stats.pipes && stats.unitsDry) warn.push(stats.unitsDry + ' fan-coil units have no pipe drawn up to them in this drawing.');
    if (stats.pipes) { const has = (s) => pipes.some((q) => q.sys === s); if (has('chws')) legend.push(['#2f8fff', 'Blue pipes — chilled water supply (cold, to the fan coils)']); if (has('chwr')) legend.push(['#ff7d5c', 'Orange pipes — chilled water return (warmer, back to the chiller)']); if (has('drain')) legend.push(['#5fd35f', 'Green pipes — condensate drain from the fan coils']); if (has('water')) legend.push(['#d8c65a', 'Yellow pipes — other or existing water pipes']); }
    const LG = { supply: ['#4aa3ff', 'Blue balls in ducts — supply air (cooled air going to the rooms)'], return: ['#58c98b', 'Green balls in ducts — return air (room air going back to the fan coil)'], fresh: ['#2fd3d3', 'Cyan balls — fresh outdoor air'], exhaust: ['#e0a640', 'Brown balls — exhaust air (toilets, pantry) going out'] };
    Object.keys(LG).forEach((k) => { if (runs.some((r) => r.sys === k)) legend.push(LG[k]); });
    if (diffs.some((d) => d.k === 'S')) legend.push(['#9fd0ff', 'Light-blue puffs below the ceiling — air blown into the room by supply diffusers']);
    if (diffs.some((d) => d.k === 'R')) legend.push(['#9ee6b8', 'Light-green puffs rising — room air drawn into return grilles']);
    if (stats.flex) legend.push(['#8e979f', 'Grey ribbed hoses — flexible ducts between duct and diffuser']);
    if (cab.some((c) => !c.k)) legend.push(['#f0a020', 'Orange lines above the ceiling — lighting cables; yellow sparks = current']);
    if (stats.trays) legend.push(['#ffd23f', 'Metal ladders under the slab — cable trays; yellow sparks = power going to the boards']); if (gPow.children.length) legend.push(['#e8e8e4', 'Cabinets on floor and walls — electrical boards, transformer, UPS']);
    if (cab.some((c) => c.k === 1)) legend.push(['#d63a3a', 'Red lines — emergency lighting cables']);
    if (stats.lights) legend.push(['#fff3d6', 'Glowing panels and spots — light fittings']);
    const box = new THREE.Box3().setFromObject(root);
    const elec = (cfg.scanOnly && !tags.length) || stats.trays || stats.devices || gPow.children.length || stats.lights; if (!stats.ducts && !stats.pipes && !(elec && !tags.length)) warn.push(tags.length ? 'No ducts were found, but the drawing has ' + tags.length + ' duct sizes in its texts. In step 4, point at the layers until the ducts light up in pink, set that layer to “Supply air duct”, and build again.' : 'No ducts were found. If this is an HVAC drawing, set its duct layer in step 4 and build again.');
    if (!stats.walls && !stats.glazing && !stats.columns && !stats.solid) warn.push('No walls were found. Add the architecture drawing of the same floor, or set the wall layer in step 4.');
    if (stats.unknownUnits) warn.push(stats.unknownUnits + ' equipment blocks have names I do not know; they are shown as plain boxes.');
    if (stats.flex) warn.push(stats.flex + ' short flexible ducts were added to join diffusers to the nearest duct (not drawn in the file).');
    return { lux, eqParts, root, clips, labels, stats, warn, runs, legend, groups: { shell: gShell, ceiling: gCeil, ducts: gDuct, flows, ceil: ceilPart, equipment: gEq, boards: gPow, devices: gDev }, box, crop, heights: H };

    /* ---------- helpers of build (hoisted) ---------- */
    /* doors: a swing arc on a door, wall or glazing layer gives the hinge, the width and the side it opens to */
    function findDoors() {
      const out = [], S = (byRole.door || []).concat(byRole.wall || [], byRole.glazing || []), add1 = (c) => {
        let turn = 0, len = 0; for (let i = 0; i < c.length; i++) { len += c[i].len; if (i) { const p = c[i - 1], q = c[i]; turn += Math.atan2(p.ux * q.uz - p.uz * q.ux, p.ux * q.ux + p.uz * q.uz); } }
        const n = c.length, ang = (Math.abs(turn) * n) / (n - 1), R = len / ang; if (!(R > 0.5 && R < 1.4) || ang < 1 || ang > 1.85) return;
        const a = [c[0].ax, c[0].az], m = [c[n >> 1].ax, c[n >> 1].az], b = [c[n - 1].bx, c[n - 1].bz], D = 2 * (a[0] * (m[1] - b[1]) + m[0] * (b[1] - a[1]) + b[0] * (a[1] - m[1])); if (Math.abs(D) < 1e-6) return;
        const s = (p) => p[0] * p[0] + p[1] * p[1], h = [(s(a) * (m[1] - b[1]) + s(m) * (b[1] - a[1]) + s(b) * (a[1] - m[1])) / D, (s(a) * (b[0] - m[0]) + s(m) * (a[0] - b[0]) + s(b) * (m[0] - a[0])) / D];
        // the closed leaf lies in the line of a wall or a glass partition; the other end of the arc is the open leaf
        const fit = (e) => { const ux = (e[0] - h[0]) / R, uz = (e[1] - h[1]) / R; let best = null; [[wallLines, 0], [glassLines, 1]].forEach(([Q, g]) => Q.forEach((p) => { if (p.line) return; const l = Math.hypot(p.x1 - p.x0, p.z1 - p.z0) || 1, vx = (p.x1 - p.x0) / l, vz = (p.z1 - p.z0) / l; if (Math.abs(ux * vz - uz * vx) > 0.12) return; const off = (p.x0 - h[0]) * -uz + (p.z0 - h[1]) * ux; if (Math.abs(off) > p.w / 2 + 0.16) return; const s0 = (p.x0 - h[0]) * ux + (p.z0 - h[1]) * uz, s1 = (p.x1 - h[0]) * ux + (p.z1 - h[1]) * uz, lo = Math.min(s0, s1), hi = Math.max(s0, s1), gap = Math.max(lo - R, -hi, 0); if (gap > 0.7) return; const v = gap + Math.abs(off) + (g ? 0.05 : 0); if (!best || v < best.v) best = { v, off, w: p.w, glass: !!g, thick: p.thick }; })); return best; };
        const fa = fit(a), fb = fit(b); if (!fa && !fb) return; const useA = !fb || (fa && fa.v <= fb.v), e = useA ? a : b, o = useA ? b : a, f = useA ? fa : fb, ux = (e[0] - h[0]) / R, uz = (e[1] - h[1]) / R, nx = -uz, nz = ux;
        if (out.some((d) => Math.hypot(d.hx - h[0], d.hz - h[1]) < 0.35 && d.ux * ux + d.uz * uz > 0.5) || !inC(h[0] / u + cx, cy - h[1] / u)) return;
        out.push({ hx: h[0], hz: h[1], R, ux, uz, nx, nz, off: f.off, w: f.glass ? 0.06 : Math.max(0.08, Math.min(0.45, f.w)), glass: f.glass, thick: f.thick, side: Math.sign((o[0] - h[0]) * nx + (o[1] - h[1]) * nz) || 1 }); };
      let c = []; S.forEach((s) => { const p = c[c.length - 1]; if (p && s.i === p.i + 1 && s.L === p.L && Math.hypot(s.ax - p.bx, s.az - p.bz) < 2e-3) { const t = Math.atan2(p.ux * s.uz - p.uz * s.ux, p.ux * s.ux + p.uz * s.uz); if (Math.abs(t) > 0.015 && Math.abs(t) < 0.5 && s.len < 0.45 && (c.length < 2 || Math.sign(t) === c.t)) { c.t = Math.sign(t); c.push(s); return; } } if (c.length >= 4) add1(c); c = s.len < 0.45 ? [s] : []; }); if (c.length >= 4) add1(c);
      return out;
    }
    // the wall or glass is opened where the door stands, and closed again above it
    function openWall(d) {
      const X0 = d.hx + d.nx * d.off, Z0 = d.hz + d.nz * d.off; d.x = X0; d.z = Z0;
      [wallLines, glassLines].forEach((Q) => { for (let i = Q.length - 1; i >= 0; i--) { const p = Q[i]; if (p.line) continue; const l = Math.hypot(p.x1 - p.x0, p.z1 - p.z0) || 1, vx = (p.x1 - p.x0) / l, vz = (p.z1 - p.z0) / l, dot = vx * d.ux + vz * d.uz; if (Math.abs(dot) < 0.99 || Math.abs((X0 - p.x0) * -vz + (Z0 - p.z0) * vx) > p.w / 2 + 0.06) continue; const a = (X0 - p.x0) * vx + (Z0 - p.z0) * vz, b = a + d.R * Math.sign(dot), lo = Math.min(a, b), hi = Math.max(a, b); if (hi < 0.02 || lo > l - 0.02) continue; const part = (s, e) => Object.assign({}, p, { x0: p.x0 + vx * s, z0: p.z0 + vz * s, x1: p.x0 + vx * e, z1: p.z0 + vz * e }), N = []; if (lo > 0.03) N.push(part(0, lo)); if (hi < l - 0.03) N.push(part(hi, l)); Q.splice(i, 1, ...N); } });
      lintels.push({ x0: X0, z0: Z0, x1: X0 + d.ux * d.R, z1: Z0 + d.uz * d.R, w: d.w, glass: d.glass, thick: d.thick });
    }
    function liftDoors() {
      stats.lifts = 0; flat.ins.forEach((r) => { if (!/DOOR/i.test(r.n) || !/LIFT|ELEV/i.test(flat.layers[r.L]) || !inC(r.x, r.y)) return; const o = place(r, 1.1, 4), wl = wallAt(o.x, o.z, 1.5); if (!wl || (doors.lift || (doors.lift = [])).some((q) => Math.hypot(q.x - wl.x, q.z - wl.z) < 1)) return; doors.lift.push({ x: wl.x, z: wl.z, nx: wl.nx, nz: wl.nz, w: 1.1 }); stats.lifts++; });
    }
    function buildDoors() {
      if (!doors.length && !doors.lift) return; const mL = Mesh('Door leaves', mats.door), mF = Mesh('Door frames', mats.frame), mG = Mesh('Glass door leaves', mats.doorGlass), mH = Mesh('Door handles', mats.steelF), mE = Mesh('Lift doors', mats.lift), h = H.door;
      doors.forEach((d) => { const at = (s, v) => [d.x + d.ux * s + d.nx * v, d.z + d.uz * s + d.nz * v], bar = (mb, s0, s1, v, w, y0, y1) => { const A = at(s0, v), B = at(s1, v); mb.box(A[0], A[1], B[0], B[1], w, y0, y1); }, j = 0.045, D = d.w + 0.03; bar(mF, 0, j, 0, D, 0, h); bar(mF, d.R - j, d.R, 0, D, 0, h); bar(mF, 0, d.R, 0, D, h, h + 0.05);
        // leaf standing open at 75°, towards the side drawn
        const t = 1.31, cx2 = Math.cos(t), sx = Math.sin(t) * d.side, lx = d.ux * cx2 + d.nx * sx, lz = d.uz * cx2 + d.nz * sx, px = -lz, pz = lx, o = at(j, d.side * (d.w / 2)), L = d.R - 2 * j, lf = (mb, s0, s1, v, w, y0, y1) => mb.box(o[0] + lx * s0 + px * v, o[1] + lz * s0 + pz * v, o[0] + lx * s1 + px * v, o[1] + lz * s1 + pz * v, w, y0, y1);
        if (d.glass) { lf(mG, 0, L, 0, 0.014, 0.1, h - 0.07); lf(mF, 0, L, 0, 0.04, 0.01, 0.1); lf(mF, 0, L, 0, 0.04, h - 0.07, h - 0.01); [-1, 1].forEach((g) => lf(mH, L - 0.1, L - 0.075, g * 0.045, 0.025, 0.75, 1.35)); }
        else { lf(mL, 0, L, 0, 0.044, 0.008, h - 0.006); [-1, 1].forEach((g) => { lf(mH, L - 0.085, L - 0.045, g * 0.026, 0.008, 0.92, 1.12); lf(mH, L - 0.18, L - 0.05, g * 0.06, 0.02, 1.02, 1.04); }); } });
      (doors.lift || []).forEach((d) => { const tx = -d.nz, tz = d.nx, b = (mb, s0, s1, v, w, y0, y1) => mb.box(d.x + tx * s0 + d.nx * v, d.z + tz * s0 + d.nz * v, d.x + tx * s1 + d.nx * v, d.z + tz * s1 + d.nz * v, w, y0, y1), k = d.w / 2; b(mE, -k, -0.004, 0.02, 0.03, 0.01, h); b(mE, 0.004, k, 0.02, 0.03, 0.01, h); b(mF, -k - 0.09, -k, 0.03, 0.06, 0, h + 0.09); b(mF, k, k + 0.09, 0.03, 0.06, 0, h + 0.09); b(mF, -k - 0.09, k + 0.09, 0.03, 0.06, h, h + 0.09); });
      [mF, mL, mG, mH, mE].forEach((m) => add(gShell, m));
    }
    /* plant rooms (AHU, chiller, boiler, transformer, boards): no suspended ceiling there, walls up to the slab */
    function plantRooms() {
      const U = eq.filter((o) => /^(ahu|chiller|boiler|genset|transformer|mv_board)$/.test(o.k || '')); if (!U.length) return null;
      let xa = 1e9, xb = -1e9, za = 1e9, zb = -1e9; hull.forEach((p) => { xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); za = Math.min(za, p[1]); zb = Math.max(zb, p[1]); });
      const c = 0.1, nx = Math.ceil((xb - xa) / c) + 1, nz = Math.ceil((zb - za) / c) + 1, B = new Uint8Array(nx * nz), R = new Uint8Array(nx * nz), ix = (x) => Math.floor((x - xa) / c), iz = (z) => Math.floor((z - za) / c);
      const put = (p, w) => { const l = Math.hypot(p.x1 - p.x0, p.z1 - p.z0), n = Math.ceil(l / 0.05), m = Math.ceil(w / 0.1), ux = (p.x1 - p.x0) / (l || 1), uz = (p.z1 - p.z0) / (l || 1); for (let i = 0; i <= n; i++) for (let k = -m; k <= m; k++) { const v = (k / m) * (w / 2), a = ix(p.x0 + ux * l * (i / n) - uz * v), b = iz(p.z0 + uz * l * (i / n) + ux * v); if (a >= 0 && b >= 0 && a < nx && b < nz) B[b * nx + a] = 1; } };
      wallLines.concat(lintels).forEach((p) => put(p, Math.max(0.12, p.w))); glassLines.forEach((p) => put(p, 0.12)); colBox.forEach((q) => put({ x0: q[0], x1: q[1], z0: (q[2] + q[3]) / 2, z1: (q[2] + q[3]) / 2 }, q[3] - q[2]));
      // closing gaps up to 0.6 m: cells closer than 0.3 m to a wall are not entered
      const near3 = new Uint8Array(nx * nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (B[j * nx + i]) for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const p = i + a, q = j + b; if (a * a + b * b <= 9 && p >= 0 && q >= 0 && p < nx && q < nz) near3[q * nx + p] = 1; }
      const areas = []; U.forEach((o) => {
        if (R[iz(o.z) * nx + ix(o.x)]) return; let s = -1, bd = 1e9; const i0 = ix(o.x), j0 = iz(o.z); for (let a = -18; a <= 18; a++) for (let b = -18; b <= 18; b++) { const i = i0 + a, j = j0 + b; if (i < 0 || j < 0 || i >= nx || j >= nz || near3[j * nx + i]) continue; const d = a * a + b * b; if (d < bd) { bd = d; s = j * nx + i; } }
        const F = []; let ok = s >= 0; if (ok) { const st = [s], seen = new Uint8Array(nx * nz); seen[s] = 1; while (st.length) { const k = st.pop(), i = k % nx, j = (k / nx) | 0; F.push(k); if (i === 0 || j === 0 || i === nx - 1 || j === nz - 1 || F.length > 16000) { ok = false; break; } [k - 1, k + 1, k - nx, k + nx].forEach((q) => { if (!seen[q] && !near3[q]) { seen[q] = 1; st.push(q); } }); } }
        if (ok) { F.forEach((k) => { const i = k % nx, j = (k / nx) | 0; for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) { const p = i + a, q = j + b; if (p >= 0 && q >= 0 && p < nx && q < nz) R[q * nx + p] = 1; } }); areas.push(F.length * c * c); }
        else { const ca = Math.cos(o.a), sa = Math.sin(o.a), w = o.w / 2 + 0.8, d = o.d / 2 + 0.8; for (let a = -w; a <= w; a += 0.08) for (let b = -d; b <= d; b += 0.08) { const i = ix(o.x + a * ca + b * sa), j = iz(o.z - a * sa + b * ca); if (i >= 0 && j >= 0 && i < nx && j < nz) R[j * nx + i] = 1; } areas.push(0); }
      });
      const has = (x, z) => { const i = ix(x), j = iz(z); return i >= 0 && j >= 0 && i < nx && j < nz && !!R[j * nx + i]; };
      stats.plantRooms = areas.length; return { has, c, nx, nz, xa, za, R };
    }
    /* light on the floor and on the walls: every fitting is a downward lamp, E = flux/π · h²/(h² + r²)², walls give shadow. Fluxes are typical values per type, not read from the drawing */
    function lightField() {
      if (!lamps.length || cfg.lightPools === false) return null;
      let xa = 1e9, xb = -1e9, za = 1e9, zb = -1e9; hull.forEach((p) => { xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); za = Math.min(za, p[1]); zb = Math.max(zb, p[1]); });
      const c = Math.max(0.12, Math.sqrt(((xb - xa) * (zb - za)) / 180000)), nx = Math.ceil((xb - xa) / c) + 1, nz = Math.ceil((zb - za) / c) + 1, B = new Uint8Array(nx * nz), E = new Float32Array(nx * nz);
      wallLines.forEach((p) => { const l = Math.hypot(p.x1 - p.x0, p.z1 - p.z0), n = Math.ceil(l / (c * 0.5)); for (let i = 0; i <= n; i++) { const a = Math.floor((p.x0 + ((p.x1 - p.x0) * i) / (n || 1) - xa) / c), b = Math.floor((p.z0 + ((p.z1 - p.z0) * i) / (n || 1) - za) / c); if (a >= 0 && b >= 0 && a < nx && b < nz) B[b * nx + a] = 1; } });
      const free = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.floor(l / (c * 0.8)); for (let i = 1; i < n; i++) { const f = i / n, k = Math.floor((z0 + (z1 - z0) * f - za) / c) * nx + Math.floor((x0 + (x1 - x0) * f - xa) / c); if (B[k]) return false; } return true; };
      const MF = 0.8, PLANE = 0.75;   // maintenance factor; height where lux is counted (desk)
      lamps.forEach((q) => { const F = q.lm * MF, m = q.n || 1, n = Math.max(1, Math.round(q.long / 0.5)), h = Math.max(0.5, q.y - PLANE), R = Math.max(2.2, h * 3);
        for (let s = 0; s < n; s++) { const t = ((s + 0.5) / n - 0.5) * q.long, x = q.x + q.c * t, z = q.z + q.s * t, i0 = Math.max(0, Math.floor((x - R - xa) / c)), i1 = Math.min(nx - 1, Math.ceil((x + R - xa) / c)), j0 = Math.max(0, Math.floor((z - R - za) / c)), j1 = Math.min(nz - 1, Math.ceil((z + R - za) / c)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const px = xa + (i + 0.5) * c, pz = za + (j + 0.5) * c, r2 = (px - x) ** 2 + (pz - z) ** 2; if (r2 > R * R || !free(x, z, px, pz)) continue; E[j * nx + i] += ((F / n) * (m + 1) / (2 * Math.PI)) * h ** (m + 1) / (h * h + r2) ** ((m + 3) / 2); } } });
      // reflected light: a wide blur of the direct light
      const blur = (A, r) => { const T = new Float32Array(A.length), O = new Float32Array(A.length), w = 2 * r + 1; for (let j = 0; j < nz; j++) { let s = 0; for (let i = -r; i < nx; i++) { if (i + r < nx) s += A[j * nx + i + r]; if (i - r - 1 >= 0) s -= A[j * nx + i - r - 1]; if (i >= 0) T[j * nx + i] = s / w; } } for (let i = 0; i < nx; i++) { let s = 0; for (let j = -r; j < nz; j++) { if (j + r < nz) s += T[(j + r) * nx + i]; if (j - r - 1 >= 0) s -= T[(j - r - 1) * nx + i]; if (j >= 0) O[j * nx + i] = s / w; } } return O; };
      const r = Math.round(1.2 / c), D = blur(blur(E, r), r), S = blur(E, 1), V = new Float32Array(E.length), lit = Array.from(E).filter((v, i) => v > 20 && i % 3 === 0).sort((x, y) => x - y), ref = Math.max(300, (lit[Math.floor(lit.length * 0.93)] || 300) * 1.1); for (let i = 0; i < V.length; i++) V[i] = Math.min(1, Math.pow((0.85 * S[i] + 0.2 * D[i]) / ref, 1.05));   // 0 = dark, 1 = the brightest places of this floor
      const at = (x, z) => { const i = Math.max(0, Math.min(nx - 1, Math.floor((x - xa) / c))), j = Math.max(0, Math.min(nz - 1, Math.floor((z - za) / c))); return V[j * nx + i]; };
      const lux = new Float32Array(E.length); for (let i = 0; i < lux.length; i++) lux[i] = S[i] + 0.25 * D[i];
      return { at, V, lux, B, c, nx, nz, xa, za, xb: xa + nx * c, zb: za + nz * c };
    }
    // lux as colours on the floor, and the average of each named room (walls, glass and doors are its border)
    function luxMap(rooms) {
      const { lux, nx, nz, c, xa, za } = light, B = light.B.slice(), mark = (x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / (c * 0.4)); for (let i = 0; i <= n; i++) { const a = Math.floor((x0 + ((x1 - x0) * i) / (n || 1) - xa) / c), b = Math.floor((z0 + ((z1 - z0) * i) / (n || 1) - za) / c); if (a >= 0 && b >= 0 && a < nx && b < nz) B[b * nx + a] = 1; } };
      glassLines.forEach((p) => mark(p.x0, p.z0, p.x1, p.z1)); doors.forEach((d) => mark(d.x, d.z, d.x + d.ux * d.R, d.z + d.uz * d.R));
      { const A = B.slice(), r = Math.max(1, Math.round(0.16 / c)); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (A[j * nx + i]) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const p = i + a, q = j + b; if (p >= 0 && q >= 0 && p < nx && q < nz) B[q * nx + p] = 1; } }
      const inside = new Uint8Array(nx * nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = xa + (i + 0.5) * c, z = za + (j + 0.5) * c; inside[j * nx + i] = (plate ? plate.polys : [hull]).some((q) => inPoly(q, x, z)) ? 1 : 0; }
      const id = new Int32Array(nx * nz), out = []; rooms.forEach((t) => { const x = X(t.x), z = Z(t.y); let s = -1; for (let r = 0; r < 8 && s < 0; r++) for (let a = -r; a <= r && s < 0; a++) for (let b = -r; b <= r; b++) { const i = Math.floor((x - xa) / c) + a, j = Math.floor((z - za) / c) + b, k = j * nx + i; if (i >= 0 && j >= 0 && i < nx && j < nz && !B[k] && inside[k]) { s = k; break; } } if (s < 0) return; if (id[s]) { out[id[s] - 1].names.push(t.t); return; }
        const o = { names: [t.t], x, z, n: 0, sum: 0, min: 1e9, max: 0 }, st = [s]; out.push(o); id[s] = out.length; while (st.length) { const k = st.pop(), v = lux[k]; o.n++; o.sum += v; if (v < o.min) o.min = v; if (v > o.max) o.max = v; const i = k % nx; [i > 0 ? k - 1 : -1, i < nx - 1 ? k + 1 : -1, k - nx, k + nx].forEach((q) => { if (q >= 0 && q < id.length && !id[q] && !B[q] && inside[q]) { id[q] = out.length; st.push(q); } }); } });
      out.forEach((o) => { o.avg = o.sum / o.n; o.area = o.n * c * c; });
      const around = (x, z) => { let n = 0, q = 0, R = 1.8; for (let j = Math.floor((z - R - za) / c); j <= (z + R - za) / c; j++) for (let i = Math.floor((x - R - xa) / c); i <= (x + R - xa) / c; i++) if (i >= 0 && j >= 0 && i < nx && j < nz && inside[j * nx + i] && !light.B[j * nx + i]) { n++; q += lux[j * nx + i]; } return n ? q / n : 0; };
      const ofRoom = (t) => { const o = out.find((k) => k.names[0] === t.t && Math.abs(k.x - X(t.x)) < 0.01 && Math.abs(k.z - Z(t.y)) < 0.01), v = o && o.names.every((k) => k === o.names[0]) ? o.avg : around(X(t.x), Z(t.y)); return v < 25 ? null : Math.round(v / 10) * 10; };
      if (typeof document !== 'undefined') { const cv = document.createElement('canvas'); cv.width = nx; cv.height = nz; const g = cv.getContext('2d'), I = g.createImageData(nx, nz); for (let i = 0; i < lux.length; i++) { const q = L2G.luxColor(lux[i]); I.data.set([q[0], q[1], q[2], inside[i] ? 255 : 0], i * 4); } g.putImageData(I, 0, 0); const big = document.createElement('canvas'), k = Math.min(3, 2048 / Math.max(nx, nz)); big.width = Math.round(nx * k); big.height = Math.round(nz * k); const h = big.getContext('2d'); h.imageSmoothingQuality = 'high'; h.drawImage(cv, 0, 0, big.width, big.height); const tex = new THREE.CanvasTexture(big); tex.encoding = THREE.sRGBEncoding; const ge = new THREE.PlaneGeometry(nx * c, nz * c); ge.rotateX(-Math.PI / 2); ge.translate(xa + (nx * c) / 2, 0.03, za + (nz * c) / 2); const m = new THREE.Mesh(ge, new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false })); m.name = 'Light level (lux)'; m.visible = false; gShell.add(m); stats.luxMesh = m; }
      let W = 0; Object.values(bill).forEach((b) => (W += b.W)); let ar = 0; for (let i = 0; i < inside.length; i++) ar += inside[i]; ar *= c * c;
      return { ofRoom, rooms: out.filter((o) => o.area > 1.5), bill, watt: W, area: ar, legend: codes.length > 0 };
    }
    // the floor finish with the light on it, or the scanned plan with the light on it
    function floorFinish() {
      const g = new THREE.ShapeGeometry(shape), p = g.attributes.position, uv = g.attributes.uv; let m, B = cfg.floorPic && cfg.floorPic.box;
      const doc = typeof document !== 'undefined', lay = (w, h, base) => { const cv = document.createElement('canvas'); cv.width = light.nx; cv.height = light.nz; const x = cv.getContext('2d'), I = x.createImageData(light.nx, light.nz); for (let i = 0; i < light.V.length; i++) { const v = light.V[i], k = (base ? 0.6 : 0.55) + (base ? 0.4 : 0.45) * v; I.data[i * 4] = 255 * Math.min(1, k * 1.02); I.data[i * 4 + 1] = 255 * Math.min(1, k * 0.985); I.data[i * 4 + 2] = 255 * Math.min(1, k * (0.86 + 0.06 * (1 - v))); I.data[i * 4 + 3] = 255; } x.putImageData(I, 0, 0); return cv; };
      if (B) { if (light && doc && cfg.floorPic.tex.image) { const im = cfg.floorPic.tex.image, k = im.width / (B[2] - B[0]), ky = im.height / (B[3] - B[1]), x = im.getContext('2d'); x.globalCompositeOperation = 'multiply'; x.imageSmoothingQuality = 'high'; x.drawImage(lay(0, 0, true), (light.xa + cx * u - B[0]) * k, (B[3] - (cy * u - light.za)) * ky, (light.xb - light.xa) * k, (light.zb - light.za) * ky); x.globalCompositeOperation = 'source-over'; cfg.floorPic.tex.needsUpdate = true; } for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + cx * u - B[0]) / (B[2] - B[0]), (p.getY(i) + cy * u - B[1]) / (B[3] - B[1])); m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: cfg.floorPic.tex, roughness: 0.75, metalness: 0 })); m.name = 'Plan printed on the floor'; }
      else { const mt = mats.floor.clone(); if (light && doc) { const s = lay(), cv = document.createElement('canvas'), k = Math.min(3, 2048 / Math.max(s.width, s.height)); cv.width = Math.round(s.width * k); cv.height = Math.round(s.height * k); const x = cv.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, cv.width, cv.height); const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 8; tex.userData = { mimeType: 'image/jpeg' }; mt.map = tex; mt.color.set(mats.floor.userData.lit); for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - light.xa) / (light.xb - light.xa), 1 - (-p.getY(i) - light.za) / (light.zb - light.za)); } m = new THREE.Mesh(g, mt); m.name = 'Floor finish'; }
      g.rotateX(-Math.PI / 2); gShell.add(m);
    }
    // everything that waits for the doors, the plant rooms and the light
    function finishShell() {
      const sh = light ? (x, y, z, nx, nz) => { const v = light.at(x + nx * 0.3, z + nz * 0.3); return Math.min(1, 0.74 + 0.26 * v * (y > H.ceiling + 0.01 ? 0.5 : 1)); } : null; [mats.wall, mats.core, mats.column].forEach((m) => (m.vertexColors = !!sh));
      const mS = Mesh('Solid walls and columns', mats.core); [mWall, mCore, mCol, mS].forEach((m) => (m.shade = sh)); const step = sh ? 0.9 : 1e9;
      const long = (mb, p, y0, y1) => { const l = Math.hypot(p.x1 - p.x0, p.z1 - p.z0), n = Math.max(1, Math.ceil(l / step)); for (let i = 0; i < n; i++) mb.box(p.x0 + ((p.x1 - p.x0) * i) / n, p.z0 + ((p.z1 - p.z0) * i) / n, p.x0 + ((p.x1 - p.x0) * (i + 1)) / n, p.z0 + ((p.z1 - p.z0) * (i + 1)) / n, p.w, y0, y1); };
      const tall = (p) => { if (!plant) return false; const l = Math.hypot(p.x1 - p.x0, p.z1 - p.z0) || 1, nx = -(p.z1 - p.z0) / l, nz = (p.x1 - p.x0) / l, e = p.w / 2 + 0.15; for (const f of [0.15, 0.5, 0.85]) { const x = p.x0 + (p.x1 - p.x0) * f, z = p.z0 + (p.z1 - p.z0) * f; if (plant.has(x + nx * e, z + nz * e) || plant.has(x - nx * e, z - nz * e)) return true; } return false; };
      const top = (p) => Math.min(tall(p) ? Math.max(cut, H.ceiling) : cut, p.thick || tall(p) ? H.slabAbove : H.ceiling);
      wallLines.forEach((p) => { if (!p.line) long(p.thick ? mCore : mWall, p, 0, top(p)); });
      lintels.forEach((p) => { const y1 = top(p); if (y1 > H.door + 0.08) p.glass ? mGlass.box(p.x0, p.z0, p.x1, p.z1, 0.03, H.door + 0.05, y1) : long(p.thick ? mCore : mWall, p, H.door + 0.05, y1); });
      glassLines.forEach((p) => { const y1 = Math.min(cut, H.ceiling); mGlass.box(p.x0, p.z0, p.x1, p.z1, p.w, 0, y1); mRail.box(p.x0, p.z0, p.x1, p.z1, p.w + 0.02, 0, 0.06); mRail.box(p.x0, p.z0, p.x1, p.z1, p.w + 0.02, y1 - 0.04, y1); });
      colBox.forEach((c) => mCol.box(c[0] - 0.004, (c[2] + c[3]) / 2, c[1] + 0.004, (c[2] + c[3]) / 2, c[3] - c[2] + 0.008, 0, Math.min(cut, H.slabAbove) + 0.006));
      solids.forEach((q) => mS.prism(q.p, q.h, 0, Math.min(cut, H.slabAbove)));
      floorFinish(); [mWall, mCore, mS, mGlass, mRail, mCol].forEach((m) => add(gShell, m)); buildDoors();
      // ceiling: one sheet with the plant rooms cut out
      const holes = []; if (plant) { const { R, nx, nz, c, xa, za } = plant, G = (i, j) => i >= 0 && j >= 0 && i < nx && j < nz && R[j * nx + i] && (!plate || [[-0.3, 0], [0.3, 0], [0, -0.3], [0, 0.3]].every(([a, b]) => plate.has(xa + (i + 0.5) * c + a, za + (j + 0.5) * c + b))), nxt = new Map(), P = (i, j) => j * (nx + 1) + i, put = (a, b) => { const l = nxt.get(a); if (l) l.push(b); else nxt.set(a, [b]); }; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { if (!G(i, j)) continue; if (!G(i, j - 1)) put(P(i, j), P(i + 1, j)); if (!G(i + 1, j)) put(P(i + 1, j), P(i + 1, j + 1)); if (!G(i, j + 1)) put(P(i + 1, j + 1), P(i, j + 1)); if (!G(i - 1, j)) put(P(i, j + 1), P(i, j)); }
        while (nxt.size) { const s = nxt.keys().next().value, Q = []; let k = s; do { Q.push([xa + (k % (nx + 1)) * c, za + Math.floor(k / (nx + 1)) * c]); const l = nxt.get(k); if (!l) break; const q = l.pop(); if (!l.length) nxt.delete(k); k = q; } while (k !== s); const A = Q.filter((p, i) => { const a = Q[(i + Q.length - 1) % Q.length], b = Q[(i + 1) % Q.length]; return Math.abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) > 1e-9; }); let ar = 0; A.forEach((p, i) => { const q = A[(i + 1) % A.length]; ar += p[0] * q[1] - q[0] * p[1]; }); if (ar / 2 > 1) holes.push(A); } }
      const cs = shape.map((s) => { const q = s.clone(), Pp = s.getPoints().map((p) => [p.x, -p.y]); holes.forEach((h) => { if (inPoly(Pp, h[0][0], h[0][1])) q.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(p[0], -p[1])))); }); return q; });
      const cg = new THREE.ShapeGeometry(cs); { const ix = cg.index, nm = cg.attributes.normal; for (let i = 0; i < ix.count; i += 3) { const q = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, q); } for (let i = 0; i < nm.count; i++) nm.setZ(i, -1); }   // the face looks down: solid from the room, open from above
      cg.rotateX(-Math.PI / 2); cg.translate(0, H.ceiling, 0); const ceil = new THREE.Mesh(cg, mats.ceiling); ceil.name = 'Suspended ceiling'; ceil.userData.ceiling = true; ceilPart.add(ceil);
      if (gridLines) { const mG = Mesh('Ceiling grid (T-bar)', mats.tbar); gridLines((q) => { if (!plant) return mG.box(q[0], q[1], q[2], q[3], 0.024, H.ceiling - 0.012, H.ceiling - 0.001); const l = Math.hypot(q[2] - q[0], q[3] - q[1]), n = Math.max(1, Math.ceil(l / 0.3)), at = (i) => [q[0] + ((q[2] - q[0]) * i) / n, q[1] + ((q[3] - q[1]) * i) / n]; let s = -1; for (let i = 0; i <= n; i++) { const ok = i < n && !plant.has(...at(i + 0.5)); if (ok && s < 0) s = i; if (!ok && s >= 0) { const a = at(s), b = at(i); mG.box(a[0], a[1], b[0], b[1], 0.024, H.ceiling - 0.012, H.ceiling - 0.001); s = -1; } } }); add(ceilPart, mG); }
    }
    // equipment drawn with plain lines (no block): touching lines on an equipment layer, named by the layer or the text inside
    function lineEquipment() {
      const own = new Set(); flat.ins.forEach((r) => { if (r.role === 'equipment' && r.p < 0) for (let q = r.s0; q < r.s1; q++) own.add(q); });
      const S = (byRole.equipment || []).filter((s) => !own.has(s.i)), out = []; if (!S.length) return out;
      const by = new Map(); S.forEach((s) => { if (!by.has(s.L)) by.set(s.L, []); by.get(s.L).push(s); });
      by.forEach((G, L) => { const lk = L2G.blockKind(flat.layers[L]); clusters(G, 0.12).forEach((c) => { const a = Math.max(c.w, c.d), b = Math.min(c.w, c.d); if (c.n < 3 || a < 0.3 || b < 0.08 || a > 12) return; const x = c.x / u + cx, y = cy - c.z / u, inT = flat.txt.find((q) => { const dx = X(q.x) - c.x, dz = Z(q.y) - c.z; return Math.abs(dx * c.ux + dz * c.uz) < c.w / 2 + 0.2 && Math.abs(-dx * c.uz + dz * c.ux) < c.d / 2 + 0.2 && (/AHU|FCU|VAV|CAV|BCU/i.test(q.t) || ELK[L2G.blockKind(q.t)]); }), k = (inT && (L2G.blockKind(inT.t) || (/BCU/i.test(inT.t) && 'fcu'))) || lk; if (!ELK[k] && (a < 0.45 || b < 0.2)) return; if (c.n < 4 && !inT) return; if (k === 'ahu' && a < 1.5) return; if (k === 'vav' && a > 4) return; out.push({ n: '', L, x, y, cx: x, cy: y, lw: c.w / u, lh: c.d / u, r: Math.atan2(-c.uz, c.ux), kind: k, label: inT && inT.t, drawn: true }); }); });
      return out;
    }
    // slot diffusers and grilles drawn as long parallel lines (flow arrows around them are skipped)
    function lineTerminals() {
      [['diffuser_supply', mDS, 'S'], ['diffuser_return', mDR, 'R']].forEach(([ro, mb, k]) => {
        bundles((byRole[ro] || []).filter((s) => !owned.has(s.i)), 0.09, 0.45, 0.4).forEach((b) => { const l = Math.hypot(b.x1 - b.x0, b.z1 - b.z0); if (b.n < 3 || b.w < 0.03 || l < 0.45 || l > 8 || l < 2 * b.w) return; const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2, ux = (b.x1 - b.x0) / l, uz = (b.z1 - b.z0) / l; if (outside(x, z) || diffs.some((d) => { const dx = d.x - x, dz = d.z - z; return Math.abs(dx * ux + dz * uz) < 0.5 * Math.max(l, d.w) && Math.abs(-dx * uz + dz * ux) < 0.15; })) return; const d = { x, z, w: l, d: Math.max(0.05, b.w), a: Math.atan2(-uz, ux), k, kind: 'linear' }; terminal(mb, d); diffs.push(d); }); });
    }
    // flexible ducts as drawn: from the duct to the diffuser
    function flexDrawn() {
      stats.flex = 0; stats.flexDrawn = 0; const S = byRole.flex || []; if (!S.length) return;
      const sect = (P, D) => { const Q = []; for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(l / 0.07)); for (let k = 0; k < n; k++) Q.push([0, 1, 2].map((c) => a[c] + ((b[c] - a[c]) * k) / n)); } Q.push(P[P.length - 1]); return Q.map((p, i) => { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, T = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l], h = Math.hypot(T[0], T[2]) || 1, N = [-T[2] / h, 0, T[0] / h], up = [T[1] * N[2], T[2] * N[0] - T[0] * N[2], -T[1] * N[0]], w = D * (i % 2 ? 1 : 0.93), s = up[1] < 0 ? -1 : 1; return { x: p[0], y: p[1], z: p[2], nx: N[0], nz: N[2], up: up.map((v) => v * s), w, h: w }; }); };
      clusters(S, 0.05).forEach((c) => {
        let L = c.w, D = c.d, ux = c.ux, uz = c.uz; if (D > L) { [L, D] = [D, L]; [ux, uz] = [-uz, ux]; } if (c.n < 6 || L < 0.15 || D < 0.08 || D > 0.55) return;
        const E = [1, -1].map((g) => ({ x: c.x + (ux * g * L) / 2, z: c.z + (uz * g * L) / 2, dx: ux * g, dz: uz * g })), toDiff = (e) => { let b = null, bd = 0.7; diffs.forEach((d) => { const ax = Math.cos(d.a), az = -Math.sin(d.a), dx = e.x - d.x, dz = e.z - d.z, s = Math.max(-d.w / 2, Math.min(d.w / 2, dx * ax + dz * az)), q = Math.hypot(dx - ax * s, dz - az * s); if (q < bd) { bd = q; b = { d, x: d.x + ax * s, z: d.z + az * s, q }; } }); return b; };
        const a = toDiff(E[0]), b = toDiff(E[1]), i = !a ? (b ? 1 : 0) : !b ? 0 : a.q <= b.q ? 0 : 1, T = i ? b : a, e1 = E[i], e0 = E[1 - i], q = nearRun(e0.x, e0.z, null, 1.0), y0 = q ? q.r.y : H.ductBottom + 0.2, sys = q ? q.r.sys : 'supply', P = [];
        if (q && q.d > q.r.w / 2) P.push([e0.x + e0.dx * Math.min(0.6, Math.max(0, q.d - q.r.w / 2 + 0.02)), y0, e0.z + e0.dz * Math.min(0.6, Math.max(0, q.d - q.r.w / 2 + 0.02))]); P.push([e0.x, y0, e0.z]); const y1 = T ? H.ceiling + 0.06 + Math.max(D / 2, 0.1) : y0, n = 8; for (let k = 1; k <= n; k++) { const f = k / n, g = f * f * (3 - 2 * f); P.push([e0.x + (e1.x - e0.x) * f, y0 + (y1 - y0) * g, e0.z + (e1.z - e0.z) * f]); } if (T) { T.d.fed = true; const m = T.q; if (m > 0.03) P.push([e1.x + e1.dx * m, y1, e1.z + e1.dz * m]); }
        flexMesh.loft(sect(P, D), true, false); stats.flexDrawn++; branchPaths.push({ P: sys === 'return' || sys === 'exhaust' ? P.slice().reverse() : P, sys, rad: D * 0.18 });
      });
    }
    // water pipes as one connected network: 1–5 parallel lines = one pipe; elbows, tees, unit connections and risers close the gaps the drafting leaves
    function pipework() {
      const PR = ['pipe_chws', 'pipe_chwr', 'pipe_drain', 'pipe_other']; let all = []; stats.pipes = 0; stats.pipeFittings = 0; stats.valves = 0; stats.risers = 0; stats.pipeOpen = 0; stats.unitsPiped = 0; if (!PR.some((q) => byRole[q])) return all; PR.forEach((q) => { if (byRole[q]) byRole[q] = byRole[q].filter((s) => !(outside(s.ax, s.az) && outside(s.bx, s.bz))); });
      const col = { chws: 0x2f7fe0, chwr: 0xe8704a, drain: 0x4fb84f, water: 0xc9b450 }, nm = { chws: 'Chilled water supply pipes', chwr: 'Chilled water return pipes', drain: 'Condensate drain pipes', water: 'Other water pipes' };
      const T = []; flat.txt.forEach((q) => { if (!inC(q.x, q.y)) return; const s = q.t, dia = /(?:Ø|∅|%%C)\s*(\d{1,3})(?!\d)\s*("|”|MM)?/i.exec(s), m = /B\.?O\.?P\.?\s*=?\s*([-+]?)\s*(\d+(?:\.\d+)?)/i.exec(s) || /^\s*([+])(\d\.\d+)\s*$/.exec(s), lv = m && +m[2] ? level(m) : null, kind = /CDR|DRAIN/i.test(s) ? 'drain' : /CW|CH/i.test(s) ? 'cold' : ''; if ((dia && kind) || lv != null) T.push({ x: X(q.x), z: Z(q.y), D: dia && kind ? (dia[2] && !/MM/i.test(dia[2]) ? dia[1] * 0.0254 : dia[1] / 1000) : null, lv, kind, t: s }); });
      const ln = (p) => Math.hypot(p.x1 - p.x0, p.z1 - p.z0), foot = (x, z, p) => { const dx = p.x1 - p.x0, dz = p.z1 - p.z0, l2 = dx * dx + dz * dz || 1, s = Math.max(0, Math.min(1, ((x - p.x0) * dx + (z - p.z0) * dz) / l2)), fx = p.x0 + dx * s, fz = p.z0 + dz * s; return { x: fx, z: fz, s: s * Math.sqrt(l2), d: Math.hypot(x - fx, z - fz) }; }, away2 = (g, p) => foot(g.x, g.z, p).d;
      const isDr = (p) => p.sys === 'drain', raw = [];
      PR.forEach((role) => {
        const sys = L2G.ROLES[role].sys; if (!byRole[role]) return; raw.push(...byRole[role]); let B = bundles(byRole[role], 0.065, 0.3, 0.42).filter((b) => b.w < 0.4);
        // join the pieces of one straight pipe (valves, arrows and tags interrupt the lines)
        for (let n = 0; n < 4; n++) { B.sort((a, b) => ln(b) - ln(a)); const R = []; let ch = false; B.forEach((p) => { for (const q of R) { const L = ln(q), ux = (q.x1 - q.x0) / L, uz = (q.z1 - q.z0) / L, l = ln(p) || 1; if (Math.abs(((p.x1 - p.x0) * uz - (p.z1 - p.z0) * ux) / l) > 0.05) continue; const o = Math.abs(-((p.x0 + p.x1) / 2 - q.x0) * uz + ((p.z0 + p.z1) / 2 - q.z0) * ux), a = (p.x0 - q.x0) * ux + (p.z0 - q.z0) * uz, b = (p.x1 - q.x0) * ux + (p.z1 - q.z0) * uz, lo = Math.min(a, b), hi = Math.max(a, b); if (o > Math.max(0.05, 0.5 * q.w) || lo > L + 0.75 || hi < -0.75) continue; const n0 = Math.min(0, lo), n1 = Math.max(L, hi), x = q.x0, z = q.z0; q.x0 = x + ux * n0; q.z0 = z + uz * n0; q.x1 = x + ux * n1; q.z1 = z + uz * n1; ch = true; return; } R.push(p); }); B = R; if (!ch) break; }
        B.forEach((p) => { if (ln(p) > 0.3) all.push({ sys, x0: p.x0, z0: p.z0, x1: p.x1, z1: p.z1, w: p.w }); });
      });
      const dir = (p) => { const l = ln(p) || 1; return [(p.x1 - p.x0) / l, (p.z1 - p.z0) / l]; }, sinA = (p, q) => { const a = dir(p), b = dir(q); return Math.abs(a[0] * b[1] - a[1] * b[0]); };
      // fan coils drawn with the pipes' layer: a closed box of four lines
      { const R = raw.filter((s) => s.len > 0.33 && s.len < 2.3), d2 = (a, b, c, d) => Math.hypot(a - c, b - d), found = [];
        const touch = (s, x, z, x2, z2) => Math.min(Math.max(d2(s.ax, s.az, x, z), d2(s.bx, s.bz, x2, z2)), Math.max(d2(s.bx, s.bz, x, z), d2(s.ax, s.az, x2, z2))) < 0.08;
        R.forEach((p, i) => { if (p.len < 0.75) return; R.forEach((q, j) => { if (j <= i || Math.abs(q.len - p.len) > 0.06 || Math.abs(p.ux * q.uz - p.uz * q.ux) > 0.03) return; const mx = (q.ax + q.bx - p.ax - p.bx) / 2, mz = (q.az + q.bz - p.az - p.bz) / 2, al = Math.abs(mx * p.ux + mz * p.uz), w = Math.abs(-mx * p.uz + mz * p.ux); if (al > 0.06 || w < 0.35 || w > 1.2) return; const same = p.ux * q.ux + p.uz * q.uz > 0, q0 = same ? [q.ax, q.az] : [q.bx, q.bz], q1 = same ? [q.bx, q.bz] : [q.ax, q.az]; const x = (p.ax + p.bx + q.ax + q.bx) / 4, z = (p.az + p.bz + q.az + q.bz) / 4; if (found.some((e) => d2(e.x, e.z, x, z) < 0.5)) return;
          const c0 = R.some((s) => touch(s, p.ax, p.az, ...q0)), c1 = R.some((s) => touch(s, p.bx, p.bz, ...q1)); if (!c0 && !c1) return; const tx = near(x / u + cx, cy - z / u, 2.5, /\b[FB]CU/i); if (!(c0 && c1) && !tx) return;
          const e = { x, z, w: p.len, d: w, a: Math.atan2(-p.uz, p.ux), sized: true, k: 'fcu', n: '', name: tx ? (/[FB]CU[- ]?[\w-]+/i.exec(tx.t) || [''])[0] : '' }; found.push(e); if (!eq.some((o) => d2(o.x, o.z, x, z) < 0.6)) eq.push(e); }); });
        const inB = (x, z, e) => { const c = Math.cos(e.a), s = Math.sin(e.a), dx = x - e.x, dz = z - e.z; return Math.abs(dx * c - dz * s) < e.w / 2 + 0.08 && Math.abs(dx * s + dz * c) < e.d / 2 + 0.08; };
        all = all.filter((p) => !found.some((e) => inB(p.x0, p.z0, e) && inB(p.x1, p.z1, e))); }
      // hangers: short bars laid across the pipes, with nothing at their ends
      { const S = all.filter((p) => ln(p) < 0.95), bar = S.filter((p) => { const L = ln(p), over = all.filter((q) => { if (q === p || ln(q) < 1.5 * L || sinA(p, q) < 0.7) return false; const a = dir(p), b = dir(q), D = a[0] * b[1] - a[1] * b[0], t = ((q.x0 - p.x0) * b[1] - (q.z0 - p.z0) * b[0]) / D, s = ((q.x0 - p.x0) * a[1] - (q.z0 - p.z0) * a[0]) / D; return t > 0.06 * L && t < 0.94 * L && s > 0.02 && s < ln(q) - 0.02; }); return over.length && ![[p.x0, p.z0], [p.x1, p.z1]].some(([x, z]) => all.some((q) => q !== p && !over.includes(q) && foot(x, z, q).d < 0.08)); }); const g = new Set(bar); all = all.filter((p) => !g.has(p)); }
      // the same pipe drawn on two layers (an xref and its copy): keep one
      { all.sort((a, b) => ln(b) - ln(a)); const K = []; all.forEach((p) => { if (!K.some((q) => isDr(q) === isDr(p) && sinA(p, q) < 0.04 && foot(p.x0, p.z0, q).d < 0.02 && foot(p.x1, p.z1, q).d < 0.02)) K.push(p); }); all = K; }
      all.forEach((p) => { let D = p.w > 0.015 ? p.w : 0, bd = 2.2; if (!D) T.forEach((g) => { if (!g.D || (g.kind === 'drain') !== isDr(p)) return; const d = away2(g, p); if (d < bd) { bd = d; D = g.D; } }); p.w = Math.max(0.025, Math.min(0.4, D || 0.032)); });

      /* ---- joints ---- */
      const boxes = eq.filter((e) => /fcu|cassette|ahu|chiller|pump/.test(e.k || '')), toBox = (x, z, e) => { const c = Math.cos(e.a), s = Math.sin(e.a), dx = x - e.x, dz = z - e.z, a = dx * c - dz * s, b = dx * s + dz * c, hw = Math.max(0.1, e.w / 2 - 0.06), hd = Math.max(0.1, e.d / 2 - 0.06), A = Math.max(-hw, Math.min(hw, a)), Bq = Math.max(-hd, Math.min(hd, b)); return { x: e.x + A * c + Bq * s, z: e.z - A * s + Bq * c, d: Math.hypot(a - A, b - Bq) }; };
      const P = [], par = [], root = (i) => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; }, addP = (p) => { p.i = P.length; p.j = [null, null]; P.push(p); par.push(p.i); return p; }, link = (a, b) => { par[root(a.i)] = root(b.i); }; all.forEach(addP);
      const at = (p, k) => (k ? [p.x1, p.z1] : [p.x0, p.z0]), out = (p, k) => { const d = dir(p); return k ? d : [-d[0], -d[1]]; }, put = (p, k, x, z) => { if (k) { p.x1 = x; p.z1 = z; } else { p.x0 = x; p.z0 = z; } };
      const cost = (p, q) => (p.sys === q.sys ? 0 : isDr(p) !== isDr(q) || (p.sys !== 'water' && q.sys !== 'water') ? 1e9 : 0.35);
      // straight piece between two points, in the system of p
      const piece = (p, x0, z0, x1, z1, w) => addP({ sys: p.sys, x0, z0, x1, z1, w, made: true });
      const pass = (R, Rq) => {
        const E = [], C = []; P.forEach((p) => [0, 1].forEach((k) => { if (!p.j[k]) { const [x, z] = at(p, k), d = out(p, k); E.push({ p, k, x, z, d }); } }));
        E.forEach((a, i) => {
          for (let j = i + 1; j < E.length; j++) { const b = E[j]; if (b.p === a.p) continue; const vx = b.x - a.x, vz = b.z - a.z, g = Math.hypot(vx, vz); if (g > 1.5 * R) continue; const c0 = cost(a.p, b.p); if (c0 > 9) continue; const dt = a.d[0] * b.d[0] + a.d[1] * b.d[1], cr = a.d[0] * b.d[1] - a.d[1] * b.d[0], W = Math.max(a.p.w, b.p.w);
            if (g < Math.max(0.05, 0.6 * W) && dt < 0.95) { C.push({ c: c0 + g * 0.5, a, b, t: Math.abs(cr) > 0.2 ? 'x' : 'l' }); continue; }
            if (Math.abs(cr) > 0.2) { const ta = (vx * b.d[1] - vz * b.d[0]) / cr, tb = (vx * a.d[1] - vz * a.d[0]) / cr; if (ta < R && tb < R && ta > -0.3 - W && tb > -0.3 - W && ta > -0.5 * ln(a.p) && tb > -0.5 * ln(b.p)) C.push({ c: c0 + Math.abs(ta) + Math.abs(tb) + 0.5 * Math.abs(ta - tb), a, b, t: 'x' }); }
            // a diagonal piece is missing between the two ends
            if (g < R && (vx * a.d[0] + vz * a.d[1]) / (g || 1) > 0.3 && -(vx * b.d[0] + vz * b.d[1]) / (g || 1) > 0.3) C.push({ c: c0 + 1.15 * g + 0.04, a, b, t: 'l' }); }
          P.forEach((q) => { if (q === a.p) return; const c0 = cost(a.p, q); if (c0 > 9) return; const f = foot(a.x, a.z, q); if (f.d > R) return; const L = ln(q), b = dir(q), cr = a.d[0] * b[1] - a.d[1] * b[0]; if (f.s < 0.02 || f.s > L - 0.02) return;
            if (Math.abs(cr) > 0.25) { const t = ((q.x0 - a.x) * b[1] - (q.z0 - a.z) * b[0]) / cr, s = ((q.x0 - a.x) * a.d[1] - (q.z0 - a.z) * a.d[0]) / cr; if (s > 0 && s < L && t < Rq && t > -0.15 - q.w && t > -0.5 * ln(a.p)) { C.push({ c: c0 + Math.abs(t) + 0.03, a, q, x: a.x + a.d[0] * t, z: a.z + a.d[1] * t, t: 'b' }); return; } }
            const g = f.d || 1e-6; if (f.d < 0.6 * R && ((f.x - a.x) * a.d[0] + (f.z - a.z) * a.d[1]) / g > 0.2) C.push({ c: c0 + 1.4 * f.d + 0.1, a, q, x: f.x, z: f.z, t: 'c' }); });
          boxes.forEach((e) => { const f = toBox(a.x, a.z, e); if (f.d > R + 0.1) return; const g = f.d || 1; if (f.d > 0.35 && ((f.x - a.x) * a.d[0] + (f.z - a.z) * a.d[1]) / g < -0.2) return; C.push({ c: 0.6 * f.d, a, e, x: f.x, z: f.z, t: 'e' }); });
        });
        C.sort((a, b) => a.c - b.c); let n = 0;
        C.forEach(({ a, b, q, e, x, z, t }) => {
          if (a.p.j[a.k] || (b && b.p.j[b.k])) return; const A = at(a.p, a.k); n++;
          if (t === 'x') { const B = at(b.p, b.k), cr = a.d[0] * b.d[1] - a.d[1] * b.d[0], s = ((B[0] - A[0]) * b.d[1] - (B[1] - A[1]) * b.d[0]) / cr, ix = A[0] + a.d[0] * s, iz = A[1] + a.d[1] * s; put(a.p, a.k, ix, iz); put(b.p, b.k, ix, iz); a.p.j[a.k] = b.p.j[b.k] = { x: ix, z: iz, t: 'end' }; link(a.p, b.p); }
          else if (t === 'l') { const B = at(b.p, b.k); if (Math.hypot(B[0] - A[0], B[1] - A[1]) < 0.06) { put(a.p, a.k, B[0], B[1]); a.p.j[a.k] = b.p.j[b.k] = { x: B[0], z: B[1], t: 'end' }; link(a.p, b.p); } else { const m = piece(a.p, A[0], A[1], B[0], B[1], Math.min(a.p.w, b.p.w)); a.p.j[a.k] = m.j[0] = { x: A[0], z: A[1], t: 'end' }; b.p.j[b.k] = m.j[1] = { x: B[0], z: B[1], t: 'end' }; link(a.p, m); link(b.p, m); } }
          else if (t === 'b') { put(a.p, a.k, x, z); a.p.j[a.k] = { x, z, t: 'body', q }; link(a.p, q); }
          else if (t === 'c') { const m = piece(a.p, A[0], A[1], x, z, a.p.w); a.p.j[a.k] = m.j[0] = { x: A[0], z: A[1], t: 'end' }; m.j[1] = { x, z, t: 'body', q }; link(a.p, m); link(m, q); }
          else { e.piped = (e.piped || 0) + 1; if (Math.hypot(x - A[0], z - A[1]) < 0.06) { put(a.p, a.k, x, z); a.p.j[a.k] = { x, z, t: 'unit', e }; } else { const m = piece(a.p, A[0], A[1], x, z, a.p.w); a.p.j[a.k] = m.j[0] = { x: A[0], z: A[1], t: 'end' }; m.j[1] = { x, z, t: 'unit', e }; link(a.p, m); } }
        });
        return n;
      };
      pass(0.25, 0.25); pass(0.6, 0.6); pass(1.0, 0.9);
      // what is still loose but lies right beside a pipe of its own system belongs to it
      P.slice().forEach((p) => [0, 1].forEach((k) => { if (p.j[k]) return; const [x, z] = at(p, k); let b = null, bd = 0.3; P.forEach((q) => { if (q === p || cost(p, q) > 1) return; const f = foot(x, z, q), g = f.d + cost(p, q) * 0.3; if (f.d > 0.06 && sinA(p, q) < 0.2) return; if (g < bd) { bd = g; b = { q, f }; } }); if (!b) return; if (b.f.d > 0.03) { const m = piece(p, x, z, b.f.x, b.f.z, p.w); p.j[k] = m.j[0] = { x, z, t: 'end' }; m.j[1] = { x: b.f.x, z: b.f.z, t: 'body', q: b.q }; link(p, m); } else p.j[k] = { x, z, t: 'body', q: b.q }; link(p, b.q); }));
      // circles at the end of a pipe = the pipe goes up or down
      const rings = []; { const S = raw.filter((s) => s.len < 0.2).sort((a, b) => a.i - b.i); for (let i = 0; i < S.length; i++) { let j = i, x = S[i].ax, z = S[i].az; while (j + 1 < S.length && S[j + 1].i === S[j].i + 1 && S[j + 1].L === S[i].L && Math.hypot(S[j + 1].ax - S[j].bx, S[j + 1].az - S[j].bz) < 0.002 && Math.hypot(S[j].bx - x, S[j].bz - z) > 0.002) j++; const n = j - i + 1; if (n >= 8 && Math.hypot(S[j].bx - x, S[j].bz - z) < 0.004) { const G = S.slice(i, j + 1), mx = G.reduce((s, q) => s + q.ax, 0) / n, mz = G.reduce((s, q) => s + q.az, 0) / n, R = G.map((q) => Math.hypot(q.ax - mx, q.az - mz)), r0 = Math.min(...R), r1 = Math.max(...R); if (r0 > 0.01 && r1 < 0.3 && r1 < 1.15 * r0) rings.push({ x: mx, z: mz, r: r1 }); i = j; } } }
      P.slice().forEach((p) => [0, 1].forEach((k) => { if (p.j[k]) return; const [x, z] = at(p, k); let b = null, bd = 0.6; rings.forEach((r) => { const d = Math.hypot(r.x - x, r.z - z); if (d < bd) { bd = d; b = r; } }); if (!b) { p.j[k] = { x, z, t: 'open' }; stats.pipeOpen++; return; } if (bd > 0.06) { const m = piece(p, x, z, b.x, b.z, p.w); p.j[k] = m.j[0] = { x, z, t: 'end' }; m.j[1] = { x: b.x, z: b.z, t: 'riser' }; link(p, m); } else { put(p, k, b.x, b.z); p.j[k] = { x: b.x, z: b.z, t: 'riser' }; } stats.risers++; }));

      /* ---- heights: one level for each connected network, then networks that cross pass under each other ---- */
      const N = new Map(); P.forEach((p) => { const r = root(p.i); if (!N.has(r)) N.set(r, { P: [], L: 0, lv: [], w: 0 }); const n = N.get(r); n.P.push(p); n.L += ln(p); n.w = Math.max(n.w, p.w); p.net = n; });
      T.forEach((q) => { if (q.lv == null) return; let b = null, bd = 1.8; P.forEach((p) => { if (q.kind && (q.kind === 'drain') !== isDr(p)) return; const d = away2(q, p); if (d < bd) { bd = d; b = p; } }); if (b) b.net.lv.push(q.lv + b.w / 2); });
      const nets = Array.from(N.values()).sort((a, b) => b.L - a.L), lo = H.ceiling + 0.1, hi = H.slabAbove - 0.12, cross = []; nets.forEach((n) => { n.lv.sort((a, b) => a - b); n.y = n.lv.length ? n.lv[n.lv.length >> 1] : null; });
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const p = P[i], q = P[j]; if (p.net === q.net) continue; const a = dir(p), b = dir(q), D = a[0] * b[1] - a[1] * b[0], m = (p.w + q.w) / 2 + 0.02; if (Math.abs(D) < 0.1) { if (foot(p.x0, p.z0, q).d < 0.7 || foot(p.x1, p.z1, q).d < 0.7 || foot(q.x0, q.z0, p).d < 0.7) { p.net.by = p.net.by || []; q.net.by = q.net.by || []; p.net.by.push(q.net); q.net.by.push(p.net); } continue; } const t = ((q.x0 - p.x0) * b[1] - (q.z0 - p.z0) * b[0]) / D, s = ((q.x0 - p.x0) * a[1] - (q.z0 - p.z0) * a[0]) / D; if (t > -m && t < ln(p) + m && s > -m && s < ln(q) + m) cross.push([p.net, q.net, m]); }
      nets.forEach((n) => { if (n.y == null) { const b = (n.by || []).filter((q) => q.y != null && isDr(q.P[0]) === isDr(n.P[0]))[0]; n.y = b ? b.y : isDr(n.P[0]) ? H.ductBottom + 0.1 : H.ductBottom + 0.55; } n.y = Math.max(lo, Math.min(hi, n.y)); });
      nets.forEach((n, i) => { n.done = true; const C = cross.filter(([a, b]) => (a === n && b.done) || (b === n && a.done)).map(([a, b, m]) => ({ y: (a === n ? b : a).y, m })); if (!C.length) return; const bad = (y) => C.reduce((s, c) => s + Math.max(0, c.m - Math.abs(c.y - y)), 0); let best = n.y, bv = bad(n.y) * 10; for (let k = 1; k <= 40 && bv > 0.001; k++) for (const y of [n.y - k * 0.03, n.y + k * 0.03]) { if (y < lo || y > hi) continue; const v = bad(y) * 10 + k * 0.001; if (v < bv) { bv = v; best = y; } } n.y = best; });

      /* ---- pipes, elbows, tees ---- */
      const MB = {}, mbOf = (s) => MB[s] || (MB[s] = Mesh(nm[s], M({ color: col[s], metalness: 0.35, roughness: 0.45 })));
      // round tube through 3D points
      const tube = (mb, Q, w) => { const n = w > 0.06 ? 14 : 10, r = w / 2, F = []; let N0 = null; Q.forEach((p, i) => { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], t = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); if (!N0) N0 = Math.abs(t.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(-t.z, 0, t.x); N0 = N0.clone().addScaledVector(t, -N0.dot(t)).normalize(); const B = new THREE.Vector3().crossVectors(t, N0); F.push(Array.from({ length: n }, (_, k) => { const c = Math.cos((k / n) * Math.PI * 2) * r, s = Math.sin((k / n) * Math.PI * 2) * r; return [p[0] + N0.x * c + B.x * s, p[1] + N0.y * c + B.y * s, p[2] + N0.z * c + B.z * s]; })); }); for (let i = 0; i + 1 < F.length; i++) for (let k = 0; k < n; k++) { const m = (k + 1) % n; mb.q4(F[i][m], F[i][k], F[i + 1][k], F[i + 1][m]); } [0, F.length - 1].forEach((i) => { for (let k = 1; k + 2 < n; k += 2) { const c = F[i]; i ? mb.q4(c[0], c[k], c[k + 1], c[k + 2]) : mb.q4(c[k + 2], c[k + 1], c[k], c[0]); } }); };
      const ball = (mb, x, y, z, w) => { const r = w / 2, n = 10, m = 6, A = (i, k) => { const f = (i / m) * Math.PI, t = (k / n) * Math.PI * 2; return [x + r * Math.sin(f) * Math.cos(t), y + r * Math.cos(f), z + r * Math.sin(f) * Math.sin(t)]; }; for (let i = 0; i < m; i++) for (let k = 0; k < n; k++) mb.q4(A(i, k + 1), A(i + 1, k + 1), A(i + 1, k), A(i, k)); };
      const node = new Map(), K = (x, z, n) => Math.round(x * 50) + ',' + Math.round(z * 50) + ',' + nets.indexOf(n);
      P.forEach((p) => { p.t = [0, 0]; p.len = ln(p); p.y = p.net.y; [0, 1].forEach((k) => { const [x, z] = at(p, k), q = K(x, z, p.net); if (!node.has(q)) node.set(q, []); node.get(q).push({ p, k, x, z }); }); });
      node.forEach((E) => { if (E.length !== 2 || E.some((e) => e.p.j[e.k].t !== 'end')) return; const [a, b] = E, da = out(a.p, a.k), db = out(b.p, b.k), c = -(da[0] * db[0] + da[1] * db[1]), th = Math.acos(Math.max(-1, Math.min(1, c))), w = Math.min(a.p.w, b.p.w); if (th < 0.08) { a.skip = b.skip = true; return; } if (th > 2.6) return; const R = 1.5 * Math.max(a.p.w, b.p.w), tr = Math.min(R * Math.tan(th / 2), 0.45 * a.p.len, 0.45 * b.p.len), y = a.p.y; a.p.t[a.k] = b.p.t[b.k] = tr; const s = [a.x - da[0] * tr, a.z - da[1] * tr], e = [a.x - db[0] * tr, a.z - db[1] * tr], Q = []; for (let i = 0; i <= 6; i++) { const f = i / 6, g = 1 - f; Q.push([g * g * s[0] + 2 * g * f * a.x + f * f * e[0], y, g * g * s[1] + 2 * g * f * a.z + f * f * e[1]]); } tube(mbOf(a.p.sys), Q, w * 1.04); a.skip = b.skip = true; stats.pipeFittings++; });
      const uy = H.ductBottom + 0.3; P.forEach((p) => {
        const mb = mbOf(p.sys), d = dir(p), L = p.len; if (L < 0.005) return; const a = p.t[0], b = L - p.t[1]; if (b - a > 0.004) tube(mb, [[p.x0 + d[0] * a, p.y, p.z0 + d[1] * a], [p.x0 + d[0] * b, p.y, p.z0 + d[1] * b]], p.w);
        [0, 1].forEach((k) => { const j = p.j[k], [x, z] = at(p, k); if (j.t === 'body') { const q = j.q; ball(mb, x, p.y, z, Math.max(q.w, p.w) * 1.25); stats.pipeFittings++; } else if (j.t === 'unit') { if (Math.abs(p.y - uy) > 0.02) { tube(mb, [[x, p.y, z], [x, uy, z]], p.w); ball(mb, x, p.y, z, p.w * 1.1); } } else if (j.t === 'riser') { tube(mb, [[x, 0.02, z], [x, H.slabAbove, z]], p.w); ball(mb, x, p.y, z, p.w * 1.25); } else if (j.t === 'open') ball(mb, x, p.y, z, p.w * 1.2); });
      });
      node.forEach((E) => { E.forEach((e) => { if (!e.skip && e.p.j[e.k].t === 'end') ball(mbOf(e.p.sys), e.x, e.p.y, e.z, e.p.w * 1.15); }); if (E.length > 2) stats.pipeFittings++; });
      const list = P.filter((p) => p.len > 0.01); list.forEach((p) => { const d = dir(p); p.ux = d[0]; p.uz = d[1]; p.h = p.w; p.y0 = p.y - p.w / 2; p.y1 = p.y + p.w / 2; p.round = true; p.tag = null; });
      orient(list); list.forEach((p) => { if (p.sys === 'chwr') p.flip = !p.flip; }); Object.values(MB).forEach((m) => add(gDuct, m)); stats.pipes = list.filter((p) => !p.made).length; stats.pipeLen = Math.round(list.reduce((s, p) => s + p.len, 0)); stats.pipeNets = nets.length; stats.unitsPiped = boxes.filter((e) => e.piped).length; stats.unitsDry = boxes.filter((e) => e.k === 'fcu' && !e.piped).length;
      all = list;
      // valves: body, bonnet and hand wheel at the valve blocks
      const mv = Mesh('Valves and strainers', M({ color: 0xb08d3c, metalness: 0.7, roughness: 0.35 })), mw = Mesh('Valve hand wheels', M({ color: 0xc0392b, metalness: 0.3, roughness: 0.5 }));
      flat.ins.forEach((r) => { const n = ' ' + String(r.n).split('$0$').pop().toUpperCase().replace(/[^A-Z0-9]+/g, ' ') + ' ', v = / (GV|BFV|BV|DRV|GATE|GLOBE|VALVE|2WV|MV) /.test(n), st = / (STRAINER|STR) /.test(n); if ((!v && !st) || !inC(r.x, r.y)) return; const x = X(isFinite(r.cx) ? r.cx : r.x), z = Z(isFinite(r.cy) ? r.cy : r.y); let b = null, bd = 0.25; all.forEach((p) => { const d = away2({ x, z }, p); if (d < bd) { bd = d; b = p; } }); if (!b) return; const s = Math.max(0.04, b.w * 1.5), S = (k, w) => ({ x: x + b.ux * k, y: b.y, z: z + b.uz * k, nx: -b.uz, nz: b.ux, w, h: w }); mv.loft([S(-s * 1.1, s * 1.25), S(-s * 0.75, s * 0.9), S(0, s * 1.35), S(s * 0.75, s * 0.9), S(s * 1.1, s * 1.25)], true); if (v) { mv.box(x - s * 0.15, z, x + s * 0.15, z, s * 0.3, b.y, b.y + s * 1.7); mw.loft([{ x, y: b.y + s * 1.7, z, nx: 1, nz: 0, up: [0, 0, 1], w: s * 1.5, h: s * 1.5 }, { x, y: b.y + s * 1.85, z, nx: 1, nz: 0, up: [0, 0, 1], w: s * 1.5, h: s * 1.5 }], true); } stats.valves++; });
      add(gDuct, mv); add(gDuct, mw); const seen = new Set(); T.filter((q) => q.D && q.t.length < 44).forEach((q) => { let b = null, bd = 2.2; all.forEach((p) => { if ((p.sys === 'drain') !== (q.kind === 'drain')) return; const d = away2(q, p); if (d < bd) { bd = d; b = p; } }); if (!b || seen.has(b)) return; seen.add(b); labels.push({ text: (/^.*?(?:CWS&?\/?R|CHW?S&?\/?R|CDR|CWS|CWR|CHWS|CHWR)/i.exec(q.t) || [q.t])[0], title: q.t, pos: [(b.x0 + b.x1) / 2, b.y + b.w / 2 + 0.08, (b.z0 + b.z1) / 2], kind: 'duct' }); });
      return all;
    }
    // a block on the plan: centre, size along its own axes, angle (about y)
    function place(r, def, max) { const ok = r.lw != null && isFinite(r.lw), w = ok ? r.lw * u : 0, d = ok ? r.lh * u : 0, good = w > 0.04 && d > 0.04 && w <= max && d <= max; return { x: X(good && isFinite(r.cx) ? r.cx : r.x), z: Z(good && isFinite(r.cy) ? r.cy : r.y), w: good ? w : def, d: good ? d : def, a: r.r || 0, sized: good, n: r.n, kind: r.kind }; }
    // ceiling terminals with their real faces: louvred square, round cones, slots, egg crate; face at the ceiling, box or neck above
    function terminal(mb, o) {
      const y = H.ceiling - 0.015, c = Math.cos(o.a), s = Math.sin(o.a), W = (px, py, pz) => [o.x + px * c + pz * s, y + py, o.z - px * s + pz * c], ring = (a, b, ya, yb, n, rot) => { const P = (r0, r1, yy, i) => { const t = (i / n) * Math.PI * 2 + rot; const k = n === 4 ? Math.SQRT2 : 1; return W(r0 * k * Math.cos(t), yy, r1 * k * Math.sin(t)); }; for (let i = 0; i < n; i++) mb.q4(P(a[0], a[1], ya, i), P(a[0], a[1], ya, i + 1), P(b[0], b[1], yb, i + 1), P(b[0], b[1], yb, i)); };
      const bar = (x0, x1, z0, z1, y0, y1, mq) => { const A = W(x0, 0, (z0 + z1) / 2), B = W(x1, 0, (z0 + z1) / 2); (mq || mb).box(A[0], A[2], B[0], B[2], z1 - z0, y + y0, y + y1); };
      const hw = o.w / 2, hd = o.d / 2, q = Math.PI / 4, m = Math.min(hw, hd);
      if (o.kind === 'linear') { const along = hw >= hd, l = along ? hw : hd, t = along ? hd : hw, n = Math.max(2, Math.min(5, Math.round((2 * t) / 0.04))); for (let i = 0; i <= n; i++) { const v = -t + (2 * t * i) / n; along ? bar(-l, l, v - 0.005, v + 0.005, -0.012, 0.04) : bar(v - 0.005, v + 0.005, -l, l, -0.012, 0.04); } [-1, 1].forEach((g) => (along ? bar(g * l - 0.006, g * l + 0.006, -t, t, -0.012, 0.04) : bar(-t, t, g * l - 0.006, g * l + 0.006, -0.012, 0.04))); along ? bar(-l, l, -Math.max(t, 0.07), Math.max(t, 0.07), 0.06, 0.26, mPl) : bar(-Math.max(t, 0.07), Math.max(t, 0.07), -l, l, 0.06, 0.26, mPl); o.neck = 0.26; }
      else if (o.kind === 'return') { ring([hw, hd], [hw - 0.03, hd - 0.03], -0.008, -0.008, 4, q); const n = Math.max(4, Math.min(8, Math.round(o.w / 0.075))), nd = Math.max(4, Math.min(8, Math.round(o.d / 0.075))); for (let i = 1; i < n; i++) bar(-hw + (o.w * i) / n - 0.003, -hw + (o.w * i) / n + 0.003, -hd + 0.03, hd - 0.03, -0.006, 0.012); for (let i = 1; i < nd; i++) bar(-hw + 0.03, hw - 0.03, -hd + (o.d * i) / nd - 0.003, -hd + (o.d * i) / nd + 0.003, -0.006, 0.012); bar(-hw + 0.03, hw - 0.03, -hd + 0.03, hd - 0.03, 0.06, 0.16, mPl); o.neck = 0.16; }
      else { const N = o.kind === 'round' ? 20 : 4, R0 = N === 4 ? q : 0; ring([hw, hd], [hw * 0.92, hd * 0.92], -0.008, -0.008, N, R0); if (o.kind === 'swirl') { bar(-hw * 0.92, hw * 0.92, -hd * 0.92, hd * 0.92, -0.006, 0); for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2, P = (r, v) => W(r * Math.cos(t) - v * Math.sin(t), -0.012, r * Math.sin(t) + v * Math.cos(t)); mb.q4(P(m * 0.3, -0.004), P(m * 0.82, -0.012), P(m * 0.82, 0.012), P(m * 0.3, 0.004)); } } else [0.92, 0.68, 0.44].forEach((f, i) => ring([hw * f, hd * f], [hw * (f - 0.16), hd * (f - 0.16)], -0.01 - i * 0.006, 0.045, N, R0)); if (o.kind !== 'swirl') ring([hw * 0.16, hd * 0.16], [0, 0], -0.02, -0.02, N, R0); ring([hw * 0.9, hd * 0.9], [m * 0.42, m * 0.42], 0.05, 0.1, N, R0); ring([m * 0.42, m * 0.42], [m * 0.42, m * 0.42], 0.1, 0.18, 16, 0); o.neck = 0.18; }
    }
    // nearest point of the duct runs of the given systems
    function nearRun(x, z, sys, max) { let b = null; runs.forEach((r) => { if (sys && !sys.includes(r.sys)) return; const ux = (r.x1 - r.x0) / r.len, uz = (r.z1 - r.z0) / r.len, s = Math.max(0, Math.min(r.len, (x - r.x0) * ux + (z - r.z0) * uz)), px = r.x0 + ux * s, pz = r.z0 + uz * s, d = Math.hypot(x - px, z - pz); if (d < (b ? b.d : max)) b = { r, s, d, px, pz, ux, uz }; }); return b; }
    // what each equipment block is, where it stands and which way it faces
    function equipmentList() {
      const out = []; (insBy.equipment || []).concat(lineEquipment()).forEach((r) => {
        if (!r.kind) { const q = near(isFinite(r.cx) ? r.cx : r.x, isFinite(r.cy) ? r.cy : r.y, 1, /\b(AHU|FCU|VAV|CAV|FAHU|BCU|ACCU|PUMP|[A-Z]{0,3}DB|MCC|UPS|ATS|RMU|TRANSFORMER|GENERATOR)\b/i); if (q) { r.kind = L2G.blockKind(q.t); r.label = q.t; } else if (r.drawn) return; else if (r.lw > 0 && Math.min(r.lw, r.lh) * u < 0.16 && Math.max(r.lw, r.lh) * u < 1.6 && nearRun(X(isFinite(r.cx) ? r.cx : r.x), Z(isFinite(r.cy) ? r.cy : r.y), null, 0.4)) r.kind = 'damper'; }   // a thin mark across a duct
        const o = place(r, 1, 14), k = r.kind || (/UNIT|AHU/i.test(r.n) && o.sized && Math.max(o.w, o.d) > 2.4 && Math.min(o.w, o.d) > 0.7 ? 'ahu' : null); o.k = k; { const ER = { db: /\b[A-Z]{0,3}DB[ -]?[\w./-]*\d/i, lv_board: /\b(E?S?MDB|E?MSB|MCC|ATS)[ -]?[\w./-]*/i, transformer: /\b(TR|TX|TRANSFORMER)[ -]?\d+/i, ups: /\bUPS[ -]?[\w./-]*/i, genset: /\b(DG|GEN\w*)[ -]?\d+/i, mv_board: /\b(RMU|HV|MV)[ -]?[\w./-]*/i, ctrl_panel: /\b(DDC|BMS|PLC|M?FACP)[ -]?[\w./-]*/i }[r.kind]; const q = r.label ? { t: r.label } : ER ? near(isFinite(r.cx) ? r.cx : r.x, isFinite(r.cy) ? r.cy : r.y, /transformer|genset/.test(k) ? 2.6 : 1.6, ER) : k && !/damper/.test(k) ? near(isFinite(r.cx) ? r.cx : r.x, isFinite(r.cy) ? r.cy : r.y, 1.4, new RegExp('\\b' + k.toUpperCase() + '[- ]?\\w*\\d', 'i')) : null, w = q && (ER || /[A-Z.\d-]*(?:AHU|FCU|VAV|CAV)[- ]?[\w-]+/i).exec(q.t); if (ELK[k]) { const kq = near(isFinite(r.cx) ? r.cx : r.x, isFinite(r.cy) ? r.cy : r.y, 2.5, /\d\s*(kVA|MVA)\b/i), m = kq && /([\d.,]+)\s*(k|M)VA/i.exec(kq.t); if (m) o.kva = parseFloat(m[1].replace(',', '')) * (/m/i.test(m[2]) ? 1000 : 1); } o.name = w ? w[0].trim() : String(r.n || '').split('$0$').pop().replace(/^(\*|A\$C).*/, ''); if (ELK[k] && !/\d/.test(o.name)) o.name = ''; }
        if (k === 'damper' || k === 'fire_damper') { const q = nearRun(X(r.x), Z(r.y), null, 1.2); if (!q) return; if (q.r.gaps.some((g) => Math.abs(g[0] - q.s) < 0.4)) return; const L = k === 'damper' ? 0.22 : 0.36; if (q.r.len < L + 0.1) return; o.run = q; o.L = L; const s = Math.max(L / 2 + 0.02, Math.min(q.r.len - L / 2 - 0.02, q.s)); o.s = s; q.r.gaps.push([s, L]); }
        if (o.k && !/damper/.test(o.k)) { const tw = out.find((e) => e.k === o.k && Math.hypot(e.x - o.x, e.z - o.z) < 0.5 * Math.max(0.3, Math.min(o.w, o.d, e.w, e.d))); if (tw) { if ((o.name || '').length > (tw.name || '').length) tw.name = o.name; return; } }   // the same unit drawn twice (an xref and its copy)
        out.push(o); });
      return out;
    }
    // ducts with fittings: radius elbows, reducers and branch take-offs between the drawn runs
    function ductwork(runs, PIPE) {
      const E = []; runs.forEach((r) => { const ux = (r.x1 - r.x0) / r.len, uz = (r.z1 - r.z0) / r.len; r.ux = ux; r.uz = uz; E.push({ r, e: 0, x: r.x0, z: r.z0, dx: -ux, dz: -uz }, { r, e: 1, x: r.x1, z: r.z1, dx: ux, dz: uz }); });
      const C = []; for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) { const A = E[i], Bq = E[j]; if (A.r === Bq.r || A.r.sys !== Bq.r.sys) continue; const W = Math.max(A.r.w, Bq.r.w), gx = Bq.x - A.x, gz = Bq.z - A.z, dist = Math.hypot(gx, gz); if (dist > (PIPE ? 1.2 : 2.4 * W + 2)) continue; const dot = A.dx * Bq.dx + A.dz * Bq.dz, cr = A.dx * Bq.dz - A.dz * Bq.dx;
        if (dot < -0.97) { const g = gx * A.dx + gz * A.dz, lat = Math.abs(gx * A.dz - gz * A.dx); if (g > -0.1 && g < (PIPE ? 1.2 : 2) && lat < 0.55 * W) C.push({ t: 'red', A, B: Bq, c: Math.abs(g) * 0.5 + lat * 0.5 }); continue; }
        if (Math.abs(cr) < 0.25) continue; const s = (gx * Bq.dz - gz * Bq.dx) / cr, s2 = (gx * A.dz - gz * A.dx) / cr; if (s > -0.8 * W && s2 > -0.8 * W && s < 1.7 * W + 0.4 && s2 < 1.7 * W + 0.4) C.push({ t: 'elb', A, B: Bq, s, s2, c: Math.abs(s) + Math.abs(s2) }); }
      E.forEach((A) => runs.forEach((r) => { if (r === A.r || r.sys !== A.r.sys) return; const cr = A.dx * r.uz - A.dz * r.ux; if (Math.abs(cr) < 0.35) return; const gx = r.x0 - A.x, gz = r.z0 - A.z, s = (gx * r.uz - gz * r.ux) / cr, v = (gx * A.dz - gz * A.dx) / cr; if (v < A.r.w * 0.35 || v > r.len - A.r.w * 0.35) return; const f = s - r.w / 2 / Math.abs(cr); if (f < -0.8 * r.w || f > 1) return; C.push({ t: 'tee', A, r, v, f, c: Math.abs(f) + 0.05 }); }));
      C.sort((a, b) => a.c - b.c); if (!PIPE) stats.fittings = 0; const fl = (x, y, z, dx, dz, w, h, rd) => { if (PIPE) return; const f = rd ? 0.02 : 0.03; if (rd) flanges.loft([-0.012, 0.012].map((k) => ({ x: x + dx * k, y, z: z + dz * k, nx: -dz, nz: dx, w: w + 2 * f, h: h + 2 * f })), true); else flanges.box(x - dx * 0.012, z - dz * 0.012, x + dx * 0.012, z + dz * 0.012, w + 2 * f, y - h / 2 - f, y + h / 2 + f); };
      const trim = (A, d) => { if (A.e) A.r.g1 = d; else A.r.g0 = d; A.x -= A.dx * d; A.z -= A.dz * d; };
      const arrow = (A) => (A.e === 1) !== A.r.flip;   // air leaves through this end
      C.forEach((c) => {
        const A = c.A; if (A.done || (c.B && c.B.done)) return; const r = A.r, rd = r.round;
        if (c.t === 'red') { const b = c.B, g = (b.x - A.x) * A.dx + (b.z - A.z) * A.dz, need = Math.max(0.12, Math.min(0.6, Math.abs(r.w - b.r.w) * 1.2)) - g; A.done = b.done = true; if (Math.abs(r.w - b.r.w) < 0.02 && Math.abs(r.h - b.r.h) < 0.02 && g < 0.1) { trim(A, -Math.max(0, g) / 2); trim(b, -Math.max(0, g) / 2); return; } if (need > 0) { const q = b.r.w < r.w ? b : A; trim(q, Math.min(need, q.r.len * 0.4)); }
          r.mb.loft([{ x: A.x, y: r.y, z: A.z, nx: -A.dz, nz: A.dx, w: r.w, h: r.h }, { x: b.x, y: b.r.y, z: b.z, nx: -A.dz, nz: A.dx, w: b.r.w, h: b.r.h }], rd && b.r.round); fl(A.x, r.y, A.z, A.dx, A.dz, r.w, r.h, rd); fl(b.x, b.r.y, b.z, b.dx, b.dz, b.r.w, b.r.h, b.r.round); stats[PIPE ? 'pipeFittings' : 'fittings']++; const P = [[A.x, r.y, A.z], [b.x, b.r.y, b.z]]; branchPaths0.push({ P: arrow(A) ? P : P.reverse(), sys: r.sys, rad: Math.max(0.035, Math.min(r.w, r.h) * 0.14) }); return; }
        if (c.t === 'elb') { const b = c.B, th = Math.acos(Math.max(-1, Math.min(1, -(A.dx * b.dx + A.dz * b.dz)))), tn = Math.tan(th / 2), want = (PIPE ? 1.5 : 0.8) * Math.max(r.w, b.r.w) * tn, t1 = Math.min(Math.max(0, want - c.s), r.len * 0.45), t2 = Math.min(Math.max(0, want - c.s2), b.r.len * 0.45), s = c.s + t1, s2 = c.s2 + t2, tl = Math.min(s, s2); if (tl < 0.05) return; A.done = b.done = true; trim(A, t1); trim(b, t2); const R = tl / tn, sg = Math.sign(A.dx * -b.dz - A.dz * -b.dx) || 1, n = 8, S = []; if (s - tl > 0.01) S.push({ x: A.x, z: A.z, k: 0, a: 0 }); const ox = A.x + A.dx * (s - tl), oz = A.z + A.dz * (s - tl);
          for (let i = 0; i <= n; i++) { const a = (th * i) / n, f = R * Math.sin(a), q = R * (1 - Math.cos(a)) * sg; S.push({ x: ox + A.dx * f - A.dz * q, z: oz + A.dz * f + A.dx * q, k: i / n, a: a * sg }); } if (s2 - tl > 0.01) S.push({ x: b.x, z: b.z, k: 1, a: th * sg });
          const Q = S.map((p) => { const cs = Math.cos(p.a), sn = Math.sin(p.a), dx = A.dx * cs - A.dz * sn, dz = A.dx * sn + A.dz * cs; return { x: p.x, z: p.z, y: r.y + (b.r.y - r.y) * p.k, nx: -dz, nz: dx, w: r.w + (b.r.w - r.w) * p.k, h: r.h + (b.r.h - r.h) * p.k }; }); r.mb.loft(Q, rd && b.r.round); fl(A.x, r.y, A.z, A.dx, A.dz, r.w, r.h, rd); fl(b.x, b.r.y, b.z, b.dx, b.dz, b.r.w, b.r.h, b.r.round); stats[PIPE ? 'pipeFittings' : 'fittings']++; const P = Q.map((p) => [p.x, p.y, p.z]); branchPaths0.push({ P: arrow(A) ? P : P.reverse(), sys: r.sys, rad: Math.max(0.035, Math.min(r.w, r.h) * 0.14) }); return; }
        // branch: 45° shoe against the side of the main duct
        A.done = true; const m = c.r, sh = Math.min(0.25, r.w * 0.5), gap = c.f, back = Math.max(0, sh + 0.05 - gap); if (back < r.len * 0.6) trim(A, back); const L = gap + (back < r.len * 0.6 ? back : 0) + 0.01, hh = Math.min(r.h, m.h), y = Math.max(m.y0 + hh / 2, Math.min(m.y1 - hh / 2, r.y)), up = m.flip ? 1 : -1, along = (m.ux * -A.dz + m.uz * A.dx) * up;   // the shoe opens towards the incoming air
        const ex = A.x + A.dx * L, ez = A.z + A.dz * L, sh2 = r.round ? 0 : Math.min(sh, L), o = (along * sh2) / 2; r.mb.loft([{ x: A.x, y: r.y, z: A.z, nx: -A.dz, nz: A.dx, w: r.w, h: r.h }, { x: ex - A.dx * sh2, y, z: ez - A.dz * sh2, nx: -A.dz, nz: A.dx, w: r.w, h: hh }, { x: ex - A.dz * o, y, z: ez + A.dx * o, nx: -A.dz, nz: A.dx, w: r.w + Math.abs(along) * sh2, h: hh }], r.round); fl(A.x, r.y, A.z, A.dx, A.dz, r.w, r.h, rd); stats[PIPE ? 'pipeFittings' : 'fittings']++;
      });
      E.forEach((A) => { A.r['free' + A.e] = !A.done; });
      if (!PIPE) joinAHU(E);
      runs.forEach((r) => {
        const a0 = r.g0, a1 = r.len - r.g1; r.x1 = r.x0 + r.ux * a1; r.z1 = r.z0 + r.uz * a1; r.x0 += r.ux * a0; r.z0 += r.uz * a0; r.len = Math.max(0.02, a1 - a0); const cuts = r.gaps.map(([s, L]) => [s - a0 - L / 2, s - a0 + L / 2]).sort((a, b) => a[0] - b[0]), seg = []; let p = 0; cuts.forEach(([a, b]) => { if (a > p) seg.push([p, a]); p = Math.max(p, b); }); if (p < r.len) seg.push([p, r.len]); r.off = a0;
        const S = (s) => ({ x: r.x0 + r.ux * s, y: r.y, z: r.z0 + r.uz * s, nx: -r.uz, nz: r.ux, w: r.w, h: r.h }); seg.forEach(([a, b]) => { if (b - a < 0.02) return; r.mb.loft([S(a), S(b)], r.round); if (r.round) { for (let s = a + 3; s < b - 0.3; s += 3) fl(r.x0 + r.ux * s, r.y, r.z0 + r.uz * s, r.ux, r.uz, r.w, r.h, true); } else { const f = r.cls.flange; for (let s = a + 1.2; s < b - 0.1; s += 1.2) { const x = r.x0 + r.ux * s, z = r.z0 + r.uz * s; flanges.box(x - r.ux * 0.012, z - r.uz * 0.012, x + r.ux * 0.012, z + r.uz * 0.012, r.w + 2 * f, r.y0 - f, r.y1 + f); } if (r.cls.mid) for (let s = a + 0.6; s < b - 0.1; s += 1.2) { const x = r.x0 + r.ux * s, z = r.z0 + r.uz * s; flanges.box(x - r.ux * 0.025, z - r.uz * 0.025, x + r.ux * 0.025, z + r.uz * 0.025, r.w + 0.1, r.y0 - 0.05, r.y1 + 0.05); } } });
      });
    }
    // riser from each air-handling unit on the floor to the nearest free end of its supply duct
    function joinAHU(E) {
      eq.filter((o) => o.k === 'ahu').forEach((o) => {
        const L = o.sized ? Math.max(o.w, o.d) : 4, { W, Hc } = ahuSize(o), a0 = o.w >= o.d ? o.a : o.a + Math.PI / 2; let b = null;
        [a0, a0 + Math.PI].forEach((a) => { const dx = Math.cos(a), dz = -Math.sin(a), x = o.x + dx * L / 2, z = o.z + dz * L / 2; E.forEach((A) => { if (A.done || (A.r.sys !== 'supply' && A.r.sys !== 'fresh') || A.dx * dx + A.dz * dz > -0.9) return; const gx = A.x - x, gz = A.z - z, f = gx * dx + gz * dz, l = Math.abs(gx * -dz + gz * dx), d = Math.abs(f) + l; if (f > -0.5 && f < 2.5 && l < Math.max(1, W / 2) && (!b || d < b.d)) b = { A, d, f, a, dx, dz, x, z }; }); });
        if (!b) return; o.rot = b.a; const { A, dx, dz } = b, r = A.r, yA = 0.16 + Hc / 2 + (Hc - 0.1) * 0.12, yB = r.y, R = Math.max(0.3, r.h * 0.75), need = 0.2 + 2 * R + 0.05 - b.f; if (Math.abs(yB - yA) < 2 * R) return; if (need > 0) { if (need > r.len * 0.5) return; if (A.e) r.g1 += need; else r.g0 += need; A.x -= A.dx * need; A.z -= A.dz * need; } A.done = true;
        const up = yB > yA ? 1 : -1, F = (A.x - b.x) * dx + (A.z - b.z) * dz, S = [], xm = F - R, add2 = (f, y, t) => S.push({ f, y, t }); add2(0.16, yA, 0); for (let i = 0; i <= 6; i++) { const t = (i / 6) * Math.PI / 2; add2(xm - R + R * Math.sin(t), yA + up * R * (1 - Math.cos(t)), t); } for (let i = 6; i >= 0; i--) { const t = (i / 6) * Math.PI / 2; add2(xm + R - R * Math.sin(t), yB - up * R * (1 - Math.cos(t)), t); }
        const lat = (A.x - b.x) * -dz + (A.z - b.z) * dx, n = S.length - 1, Q = S.map((p, i) => { const k = i / n, w = W * 0.5 + (r.w - W * 0.5) * Math.min(1, k * 2), h = Math.min(0.5 * Hc, 0.6) + (r.h - Math.min(0.5 * Hc, 0.6)) * Math.min(1, k * 2); return { x: b.x + dx * p.f - dz * lat * k, z: b.z + dz * p.f + dx * lat * k, y: p.y, nx: -dz, nz: dx, w, h, up: [-Math.sin(p.t) * up * dx, Math.cos(p.t), -Math.sin(p.t) * up * dz] }; });
        r.mb.loft(Q, false); stats.fittings++; branchPaths0.push({ P: Q.map((p) => [p.x, p.y, p.z]), sys: r.sys, rad: Math.max(0.035, Math.min(r.w, r.h) * 0.14) });
      });
    }
    // flexible ducts from the diffuser necks to the nearest duct of the same air
    function connectTerminals() {
      if (!runs.length) return; const lim = stats.flexDrawn ? 0.9 : 3.2; diffs.forEach((d) => {
        if (d.fed) return;
        const sy = d.k === 'S' ? ['supply', 'fresh'] : ['return', 'exhaust'], q = nearRun(d.x, d.z, sy, lim); if (!q) return; const r = q.r, y = H.ceiling + d.neck, D = Math.max(0.12, Math.min(0.3, 0.42 * Math.min(Math.max(d.w, 0.35), Math.max(d.d, 0.35)), r.h * 0.9)), A = [d.x, y, d.z]; let P;
        if (q.d < r.w / 2 + 0.05) { const yb = r.y0 + 0.01; if (yb - y < 0.02) return; P = [A, [d.x, yb, d.z]]; }
        else { const endw = (q.s < 0.02 && r.free0 && ((d.x - r.x0) * -r.ux + (d.z - r.z0) * -r.uz) > 0.1 ? -1 : q.s > r.len - 0.02 && r.free1 && ((d.x - r.x1) * r.ux + (d.z - r.z1) * r.uz) > 0.1 ? 1 : 0); let ox, oz, sx, sz; if (endw) { ox = r.ux * endw; oz = r.uz * endw; sx = q.px; sz = q.pz; } else { const g = Math.sign((d.x - q.px) * -r.uz + (d.z - q.pz) * r.ux) || 1; const s = Math.max(Math.min(D, r.len / 2), Math.min(r.len - Math.min(D, r.len / 2), q.s)); ox = -r.uz * g; oz = r.ux * g; sx = r.x0 + r.ux * s + ox * r.w / 2; sz = r.z0 + r.uz * s + oz * r.w / 2; }
          const S = [sx, r.y, sz], L = Math.hypot(d.x - sx, d.z - sz), e = Math.max(0.12, Math.min(0.5, L * 0.5)), B1 = [sx + ox * e, r.y, sz + oz * e], B2 = [d.x, Math.max(y + Math.min(0.35, L * 0.5), Math.min(r.y, y + 0.5)), d.z]; P = []; for (let i = 0; i <= 14; i++) { const t = i / 14, v = 1 - t; P.push([0, 1, 2].map((c) => v * v * v * A[c] + 3 * v * v * t * B2[c] + 3 * v * t * t * B1[c] + t * t * t * S[c])); } }
        const Q = []; for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(l / 0.07)); for (let k = 0; k < n; k++) Q.push([0, 1, 2].map((c) => a[c] + ((b[c] - a[c]) * k) / n)); } Q.push(P[P.length - 1]);
        let N = [1, 0, 0]; const S = Q.map((p, i) => { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, T = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l], k = N[0] * T[0] + N[1] * T[1] + N[2] * T[2]; let m = N.map((v, c) => v - k * T[c]), ml = Math.hypot(...m); if (ml < 1e-3) { m = [0, 0, 1]; ml = 1; } N = m.map((v) => v / ml); const up = [T[1] * N[2] - T[2] * N[1], T[2] * N[0] - T[0] * N[2], T[0] * N[1] - T[1] * N[0]], w = D * (i % 2 ? 1 : 0.93); return { x: p[0], y: p[1], z: p[2], nx: N[0], ny: N[1], nz: N[2], up, w, h: w }; });
        flexMesh.loft(S, true, false); stats.flex++; branchPaths.push({ P: d.k === 'S' ? P.slice().reverse() : P, sys: r.sys, rad: D * 0.18 }); });
      branchPaths0.forEach((b) => branchPaths.push(b));
    }
    // real parts from the catalogue (P2G): AHU, FCU, VAV, chiller, dampers …; merged per material, fans keep turning
    function placeEquipment() {
      const P2G = cfg.P2G || (typeof window !== 'undefined' && window.P2G) || G.P2G, cache = {}; let anim = 0; stats.unknownUnits = 0; stats.kinds = {};
      const face = (o, sy, ax) => { const q = nearRun(o.x, o.z, sy, 12); if (!q) return 1; return Math.sign((q.px - o.x) * Math.cos(ax) - (q.pz - o.z) * Math.sin(ax)) || 1; };
      eq.forEach((o) => {
        const long = Math.max(o.w, o.d), short = Math.min(o.w, o.d), aL = o.w >= o.d ? o.a : o.a + Math.PI / 2; let p = null, y = 0, rot = 0, nm = '', top = null, wall = null;
        if (o.k === 'ahu') { const { W, Hc } = ahuSize(o); let sec = ['mixing', 'filter', 'bag_filter', 'cooling_coil', 'fan']; if (o.sized && long < 2.6) sec = ['filter', 'cooling_coil', 'fan']; else if (long > 5.6) sec = ['mixing', 'filter', 'bag_filter', 'cooling_coil', 'heating_coil', 'humidifier', 'fan']; p = { type: 'ahu', size: [W, Hc, o.sized ? long : 4], params: { sections: sec } }; rot = o.rot !== undefined ? o.rot : face(o, ['supply', 'fresh'], aL) > 0 ? aL : aL + Math.PI; nm = 'Air-handling unit'; }
        else if (o.k === 'fcu') { p = { type: 'fcu', size: [o.sized ? Math.max(0.5, Math.min(2.2, long)) : 1.1], params: {} }; rot = aL - Math.PI / 2; if (face(o, ['supply'], rot) < 0) rot += Math.PI; y = H.ductBottom + 0.16; nm = 'Fan-coil unit'; }
        else if (o.k === 'cassette') { p = { type: 'fcu', size: [o.sized ? Math.min(1.2, long) : 0.95], params: { kind: 'cassette' } }; rot = o.a; y = H.ceiling - 0.005; nm = 'Cassette unit'; }
        else if (o.k === 'vav') { const q = nearRun(o.x, o.z, ['supply'], 2), w = q ? Math.min(q.r.w, q.r.h) : 0.2; p = { type: 'vav_box', size: [Math.max(0.12, Math.min(0.25, w, (H.slabAbove - H.ceiling - 0.2) / 2.1))], params: {} }; rot = q ? Math.atan2(-q.r.uz, q.r.ux) + (q.r.flip ? Math.PI : 0) : aL; y = q ? q.r.y : H.ductBottom + 0.2; if (q) { o.x = q.px; o.z = q.pz; } nm = 'VAV box'; }
        else if (o.k === 'damper' || o.k === 'fire_damper') { const r = o.run.r, s = o.s - r.off; p = { type: 'damper', size: r.round ? [r.w] : [r.w, r.h], params: { kind: o.k === 'damper' ? 'volume' : 'fire', wall: false, shape: r.round ? 'round' : 'rect' } }; o.x = r.x0 + r.ux * s; o.z = r.z0 + r.uz * s; y = r.y; rot = Math.atan2(-r.uz, r.ux); nm = o.k === 'damper' ? 'Volume damper' : 'Fire damper'; }
        else if (o.k === 'chiller') { p = { type: 'chiller', size: [o.sized ? Math.max(1.5, long) : 3.6], params: { kind: /AIR|ACC/i.test(o.n) ? 'air_cooled' : 'screw' } }; rot = aL; nm = 'Chiller'; }
        else if (o.k === 'boiler') { p = { type: 'fire_tube_boiler', size: [Math.max(0.6, Math.min(3, short * 0.8)), Math.max(1.5, long * 0.7)], params: {} }; rot = aL; nm = 'Boiler'; }
        else if (o.k === 'cooling_tower') { const b = o.sized ? Math.max(1.2, short) : 2.5; p = { type: 'cooling_tower', size: [o.sized ? long : b, b, b * 1.2], params: {} }; rot = aL; nm = 'Cooling tower'; }
        else if (o.k === 'pump') { p = { type: 'pump', size: [], params: {} }; rot = aL; nm = 'Pump'; }
        else if (ELK[o.k]) {
          const K = o.k, wl = wallAt(o.x, o.z, K === 'db' || K === 'vsd' || K === 'ctrl_panel' ? 0.9 : 0), aw = aL; let W = Math.max(0.3, o.sized ? long : 0.8), D = Math.max(0.15, o.sized ? short : 0.6); const inside = roofed(o.x, o.z); wall = wl;
          const away = wallAt(o.x, o.z, 4), fr = away ? Math.sign(Math.sin(aw) * away.nx + Math.cos(aw) * away.nz) || 1 : 1; rot = wl ? Math.atan2(wl.nx, wl.nz) : fr > 0 ? aw : aw + Math.PI;
          if (wl) { o.x = wl.x; o.z = wl.z; }
          const out = (d) => { if (wl) { o.x += wl.nx * d; o.z += wl.nz * d; } };
          if (K === 'db') { p = { type: 'distribution_board', size: [], params: { ways: W > 0.75 ? 12 : 8 } }; out(0.075); y = 0.95; top = 0.85; nm = 'Distribution board'; }
          else if (K === 'vsd') { p = { type: 'vsd', size: [0.33], params: { waves: false } }; out(0.17); y = 1; top = 1; nm = 'Variable-speed drive'; }
          else if (K === 'ctrl_panel') { p = { type: 'plc_panel', size: [Math.min(1, Math.max(0.6, W)), 1.2, 0.3], params: {} }; out(0.15); y = 0.7; top = 1.35; nm = /FACP/i.test(o.n) ? 'Fire alarm panel' : 'Control panel'; }
          else if (K === 'lv_board' || K === 'mv_board') { const lv = K === 'lv_board', hh = lv ? 2.2 : 2.3; if (!o.sized) { W = lv ? 2.4 : 2.25; D = lv ? 0.8 : 1.2; } p = { type: 'switchgear', size: [W, hh, Math.max(0.4, D)], params: { kind: lv ? 'lv' : 'mv', panels: Math.max(1, Math.round(W / (lv ? 0.7 : 0.75))) } }; y = hh / 2; top = hh / 2 + 0.2; nm = lv ? (/MCC/i.test(o.n + o.name) ? 'Motor control centre' : /SMDB/i.test(o.n + o.name) ? 'Sub-main board' : 'Main low-voltage board') : 'MV switchgear'; }
          else if (K === 'transformer') { const kva = o.kva || 1000, kq = Math.pow(kva / 1000, 0.3); if (!o.sized) { W = 1.8 * kq; D = 1.1 * kq; } const hh = Math.min(1.8 * kq, inside ? H.slabAbove - 1 : 9); p = { type: 'transformer', size: [W, hh, D], params: inside ? { kva, kind: 'dry' } : { kva } }; y = hh / 2 + 0.05; top = hh / 2 + 0.4; nm = 'Transformer' + (o.kva ? ' ' + o.kva + ' kVA' : ''); }
          else if (K === 'genset') { const kva = o.kva || (o.sized ? (long < 2.6 ? 100 : long < 3.4 ? 400 : long < 4.2 ? 1000 : 1500) : 1000); p = { type: 'genset', size: [], params: { cylinders: kva <= 120 ? 4 : kva <= 600 ? 6 : kva <= 1100 ? 8 : kva <= 1600 ? 12 : 16 } }; top = 2.3; nm = 'Generator set' + (o.kva ? ' ' + o.kva + ' kVA' : ''); }
          else if (K === 'ups') { p = { type: 'ups', size: [], params: {} }; top = 2.2; nm = 'UPS'; }
          else { p = { type: 'capacitor_bank', size: [W, 2, D], params: {} }; y = 1; top = 1.2; nm = 'Capacitor bank'; }
          if (trays.length && !/transformer|genset/.test(K)) trayDrop(o, y + top - (/board/.test(K) ? 0.2 : 0.15), trays);
        }
        const kn = (nm || 'Other unit').replace(/ [\d.]+ kVA$/, ''); stats.kinds[kn] = (stats.kinds[kn] || 0) + 1;
        if (o.k !== 'damper' && o.k !== 'fire_damper') labels.push({ text: nm ? nm + (o.name && o.name.length < 22 ? (new RegExp('FCU|AHU|VAV|DB|UPS|MCC').test(o.name) ? ' ' : ' · ') + o.name : '') : o.name || 'Unit', pos: [o.x, y + (top != null ? top : o.k === 'ahu' ? p.size[1] + 0.35 : 0.6) + (p ? 0 : H.ductBottom), o.z], kind: ELK[o.k] ? 'board' : 'duct', unit: true });
        if (!p || !P2G || !P2G.TYPES.includes(p.type)) { if (!nm) stats.unknownUnits++; mEq.box(o.x - (o.w / 2) * Math.cos(o.a), o.z + (o.w / 2) * Math.sin(o.a), o.x + (o.w / 2) * Math.cos(o.a), o.z - (o.w / 2) * Math.sin(o.a), o.d, H.ductBottom, H.ductBottom + 0.38); return; }
        const key = JSON.stringify([p.type, p.size.map((v) => Math.round(v * 50) / 50), p.params]); p.size = p.size.map((v) => Math.round(v * 1000) / 1000); let c = cache[key]; if (!c) { c = cache[key] = bake(P2G, p); if (c && !ELK[o.k]) c.st.concat(...c.mv.map((q) => q.ms)).forEach((m) => { m.material = deep(m.material); }); } if (!c) return; const g = new THREE.Group(); g.name = nm + (o.name ? ' ' + o.name : ''); { const hang = y > H.ceiling - 0.1, cap = H.slabAbove - 0.05, b = c.box || (c.box = c.st.concat(...c.mv.map((q) => q.ms)).reduce((k, m) => { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); return c.st.includes(m) ? k.union(m.geometry.boundingBox) : k; }, new THREE.Box3())); if (hang && y + b.max.y > cap) y = Math.max(H.ceiling + 0.02 - b.min.y, cap - b.max.y); else if (!hang && y + b.max.y > cap - 0.1 && roofed(o.x, o.z)) g.scale.setScalar((cap - 0.1 - y) / b.max.y); }
        g.position.set(o.x, y, o.z); g.rotation.y = rot; c.st.forEach((m) => g.add(new THREE.Mesh(m.geometry, m.material)));
        c.mv.forEach((q) => { const h = new THREE.Group(); q.parent.decompose(h.position, h.quaternion, h.scale); const n = new THREE.Group(); n.name = q.name; n.position.copy(q.pos); n.quaternion.copy(q.quat); n.scale.copy(q.scale); q.ms.forEach((m) => n.add(new THREE.Mesh(m.geometry, m.material))); h.add(n); g.add(h); if (anim < 40) { eqTracks.T = q.T; eqTracks.push(new THREE.QuaternionKeyframeTrack(n.uuid + '.quaternion', q.track.times, q.track.values)); } }); anim += c.mv.length; (ELK[o.k] ? gPow : gEq).add(g);
        eqParts.push({ type: p.type, label: g.name, size: p.size, pos: [o.x, y, o.z].map((v) => Math.round(v * 1000) / 1000), rot: [0, Math.round((rot * 1800) / Math.PI) / 10, 0], params: p.params });
      });
    }
    // the wall face nearest to a point: where a board or a socket is fixed, and the direction it looks
    function wallAt(x, z, max) { let b = null; wallLines.forEach((p) => { const dx = p.x1 - p.x0, dz = p.z1 - p.z0, l2 = dx * dx + dz * dz; if (l2 < 0.04) return; const s = Math.max(0, Math.min(1, ((x - p.x0) * dx + (z - p.z0) * dz) / l2)), px = p.x0 + dx * s, pz = p.z0 + dz * s, l = Math.sqrt(l2), g = Math.sign((x - px) * -dz + (z - pz) * dx) || 1, nx = (-dz / l) * g, nz = (dx / l) * g, d = Math.hypot(x - px, z - pz) - p.w / 2; if (d < (b ? b.d : max)) b = { d, nx, nz, x: px + (nx * p.w) / 2, z: pz + (nz * p.w) / 2 }; }); return b; }
    // inside the building? (walls on at least three of the four sides)
    function roofed(x, z) { let n = 0; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => { if (wallLines.some((p) => { const X0 = p.x0 - x, Z0 = p.z0 - z, X1 = p.x1 - x, Z1 = p.z1 - z, c0 = X0 * b - Z0 * a, c1 = X1 * b - Z1 * a; if (c0 * c1 > 0 || c0 === c1) return false; const f = c0 / (c0 - c1); return (X0 + (X1 - X0) * f) * a + (Z0 + (Z1 - Z0) * f) * b > 0; })) n++; }); return n >= 3; }
    // light fittings with frame, glowing face and driver; exit signs and high bays from the catalogue
    function lightFitting(o, code) {
      const open = plant && plant.has(o.x, o.z), y = H.ceiling - 0.022, n = String(o.n || ''), long = Math.max(o.w, o.d), short = Math.min(o.w, o.d), a = o.w >= o.d ? o.a : o.a + Math.PI / 2, c = Math.cos(a), s = -Math.sin(a), kd = code === 'EXIT' || /EXIT/i.test(n) ? 'exit' : /HIGH ?_?-?BAY/i.test(n) ? 'highbay' : long > 0.45 && short < 0.22 ? 'batten' : short >= 0.25 ? 'panel' : 'downlight';
      stats.lightKinds[kd] = (stats.lightKinds[kd] || 0) + 1; if (kd !== 'exit') { const d = code && LEG[code]; lamps.push({ x: o.x, z: o.z, c, s, long, kd, y: kd === 'highbay' ? H.slabAbove - 0.6 : y, lm: d ? (d.perM ? d.lm * long : d.lm) : kd === 'panel' ? Math.min(9000, 10000 * long * short) : kd === 'batten' ? 2200 * long : kd === 'highbay' ? 18000 : 1100, n: d ? d.n : kd === 'downlight' ? 2 : 1 }); book(code || kd, d, 1, long); } const bar = (mb, u0, u1, v, w, y0, y1) => mb.box(o.x + c * u0 - s * v, o.z + s * u0 + c * v, o.x + c * u1 - s * v, o.z + s * u1 + c * v, w, y0, y1), drum = (mb, dia, y0, y1) => mb.loft([y0, y1].map((yy) => ({ x: o.x, y: yy, z: o.z, nx: 1, nz: 0, up: [0, 0, 1], w: dia, h: dia })), true);
      if (kd === 'exit' || kd === 'highbay') { const wl = kd === 'exit' && wallAt(o.x, o.z, 0.6); const rot = wl ? Math.atan2(wl.nx, wl.nz) : -Math.atan2(s, c), g = instance({ type: 'light_fitting', size: [], params: { kind: kd, beam: false } }, 'Light ' + kd); if (g) { g.position.set(o.x, kd === 'exit' ? (wl ? H.exit : Math.max(H.exit - 0.1, H.ceiling - 0.42)) : H.slabAbove - 0.6, o.z); g.rotation.y = rot; gLt.add(g); } return; }
      if (kd === 'panel') { const f = 0.018, L = long / 2, D = short / 2; bar(mFr, -L, L, D - f / 2, f, y - 0.012, y + 0.03); bar(mFr, -L, L, -D + f / 2, f, y - 0.012, y + 0.03); bar(mFr, -L, -L + f, 0, short - 2 * f, y - 0.012, y + 0.03); bar(mFr, L - f, L, 0, short - 2 * f, y - 0.012, y + 0.03); bar(mLt, -L + f, L - f, 0, short - 2 * f, y - 0.009, y + 0.004); bar(mFr, -0.12, 0.12, 0, 0.05, y + 0.05, y + 0.085); }
      if (open && kd !== 'highbay') [-1, 1].forEach((g) => bar(mFr, g * long * 0.4 - 0.004, g * long * 0.4 + 0.004, 0, 0.008, y + 0.03, H.slabAbove));
      if (kd === 'panel') return;
      if (kd === 'batten') { const w = Math.max(0.05, short); bar(mFr, -long / 2, long / 2, 0, w, y - 0.03, y); bar(mLt, -long / 2 + 0.02, long / 2 - 0.02, 0, w * 0.8, y - 0.055, y - 0.03); }
      else { const d = Math.max(0.09, Math.min(0.25, long)); drum(mFr, d, y - 0.006, y + 0.004); drum(mLt, d * 0.76, y - 0.009, y - 0.005); drum(mFr, d * 0.7, y + 0.004, y + 0.09); }
    }
    function instance(p, nm) { const P2G = cfg.P2G || (typeof window !== 'undefined' && window.P2G) || G.P2G; if (!P2G || !P2G.TYPES.includes(p.type)) return null; const key = JSON.stringify(p), C = instance.c && instance.r === root ? instance.c : (instance.r = root, instance.c = {}), b = C[key] || (C[key] = bake(P2G, p)); if (!b) return null; const g = new THREE.Group(); g.name = nm; b.st.forEach((m) => g.add(new THREE.Mesh(m.geometry, m.material))); return g; }
    // sockets, switches, data outlets, call points on the nearest wall; floor boxes in the floor; detectors on the ceiling
    function placeDevices() {
      (txtBy.thermostat || []).filter((t) => /^T\w{0,2}$/i.test(t.t.trim())).forEach((t, i) => { const x = X(t.x), z = Z(t.y), wl = wallAt(x, z, 0.9), g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.025), mats.top), d = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.004), mats.screen); if (outside(x, z)) return; d.position.set(0, 0.02, 0.014); g.add(m, d); g.name = 'Thermostat ' + (i + 1); g.position.set(wl ? wl.x : x, 1.4, wl ? wl.z : z); if (wl) g.rotation.y = Math.atan2(wl.nx, wl.nz); gDev.add(g); stats.kinds.Thermostat = (stats.kinds.Thermostat || 0) + 1; });
      stats.devices = 0; const DN = { socket: 'Socket outlet', switch: 'Light switch', data: 'Data outlet', floor_box: 'Floor box', smoke: 'Smoke detector', call_point: 'Fire alarm call point' };
      (insBy.device || []).forEach((r) => {
        let k = DEV[r.kind] ? r.kind : null; const n = ' ' + String(r.n).toUpperCase().replace(/[^A-Z0-9]+/g, ' ') + ' ', ln = flat.layers[r.L]; if (!k && / (SD|HD|MSD) /.test(n)) k = 'smoke'; if (!k) { const q = L2G.blockKind(ln); k = DEV[q] ? q : /SWCH/i.test(ln) ? 'switch' : /POWR|POWER|RECEPT|OUTLET/i.test(ln) ? 'socket' : /ALARM|DETECT/i.test(ln) ? 'smoke' : null; } if (!k) return;
        const o = place(r, 0.15, 1.2), wl = k === 'smoke' || k === 'floor_box' ? null : wallAt(o.x, o.z, 0.7); if (!wl && k === 'socket') k = 'floor_box'; if (!wl && (k === 'switch' || k === 'data' || k === 'call_point')) return; const gm = /(\d) ?G(ANG)?\b/i.exec(n), g = instance({ type: 'wiring_device', size: [], params: Object.assign({ kind: k === 'smoke' ? 'smoke_detector' : k }, k === 'switch' ? { gangs: gm ? +gm[1] : 1 } : k === 'floor_box' ? { open: false } : {}) }, DN[k]); if (!g) return;
        const hy = k === 'switch' ? H.switch : k === 'call_point' ? H.callPoint : H.socket; if (wl) { g.position.set(wl.x, hy, wl.z); g.rotation.y = Math.atan2(wl.nx, wl.nz); } else { g.position.set(o.x, k === 'smoke' ? (plant && plant.has(o.x, o.z) ? H.slabAbove - 0.02 : H.ceiling - 0.004) : 0.004, o.z); g.rotation.y = o.a; } if (k === 'floor_box') g.position.y = 0.01;
        (k === 'smoke' ? gLt : gDev).add(g); stats.devices++; stats.kinds[DN[k]] = (stats.kinds[DN[k]] || 0) + 1; });
    }
    // cable trays: two parallel lines (or one closed strip) become a ladder with cables, joined at corners and tees, under the slab
    function cableTrays() {
      stats.trays = 0; stats.trayLen = 0; const S = byRole.tray || []; if (!S.length) return []; const R = pairs(S.filter((s) => s.len > 1.2), 0.05, 1.05, 0.3, {}).concat(pairs(S, 0.05, 1.05, 0.3, {})).map((p) => ({ x0: p.x0, z0: p.z0, x1: p.x1, z1: p.z1, w: p.w })); const ln = (q) => Math.hypot(q.x1 - q.x0, q.z1 - q.z0);
      // the same stretch found twice (inner lines of the rungs): keep the widest
      const T = []; R.sort((a, b) => b.w - a.w).forEach((q) => { const l = ln(q), ux = (q.x1 - q.x0) / l, uz = (q.z1 - q.z0) / l; if (l < q.w * 0.6 || T.some((k) => { const L = ln(k), vx = (k.x1 - k.x0) / L, vz = (k.z1 - k.z0) / L; if (Math.abs(ux * vz - uz * vx) > 0.1) return false; const mx = (q.x0 + q.x1) / 2 - k.x0, mz = (q.z0 + q.z1) / 2 - k.z0, a = mx * vx + mz * vz; return Math.abs(-mx * vz + mz * vx) < k.w / 2 && a > -0.05 && a < L + 0.05; })) return; T.push(Object.assign(q, { ux, uz, e0: false, e1: false })); });
      T.forEach((q) => [0, 1].forEach((e) => { const x = e ? q.x1 : q.x0, z = e ? q.z1 : q.z0, dx = e ? q.ux : -q.ux, dz = e ? q.uz : -q.uz; let best = null; T.forEach((k) => { if (k === q) return; const cr = dx * k.uz - dz * k.ux; if (Math.abs(cr) < 0.3) return; const gx = k.x0 - x, gz = k.z0 - z, s = (gx * k.uz - gz * k.ux) / cr, v = (gx * dz - gz * dx) / cr, m = Math.max(q.w, k.w) * 1.3 + 0.25; if (s < -k.w || s > m || v < -m || v > ln(k) + m) return; if (!best || s < best.s) best = { s, k }; }); if (best) { const s = best.s + best.k.w / 2; if (e) { q.x1 += dx * s; q.z1 += dz * s; } else { q.x0 += dx * s; q.z0 += dz * s; } } }));
      const mT = Mesh('Cable trays', mats.tray), mC = Mesh('Power cables', mats.power), mO = Mesh('Power cables, orange', mats.powerR); let y = H.slabAbove - 0.55; runs.forEach((d) => { if (T.some((q) => Math.min(q.x0, q.x1) - q.w < Math.max(d.x0, d.x1) + d.w / 2 && Math.max(q.x0, q.x1) + q.w > Math.min(d.x0, d.x1) - d.w / 2 && Math.min(q.z0, q.z1) - q.w < Math.max(d.z0, d.z1) + d.w / 2 && Math.max(q.z0, q.z1) + q.w > Math.min(d.z0, d.z1) - d.w / 2)) y = Math.max(y, d.y1 + 0.06); }); y = Math.min(y, H.slabAbove - 0.16);
      T.forEach((q) => { q.ax = q.x0; q.az = q.z0; q.bx = q.x1; q.bz = q.z1; q.len = ln(q); q.y = y; const n = [-q.uz, q.ux], at = (s, v) => [q.x0 + q.ux * s + n[0] * v, q.z0 + q.uz * s + n[1] * v], bar = (mb, s0, s1, v, w, y0, y1) => { const A = at(s0, v), B = at(s1, v); mb.box(A[0], A[1], B[0], B[1], w, y0, y1); }, hw = q.w / 2; [-1, 1].forEach((g) => bar(mT, 0, q.len, g * (hw - 0.006), 0.012, y, y + 0.09)); for (let s = 0.15; s < q.len; s += 0.3) bar(mT, s - 0.015, s + 0.015, 0, q.w - 0.024, y + 0.008, y + 0.022); const m = Math.max(1, Math.min(7, Math.floor((q.w - 0.05) / 0.055))); for (let i = 0; i < m; i++) bar(i % 4 === 2 ? mO : mC, 0, q.len, (i - (m - 1) / 2) * 0.05, 0.028, y + 0.023, y + 0.051); for (let s = 0.75; s < q.len; s += 1.5) [-1, 1].forEach((g) => bar(mT, s - 0.005, s + 0.005, g * (hw + 0.012), 0.01, y - 0.02, H.slabAbove)); for (let s = 0.75; s < q.len; s += 1.5) bar(mT, s - 0.02, s + 0.02, 0, q.w + 0.06, y - 0.025, y); stats.trays++; stats.trayLen += q.len; });
      stats.trayLen = Math.round(stats.trayLen); add(gDuct, mT); add(gDuct, mC); add(gDuct, mO); return T;
    }
    // cables from the nearest tray down to a board
    function trayDrop(o, y0, T) { let b = null; T.forEach((q) => { const s = Math.max(0, Math.min(q.len, (o.x - q.ax) * q.ux + (o.z - q.az) * q.uz)), x = q.ax + q.ux * s, z = q.az + q.uz * s, d = Math.hypot(o.x - x, o.z - z); if (d < (b ? b.d : 3.5)) b = { d, x, z, y: q.y, w: q.w, ux: q.ux, uz: q.uz }; }); if (!b || b.y < y0) return; const mT = Mesh('Cable drop', mats.tray), mC = Mesh('Cables of the drop', mats.power), w = 0.15; mT.box(o.x - w / 2, o.z, o.x + w / 2, o.z, 0.012, y0, b.y + 0.02); mC.box(o.x - w / 2 + 0.02, o.z + 0.016, o.x + w / 2 - 0.02, o.z + 0.016, 0.024, y0, b.y + 0.05); if (b.d > 0.05) { const k = (o.x - b.x) * b.ux + (o.z - b.z) * b.uz, cx2 = b.x + b.ux * k, cz2 = b.z + b.uz * k; [[o.x, o.z, cx2, cz2], [cx2 + b.ux * Math.sign(k) * w / 2, cz2 + b.uz * Math.sign(k) * w / 2, b.x, b.z]].forEach(([p, q, e, g]) => { if (Math.hypot(p - e, q - g) < 0.06) return; mT.box(p, q, e, g, w, b.y, b.y + 0.012); mC.box(p, q, e, g, w - 0.04, b.y + 0.012, b.y + 0.04); }); } add(gDuct, mT); add(gDuct, mC); }
    // furniture: blocks by name, size and shape; loose closed outlines become tables and counters
    function placeFurniture() {
      stats.furniture = {}; const B = insBy.furniture || []; if (!B.length && !(byRole.furniture || []).length) return; const gF = new THREE.Group(); gF.name = 'Furniture'; gShell.add(gF);
      const mW = Mesh('Table tops', mats.wood), mFa = Mesh('Chairs', mats.fabric), mSo = Mesh('Sofas and armchairs', mats.sofa), mSt = Mesh('Furniture legs', mats.steelF), mLe = Mesh('Plants', mats.leaf), mPo = Mesh('Plant pots', mats.pot), mSc = Mesh('Screens', mats.screen), mTop = Mesh('White table tops and cabinets', mats.top), mBox = Mesh('Planter boxes', mats.planter), n1 = (k) => (stats.furniture[k] = (stats.furniture[k] || 0) + 1), cov = [], T = [], Ch = [], cutF = Infinity;
      const drum = (mb, x, z, d, y0, y1, d2) => mb.loft([[y0, d], [y1, d2 || d]].map(([y, q]) => ({ x, y, z, nx: 1, nz: 0, up: [0, 0, 1], w: q, h: q })), true);
      // real objects (props/, NVIDIA SimReady): x, z on the floor, looking to (fx, fz); false = not loaded, the caller draws a plain shape
      const PG = cfg.P2G || (typeof window !== 'undefined' && window.P2G) || G.P2G, prop = (id, x, z, fx, fz, sc, y) => { if (!PG || !PG.PROPS || !PG.PROPS[id]) return false; const g = instance({ type: 'prop', size: [], params: { item: id } }, PG.PROPDEF[id].name); if (!g) return false; g.position.set(x, y || 0, z); g.rotation.y = Math.atan2(fx, fz); if (sc) g.scale.set(...sc); gF.add(g); return true; };
      const size = (id) => { const d = PG && PG.PROPDEF && PG.PROPDEF[id]; return d ? (d.turn ? [d.size[2], d.size[1], d.size[0]] : d.size) : [1, 1, 1]; };
      // chairs drawn with loose lines: small groups of lines that touch each other, on one layer
      { const own = new Uint8Array(flat.segL.length), cell = 0.035 / u, byL = new Map(); B.forEach((r) => own.fill(1, r.s0, r.s1)); (byRole.furniture || []).forEach((q) => { if (own[q.i] || q.len > 0.62) return; let a = byL.get(q.L); if (!a) byL.set(q.L, (a = [])); a.push(q.i); });
        byL.forEach((A) => { if (A.length < 20) return; const g = new Map(), cs = A.map((i) => { const k = i * 4, x0 = flat.seg[k], y0 = flat.seg[k + 1], dx = flat.seg[k + 2] - x0, dy = flat.seg[k + 3] - y0, n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / cell)), out = []; for (let j = 0; j <= n; j++) { const c = Math.floor((x0 + (dx * j) / n) / cell) + ',' + Math.floor((y0 + (dy * j) / n) / cell); if (out[out.length - 1] !== c) out.push(c); } return out; }); cs.forEach((c, q) => c.forEach((k) => { const l = g.get(k); l ? l.push(q) : g.set(k, [q]); }));
          const seen = new Uint8Array(A.length); for (let q = 0; q < A.length; q++) { if (seen[q]) continue; const st = [q], M = []; seen[q] = 1; while (st.length) { const c = st.pop(); M.push(A[c]); cs[c].forEach((k) => { const [a, b] = k.split(',').map(Number); for (let e = -1; e <= 1; e++) for (let f = -1; f <= 1; f++) (g.get((a + e) + ',' + (b + f)) || []).forEach((w) => { if (!seen[w]) { seen[w] = 1; st.push(w); } }); }); }
            if (M.length < 16) continue; let L = 0, an = 0; M.forEach((i) => { const dx = flat.seg[i * 4 + 2] - flat.seg[i * 4], dy = flat.seg[i * 4 + 3] - flat.seg[i * 4 + 1], l = Math.hypot(dx, dy); if (l > L) { L = l; an = Math.atan2(dy, dx); } }); const c = Math.cos(an), d = Math.sin(an); let x0 = 1e18, x1 = -1e18, y0 = 1e18, y1 = -1e18; M.forEach((i) => [0, 2].forEach((k) => { const x = flat.seg[i * 4 + k], y = flat.seg[i * 4 + k + 1], p = x * c + y * d, q2 = -x * d + y * c; x0 = Math.min(x0, p); x1 = Math.max(x1, p); y0 = Math.min(y0, q2); y1 = Math.max(y1, q2); }));
            const w = (x1 - x0) * u, h = (y1 - y0) * u; if (Math.min(w, h) < 0.4 || Math.max(w, h) > 0.86) continue; const px = (x0 + x1) / 2, py = (y0 + y1) / 2; B.push({ n: 'LOOSE CHAIR', list: M, s0: 0, s1: M.length, cx: px * c - py * d, cy: px * d + py * c, r: an, lw: x1 - x0, lh: y1 - y0 }); } }); }
      const it = B.filter((r) => r.lw > 0 && r.lh > 0).map((r) => {
        if (!r.list) cov.push([r.s0, r.s1]); const c = Math.cos(r.r), s = Math.sin(r.r), o = { r, x: X(r.cx), z: Z(r.cy), w: r.lw * u, d: r.lh * u, n: r.s1 - r.s0, N: ' ' + String(r.n).split('$0$').pop().toUpperCase().replace(/[^A-Z0-9]+/g, ' ') + ' ', ux: c, uz: -s }; // u = the block's x axis on the floor, v = (uz, -ux) its y axis
        // is it the same when mirrored? (chairs and sofas are, plants are not); where is most of the ink (the back of a chair)?
        const Q = new Set(), pt = []; for (let i = r.s0; i < r.s1 && pt.length < 6000; i++) { const k = (r.list ? r.list[i] : i) * 4, x0 = flat.seg[k] - r.cx, y0 = flat.seg[k + 1] - r.cy, x1 = flat.seg[k + 2] - r.cx, y1 = flat.seg[k + 3] - r.cy, m = Math.max(1, Math.min(60, Math.ceil((Math.hypot(x1 - x0, y1 - y0) * u) / 0.03))); for (let j = 0; j < m; j++) { const x = x0 + ((x1 - x0) * (j + 0.5)) / m, y = y0 + ((y1 - y0) * (j + 0.5)) / m, a = (x * c + y * s) * u, b = (-x * s + y * c) * u; pt.push([a, b]); Q.add(Math.round(a / 0.04) + ',' + Math.round(b / 0.04)); } }
        const hit = (a, b) => { const i = Math.round(a / 0.04), j = Math.round(b / 0.04); for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) if (Q.has((i + p) + ',' + (j + q))) return 1; return 0; }; let A = 0, C = 0, ma = 0, mb = 0; pt.forEach(([a, b]) => { A += hit(-a, b); C += hit(a, -b); ma += a; mb += b; }); const m = pt.length || 1; o.su = A / m; o.sv = C / m; o.ma = ma / m; o.mb = mb / m; return o;
      }).filter((o) => Math.max(o.w, o.d) > 0.25 && Math.max(o.w, o.d) < 8);
      it.forEach((o) => {
        const l = Math.max(o.w, o.d), q = Math.min(o.w, o.d), sy = Math.max(o.su, o.sv), N = o.N, few = o.n <= 12, has = (re) => re.test(N);
        o.k = o.r.desk ? 'table' : few && l < 0.45 ? null : !few && l > 1.3 && q > 0.3 && q < 1 && o.n > 900 ? 'planter' : o.n > 120 && l > 0.5 && l < 0.8 && q > 0.24 && q < 0.45 ? 'computer' : l > 1.25 && l < 2.6 && q > 0.6 && q < 1.1 && !few === false && o.n >= 8 && Math.abs(o.su - o.sv) > 0.12 ? 'sofa' : has(/CHAIR|STOOL|SEAT\b/) ? 'chair' : has(/SOFA|COUCH|LOUNGE/) ? 'sofa' : has(/PLANT|TREE|FLOWER|POT\b/) ? 'plant' : has(/TABLE|DESK|\bTBL|COUNTER/) ? 'table' : has(/\bTV\b|SCREEN|MONITOR/) ? 'screen' : has(/CABINET|LOCKER|SHEL[FV]|CUPBOARD|WARDROBE|CREDENZA|STORAGE/) ? 'cabinet' : has(/PRINTER|FRIDGE|COPIER/) ? 'cabinet' : o.r.f3 && l < 0.85 ? 'chair'
          : q < 0.28 ? (l > 0.7 ? 'screen' : null) : l <= 0.95 ? (o.n <= 48 && (few || (l - q < 0.04 && o.n >= 20 && o.n < 60 && sy > 0.97)) ? 'table' : sy < 0.83 ? 'plant' : l > 0.73 && q > 0.65 ? 'armchair' : 'chair') : l < 1.3 && !few && sy < 0.83 ? 'plant' : l >= 1.3 && q >= 0.6 && q <= 1.15 && o.n > 25 && sy > 0.88 && l < 4 ? 'sofa' : 'table';
        if (o.k === 'table' || o.k === 'cabinet') T.push(o);
      });
      // loose outlines
      cov.sort((a, b) => a[0] - b[0]); const inBlk = (i) => { let a = 0, b = cov.length - 1; while (a <= b) { const m = (a + b) >> 1; if (i < cov[m][0]) b = m - 1; else if (i >= cov[m][1]) a = m + 1; else return true; } return false; };
      const loose = [], R = ringsOf('furniture', 0.08, inBlk), done = []; R.forEach((q) => { if (q.a > 40 || done.some((k) => inPoly(k.p, q.p[0][0], q.p[0][1]) || Math.abs(k.a - q.a) < 0.02 * q.a && Math.hypot(k.p[0][0] - q.p[0][0], k.p[0][1] - q.p[0][1]) < 0.05)) return; done.push(q); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; q.p.forEach((p) => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }); let per = 0; q.p.forEach((p, i) => { const b = q.p[(i + 1) % q.p.length]; per += Math.hypot(b[0] - p[0], b[1] - p[1]); }); const thick = (2 * q.a) / per; if (Math.min(x1 - x0, z1 - z0) < 0.12 || thick < 0.1) return;
        // the piece in its own directions
        let el = 0, vx = 1, vz = 0; q.p.forEach((p, i) => { const b = q.p[(i + 1) % q.p.length], l = Math.hypot(b[0] - p[0], b[1] - p[1]); if (l > el + 1e-3) { el = l; vx = (b[0] - p[0]) / l; vz = (b[1] - p[1]) / l; } }); let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; q.p.forEach((p) => { const a = p[0] * vx + p[1] * vz, b = -p[0] * vz + p[1] * vx; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }); const am = (a0 + a1) / 2, bm = (b0 + b1) / 2; if (a1 - a0 < b1 - b0) { [vx, vz] = [-vz, vx]; } const L = Math.max(a1 - a0, b1 - b0), D = Math.min(a1 - a0, b1 - b0), ox = am * (a1 - a0 < b1 - b0 ? vz : vx) - bm * (a1 - a0 < b1 - b0 ? -vx : vz), oz = am * (a1 - a0 < b1 - b0 ? -vx : vz) + bm * (a1 - a0 < b1 - b0 ? vz : vx), full = q.a > 0.9 * L * D;
        const e = { x: ox, z: oz, w: L, d: D, ux: vx, uz: vz, q, full, n: q.p.length }; if (it.some((k) => k.k === 'planter' && Math.hypot(k.x - ox, k.z - oz) < 0.5 && L > 0.8)) { it.forEach((k) => { if (k.k === 'planter' && Math.hypot(k.x - ox, k.z - oz) < 0.5) k.box = e; }); return; }
        e.k = !full || q.p.length > 12 ? (q.p.length >= 16 && L > 1 && L < 2.6 && D > 0.45 && D < 1.1 ? 'sofa' : q.p.length >= 16 && L - D < 0.06 ? 'round' : 'shape') : D < 0.3 ? (L > 0.8 ? 'screenwall' : null) : L < 0.72 ? 'side' : D < 0.56 && L > 0.75 ? 'cabinet' : L >= 0.95 && L <= 2.05 && D >= 0.56 && D <= 0.95 ? 'desk' : L * D > 9 ? null : 'table'; if (e.k) { e.hi = per / 2 > 3.2 && thick < 0.75; loose.push(e); if (e.k !== 'sofa' && e.k !== 'screenwall') T.push(e); } });
      const seats = it.filter((o) => o.k === 'chair' || o.k === 'armchair'), aim = (x, z, R) => { let b = null; seats.forEach((k) => { const l = Math.hypot(k.x - x, k.z - z); if (l > 0.05 && l < (b ? b.l : R)) b = { l, x: (k.x - x) / l, z: (k.z - z) / l }; }); return b; };
      const boxOf = (mb, e, y0, y1, k) => { const h = (e.w / 2) * (k || 1); mb.box(e.x - e.ux * h, e.z - e.uz * h, e.x + e.ux * h, e.z + e.uz * h, e.d * (k || 1), y0, y1); };
      loose.forEach((e) => {
        const f = [-e.uz, e.ux], b = aim(e.x, e.z, 1.6), g = b && b.x * f[0] + b.z * f[1] < 0 ? [-f[0], -f[1]] : f;
        if (e.k === 'desk') { const z = size('desk'); if (!prop('desk', e.x, e.z, g[0], g[1], [e.w / z[0], 0.74 / z[1], e.d / z[2]])) { boxOf(mTop, e, 0.71, 0.74); boxOf(mSt, e, 0, 0.71, 0.1); } n1('desk'); }
        else if (e.k === 'cabinet') { boxOf(mTop, e, 0.05, 0.76); boxOf(mSt, e, 0, 0.05, 0.94); n1('cabinet'); }
        else if (e.k === 'side') { const z = size('low_table'); if (!prop('low_table', e.x, e.z, f[0], f[1], [e.w / z[0], 0.45 / z[1], e.d / z[2]])) boxOf(mW, e, 0.42, 0.45); n1('side table'); }
        else if (e.k === 'screenwall') { boxOf(mTop, e, 0, 1.2); n1('desk screen'); }
        else if (e.k === 'round') { const d = e.w, st = d < 0.55; drum(st ? mFa : mTop, e.x, e.z, d, st ? 0.42 : 0.71, st ? 0.48 : 0.74); drum(mSt, e.x, e.z, st ? d * 0.8 : 0.07, 0, st ? 0.42 : 0.71); if (!st) drum(mSt, e.x, e.z, d * 0.55, 0, 0.02); n1(st ? 'stool' : 'round table'); }
        else if (e.k === 'sofa') { let t = null; T.forEach((k) => { const l = Math.hypot(k.x - e.x, k.z - e.z); if (k !== e && l < (t ? t.l : 2)) t = { l, x: k.x - e.x, z: k.z - e.z }; }); const h = t && t.x * f[0] + t.z * f[1] < 0 ? [-f[0], -f[1]] : f, z = size('visitor_sofa'); if (!prop('visitor_sofa', e.x, e.z, h[0], h[1], [e.w / z[0], 1, e.d / z[2]])) boxOf(mSo, e, 0.08, 0.5); n1('sofa'); }
        else if (e.k === 'shape') { if (e.hi) { mTop.prism(e.q.p, null, 0.71, 0.75); mBox.prism(e.q.p, null, 0, 0.71); n1('counter'); } else { mTop.prism(e.q.p, null, 0.71, 0.74); drum(mSt, e.x, e.z, 0.08, 0, 0.71); n1('table'); } }
        else { boxOf(mTop, e, 0.7, 0.74); [-1, 1].forEach((k) => { const q = k * (e.w / 2 - Math.min(0.55, e.w * 0.16)), cx = e.x + e.ux * q, cz = e.z + e.uz * q, m = e.d * 0.34; mSt.box(cx - f[0] * m, cz - f[1] * m, cx + f[0] * m, cz + f[1] * m, 0.07, 0, 0.7); }); n1('table'); }
      });
      it.forEach((o) => {
        const c = o.ux, s = o.uz, at = (a, b) => [o.x + c * a + s * b, o.z + s * a - c * b], bar = (mb, a0, a1, b, w, y0, y1) => { const p = at(a0, b), q = at(a1, b); mb.box(p[0], p[1], q[0], q[1], w, y0, y1); }, w = o.w, d = o.d; if (!o.k) return;
        if (o.k === 'planter') { const e = o.box || { x: o.x, z: o.z, w: Math.max(w, d), d: Math.min(w, d), ux: w >= d ? c : s, uz: w >= d ? s : -c }; boxOf(mBox, e, 0, 0.5); const n = Math.max(2, Math.round(e.w / 0.55)), z = size('plant_floor'); let ok = true; for (let i = 0; i < n && ok; i++) { const q = ((i + 0.5) / n - 0.5) * e.w, a = i * 2.3, k = (0.8 + 0.12 * (i % 3)) / z[1]; ok = prop('plant_floor', e.x + e.ux * q, e.z + e.uz * q, Math.sin(a), Math.cos(a), [k * 1.15, k, k * 1.15], 0.3); } if (!ok) boxOf(mLe, e, 0.5, 0.95, 0.9); n1('planter'); return; }
        if (o.k === 'computer') { const b = aim(o.x, o.z, 1.5), f = b ? [b.x, b.z] : [s, -c], sd = Math.abs(f[0]) > Math.abs(f[1]) ? [Math.sign(f[0]), 0] : [0, Math.sign(f[1])]; let g = sd; { let m = -2; [[c, s], [-c, -s], [s, -c], [-s, c]].forEach((a) => { const k = a[0] * f[0] + a[1] * f[1]; if (k > m) { m = k; g = a; } }); } if (!prop('office_monitor', o.x - g[0] * 0.1, o.z - g[1] * 0.1, g[0], g[1], null, 0.74)) mSc.box(o.x - g[0] * 0.1 - g[1] * 0.27, o.z - g[1] * 0.1 + g[0] * 0.27, o.x - g[0] * 0.1 + g[1] * 0.27, o.z - g[1] * 0.1 - g[0] * 0.27, 0.03, 0.86, 1.18); mSc.box(o.x + g[0] * 0.16 - g[1] * 0.2, o.z + g[1] * 0.16 + g[0] * 0.2, o.x + g[0] * 0.16 + g[1] * 0.2, o.z + g[1] * 0.16 - g[0] * 0.2, 0.14, 0.742, 0.757); n1('computer'); return; }
        if (o.k === 'table' && Math.max(w, d) >= 0.95 && Math.max(w, d) <= 2.05 && Math.min(w, d) >= 0.56 && Math.min(w, d) <= 0.95) { const lx = w >= d ? [c, s] : [s, -c], f = [-lx[1], lx[0]], b = aim(o.x, o.z, 1.6), g = b && b.x * f[0] + b.z * f[1] < 0 ? [-f[0], -f[1]] : f, z = size('desk'); if (prop('desk', o.x, o.z, g[0], g[1], [Math.max(w, d) / z[0], 0.74 / z[1], Math.min(w, d) / z[2]])) { n1('desk'); return; } }
        if (/PRINTER|COPIER/.test(o.N) || (o.n > 300 && o.k === 'chair' && Math.abs(o.su - o.sv) < 0.02 && o.sv > 0.985)) { const on = T.some((k) => k !== o && Math.hypot(k.x - o.x, k.z - o.z) < 1.2 && k.w > 1); const b = [s, -c]; if (prop('printer', o.x, o.z, b[0], b[1], null, on ? 0.75 : 0)) { n1('printer'); return; } }
        if (o.k === 'table' || o.k === 'cabinet') { if (o.k === 'cabinet') { bar(mW, -w / 2, w / 2, 0, d, 0, Math.min(w, d) > 0.75 ? 1.2 : 0.9); } else if (Math.abs(w - d) < 0.05 && o.n >= 20 && w < 1.9) { drum(mTop, o.x, o.z, w, w < 0.75 ? 0.46 : 0.71, w < 0.75 ? 0.49 : 0.74); drum(mSt, o.x, o.z, 0.07, 0, w < 0.75 ? 0.46 : 0.71); drum(mSt, o.x, o.z, w * 0.55, 0, 0.02); } else { bar(mTop, -w / 2, w / 2, 0, d, 0.71, 0.74); [-1, 1].forEach((g) => { const a = g * (w / 2 - Math.min(0.5, w * 0.14)); if (w >= d) { bar(mSt, a - 0.03, a + 0.03, 0, d * 0.7, 0, 0.71); } else { bar(mSt, -w * 0.35, w * 0.35, g * (d / 2 - Math.min(0.5, d * 0.14)), 0.06, 0, 0.71); } }); } n1(o.k); return; }
        if (o.k === 'plant') { const g = Math.min(w, d); drum(mPo, o.x, o.z, g * 0.42, 0, 0.42, g * 0.52); for (let i = 0; i < 9; i++) { const a = i * 2.4, rr = g * (0.16 + 0.03 * (i % 3)), y = 0.55 + (i % 4) * 0.2, x = o.x + rr * Math.cos(a), z = o.z + rr * Math.sin(a), q = g * 0.34; mLe.loft([[y - 0.14, 0.03], [y, q], [y + 0.12, q * 0.75], [y + 0.24, 0.03]].map(([yy, k]) => ({ x, y: yy, z, nx: 1, nz: 0, up: [0, 0, 1], w: k, h: k })), true, false); } n1('plant'); return; }
        if (o.k === 'screen') { const L = Math.max(w, d), A = w >= d, p = A ? [at(-L / 2, 0), at(L / 2, 0)] : [at(0, -L / 2), at(0, L / 2)], hh = Math.min(1.1, L * 0.56); mSc.box(p[0][0], p[0][1], p[1][0], p[1][1], 0.05, 1.5 - hh / 2, 1.5 + hh / 2); n1('screen'); return; }
        // seats: which way do they look? along the mirror axis, towards the nearest table, else away from the side with most lines
        let best = null; T.forEach((k) => { const dx = o.x - k.x, dz = o.z - k.z, a = dx * k.ux + dz * k.uz, b = dx * k.uz - dz * k.ux, ca = Math.max(-k.w / 2, Math.min(k.w / 2, a)), cb = Math.max(-k.d / 2, Math.min(k.d / 2, b)), px = k.x + k.ux * ca + k.uz * cb, pz = k.z + k.uz * ca - k.ux * cb, l = Math.hypot(px - o.x, pz - o.z); if (l < (best ? best.l : 0.95) && Math.min(k.w, k.d) > 0.45) best = { l, x: px - o.x, z: pz - o.z }; });
        let f = null; const Ax = [c, s], Ay = [s, -c], cand = o.k === 'sofa' ? (w >= d ? [Ay] : [Ax]) : Math.abs(o.su - o.sv) < 0.04 ? [Ax, Ay] : o.su > o.sv ? [Ay] : [Ax];
        if (best && best.l > 0.02) { let m = 0; cand.forEach((a) => { const k = a[0] * best.x + a[1] * best.z; if (Math.abs(k) > Math.abs(m)) { m = k; f = k > 0 ? a : [-a[0], -a[1]]; } }); if (Math.abs(m) < 0.3 * best.l) f = null; }
        if (!f) { let m = -1; cand.forEach((a) => { const k = a === Ax ? o.ma : o.mb; if (Math.abs(k) > m) { m = Math.abs(k); f = k > 0 ? [-a[0], -a[1]] : a; } }); }
        const along = Math.abs(f[0] * c + f[1] * s) > 0.7, W = along ? d : w, D = along ? w : d, g = [-f[1], f[0]], B2 = (mb, a0, a1, b0, b1, y0, y1) => { const bm = (b0 + b1) / 2; mb.box(o.x + g[0] * a0 + f[0] * bm, o.z + g[1] * a0 + f[1] * bm, o.x + g[0] * a1 + f[0] * bm, o.z + g[1] * a1 + f[1] * bm, b1 - b0, y0, y1); };
        if (o.k === 'chair') { const arms = Math.max(W, D) > 0.62, id = arms ? 'manager_chair' : 'task_chair', hh = Math.hypot(f[0], f[1]) || 1; if (prop(id, o.x, o.z, f[0] / hh, f[1] / hh)) { n1('chair'); return; } }
        else { const z = size('visitor_sofa'), hh = Math.hypot(f[0], f[1]) || 1; if (prop('visitor_sofa', o.x, o.z, f[0] / hh, f[1] / hh, [W / z[0], 1, D / z[2]])) { n1(o.k); return; } }
        if (o.k === 'chair') { const a = Math.min(0.5, W * 0.84) / 2, b = Math.min(0.5, D * 0.84) / 2; B2(mFa, -a, a, -b, b, 0.42, 0.49); B2(mFa, -a, a, -b - 0.03, -b + 0.04, 0.52, 0.92); B2(mSt, -0.025, 0.025, -0.025, 0.025, 0.05, 0.42); B2(mSt, -a, a, -0.02, 0.02, 0.02, 0.05); B2(mSt, -0.02, 0.02, -b, b, 0.02, 0.05); n1('chair'); }
        else { const a = W / 2, b = D / 2, t = Math.min(0.2, W * 0.12); B2(mSo, -a, a, -b, b, 0.08, 0.4); B2(mSo, -a, a, -b, -b + 0.2, 0.4, 0.78); B2(mSo, -a, -a + t, -b, b, 0.4, 0.6); B2(mSo, a - t, a, -b, b, 0.4, 0.6); n1(o.k); }
      });
      [mTop, mBox, mW, mFa, mSo, mSt, mLe, mPo, mSc].forEach((m) => add(gF, m));
    }
    // pale greys and whites of a unit → steel blue; other colours a little deeper
    function deep(mt) { const D = deep.m || (deep.m = new Map()); if (D.has(mt)) return D.get(mt); let n = mt; if (mt.color && !mt.transparent) { n = mt.clone(); const h = {}; n.color.getHSL(h); if (h.s < 0.2 && h.l > 0.3) n.color.lerp(new THREE.Color(0x34628e), 0.8); else n.color.setHSL(h.h, Math.min(1, h.s * 1.2), h.l * 0.88); } D.set(mt, n); return n; }
    function bake(P2G, p) {
      let b; try { b = P2G.build(THREE, { parts: [Object.assign({ id: 'x', label: '', pos: [0, 0, 0] }, p)], flows: {} }); } catch (e) { warn.push(p.type + ': ' + e.message); return null; } b.root.updateMatrixWorld(true);
      const clip = b.clips.find((c) => c.name === 'FlueGas'), tr = new Map(); if (clip) clip.tracks.forEach((k) => { const m = /^(.+)\.quaternion$/.exec(k.name); if (m) tr.set(m[1], k); });
      const mv = [], dots = (n) => /( flow|^steam|drops)$/.test(n.name || ''), collect = (node, inv) => { const by = new Map(), go = (n) => { if (dots(n) || n.visible === false) return; if (n !== node && tr.has(n.uuid) && n.children.length) { movers.push(n); return; } if (n.isMesh && n.geometry && !/^fluid/.test((n.material && n.material.name) || '')) (Array.isArray(n.material) ? n.material : [n.material]).forEach((mt, i) => { if (!by.has(mt)) by.set(mt, []); by.get(mt).push([n, Array.isArray(n.material) ? i : -1]); }); n.children.forEach(go); }; go(node);
        return Array.from(by, ([mt, L]) => { const P = [], N = [], Uv = [], v = new THREE.Vector3(), M3 = new THREE.Matrix3(); L.forEach(([n, gi]) => { const M4 = inv.clone().multiply(n.matrixWorld), ge = n.geometry, A = ge.attributes.position, B = ge.attributes.normal, U = ge.attributes.uv, ix = ge.index, fl = M4.determinant() < 0; M3.getNormalMatrix(M4); let a = 0, e = ix ? ix.count : A.count; if (gi >= 0) { const q = ge.groups.find((w) => w.materialIndex === gi); if (!q) return; a = q.start; e = q.start + q.count; } for (let i = a; i < e; i++) { let j = i; if (fl) j = i - ((i - a) % 3) + [0, 2, 1][(i - a) % 3]; const k = ix ? ix.getX(j) : j; v.fromBufferAttribute(A, k).applyMatrix4(M4); P.push(v.x, v.y, v.z); if (B) v.fromBufferAttribute(B, k).applyMatrix3(M3).normalize(); else v.set(0, 1, 0); N.push(v.x, v.y, v.z); U ? Uv.push(U.getX(k), U.getY(k)) : Uv.push(0, 0); } });
          // weld equal corners again, so the file stays small
          const map = new Map(), p2 = [], n2 = [], u2 = [], I = []; for (let i = 0; i < P.length / 3; i++) { const k = [P[3 * i], P[3 * i + 1], P[3 * i + 2]].map((x) => Math.round(x * 2e4)).join() + '|' + [N[3 * i], N[3 * i + 1], N[3 * i + 2]].map((x) => Math.round(x * 50)).join() + (mt.map ? '|' + Uv[2 * i].toFixed(3) + Uv[2 * i + 1].toFixed(3) : ''); let w = map.get(k); if (w === undefined) { w = p2.length / 3; map.set(k, w); p2.push(P[3 * i], P[3 * i + 1], P[3 * i + 2]); n2.push(N[3 * i], N[3 * i + 1], N[3 * i + 2]); u2.push(Uv[2 * i], Uv[2 * i + 1]); } I.push(w); }
          const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(p2, 3)); geometry.setAttribute('normal', new THREE.Float32BufferAttribute(n2, 3)); if (mt.map) geometry.setAttribute('uv', new THREE.Float32BufferAttribute(u2, 2)); geometry.setIndex(I); return { geometry, material: mt }; }).filter((m) => m.geometry.index.count); };
      const movers = [], st = collect(b.root, new THREE.Matrix4()); for (let i = 0; i < movers.length && i < 14; i++) { const n = movers[i]; mv.push({ name: n.name, parent: n.parent.matrixWorld.clone(), pos: n.position.clone(), quat: n.quaternion.clone(), scale: n.scale.clone(), ms: collect(n, n.matrixWorld.clone().invert()), track: tr.get(n.uuid), T: clip.duration }); }
      return { st, mv };
    }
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
