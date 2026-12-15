/* Patent2GLB parametric builder. Pure: P2G.build(THREE, data) -> {root, clips, labels}
   Units metres, Y up. Works in the browser and in Node (vm) for validation. */
(function (G) {
'use strict';
const P2G = {};
P2G.TYPES = ['bucket_trap', 'safety_valve', 'cooling_tower', 'tray_column', 'elbow', 'tee', 'reducer', 'cap', 'flange', 'bellows', 'strainer', 'support', 'gauge', 'thermowell', 'orifice', 'flowmeter', 'transmitter', 'level_gauge', 'gear', 'shaft', 'radiator', 'duct', 'casing', 'finned_coil', 'header', 'pipe', 'valve3', 'box', 'fan', 'blower', 'louver', 'sensor', 'tank', 'boiler', 'arrow', 'revolve', 'extrude', 'blade_row', 'array', 'structure', 'flame', 'pump', 'motor', 'turbine', 'glb', 'bolt', 'nut', 'washer', 'conveyor', 'belt', 'valve', 'spark_plug', 'piston', 'switch', 'contactor', 'switchgear', 'heat_exchanger', 'plate_hx', 'screw_compressor', 'transformer', 'capacitor_bank', 'crane', 'steam_trap'];
P2G.MOTIONS = ['rotate', 'pendulum', 'reciprocate', 'travel', 'orbit', 'swing', 'slide', 'keys'];
P2G.PUMP_KINDS = ['end_suction', 'ring_section', 'split_case', 'vertical_inline'];
// IEC 60072-1 Table 1: frame H -> [A, C, D shaft, E shaft length, {S/M/L: B}] (mm). D/E for 56 and 400 not verified.
P2G.MOTOR_FRAMES = { 56: [90, 36, 9, 20, { M: 71 }], 63: [100, 40, 11, 23, { M: 80 }], 71: [112, 45, 14, 30, { M: 90 }], 80: [125, 50, 19, 40, { M: 100 }], 90: [140, 56, 24, 50, { S: 100, L: 125 }], 100: [160, 63, 28, 60, { L: 140 }], 112: [190, 70, 28, 60, { M: 140 }], 132: [216, 89, 38, 80, { S: 140, M: 178 }], 160: [254, 108, 42, 110, { M: 210, L: 254 }], 180: [279, 121, 48, 110, { M: 241, L: 279 }], 200: [318, 133, 55, 110, { L: 305 }], 225: [356, 149, 60, 140, { S: 286, M: 311 }], 250: [406, 168, 65, 140, { M: 349 }], 280: [457, 190, 75, 140, { S: 368, M: 419 }], 315: [508, 216, 80, 170, { S: 406, M: 457, L: 508 }], 355: [610, 254, 100, 210, { M: 560, L: 630 }], 400: [686, 280, 100, 210, { M: 630, L: 710 }] };
// typical 4-pole IE2/IE3 frame for a rated power (kW); makers differ by one size — give "frame" when known
P2G.MOTOR_KW = [[0.75, '80M'], [1.1, '90S'], [1.5, '90L'], [2.2, '100L'], [3, '100L'], [4, '112M'], [5.5, '132S'], [7.5, '132M'], [11, '160M'], [15, '160L'], [18.5, '180M'], [22, '180L'], [30, '200L'], [37, '225S'], [45, '225M'], [55, '250M'], [75, '280S'], [90, '280M'], [110, '315S'], [132, '315M'], [160, '315L'], [250, '355M'], [315, '355L'], [400, '400L']];
P2G.motorFrame = (q) => {
  let f = q.frame !== undefined && q.frame !== '' ? String(q.frame).toUpperCase().replace(/\s/g, '') : '';
  if (!f && q.kw) { const k = (Number.isFinite(+q.kw) ? +q.kw : 11); f = (P2G.MOTOR_KW.find((x) => x[0] >= k - 1e-6) || P2G.MOTOR_KW[P2G.MOTOR_KW.length - 1])[1]; }
  if (!f) f = '160M';
  let H = parseInt(f, 10); const keys = Object.keys(P2G.MOTOR_FRAMES).map(Number); if (!P2G.MOTOR_FRAMES[H]) H = keys.reduce((a, c) => (Math.abs(c - H) < Math.abs(a - H) ? c : a), 160);
  const r = P2G.MOTOR_FRAMES[H], L = (f.match(/[SML]$/) || [])[0], Bs = r[4], Bv = Bs[L] || Bs.M || Bs.L || Bs.S;
  return { name: H + (Bs[L] ? L : Object.keys(Bs).find((k) => Bs[k] === Bv)), H: H / 1000, A: r[0] / 1000, C: r[1] / 1000, D: r[2] / 1000, E: r[3] / 1000, B: Bv / 1000 };
};

// Surface finishes for parts (color, metalness, roughness, optional opacity)
P2G.FINISHES = {
  painted_grey: { label: 'Painted grey', color: '#7b8792', metal: 0.15, rough: 0.55 },
  painted_blue: { label: 'Painted blue', color: '#2e5f8a', metal: 0.15, rough: 0.5 },
  painted_green: { label: 'Painted green', color: '#4f7a54', metal: 0.15, rough: 0.55 },
  painted_red: { label: 'Painted red', color: '#b3342b', metal: 0.15, rough: 0.5 },
  safety_yellow: { label: 'Safety yellow', color: '#f2b705', metal: 0.1, rough: 0.5 },
  galvanized: { label: 'Galvanized steel', color: '#b9c0c6', metal: 0.75, rough: 0.45 },
  stainless: { label: 'Stainless steel', color: '#d8dce0', metal: 0.9, rough: 0.25 },
  carbon_steel: { label: 'Carbon steel', color: '#5c6168', metal: 0.6, rough: 0.5 },
  cast_iron: { label: 'Cast iron', color: '#3d4044', metal: 0.4, rough: 0.8 },
  aluminium: { label: 'Aluminium', color: '#c4c9ce', metal: 0.8, rough: 0.4 },
  copper: { label: 'Copper', color: '#c5743b', metal: 0.9, rough: 0.35 },
  brass: { label: 'Brass', color: '#c9a54a', metal: 0.9, rough: 0.35 },
  insulation: { label: 'Insulation cladding', color: '#e4e2dc', metal: 0.3, rough: 0.6 },
  refractory: { label: 'Refractory brick', color: '#a5583a', metal: 0, rough: 0.9 },
  concrete: { label: 'Concrete', color: '#9a9a96', metal: 0, rough: 0.95 },
  rubber: { label: 'Rubber / plastic', color: '#26282b', metal: 0, rough: 0.9 },
  glass: { label: 'Glass (see-through)', color: '#9fc6e8', metal: 0.1, rough: 0.1, opacity: 0.2 },
  graphite: { label: 'Graphite', color: '#2f3134', metal: 0.35, rough: 0.7 },
  scrap: { label: 'Steel scrap (rusty)', color: '#6b4a36', metal: 0.5, rough: 0.85 },
  molten_steel: { label: 'Molten steel (glowing)', color: '#ff7410', metal: 0, rough: 0.4, glow: 0.9 },
  slag: { label: 'Molten slag (glowing)', color: '#c2461a', metal: 0, rough: 0.6, glow: 0.9 },
  water_cooled: { label: 'Water-cooled panels (dark steel)', color: '#4a5058', metal: 0.7, rough: 0.45 },
  iron_oxide: { label: 'Iron oxide pellets', color: '#9c3f1c', metal: 0.1, rough: 0.9 },
  dri: { label: 'Direct reduced iron (DRI)', color: '#45484d', metal: 0.45, rough: 0.8 }
};
// Fluids for flow particles. shape: drop (liquid), puff (gas/smoke/steam, grows), streak (air, stretched along the flow)
P2G.FLUIDS = {
  water: { label: 'Water', color: '#1e8bff', opacity: 0.62, shape: 'drop', bubbles: true, glow: 0.6 },
  cold_water: { label: 'Cold water', color: '#38b6ff', opacity: 0.62, shape: 'drop', bubbles: true, glow: 0.6 },
  hot_water: { label: 'Hot water', color: '#ff6a3d', opacity: 0.62, shape: 'drop', bubbles: true, glow: 0.6 },
  chilled_water: { label: 'Chilled water', color: '#5fd3ff', opacity: 0.62, shape: 'drop', bubbles: true, glow: 0.6 },
  steam: { label: 'Steam', color: '#ffffff', opacity: 0.5, shape: 'puff', grow: 1.8, glow: 0.2 },
  air: { label: 'Air', color: '#d9f0ff', opacity: 0.38, shape: 'streak', glow: 0.25 },
  hot_air: { label: 'Warm air', color: '#ffb27a', opacity: 0.42, shape: 'streak', glow: 0.3 },
  cold_air: { label: 'Cold air', color: '#a9dcff', opacity: 0.4, shape: 'streak', glow: 0.25 },
  flue_gas: { label: 'Hot flue gas', color: '#ff4d00', opacity: 0.8, shape: 'puff', grow: 1.4, glow: 0.8 },
  exhaust: { label: 'Exhaust (hot → cooled)', color: '#ff4d00', colorOut: '#8a8a8a', opacity: 0.78, shape: 'puff', grow: 1.6, glow: 0.6 },
  smoke: { label: 'Smoke', color: '#6f6f6f', opacity: 0.55, shape: 'puff', grow: 2.0, glow: 0 },
  fuel_gas: { label: 'Fuel gas', color: '#b6e34a', opacity: 0.45, shape: 'puff', grow: 1.2, glow: 0.3 },
  oil: { label: 'Oil', color: '#c88a12', opacity: 0.88, shape: 'drop', glow: 0.2 },
  fuel_oil: { label: 'Fuel oil', color: '#4a2f12', opacity: 0.92, shape: 'drop', glow: 0.1 },
  refrigerant: { label: 'Refrigerant', color: '#3fe0c8', opacity: 0.6, shape: 'drop', bubbles: true, glow: 0.6 },
  slurry: { label: 'Slurry', color: '#8a6a4a', opacity: 0.9, shape: 'drop', glow: 0 },
  molten_steel: { label: 'Molten steel', color: '#ff7410', opacity: 0.95, shape: 'drop', glow: 1.0 },
  off_gas: { label: 'Furnace off-gas (hot → cooled)', color: '#ff7a1a', colorOut: '#9a8f86', opacity: 0.7, shape: 'puff', grow: 1.7, glow: 0.7 },
  reducing_gas: { label: 'Reducing gas (H2 + CO, hot)', color: '#e2332b', opacity: 0.75, shape: 'puff', grow: 1.2, glow: 0.8 },
  top_gas: { label: 'Top gas (hot, dusty → cleaned)', color: '#c27b2e', colorOut: '#3d7be0', opacity: 0.7, shape: 'puff', grow: 1.2, glow: 0.4 },
  process_gas: { label: 'Process / feed gas', color: '#3d7be0', opacity: 0.7, shape: 'puff', grow: 1.1, glow: 0.4 },
  cooling_gas: { label: 'Cooling gas', color: '#4fd1ff', opacity: 0.65, shape: 'puff', grow: 1.1, glow: 0.4 },
  burden: { label: 'Pellets / DRI (solids)', color: '#9a4322', colorOut: '#3e4146', opacity: 0.97, shape: 'drop', glow: 0.1 },
  electric_current: { label: 'Electric current (path only; AC)', color: '#d7b4ff', opacity: 0.95, shape: 'drop', glow: 1.2 }
};
P2G.LIQUIDS = ['water', 'cold_water', 'hot_water', 'chilled_water', 'oil', 'fuel_oil', 'refrigerant', 'slurry', 'molten_steel'];
P2G.FLUID_ALIAS = { gas: 'flue_gas', hot_gas: 'flue_gas', liquid: 'water', feedwater: 'water', warm_air: 'hot_air', vapour: 'steam', vapor: 'steam' };
P2G.fluid = (k, fallback) => P2G.FLUIDS[k] || P2G.FLUIDS[P2G.FLUID_ALIAS[k]] || P2G.FLUIDS[fallback] || P2G.FLUIDS.water;
/** Topic view: returns a copy of the data showing one topic (data.topics[i]). Parts outside the topic are ghosted
 * (faint, no label, no explode); the topic's own explode vectors, see-through parts, tints, flows and colour key apply. */
P2G.topic = function (data, id) {
  const t = (data && data.topics || []).find((x) => x.id === id); if (!t) return data;
  const d = JSON.parse(JSON.stringify(data)), on = new Set(t.parts || []), see = new Set(t.see || []), ex = t.explode || {}, tint = t.tint || {};
  d.parts.forEach((p) => {
    if (on.has(p.id)) { p.explode = ex[p.id] || [0, 0, 0]; if (see.has(p.id)) p.see = true; if (tint[p.id]) p.color = tint[p.id]; }
    else { p.ghost = true; p.ref = ''; p.explode = [0, 0, 0]; }
  });
  const keep = new Set(t.flows || []);
  if (d.flows) { d.flows.water = (d.flows.water || []).filter((r) => keep.has(r.name)); d.flows.gas = (d.flows.gas || []).filter((g) => keep.has(g.name)); }
  d.meta = Object.assign({}, d.meta, { title: ((d.meta && d.meta.title) || 'Model') + ' — ' + t.name, key: t.key || (d.meta && d.meta.key), topicNote: t.note || '' });
  return d;
};
P2G.build = function (THREE, data, opts) {
  opts = opts || {}; if (P2G.expand) data = P2G.expand(data);
  const V = (a) => new THREE.Vector3(a[0] || 0, a[1] || 0, a[2] || 0);
  const num = (x, d) => (Number.isFinite(+x) && x !== '' && x !== null ? +x : d);
  const mats = {};
  const MDEF = {
    clad: [0xd4d9de, 0.85, 0.32], gasket: [0x30302e, 0.1, 0.85],
    steel: [0xb7bcc2, 0.55, 0.45], dark: [0x3a3e44, 0.5, 0.55], fin: [0x6b7178, 0.6, 0.45],
    bend: [0xd3d6da, 0.85, 0.28], pipe: [0x2e6a96, 0.35, 0.45], hot: [0xb4532e, 0.35, 0.5],
    valve: [0xb3342b, 0.3, 0.45], box: [0xe2ddd0, 0.1, 0.7], panel: [0x2c3036, 0.2, 0.6],
    signal: [0x222428, 0.1, 0.6], air: [0x7fa9d6, 0.2, 0.5], tank: [0x5b7f5f, 0.3, 0.55],
    boiler: [0x9aa2ab, 0.5, 0.5], gas: [0xff4d00, 0, 0.6], water: [0x0f7fe6, 0, 0.3],
    cut: [0xe6d6b8, 0.05, 0.8], struct: [0x55626f, 0.35, 0.55], grating: [0x3b4147, 0.5, 0.6], rail: [0xf2b705, 0.2, 0.5], bladeHot: [0xd8c79a, 0.7, 0.35],
    glass: [0x9fc6e8, 0.1, 0.1], airp: [0xa8dcff, 0, 0.6], blade: [0x8d949b, 0.6, 0.4], duct: [0xc4ccd4, 0.3, 0.4], yellow: [0xf2b705, 0.2, 0.5],
    pump: [0x2f63a8, 0.35, 0.5], motor: [0x4f6d8c, 0.4, 0.5], tcase: [0x7c8a84, 0.5, 0.45], bronze: [0xb48a4e, 0.75, 0.35], lam: [0x5a5f66, 0.7, 0.45], copper: [0xb8733a, 0.8, 0.3], alu: [0xc9ced4, 0.8, 0.3], fanp: [0x2b2f35, 0.1, 0.6]
  };
  function mat(k) {
    if (mats[k]) return mats[k];
    const d = MDEF[k] || MDEF.steel;
    const m = new THREE.MeshStandardMaterial({ color: d[0], metalness: d[1], roughness: d[2] });
    m.name = k;
    if (k === 'glass') { m.transparent = true; m.opacity = 0.16; m.depthWrite = false; m.side = THREE.DoubleSide; }
    if (k === 'duct') { m.transparent = true; m.opacity = 0.28; m.depthWrite = false; m.side = THREE.DoubleSide; }
    if (k === 'fin' || k === 'cut') m.side = THREE.DoubleSide;
    if (k === 'gas') { m.emissive = new THREE.Color(0xff3000); m.emissiveIntensity = 0.8; m.transparent = true; m.opacity = 0.75; m.depthWrite = false; }
    if (k === 'airp') { m.emissive = new THREE.Color(0x2a8cff); m.emissiveIntensity = 0.55; m.transparent = true; m.opacity = 0.7; m.depthWrite = false; }
    if (k === 'water') { m.emissive = new THREE.Color(0x0060ff); m.emissiveIntensity = 0.5; }
    return (mats[k] = m);
  }
  function mesh(geo, k, name) { const m = new THREE.Mesh(geo, mat(k)); m.name = name || k; return m; }
  function fluidMat(hex, opacity, glow, name) {
    const key = 'fluid|' + hex + '|' + opacity + '|' + glow; if (mats[key]) return mats[key];
    const m = new THREE.MeshStandardMaterial({ color: hex, metalness: 0, roughness: 0.35 });
    m.name = name || ('fluid ' + hex);
    if (glow) { m.emissive = new THREE.Color(hex); m.emissiveIntensity = glow; }
    if (opacity < 1) { m.transparent = true; m.opacity = opacity; m.depthWrite = false; }
    return (mats[key] = m);
  }

  // ---------- geometry helpers ----------
  function merge(geos) {
    let nv = 0, ni = 0;
    geos.forEach((g) => { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; });
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), idx = new Uint32Array(ni);
    let ov = 0, oi = 0;
    geos.forEach((g) => {
      if (!g.attributes.normal) g.computeVertexNormals();
      pos.set(g.attributes.position.array, ov * 3); nor.set(g.attributes.normal.array, ov * 3);
      const c = g.attributes.position.count;
      if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i++) idx[oi++] = a[i] + ov; }
      else for (let i = 0; i < c; i++) idx[oi++] = i + ov;
      ov += c; g.dispose();
    });
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.setIndex(new THREE.BufferAttribute(nv > 65535 ? idx : new Uint16Array(idx), 1));
    return out;
  }
  // sweep a circle along a polyline (parallel-transport frames)
  function sweep(pts, r, seg, caps) {
    seg = seg || 14;
    const n = pts.length, pos = [], nor = [], idx = [];
    let N = null;
    for (let i = 0; i < n; i++) {
      const t = new THREE.Vector3().subVectors(pts[Math.min(i + 1, n - 1)], pts[Math.max(i - 1, 0)]).normalize();
      if (!N) { const a = Math.abs(t.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0); N = new THREE.Vector3().crossVectors(t, a).normalize(); }
      else { N.sub(t.clone().multiplyScalar(N.dot(t))).normalize(); }
      const B = new THREE.Vector3().crossVectors(t, N);
      for (let j = 0; j <= seg; j++) {
        const a = (j / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        const d = new THREE.Vector3().addScaledVector(N, c).addScaledVector(B, s);
        pos.push(pts[i].x + d.x * r, pts[i].y + d.y * r, pts[i].z + d.z * r); nor.push(d.x, d.y, d.z);
      }
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) {
      const a = i * (seg + 1) + j, b = a + seg + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    if (caps === false) return g;
    const parts = [g];
    [0, n - 1].forEach((k) => {
      const t = new THREE.Vector3().subVectors(pts[k === 0 ? 1 : n - 1], pts[k === 0 ? 0 : n - 2]).normalize();
      const c = new THREE.CircleGeometry(r, seg);
      c.lookAt(k === 0 ? t.clone().negate() : t);
      c.translate(pts[k].x, pts[k].y, pts[k].z);
      parts.push(c);
    });
    return merge(parts);
  }
  // round the corners of a polyline with elbow arcs of radius rad
  function roundPath(pts, rad) {
    if (pts.length < 3) return pts.slice();
    const out = [pts[0].clone()];
    for (let i = 1; i < pts.length - 1; i++) {
      const p = pts[i], a = new THREE.Vector3().subVectors(pts[i - 1], p), b = new THREE.Vector3().subVectors(pts[i + 1], p);
      const la = a.length(), lb = b.length();
      if (la < 1e-6 || lb < 1e-6) continue;
      a.normalize(); b.normalize();
      if (Math.abs(a.dot(b)) > 0.999) { out.push(p.clone()); continue; }
      const r = Math.min(rad, la * 0.45, lb * 0.45);
      const s = p.clone().addScaledVector(a, r), e = p.clone().addScaledVector(b, r);
      for (let k = 0; k <= 8; k++) {
        const t = k / 8, u = 1 - t;
        out.push(new THREE.Vector3(u * u * s.x + 2 * u * t * p.x + t * t * e.x, u * u * s.y + 2 * u * t * p.y + t * t * e.y, u * u * s.z + 2 * u * t * p.z + t * t * e.z));
      }
    }
    out.push(pts[pts.length - 1].clone());
    return out;
  }
  function cyl(r, len, axis, k, name, seg) {
    const g = new THREE.CylinderGeometry(r, r, len, seg || 20);
    if (axis === 'x') g.rotateZ(Math.PI / 2); else if (axis === 'z') g.rotateX(Math.PI / 2);
    return mesh(g, k, name);
  }
  function box(w, h, d, k, name) { return mesh(new THREE.BoxGeometry(w, h, d), k, name); }
  const dirVec = (s) => {
    if (Array.isArray(s)) return V(s).normalize();
    const m = { '+x': [1, 0, 0], '-x': [-1, 0, 0], '+y': [0, 1, 0], '-y': [0, -1, 0], '+z': [0, 0, 1], '-z': [0, 0, -1], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
    return V(m[s] || [0, 1, 0]);
  };
  function alignY(obj, dir) { obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()); }

  // ---------- part builders: return {g, path?(local), extra} ----------
  const B = {};
  B.duct = (p, s) => {
    const [w, h, d] = [num(s[0], 1), num(s[1], 1), num(s[2], 1)], g = new THREE.Group(), t = 0.012;
    g.add(box(t, h, d, 'duct', 'wall -x').translateX(-w / 2), box(t, h, d, 'duct', 'wall +x').translateX(w / 2),
      box(w, h, t, 'duct', 'wall -z').translateZ(-d / 2), box(w, h, t, 'duct', 'wall +z').translateZ(d / 2));
    [-1, 1].forEach((sy) => {
      const y = (sy * h) / 2, f = 0.05;
      g.add(box(w + 2 * f, 0.03, f, 'steel', 'flange').translateY(y).translateZ(d / 2 + f / 2), box(w + 2 * f, 0.03, f, 'steel', 'flange').translateY(y).translateZ(-d / 2 - f / 2),
        box(f, 0.03, d, 'steel', 'flange').translateY(y).translateX(w / 2 + f / 2), box(f, 0.03, d, 'steel', 'flange').translateY(y).translateX(-w / 2 - f / 2));
    });
    return { g };
  };
  B.casing = (p, s, q) => {
    const [w, h, d] = [num(s[0], 1), num(s[1], 1), num(s[2], 1)], g = new THREE.Group(), t = num(q.wall, 0.03);
    g.add(box(t, h, d, 'steel', 'side wall -x').translateX(-w / 2 - t / 2), box(t, h, d, 'steel', 'side wall +x').translateX(w / 2 + t / 2),
      box(w + 2 * t, h, t, 'steel', 'back wall').translateZ(-d / 2 - t / 2));
    g.add(box(w + 2 * t, h, t, q.openFront === false ? 'steel' : 'glass', 'front wall (cut-away)').translateZ(d / 2 + t / 2));
    const f = 0.07;
    [-1, 1].forEach((sy) => [-1, 1].forEach((sz) => g.add(box(w + 2 * t + 2 * f, f, f, 'steel', 'frame').translateY((sy * h) / 2).translateZ(sz * (d / 2 + t + f / 2)))));
    [-1, 1].forEach((sy) => [-1, 1].forEach((sx) => g.add(box(f, f, d + 2 * t, 'steel', 'frame').translateY((sy * h) / 2).translateX(sx * (w / 2 + t + f / 2)))));
    if (q.legs !== false) [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => g.add(box(0.08, 0.25, 0.08, 'dark', 'skid leg').translateX(sx * (w / 2 + 0.05)).translateZ(sz * (d / 2 + 0.05)).translateY(-h / 2 - 0.125))));
    return { g };
  };
  B.finned_coil = (p, s, q) => {
    const w = num(s[0], 1.5), h = num(s[1], 1), d = num(s[2], 0.8);
    const passes = Math.max(2, Math.round(num(q.passes, 8))), circuits = Math.max(1, Math.round(num(q.circuits, 4)));
    const tr = num(q.tubeOD, 0.038) / 2, fr = Math.max(num(q.finOD, 0.08) / 2, tr * 1.3), pitch = Math.max(num(q.finPitch, 0.03), 0.004) * (opts.finSpacing || 1);
    const stub = num(q.stub, 0.12), side = q.header === 'right' ? 1 : -1, finSpan = num(q.finSpan, w - 0.08);
    const dy = passes > 1 ? h / (passes - 1) : 0, br = dy / 2;
    const straights = [], bends = [], fins = [];
    if (q.serpentine === false) {
      for (let c = 0; c < circuits; c++) {
        const z = circuits > 1 ? -d / 2 + (c * d) / (circuits - 1) : 0;
        for (let i = 0; i < passes; i++) {
          const y = h / 2 - i * dy;
          straights.push(sweep([new THREE.Vector3(-w / 2, y, z), new THREE.Vector3(w / 2, y, z)], tr, 12));
          for (let x = -finSpan / 2 + pitch / 2; x < finSpan / 2; x += pitch) { const ring = new THREE.RingGeometry(tr, fr, 10, 1); ring.rotateY(Math.PI / 2); ring.translate(x, y, z); fins.push(ring); }
        }
      }
      const gs = new THREE.Group(), o = new THREE.Group(); gs.add(o);
      o.add(mesh(merge(straights), 'dark', 'heat pipes'), mesh(merge(fins), 'fin', 'fins'));
      const qt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), (-(90 - num(q.tilt, 90)) * Math.PI) / 180);
      o.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dirVec(q.tubeAxis || 'x')).multiply(qt);
      return { g: gs };
    }
    let front = null;
    for (let c = 0; c < circuits; c++) {
      const z = circuits > 1 ? -d / 2 + (c * d) / (circuits - 1) : 0, path = [];
      path.push(new THREE.Vector3(side * (w / 2 + stub), h / 2, z));
      for (let i = 0; i < passes; i++) {
        const y = h / 2 - i * dy, dir = i % 2 === 0 ? -side : side;
        const x0 = side * (w / 2) * (i % 2 === 0 ? 1 : -1), x1 = -x0;
        const st = [new THREE.Vector3(i === 0 ? side * (w / 2 + stub) : x0, y, z), new THREE.Vector3(i === passes - 1 && x1 * side > 0 ? side * (w / 2 + stub) : x1, y, z)];
        straights.push(sweep(st, tr, 12, false));
        path.push(new THREE.Vector3(x0, y, z), new THREE.Vector3(x1, y, z));
        for (let x = -finSpan / 2 + pitch / 2; x < finSpan / 2; x += pitch) {
          const ring = new THREE.RingGeometry(tr, fr, 10, 1); ring.rotateY(Math.PI / 2); ring.translate(x, y, z); fins.push(ring);
        }
        if (i < passes - 1) {
          const bp = [], cx = x1, cy = y - br, sgn = dir;
          for (let k = 0; k <= 12; k++) { const a = Math.PI / 2 - (k / 12) * Math.PI; bp.push(new THREE.Vector3(cx + sgn * br * Math.cos(a), cy + br * Math.sin(a), z)); }
          bends.push(sweep(bp, tr, 12, false));
          path.push(...bp.slice(1, -1));
        }
      }
      const last = passes % 2 === 0 ? side : -side;
      if (last === side) path.push(new THREE.Vector3(side * (w / 2 + stub), -h / 2, z));
      if (c === circuits - 1) front = path;
    }
    const g = new THREE.Group();
    g.add(mesh(merge(straights), 'dark', 'heat transfer tubes 20'), mesh(merge(bends), 'bend', 'U-bends'), mesh(merge(fins), 'fin', 'extended surface fins 24'));
    return { g, path: front };
  };
  B.header = (p, s, q) => {
    const L = num(s[0], 1), r = num(s[1], 0.1) / 2, ax = dirVec(q.axis || 'z'), g = new THREE.Group();
    const c = cyl(r, L, 'y', 'hot', 'header shell', 22); alignY(c, ax); g.add(c);
    [-1, 1].forEach((k) => { const cap = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('hot')); cap.name = 'end cap'; alignY(cap, ax.clone().multiplyScalar(k)); cap.position.copy(ax.clone().multiplyScalar((k * L) / 2)); g.add(cap); });
    return { g, axis: ax, len: L };
  };
  B.pipe = (p, s, q) => {
    const r = num(s[0], 0.06) / 2, pts = (q.points || []).map(V);
    if (pts.length < 2) return { g: new THREE.Group() };
    const o = pts[0].clone(), loc = pts.map((v) => v.clone().sub(o));
    const rp = roundPath(loc, num(q.bendRadius, r * 3));
    const g = new THREE.Group();
    g.add(mesh(sweep(rp, r, 14), q.material || 'pipe', 'pipe run'));
    if (num(q.insulation, 0) > 0) g.add(mesh(sweep(rp, r + num(q.insulation, 0), 16), 'clad', 'insulation (aluminium jacket)'));
    if (q.flanges !== false && r > 0.012) [loc[0], loc[loc.length - 1]].forEach((v, i) => {
      const t = i === 0 ? loc[1].clone().sub(loc[0]) : loc[loc.length - 1].clone().sub(loc[loc.length - 2]);
      const f = cyl(r * 1.7, 0.025, 'y', 'steel', 'flange'); alignY(f, t.normalize()); f.position.copy(v); g.add(f);
      if (q.bolts !== false && r >= 0.015 && !/signal|air/.test(q.material || '')) { const bm = boltRing('y', v3(0, 0, 0), r * 1.38, r < 0.03 ? 4 : r < 0.08 ? 8 : r < 0.15 ? 12 : 16, Math.max(0.008, r * 0.2), 0.055, true); bm.name = 'flange bolts'; f.add(bm); }   // studs + nuts through the flange
    });
    const pitch = num(q.ribs, 0);   // tubular look: rings every `ribs` metres (water-cooled elbows, coiled ducts)
    if (pitch > 0.02) {
      const seg = []; let tot = 0; for (let i = 1; i < rp.length; i++) { const l = rp[i].distanceTo(rp[i - 1]); seg.push(l); tot += l; }
      const rg = new THREE.TorusGeometry(r * 0.99, Math.min(r * 0.05, pitch * 0.28), 6, 28); rg.rotateX(Math.PI / 2);
      const m = mat(q.material || 'pipe'), n = Math.min(400, Math.floor(tot / pitch));
      for (let k = 1; k < n; k++) {
        let d = k * pitch, i = 0; while (i < seg.length - 1 && d > seg[i]) { d -= seg[i]; i++; }
        const a = rp[i], b = rp[i + 1], t = b.clone().sub(a); if (t.lengthSq() < 1e-12) continue;
        const ring = new THREE.Mesh(rg, m); ring.name = 'tube rib'; alignY(ring, t.clone().normalize()); ring.position.copy(a).addScaledVector(t, Math.min(1, d / seg[i])); g.add(ring);
      }
    }
    return { g, path: rp, origin: o };
  };
  B.valve3 = (p, s, q) => {
    const sz = num(s[0], 0.3), g = new THREE.Group(), ports = q.ports || { in1: '-x', in2: '-y', out: '+x' };
    const body = new THREE.Mesh(new THREE.SphereGeometry(sz * 0.42, 24, 16), mat('valve')); body.name = 'valve body'; g.add(body);
    const portPts = {}, sub = [];
    Object.keys(ports).forEach((k) => {
      const d = dirVec(ports[k]), c = cyl(sz * 0.16, sz * 0.5, 'y', 'valve', 'port ' + k); alignY(c, d); c.position.copy(d.clone().multiplyScalar(sz * 0.25)); g.add(c);
      const f = cyl(sz * 0.26, 0.035, 'y', 'steel', 'port flange ' + k); alignY(f, d); f.position.copy(d.clone().multiplyScalar(sz * 0.5)); g.add(f); f.add(boltRing('y', v3(0, 0, 0), sz * 0.21, 8, Math.max(0.008, sz * 0.03), 0.065, true));
      portPts[k] = d.clone().multiplyScalar(sz * 0.5);
      const pr = q.portRefs && q.portRefs[k];
      if (pr) sub.push({ local: d.clone().multiplyScalar(sz * 0.62).add(new THREE.Vector3(0, 0.07, 0)), text: String(pr) });
    });
    if (q.actuatorRef) sub.push({ local: dirVec(q.actuator || '+y').multiplyScalar(sz * 1.25), text: String(q.actuatorRef) });
    const up = dirVec(q.actuator || '+y'), act = new THREE.Group(); act.name = (q.actuatorRef ? q.actuatorRef + ' ' : '') + 'control mechanism (actuator)'; alignY(act, up); g.add(act);
    [-1, 1].forEach((k) => { const y = cyl(0.012, sz * 0.7, 'y', 'steel', 'yoke'); y.position.set(k * sz * 0.14, sz * 0.62, 0); act.add(y); });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(sz * 0.38, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('steel')); dome.name = 'diaphragm housing'; dome.position.y = sz * 1.0; act.add(dome);
    const plate = cyl(sz * 0.4, 0.03, 'y', 'steel', 'diaphragm flange'); plate.position.y = sz * 0.98; act.add(plate);
    const rot = new THREE.Group(); rot.name = 'valve stem + position indicator (animated)'; rot.position.y = sz * 0.5; act.add(rot);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(sz * 0.22, 0.012, 8, 28), mat('yellow')); wheel.rotation.x = Math.PI / 2; wheel.name = 'indicator ring'; rot.add(wheel);
    const bar = box(sz * 0.44, 0.02, 0.03, 'yellow', 'pointer'); rot.add(bar);
    const stem = cyl(0.015, sz * 0.25, 'y', 'steel', 'stem'); stem.position.y = -sz * 0.1; rot.add(stem);
    return { g, subLabels: sub, ports: portPts, out: portPts.out || portPts[Object.keys(portPts).pop()], rotNode: rot };
  };
  B.box = (p, s, q) => {
    const [w, h, d] = [num(s[0], 0.4), num(s[1], 0.3), num(s[2], 0.25)], g = new THREE.Group();
    g.add(box(w, h, d, q.plain ? (q.material || 'steel') : 'box', q.plain ? 'body' : 'enclosure'));
    if (q.plain) return { g };
    g.add(box(w * 0.86, h * 0.8, 0.01, 'panel', 'front panel').translateZ(d / 2 + 0.005));
    if (q.dial !== false) { const dl = cyl(Math.min(w, h) * 0.22, 0.03, 'z', 'box', 'dial'); dl.position.set(-w * 0.15, 0, d / 2 + 0.02); g.add(dl); }
    const led = cyl(0.015, 0.02, 'z', 'yellow', 'indicator'); led.position.set(w * 0.28, h * 0.22, d / 2 + 0.02); g.add(led); g.add(boltHeads([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => v3(a * w * 0.46, b * h * 0.44, d / 2)), v3(0, 0, 1), Math.max(0.003, Math.min(w, h) * 0.025)));
    return { g };
  };
  B.fan = (p, s, q) => {
    const D = num(s[0], 0.8), ax = dirVec(q.axis || 'y'), g = new THREE.Group(), o = new THREE.Group(); alignY(o, ax); g.add(o);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(D / 2, 0.02, 8, 40), mat('steel')); ring.rotation.x = Math.PI / 2; ring.name = 'fan shroud'; o.add(ring);
    [0, 1].forEach((k) => { const st = box(D, 0.02, 0.03, 'steel', 'strut'); st.rotation.y = (k * Math.PI) / 2; o.add(st); });
    const rotor = new THREE.Group(); rotor.name = 'fan rotor (animated)'; o.add(rotor);
    rotor.add(cyl(D * 0.08, D * 0.12, 'y', 'dark', 'hub'));
    const nb = Math.round(num(q.blades, 6));
    for (let i = 0; i < nb; i++) { const b = box(D * 0.38, 0.008, D * 0.11, 'dark', 'blade'); b.geometry.translate(D * 0.24, 0, 0); b.rotation.set(0.35, (i / nb) * Math.PI * 2, 0, 'YXZ'); rotor.add(b); }
    return { g, rotor, axis: ax };
  };
  B.blower = (p, s, q) => {
    const D = num(s[0], 0.6), W = num(s[1], D * 0.6), ax = dirVec(q.axis || 'z'), g = new THREE.Group(), o = new THREE.Group(); alignY(o, ax); g.add(o);
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(D / 2, D / 2, W, 32, 1, true), mat('steel')); shell.material.side = THREE.DoubleSide; shell.name = 'scroll housing'; o.add(shell);
    const back = new THREE.Mesh(new THREE.CircleGeometry(D / 2, 32), mat('steel')); back.rotation.x = -Math.PI / 2; back.position.y = W / 2; back.name = 'housing back'; o.add(back);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(D * 0.3, 0.02, 8, 32), mat('steel')); ring.rotation.x = Math.PI / 2; ring.position.y = -W / 2; ring.name = 'inlet ring'; o.add(ring);
    const out = box(D * 0.6, W, D * 0.42, 'steel', 'outlet'); out.position.set(D * 0.42, 0, -D * 0.29); o.add(out);
    const motor = cyl(D * 0.17, D * 0.4, 'y', 'dark', 'motor'); motor.position.y = W / 2 + D * 0.2; o.add(motor);
    const rotor = new THREE.Group(); rotor.name = 'blower wheel (animated)'; o.add(rotor);
    rotor.add(cyl(D * 0.08, W * 0.9, 'y', 'dark', 'hub'));
    for (let i = 0; i < 12; i++) { const b = box(D * 0.14, W * 0.85, 0.01, 'blade', 'wheel blade'); b.geometry.translate(D * 0.32, 0, 0); b.rotation.y = (i / 12) * Math.PI * 2; rotor.add(b); }
    return { g, rotor, axis: ax };
  };
  B.louver = (p, s, q) => {
    const w = num(s[0], 1), h = num(s[1], 0.6), d = num(s[2], 0.08), f = Math.min(0.05, w * 0.08, h * 0.08), g = new THREE.Group(), o = new THREE.Group();
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dirVec(q.facing || '+z')); g.add(o);
    o.add(box(w, f, d, 'steel', 'frame').translateY(h / 2 - f / 2), box(w, f, d, 'steel', 'frame').translateY(-h / 2 + f / 2), box(f, h, d, 'steel', 'frame').translateX(w / 2 - f / 2), box(f, h, d, 'steel', 'frame').translateX(-w / 2 + f / 2));
    const n = Math.max(1, Math.round(num(q.blades, Math.max(2, Math.round(h / 0.12))))), ch = (h - 2 * f) / n, blades = [], a0 = (num(q.angle, 30) * Math.PI) / 180;
    for (let i = 0; i < n; i++) { const bl = new THREE.Group(); bl.name = 'louver blade ' + (i + 1) + ' (animated)'; bl.position.y = -h / 2 + f + ch * (i + 0.5); bl.rotation.x = a0; bl.add(box(w - 2 * f, ch * 0.96, 0.006, 'blade', 'blade')); o.add(bl); blades.push(bl); }
    return { g, louvers: blades, angle0: a0 };
  };
  // ---------- general shapes ----------
  const deg = Math.PI / 180;
  function axisTo(g, ax) {           // geometry built around +Y -> turn to axis ('x' | 'y' | 'z'), keeping the cut-away facing front/up
    if (ax === 'x') g.rotateZ(-Math.PI / 2);
    else if (ax === 'z') { g.rotateX(Math.PI / 2); g.rotateZ(Math.PI); }
    return g;
  }
  // revolve: stations [[axial, rOuter, rInner?], ...] or profile [[r, axial], ...]; cutaway = degrees removed to show the inside
  B.revolve = (p, s, q) => {
    const ax = (q.axis || 'x').replace(/[+-]/, ''), seg = Math.max(12, Math.round(num(q.segments, 56))), cut = Math.max(0, Math.min(340, num(q.cutaway, 0))) * deg;
    let prof = [], closed = false;
    if (Array.isArray(q.stations) && q.stations.length >= 2) {
      const st = q.stations.map((x) => [num(x[0], 0), Math.max(0, num(x[1], 0.1)), Math.max(0, num(x[2], 0))]);
      prof = st.map((x) => [x[1], x[0]]).concat(st.slice().reverse().map((x) => [x[2], x[0]])); closed = true;
    } else if (Array.isArray(q.profile) && q.profile.length >= 2) { prof = q.profile.map((x) => [Math.max(0, num(x[0], 0)), num(x[1], 0)]); closed = q.closed === true; }
    else { const L = num(s[0], 1), R = num(s[1], 0.6) / 2, t = num(s[2], 0.03); prof = [[R, -L / 2], [R, L / 2], [R - t, L / 2], [R - t, -L / 2]]; closed = true; }
    const phiStart = cut / 2, phiLen = Math.PI * 2 - cut, loop = closed ? prof.concat([prof[0]]) : prof, parts = [];
    for (let i = 0; i < loop.length - 1; i++) {
      const a = loop[i], b = loop[i + 1];
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6 || (a[0] < 1e-6 && b[0] < 1e-6)) continue;
      parts.push(new THREE.LatheGeometry([new THREE.Vector2(a[0], a[1]), new THREE.Vector2(b[0], b[1])], seg, phiStart, phiLen));
    }
    const g = new THREE.Group(), body = mesh(axisTo(merge(parts), ax), q.material || 'steel', 'revolved body');
    body.material = mat(q.material || 'steel'); g.add(body);
    if (cut > 0 && closed) {
      const shp = new THREE.Shape(prof.map((x) => new THREE.Vector2(x[0], x[1])));
      [phiStart, phiStart + phiLen].forEach((ph) => { const c = new THREE.ShapeGeometry(shp); c.rotateY(ph - Math.PI / 2); g.add(mesh(axisTo(c, ax), 'cut', 'section face')); });
    }
    return { g, revAxis: ax };
  };
  // extrude: outline [[x,y],...] (or size [w,h,depth]), holes [[[x,y],...]], circles [[cx,cy,r]]; extruded along axis
  B.extrude = (p, s, q) => {
    const w = num(s[0], 0.6), h = num(s[1], 0.4), depth = num(q.depth, num(s[2], 0.05));
    const pts = Array.isArray(q.outline) && q.outline.length >= 3 ? q.outline : [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
    const shp = new THREE.Shape(pts.map((x) => new THREE.Vector2(num(x[0], 0), num(x[1], 0))));
    (q.holes || []).forEach((hl) => { if (Array.isArray(hl) && hl.length >= 3) shp.holes.push(new THREE.Path(hl.map((x) => new THREE.Vector2(num(x[0], 0), num(x[1], 0))))); });
    (q.circles || []).forEach((c) => { const pth = new THREE.Path(); pth.absarc(num(c[0], 0), num(c[1], 0), Math.max(0.001, num(c[2], 0.02)), 0, Math.PI * 2, true); shp.holes.push(pth); });
    const geo = new THREE.ExtrudeGeometry(shp, { depth, bevelEnabled: false, curveSegments: 20 }); geo.translate(0, 0, -depth / 2);
    const ax = (q.axis || 'z').replace(/[+-]/, ''); if (ax === 'x') geo.rotateY(Math.PI / 2); else if (ax === 'y') geo.rotateX(-Math.PI / 2);
    const g = new THREE.Group(); g.add(mesh(geo, q.material || 'steel', 'extruded body')); return { g };
  };
  // blade_row: count, hub, tip (radii), chord, twist, stagger, thickness, camber; axis; rotor spins unless rotor:false
  B.blade_row = (p, s, q) => {
    const ax = (q.axis || 'x').replace(/[+-]/, ''), n = Math.max(2, Math.min(160, Math.round(num(q.count, 28)))), hub = num(q.hub, 0.25), tip = Math.max(hub + 0.01, num(q.tip, 0.45));
    const span = tip - hub, chord = num(q.chord, span * 0.7), th = num(q.thickness, chord * 0.07), tw = num(q.twist, 30) * deg, sg = num(q.stagger, 35) * deg * (q.rotor === false ? -1 : 1), cam = num(q.camber, 0.08);
    const tpl = new THREE.BoxGeometry(span, chord, th, 3, 5, 1); tpl.translate(hub + span / 2, 0, 0);
    const P = tpl.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i); let z = P.getZ(i);
      const t = (x - hub) / span, a = sg + tw * (t - 0.5), yy = y / (chord / 2);
      z += cam * chord * (1 - yy * yy);
      P.setXYZ(i, x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a));
    }
    tpl.computeVertexNormals();
    const blades = []; for (let k = 0; k < n; k++) { const b = tpl.clone(); b.rotateY((k / n) * Math.PI * 2); blades.push(b); }
    const o = new THREE.Group(), g = new THREE.Group(); g.add(o);
    o.add(mesh(merge(blades), q.material || (q.hot ? 'bladeHot' : 'blade'), q.rotor === false ? 'stator vanes' : 'rotor blades'));
    if (q.disc !== false) o.add(mesh(new THREE.CylinderGeometry(hub, hub, chord * 1.15, 40), q.rotor === false ? 'dark' : 'steel', 'hub platform'));
    if (q.shroud) o.add(mesh(new THREE.CylinderGeometry(tip + 0.01, tip + 0.01, chord * 0.6, 48, 1, true), 'steel', 'shroud'));
    alignY(g, dirVec(ax));
    return q.rotor === false ? { g } : { g, rotor: o, turns: num(q.turns, 2) };
  };
  // array: copies of a part template around a circle (radius, axis) or along a line (step)
  B.array = (p, s, q) => {
    const t = q.of && typeof q.of === 'object' ? q.of : { type: 'box', size: [0.1, 0.1, 0.1] }, g = new THREE.Group(), rotors = [], flameSets = [];
    if (!B[t.type] || t.type === 'array') return { g };
    const n = Math.max(1, Math.min(200, Math.round(num(q.count, 6)))), R = num(q.radius, 0), ax = (q.axis || 'x').replace(/[+-]/, ''), st = Array.isArray(q.step) ? V(q.step) : null, a0 = num(q.start, 0) * deg, sw = Math.min(360, Math.max(1, num(q.sweep, 360))) * deg, full = sw > 2 * Math.PI - 1e-6;
    for (let i = 0; i < n; i++) {
      const r = B[t.type](t, Array.isArray(t.size) ? t.size : [], t.params || {}), c = r.g; c.name = (t.label || t.type) + ' ' + (i + 1);
      if (Array.isArray(t.pos)) c.position.copy(V(t.pos));
      if (R > 0) {
        const a = a0 + (full ? i / n : n > 1 ? i / (n - 1) : 0) * sw, ca = Math.cos(a) * R, sa = Math.sin(a) * R;
        if (q.faceOut) { const tw = new THREE.Quaternion().setFromAxisAngle(ax === 'x' ? new THREE.Vector3(1, 0, 0) : ax === 'y' ? new THREE.Vector3(0, -1, 0) : new THREE.Vector3(0, 0, 1), a); c.quaternion.premultiply(tw); }
        const off = ax === 'x' ? new THREE.Vector3(0, ca, sa) : ax === 'y' ? new THREE.Vector3(ca, 0, sa) : new THREE.Vector3(ca, sa, 0);
        c.position.add(off);
      } else if (st) c.position.add(st.clone().multiplyScalar(i));
      g.add(c); if (r.rotor) rotors.push(r.rotor); if (r.flameSets) flameSets.push(...r.flameSets);
    }
    return { g, rotors, flameSets };
  };
  // structure: steel frame, platform with handrails, stairs, ladder, handrail along points
  B.structure = (p, s, q) => {
    const kind = q.kind || 'frame', g = new THREE.Group(), m = num(q.member, 0.1), M = q.material || 'struct';
    const bar = (a, b, sz, k, name) => { const d = b.clone().sub(a), L = d.length(); if (L < 1e-4) return; const o = box(sz, L, sz, k || M, name || 'member'); o.position.copy(a).add(b).multiplyScalar(0.5); alignY(o, d.normalize()); g.add(o); };
    const tube = (pts, r, k, name) => { if (pts.length < 2) return; g.add(mesh(sweep(roundPath(pts, r * 4), r, 8), k || 'rail', name || 'rail')); };
    const v = (x, y, z) => new THREE.Vector3(x, y, z);
    const rails = (edges, h) => edges.forEach(([a, b]) => {
      const L = a.distanceTo(b), np = Math.max(1, Math.ceil(L / 1.5));
      for (let i = 0; i <= np; i++) { const pt = a.clone().lerp(b, i / np); bar(pt, pt.clone().add(v(0, h, 0)), 0.045, 'rail', 'post'); }
      tube([a.clone().add(v(0, h, 0)), b.clone().add(v(0, h, 0))], 0.022, 'rail', 'top rail'); tube([a.clone().add(v(0, h * 0.5, 0)), b.clone().add(v(0, h * 0.5, 0))], 0.018, 'rail', 'knee rail');
      const tb = box(L, 0.1, 0.01, 'rail', 'toe board'); tb.position.copy(a).add(b).multiplyScalar(0.5).add(v(0, 0.05, 0)); tb.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); g.add(tb);
    });
    if (kind === 'frame') {
      const [w, h, d] = [num(s[0], 3), num(s[1], 2), num(s[2], 2)], bays = q.bays || [], nx = Math.max(1, Math.round(num(bays[0], Math.max(1, Math.round(w / 3))))), nz = Math.max(1, Math.round(num(bays[1], Math.max(1, Math.round(d / 3))))), lv = Math.max(1, Math.round(num(q.levels, 1)));
      const X = (i) => -w / 2 + (w * i) / nx, Z = (k) => -d / 2 + (d * k) / nz;
      for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) bar(v(X(i), -h / 2, Z(k)), v(X(i), h / 2, Z(k)), m, M, 'column');
      for (let l = 1; l <= lv; l++) { const y = -h / 2 + (h * l) / lv; for (let k = 0; k <= nz; k++) bar(v(-w / 2, y, Z(k)), v(w / 2, y, Z(k)), m * 0.9, M, 'beam'); for (let i = 0; i <= nx; i++) bar(v(X(i), y, -d / 2), v(X(i), y, d / 2), m * 0.9, M, 'beam'); }
      if (q.braces !== false) { const y0 = -h / 2, y1 = -h / 2 + h / lv; [-d / 2, d / 2].forEach((z) => { bar(v(X(0), y0, z), v(X(1), y1, z), m * 0.45, M, 'brace'); bar(v(X(0), y1, z), v(X(1), y0, z), m * 0.45, M, 'brace'); }); }
      if (q.deck) { const dk = box(w, 0.04, d, 'grating', 'deck'); dk.position.y = h / 2 + 0.02; g.add(dk); }
    } else if (kind === 'platform') {
      const [w, rh, d] = [num(s[0], 2), num(s[1], 1.1), num(s[2], 1.2)], legs = num(q.legs, 0);
      const dk = box(w, 0.05, d, 'grating', 'grating deck'); g.add(dk);
      const c = [v(-w / 2, 0.025, -d / 2), v(w / 2, 0.025, -d / 2), v(w / 2, 0.025, d / 2), v(-w / 2, 0.025, d / 2)], side = { back: [c[0], c[1]], right: [c[1], c[2]], front: [c[2], c[3]], left: [c[3], c[0]] };
      const which = q.rails === 'none' ? [] : Array.isArray(q.rails) ? q.rails : ['back', 'right', 'front', 'left'];
      rails(which.filter((k) => side[k]).map((k) => side[k]), rh);
      if (legs > 0) c.forEach((pt) => bar(v(pt.x, -legs, pt.z), v(pt.x, 0, pt.z), m, M, 'leg'));
    } else if (kind === 'stairs') {
      const [run, rise, wd] = [num(s[0], 2), num(s[1], 1.6), num(s[2], 0.8)], n = Math.max(2, Math.round(rise / 0.2)), a = v(-run / 2, -rise / 2, 0), b = v(run / 2, rise / 2, 0);
      [-wd / 2, wd / 2].forEach((z) => { bar(a.clone().setZ(z), b.clone().setZ(z), 0.06, M, 'stringer'); rails([[a.clone().setZ(z), b.clone().setZ(z)]].map(([x, y]) => [x, y]), 0.95); });
      for (let i = 1; i <= n; i++) { const t = (i - 0.5) / n, tr = box(run / n * 1.1, 0.035, wd, 'grating', 'tread'); tr.position.set(-run / 2 + run * t, -rise / 2 + rise * (i / n) - 0.02, 0); g.add(tr); }
      const dir = dirVec(q.dir || '+x'); g.rotation.y = -Math.atan2(dir.z, dir.x);
    } else if (kind === 'ladder') {
      const [h, wd] = [num(s[0], 3), num(s[1], 0.45)];
      [-wd / 2, wd / 2].forEach((x) => bar(v(x, -h / 2, 0), v(x, h / 2, 0), 0.05, 'rail', 'ladder rail'));
      for (let y = -h / 2 + 0.3; y < h / 2; y += 0.3) bar(v(-wd / 2, y, 0), v(wd / 2, y, 0), 0.025, 'rail', 'rung');
      if (q.cage) for (let y = -h / 2 + 2.2; y < h / 2; y += 0.9) { const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.015, 6, 24, Math.PI), mat('rail')); hoop.rotation.x = Math.PI / 2; hoop.position.set(0, y, 0.36); hoop.rotation.z = Math.PI; hoop.name = 'cage hoop'; g.add(hoop); }
      const dir = dirVec(q.facing || '+z'); g.rotation.y = Math.atan2(dir.x, dir.z);
    } else if (kind === 'handrail') {
      const pts = (q.points || []).map(V); const o = pts[0] ? pts[0].clone() : v(0, 0, 0); const loc = pts.map((x) => x.clone().sub(o));
      for (let i = 0; i < loc.length - 1; i++) rails([[loc[i], loc[i + 1]]], num(q.height, 1.1));
      return { g, origin: o };
    }
    return { g };
  };
  // flame: nested glowing teardrop shells (blue root -> yellow -> orange -> red tip), flicker and sparks in the running animation
  P2G.FLAME_SCHEMES = {
    gas: [['#1f5bff', 0.92, 0.32, 0.4], ['#ffc21a', 0.85, 0.6, 0.6], ['#ff7a00', 0.7, 0.85, 0.82], ['#e63200', 0.5, 1.0, 1.0]],
    oil: [['#ffd21f', 0.92, 0.4, 0.45], ['#ff9a00', 0.8, 0.65, 0.66], ['#f05a00', 0.66, 0.88, 0.86], ['#8a2a08', 0.45, 1.06, 1.0]],
    hydrogen: [['#7fbaff', 0.7, 0.45, 0.45], ['#4f8fff', 0.5, 0.75, 0.7], ['#a8cfff', 0.3, 1.0, 1.0]],
    arc: [['#ffffff', 0.95, 0.55, 0.3], ['#cfe8ff', 0.75, 0.8, 0.6], ['#8f7dff', 0.45, 1.0, 1.0]],
    flare: [['#ffe14d', 0.92, 0.3, 0.45], ['#ff9a00', 0.82, 0.6, 0.7], ['#e84a00', 0.68, 0.9, 0.95], ['#3a2a22', 0.4, 1.1, 1.0]]
  };
  B.flame = (p, s, q) => {
    const L = num(s[0], 0.6), D = num(s[1], L * 0.35), g = new THREE.Group(), o = new THREE.Group(); alignY(o, dirVec(q.dir || '+y')); g.add(o);
    const fuel = String(q.fuel || 'gas').toLowerCase(), scheme = P2G.FLAME_SCHEMES[fuel] || (/oil|diesel|coal|wood/.test(fuel) ? P2G.FLAME_SCHEMES.oil : P2G.FLAME_SCHEMES.gas);
    const layers = scheme.map(([hex, op, kh, kr], i) => {
      const h = L * kh, r = (D / 2) * kr, pts = [];
      for (let k = 0; k <= 14; k++) { const t = k / 14, rad = t < 0.22 ? r * Math.sqrt(t / 0.22) : r * Math.pow(Math.max(0, 1 - t) / 0.78, 1.3); pts.push(new THREE.Vector2(k === 0 || k === 14 ? 0 : Math.max(rad, 1e-4), t * h)); }
      const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), fluidMat(q.color && i === scheme.length - 1 ? q.color : hex, op, 1.0, 'flame ' + hex)); m.name = 'flame shell';
      const lg = new THREE.Group(); lg.name = 'flame layer ' + (i + 1); lg.add(m); o.add(lg); return lg;
    });
    return { g, flameSets: [{ layers, L, node: o, sparks: Math.round(num(q.sparks, 8)), oil: fuel !== 'gas' && fuel !== 'hydrogen' && fuel !== 'arc' }] };
  };
  // ================= machines: pump · motor · turbine =================
  // Built in a local frame: shaft along +x (drive end +x), shaft centre at the origin, up = +y.
  // Builders return pieces [{node, off}] (sub-parts that move apart in the exploded view), subLabels,
  // mports {name:{pos,dir}} (named connection points), path (flow path for liquid / steam routes) and rotors.
  const TAU = Math.PI * 2;
  // ring / shell of revolution about Y: stations [[axial, rOut, rIn]], between angles phi0 .. phi0+phiLen (lathe angle: x = r sin, z = r cos)
  function shellGeo(st, phi0, phiLen, seg) {
    const prof = st.map((x) => [x[1], x[0]]).concat(st.slice().reverse().map((x) => [x[2], x[0]])), loop = prof.concat([prof[0]]), parts = [];
    for (let i = 0; i < loop.length - 1; i++) {
      const a = loop[i], b = loop[i + 1];
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-7 || (a[0] < 1e-6 && b[0] < 1e-6)) continue;
      parts.push(new THREE.LatheGeometry([new THREE.Vector2(a[0], a[1]), new THREE.Vector2(b[0], b[1])], seg || 40, phi0, phiLen));
    }
    const cut = [];
    if (phiLen < TAU - 1e-3) { const shp = new THREE.Shape(prof.map((x) => new THREE.Vector2(x[0], x[1]))); [phi0, phi0 + phiLen].forEach((ph) => { const c = new THREE.ShapeGeometry(shp); c.rotateY(ph - Math.PI / 2); cut.push(c); }); }
    return { body: merge(parts), cut: cut.length ? merge(cut) : null };
  }
  const toX = (geo) => geo.rotateZ(-Math.PI / 2);          // Y-axis geometry -> X axis (lathe x -> -y)
  // horizontal shell along X; half: 'all' | 'upper' | 'lower'
  function shellX(st, half, k, name, seg) {
    const ph = half === 'upper' ? [Math.PI, Math.PI] : half === 'lower' ? [0, Math.PI] : [0, TAU];
    const r = shellGeo(st, ph[0], ph[1], seg), g = new THREE.Group(); g.name = name;
    g.add(mesh(toX(r.body), k, name)); if (r.cut) g.add(mesh(toX(r.cut), 'cut', name + ' (joint face)'));
    return g;
  }
  const cylX = (r, len, x, k, name, seg) => { const m = cyl(r, len, 'x', k, name, seg); m.position.x = x; return m; };
  // bolts on every flange disc of a machine that has none yet (cylinders named '…flange' along x, y or z)
  function boltFlanges(g) {
    const list = []; g.traverse((o) => { if (o.isMesh && /flange/i.test(o.name) && !/joint|split/i.test(o.name) && o.geometry && o.geometry.type === 'CylinderGeometry' && !o.children.length) list.push(o); });
    list.forEach((o) => { const pr = o.geometry.parameters, r = pr.radiusTop, t = pr.height; if (r < 0.03 || t > r) return; const bm = boltRing('y', v3(0, 0, 0), r * 0.8, r < 0.08 ? 4 : r < 0.2 ? 8 : 12, Math.max(0.008, r * 0.12), t + 0.03, true); const e = o.geometry.boundingBox || (o.geometry.computeBoundingBox(), o.geometry.boundingBox), sz = e.getSize(new THREE.Vector3()); if (sz.x < sz.y && sz.x < sz.z) bm.geometry.rotateZ(-Math.PI / 2); else if (sz.z < sz.x && sz.z < sz.y) bm.geometry.rotateX(Math.PI / 2); o.add(bm); });
  }
  const flangeY = (r, x, y, z, k) => { const t = Math.max(0.012, r * 0.18), f = cyl(r, t, 'y', k || 'steel', 'flange'); f.position.set(x, y, z); if (r >= 0.03) f.add(boltRing('y', v3(0, 0, 0), r * 0.8, r < 0.08 ? 4 : r < 0.2 ? 8 : 12, Math.max(0.008, r * 0.12), t + 0.03, true)); return f; };
  // closed impeller along Y, eye (inlet) towards -Y: shrouds, backward-curved vanes, hub
  function impeller(D, b, nV, k) {
    const g = new THREE.Group(); g.name = 'impeller'; const R = D / 2, eye = 0.24 * D;
    const back = new THREE.Mesh(new THREE.CylinderGeometry(R, R, b * 0.14, 40), mat(k)); back.position.y = b * 0.5; back.name = 'back shroud'; g.add(back);
    const fr = shellGeo([[-b * 0.07, R, eye], [b * 0.07, R * 0.98, eye * 1.02]], 0, TAU, 40); const front = mesh(fr.body, k, 'front shroud (eye)'); front.position.y = -b * 0.5; g.add(front);
    const ring = shellGeo([[-b * 0.55, eye * 1.08, eye], [0, eye * 1.08, eye]], 0, TAU, 32); const wr = mesh(ring.body, k, 'eye wear ring'); wr.position.y = -b * 0.5; g.add(wr);
    const vanes = []; for (let i = 0; i < nV; i++) { const L = R - eye * 0.8, v = new THREE.BoxGeometry(L, b, Math.max(0.004, D * 0.025)); v.translate(eye * 0.8 + L / 2, 0, 0); v.rotateY(-0.5); const w = v.clone(); w.rotateY((i / nV) * TAU); vanes.push(w); }
    g.add(mesh(merge(vanes), k, 'impeller vanes'));
    g.add(Object.assign(cyl(eye * 0.55, b * 1.3, 'y', k, 'impeller hub'), {}));
    return g;
  }
  // stationary vane ring (diffuser / guide vanes) about Y
  function vaneRing(r0, r1, w, n, k, name, filt) {
    const vs = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU; if (filt && !filt(a)) continue; const v = new THREE.BoxGeometry(r1 - r0, w, Math.max(0.003, (r1 - r0) * 0.08)); v.translate((r0 + r1) / 2, 0, 0); v.rotateY(0.45); v.rotateY(a); vs.push(v); }
    return vs.length ? mesh(merge(vs), k, name) : new THREE.Group();
  }
  function bladeGeo(hub, tip, n, chord, twist, stagger, filt) {   // twisted blades about Y (like blade_row)
    const span = tip - hub, th = Math.max(0.003, chord * 0.08), tpl = new THREE.BoxGeometry(span, chord, th, 3, 4, 1); tpl.translate(hub + span / 2, 0, 0);
    const P = tpl.attributes.position;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i); let z = P.getZ(i); const t = (x - hub) / span, a = stagger + twist * (t - 0.5), yy = y / (chord / 2); z += 0.08 * chord * (1 - yy * yy); P.setXYZ(i, x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)); }
    tpl.computeVertexNormals();
    const out = []; for (let k = 0; k < n; k++) { const a = (k / n) * TAU; if (filt && !filt(a)) continue; const b = tpl.clone(); b.rotateY(a); out.push(b); }
    return out.length ? merge(out) : null;
  }
  // a rotor that spins about the machine axis: wrapper (aligned to +x, moves in the exploded view) > spinning node (local Y)
  function rotorX(name) { const w = new THREE.Group(); w.name = name; alignY(w, new THREE.Vector3(1, 0, 0)); const r = new THREE.Group(); r.name = name + ' (turning)'; w.add(r); return { w, r }; }
  // positions on the rotor node: a point at axial x maps to local Y = x (alignY(+x) maps local Y -> world x)
  const at = (o, x) => { o.position.set(0, x, 0); return o; };
  function lab(sub, v, text, node) { sub.push({ local: node ? v.clone().sub(node.position) : v.clone(), text, obj: node || null }); }
  function piece(g, name) { const n = new THREE.Group(); n.name = name; g.add(n); return n; }

  B.pump = (p, s, q) => {
    const kind = P2G.PUMP_KINDS.includes(q.kind) ? q.kind : 'end_suction';
    const D = Math.max(0.05, num(q.impeller, num(s[0], kind === 'vertical_inline' ? 0.14 : 0.3))), b = D * 0.11;
    const nS = Math.max(1, Math.min(14, Math.round(num(q.stages, kind === 'end_suction' ? 1 : kind === 'split_case' ? 6 : kind === 'vertical_inline' ? 6 : 4))));
    const M = q.material || 'pump', g = new THREE.Group(), sub = [], pieces = [], rotors = [], mports = {}, path = [];
    const vec = (x, y, z) => new THREE.Vector3(x, y, z);
    if (kind === 'end_suction') {
      // casing: volute (spiral of growing section) + suction nozzle; back pull-out unit: impeller, backplate, bearing frame
      const cas = piece(g, 'volute casing'), pull = piece(g, 'back pull-out unit (impeller + bearing frame)');
      const N = 48, ring = 14, pos = [], idx = [], c0 = 0.56 * D, c1 = 0.74 * D, a0 = 0.07 * D, a1 = 0.19 * D, ctr = [];
      for (let i = 0; i <= N; i++) {
        const u = i / N, th = -TAU + 0.35 + u * (TAU - 0.35), rc = c0 + (c1 - c0) * u, a = a0 + (a1 - a0) * u, c = vec(0, rc * Math.sin(th), rc * Math.cos(th)), t = vec(0, Math.cos(th), -Math.sin(th)), n2 = new THREE.Vector3().crossVectors(t, vec(1, 0, 0));
        ctr.push(c);
        for (let j = 0; j < ring; j++) { const f = (j / ring) * TAU, pp = c.clone().addScaledVector(vec(1, 0, 0), a * 0.8 * Math.cos(f)).addScaledVector(n2, a * Math.sin(f)); pos.push(pp.x, pp.y, pp.z); }
      }
      for (let i = 0; i < N; i++) for (let j = 0; j < ring; j++) { const A = i * ring + j, Bq = i * ring + ((j + 1) % ring), C = A + ring, E = Bq + ring; idx.push(A, C, Bq, Bq, C, E); }
      const vg = new THREE.BufferGeometry(); vg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); vg.setIndex(idx); vg.computeVertexNormals();
      cas.add(mesh(vg, M, 'volute'));
      cas.add(cylX(0.6 * D, 0.3 * D, -0.04 * D, M, 'casing wall'));
      const sx = -0.8 * D; cas.add(cylX(0.17 * D, 0.62 * D, -0.5 * D, M, 'suction nozzle')); cas.add(cylX(0.27 * D, 0.04 * D, sx, M, 'suction flange'));
      const top = ctr[N], dTop = 1.05 * D; const dn = cyl(a1 * 0.85, dTop - top.y, 'y', M, 'discharge nozzle'); dn.position.set(0, (dTop + top.y) / 2, top.z); cas.add(dn); cas.add(flangeY(a1 * 1.35, 0, dTop, top.z, M));
      const ft = box(0.36 * D, 0.5 * D, 0.5 * D, M, 'casing foot'); ft.position.set(0, -0.85 * D, 0); cas.add(ft);
      mports.suction = { pos: vec(sx - 0.02 * D, 0, 0), dir: vec(-1, 0, 0) }; mports.discharge = { pos: vec(0, dTop + 0.02 * D, top.z), dir: vec(0, 1, 0) };
      // pull-out unit
      pull.add(cylX(0.6 * D, 0.05 * D, 0.14 * D, M, 'backplate (casing cover)'));
      pull.add(cylX(0.2 * D, 0.2 * D, 0.27 * D, M, 'seal chamber'));
      pull.add(cylX(0.24 * D, 0.95 * D, 0.82 * D, M, 'bearing frame'));
      [0.45, 1.2].forEach((x) => pull.add(cylX(0.27 * D, 0.06 * D, x * D, M, 'bearing housing rib')));
      const bf = box(0.3 * D, 0.62 * D, 0.5 * D, M, 'bearing frame foot'); bf.position.set(1.05 * D, -0.79 * D, 0); pull.add(bf);
      const sg = cyl(0.04 * D, 0.03 * D, 'z', 'glass', 'oil sight glass'); sg.position.set(0.8 * D, -0.12 * D, 0.24 * D); pull.add(sg);
      const R = rotorX('rotating element'); pull.add(R.w); rotors.push(R.r);
      R.r.add(at(cyl(0.045 * D, 1.75 * D, 'y', 'steel', 'pump shaft'), 0.78 * D));
      const im = impeller(D, b * 1.3, 6, 'bronze'); R.r.add(at(im, 0));
      lab(sub, vec(0, 0.42 * D, 0.62 * D), 'impeller', pull); lab(sub, vec(0, 0.85 * D, -0.6 * D), 'volute casing', cas); lab(sub, vec(0.82 * D, 0.38 * D, 0), 'bearing frame', pull); lab(sub, vec(0.27 * D, 0.3 * D, 0), 'mechanical seal', pull);
      pieces.push({ node: pull, off: vec(1.1 * D, 0, 0) });
      path.push(mports.suction.pos.clone(), vec(-0.1 * D, 0, 0)); for (let i = 0; i <= N; i += 6) path.push(ctr[i].clone()); path.push(ctr[N].clone(), mports.discharge.pos.clone());
      g.userData.shaftEnd = 1.65 * D;
    } else if (kind === 'ring_section') {
      const Ls = 0.42 * D, Le = 0.7 * D, Ltot = 2 * Le + nS * Ls, x0 = -Ltot / 2, Rs = 0.64 * D, Re = 0.82 * D, Rb = 0.76 * D;
      const suc = piece(g, 'suction casing'), dis = piece(g, 'discharge casing'), bolts = piece(g, 'tie bolts');
      const end = (pc, xc, nm, sign) => {
        pc.add(cylX(Re, Le * 0.9, xc, M, nm));
        const nz = cyl(0.17 * D, 0.55 * D, 'y', M, nm + ' nozzle'); nz.position.set(xc, Re * 0.75 + 0.27 * D, 0); pc.add(nz); pc.add(flangeY(0.27 * D, xc, Re * 0.75 + 0.55 * D, 0, M));
        const ft = box(Le * 0.6, 0.36 * D, Re * 2.1, M, 'foot'); ft.position.set(xc, -Re - 0.08 * D, 0); pc.add(ft);
        pc.add(cylX(0.22 * D, 0.5 * D, xc + sign * (Le * 0.45 + 0.25 * D), M, 'bearing housing'));
        pc.add(cylX(0.26 * D, 0.05 * D, xc + sign * (Le * 0.45 + 0.5 * D), M, 'bearing cover'));
        return vec(xc, Re * 0.75 + 0.57 * D, 0);
      };
      const sTop = end(suc, x0 + Le / 2, 'suction casing', -1), dTop = end(dis, -x0 - Le / 2, 'discharge casing', 1);
      mports.suction = { pos: sTop, dir: vec(0, 1, 0) }; mports.discharge = { pos: dTop, dir: vec(0, 1, 0) };
      const R = rotorX('rotor (shaft, impellers, balance drum)'); g.add(R.w); rotors.push(R.r);
      R.r.add(at(cyl(0.05 * D, Ltot + 1.6 * D, 'y', 'steel', 'pump shaft'), 0.2 * D));
      for (let i = 0; i < nS; i++) {
        const xc = x0 + Le + (i + 0.5) * Ls, st = piece(g, 'stage casing ' + (i + 1));
        st.add(shellX([[xc - Ls * 0.49, Rs, 0.52 * D], [xc + Ls * 0.49, Rs, 0.52 * D]], 'all', M, 'stage casing ' + (i + 1)));
        const df = new THREE.Group(); df.name = 'diffuser ' + (i + 1); df.add(vaneRing(0.52 * D, 0.62 * D * 0.86, b * 1.2, 9, 'dark', 'diffuser vanes'), vaneRing(0.14 * D, 0.5 * D, b * 0.9, 9, 'dark', 'return guide vanes').translateY(Ls * 0.32)); alignY(df, vec(1, 0, 0)); df.position.x = xc; st.add(df);
        const df2 = shellX([[xc - b * 0.8, 0.53 * D, 0.5 * D], [xc + b * 0.8, 0.53 * D, 0.5 * D]], 'all', 'dark', 'diffuser ring'); st.add(df2);
        const im = impeller(D, b, 6, 'bronze'); at(im, xc - Ls * 0.05); R.r.add(im);
        pieces.push({ node: st, off: vec((i - (nS - 1) / 2) * 0.55 * D, 0, 0) });
        if (i === 0) { lab(sub, vec(xc, -0.62 * D, 0.5 * D), 'impeller (stage 1)', null); lab(sub, vec(xc, Rs + 0.05 * D, 0.4 * D), 'stage casing', st); lab(sub, vec(xc, 0.3 * D, 0.62 * D), 'diffuser', st); }
      }
      R.r.add(at(cyl(0.2 * D, 0.28 * D, 'y', 'steel', 'balance drum'), -x0 - Le * 0.62)); lab(sub, vec(-x0 - Le * 0.62, -0.25 * D, 0.3 * D), 'balance drum', null);
      const nb = 6; for (let k = 0; k < nb; k++) { const a = (k / nb) * TAU + Math.PI / nb, y = Rb * Math.sin(a), z = Rb * Math.cos(a); const rod = cylX(0.035 * D, Ltot + 0.1 * D, 0, 'steel', 'tie bolt'); rod.position.y = y; rod.position.z = z; bolts.add(rod); [-1, 1].forEach((sg) => { const nut = cylX(0.06 * D, 0.06 * D, sg * (Ltot / 2 + 0.05 * D), 'dark', 'nut', 6); nut.position.y = y; nut.position.z = z; bolts.add(nut); }); }
      lab(sub, vec(0, Rb + 0.08 * D, 0.5 * D), 'tie bolts', bolts);
      pieces.push({ node: suc, off: vec(-0.9 * D, 0, 0) }, { node: dis, off: vec(0.9 * D, 0, 0) }, { node: bolts, off: vec(0, 1.6 * D, 0) });
      path.push(sTop.clone(), vec(sTop.x, 0.3 * D, 0), vec(x0 + Le, 0.3 * D, 0));
      for (let i = 0; i < nS; i++) { const xc = x0 + Le + (i + 0.5) * Ls; path.push(vec(xc - Ls * 0.1, 0.2 * D, 0), vec(xc, 0.55 * D, 0), vec(xc + Ls * 0.35, 0.3 * D, 0)); }
      path.push(vec(dTop.x, 0.3 * D, 0), dTop.clone());
      g.userData.shaftEnd = Ltot / 2 + 1.0 * D;
    } else if (kind === 'split_case') {
      // BB3: axially split, impellers in two opposed groups, crossover, side nozzles in the lower half
      const nA = Math.ceil(nS / 2), nB = nS - nA, Ls = 0.4 * D, Lc = nS * Ls + 0.9 * D, Rc = 0.72 * D, Ri = 0.6 * D, x0 = -Lc / 2;
      const up = piece(g, 'upper casing half'), lo = piece(g, 'lower casing half');
      const st = [[x0, Rc * 0.86, Ri * 0.5], [x0 + 0.18 * D, Rc, Ri], [-x0 - 0.18 * D, Rc, Ri], [-x0, Rc * 0.86, Ri * 0.5]];
      up.add(shellX(st, 'upper', M, 'upper casing')); lo.add(shellX(st, 'lower', M, 'lower casing'));
      [-1, 1].forEach((sg) => { const f = box(Lc, 0.07 * D, 0.16 * D, M, 'split flange (upper)'); f.position.set(0, 0.035 * D, sg * (Rc + 0.07 * D)); up.add(f); const f2 = box(Lc, 0.07 * D, 0.16 * D, M, 'split flange (lower)'); f2.position.set(0, -0.035 * D, sg * (Rc + 0.07 * D)); lo.add(f2);
        for (let k = 0; k < 9; k++) { const bo = cyl(0.025 * D, 0.2 * D, 'y', 'dark', 'split-line stud', 8); bo.position.set(x0 + (k + 0.5) * Lc / 9, 0.08 * D, sg * (Rc + 0.09 * D)); up.add(bo); } });
      const nzz = (x, nm) => { const n = cyl(0.18 * D, 0.75 * D, 'z', M, nm); n.position.set(x, -0.38 * D, -(Rc * 0.55 + 0.37 * D)); lo.add(n); const fl = cyl(0.28 * D, 0.05 * D, 'z', M, nm + ' flange'); fl.position.set(x, -0.38 * D, -(Rc * 0.55 + 0.75 * D)); lo.add(fl); return vec(x, -0.38 * D, -(Rc * 0.55 + 0.78 * D)); };
      const sp = nzz(x0 + 0.35 * D, 'suction nozzle'), dp = nzz(0.1 * D, 'discharge nozzle');
      mports.suction = { pos: sp, dir: vec(0, 0, -1) }; mports.discharge = { pos: dp, dir: vec(0, 0, -1) };
      [-1, 1].forEach((sg) => { lo.add(cylX(0.22 * D, 0.5 * D, sg * (Lc / 2 + 0.25 * D), M, 'bearing housing')); const ped = box(0.4 * D, 0.95 * D, 0.5 * D, M, 'centreline support'); ped.position.set(sg * (Lc / 2 + 0.25 * D), -0.6 * D, 0); lo.add(ped); const arm = box(0.3 * D, 0.1 * D, 2 * Rc + 0.5 * D, M, 'support arm'); arm.position.set(sg * (Lc / 2 - 0.05 * D), -0.05 * D, 0); lo.add(arm); });
      // crossover (shown outside for clarity) from the middle of group A to the far end of group B
      const xa = x0 + 0.35 * D + nA * Ls, xb = -x0 - 0.3 * D, cr = new THREE.CatmullRomCurve3([vec(xa, Rc * 0.5, Rc * 0.45), vec(xa, Rc * 0.78, Rc * 0.62), vec(xb, Rc * 0.78, Rc * 0.62), vec(xb, Rc * 0.5, Rc * 0.45)], false, 'catmullrom', 0.05);
      up.add(mesh(new THREE.TubeGeometry(cr, 40, 0.11 * D, 14), M, 'crossover passage'));
      const R = rotorX('rotor (opposed impeller groups)'); g.add(R.w); rotors.push(R.r); R.r.add(at(cyl(0.05 * D, Lc + 1.7 * D, 'y', 'steel', 'pump shaft'), 0.25 * D));
      const xs = [];
      for (let i = 0; i < nA; i++) { const x = x0 + 0.35 * D + (i + 0.5) * Ls; const im = impeller(D * 0.95, b, 6, 'bronze'); at(im, x); R.r.add(im); xs.push(x); }
      for (let i = 0; i < nB; i++) { const x = -x0 - 0.3 * D - (i + 0.5) * Ls; const im = impeller(D * 0.95, b, 6, 'bronze'); im.rotation.x = Math.PI; at(im, x); R.r.add(im); xs.push(x); }
      R.r.add(at(cyl(0.16 * D, 0.2 * D, 'y', 'steel', 'centre bushing'), (xa + (-x0 - 0.3 * D - nB * Ls)) / 2));
      xs.forEach((x) => { const vr = vaneRing(0.5 * D, 0.58 * D, b, 8, 'dark', 'volute tongue / diffuser', (a) => Math.cos(a) >= -0.05); const w = new THREE.Group(); w.add(vr); alignY(w, vec(1, 0, 0)); w.position.x = x; lo.add(w); });
      lab(sub, vec(xs[0], 0.15 * D, 0.62 * D), 'impeller group 1 (eyes face suction end)', null); if (nB) lab(sub, vec(xs[nA], 0.15 * D, 0.62 * D), 'impeller group 2 (opposed)', null);
      lab(sub, vec((xa + xb) / 2, Rc * 0.95, Rc * 0.7), 'crossover passage', up); lab(sub, vec(0, Rc + 0.15 * D, 0.5 * D), 'upper casing half', up); lab(sub, vec(0, 0.1 * D, Rc + 0.3 * D), 'axial split joint', lo);
      pieces.push({ node: up, off: vec(0, 1.7 * D, 0) });
      path.push(sp.clone(), vec(sp.x, -0.2 * D, 0), vec(x0 + 0.2 * D, 0.3 * D, 0)); xs.slice(0, nA).forEach((x) => path.push(vec(x, 0.45 * D, 0)));
      cr.getPoints(10).forEach((v) => path.push(v)); xs.slice(nA).forEach((x) => path.push(vec(x, 0.45 * D, 0))); path.push(vec(dp.x, -0.2 * D, 0), dp.clone());
      g.userData.shaftEnd = Lc / 2 + 1.1 * D;
    } else {
      // vertical in-line multistage: foot with in-line nozzles, stainless sleeve, chamber stack, head, tie rods, motor stool
      const Ls = 0.36 * D, Hf = 0.55 * D, Hs = nS * Ls + 0.2 * D, yS = Hf, yH = yS + Hs, Rsl = 0.62 * D, Rch = 0.55 * D;
      const foot = piece(g, 'pump foot'), sleeve = piece(g, 'outer sleeve'), stack = piece(g, 'chamber stack'), head = piece(g, 'pump head + motor stool'), rods = piece(g, 'tie rods');
      const ft = box(1.5 * D, Hf * 0.7, 1.0 * D, M, 'foot'); ft.position.y = Hf * 0.4; foot.add(ft);
      const bp = box(1.9 * D, 0.06 * D, 1.4 * D, M, 'base plate'); bp.position.y = 0.03 * D; foot.add(bp);
      [-1, 1].forEach((sg) => { foot.add(Object.assign(cylX(0.17 * D, 0.55 * D, sg * 0.95 * D, M, sg < 0 ? 'suction nozzle' : 'discharge nozzle'), {})); foot.children[foot.children.length - 1].position.y = Hf * 0.42; const fl = cylX(0.28 * D, 0.05 * D, sg * 1.23 * D, M, 'flange'); fl.position.y = Hf * 0.42; foot.add(fl); });
      mports.suction = { pos: vec(-1.26 * D, Hf * 0.42, 0), dir: vec(-1, 0, 0) }; mports.discharge = { pos: vec(1.26 * D, Hf * 0.42, 0), dir: vec(1, 0, 0) };
      const sl = cyl(Rsl, Hs, 'y', 'steel', 'stainless sleeve', 40); sl.position.y = yS + Hs / 2; sleeve.add(sl);
      const shaft = cyl(0.045 * D, Hs + Hf + 0.9 * D, 'y', 'steel', 'pump shaft'); shaft.position.y = (Hs + Hf + 0.9 * D) / 2 + 0.2 * D;
      const rot = new THREE.Group(); rot.name = 'rotor (shaft + impellers) (turning)'; rot.add(shaft); g.add(rot); rotors.push(rot);
      for (let i = 0; i < nS; i++) {
        const y = yS + 0.1 * D + (i + 0.5) * Ls, ch = piece(stack, 'chamber ' + (i + 1));
        const shg = shellGeo([[-Ls * 0.48, Rch, Rch * 0.86], [Ls * 0.48, Rch, Rch * 0.86]], 0, TAU, 32); const m = mesh(shg.body, 'steel', 'stage chamber ' + (i + 1)); m.position.y = y; ch.add(m);
        const gv = vaneRing(0.15 * D, Rch * 0.84, b * 0.8, 7, 'dark', 'guide vanes'); gv.position.y = y + Ls * 0.3; ch.add(gv);
        const im = impeller(D, b * 1.1, 6, 'steel'); im.position.y = y - Ls * 0.1; rot.add(im);
        pieces.push({ node: ch, off: vec(0, (i + 1) * 0.12 * D, 0) });
        if (i === 0) { lab(sub, vec(0.55 * D, y - Ls * 0.1, 0.5 * D), 'impeller', null); lab(sub, vec(-0.6 * D, y, 0.4 * D), 'stage chamber', ch); }
      }
      const hd = cyl(0.68 * D, 0.28 * D, 'y', M, 'pump head', 40); hd.position.y = yH + 0.14 * D; head.add(hd);
      const seal = cyl(0.16 * D, 0.2 * D, 'y', 'steel', 'cartridge seal'); seal.position.y = yH + 0.38 * D; head.add(seal);
      for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + Math.PI / 4, post = box(0.1 * D, 0.75 * D, 0.1 * D, M, 'motor stool'); post.position.set(0.5 * D * Math.cos(a), yH + 0.28 * D + 0.375 * D, 0.5 * D * Math.sin(a)); head.add(post); }
      const tp = cyl(0.62 * D, 0.08 * D, 'y', M, 'motor flange plate', 40); tp.position.y = yH + 1.07 * D; head.add(tp);
      const cp = cyl(0.13 * D, 0.22 * D, 'y', 'dark', 'coupling'); cp.position.y = yH + 0.8 * D; rot.add(cp);
      for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU, rod = cyl(0.03 * D, Hs + 0.5 * D, 'y', 'steel', 'tie rod', 10); rod.position.set(0.72 * D * Math.cos(a), yS + Hs / 2 + 0.05 * D, 0.72 * D * Math.sin(a)); rods.add(rod); }
      mports.motor = { pos: vec(0, yH + 1.11 * D, 0), dir: vec(0, 1, 0) };
      lab(sub, vec(0, yH + 0.3 * D, 0.7 * D), 'pump head', head); lab(sub, vec(0.62 * D, yS + Hs * 0.7, 0.3 * D), 'sleeve', sleeve); lab(sub, vec(0.72 * D, yS + Hs + 0.25 * D, 0), 'tie rods', rods); lab(sub, vec(0.55 * D, yH + 0.75 * D, 0.3 * D), 'motor stool + coupling', head);
      pieces.push({ node: rods, off: vec(0, Hs + 2.2 * D, 0) }, { node: head, off: vec(0, Hs * 0.5 + 1.6 * D, 0) }, { node: sleeve, off: vec(0, Hs + 0.9 * D, 0) });
      path.push(mports.suction.pos.clone(), vec(-0.2 * D, Hf * 0.42, 0), vec(0, yS, 0));
      for (let i = 0; i < nS; i++) { const y = yS + 0.1 * D + (i + 0.5) * Ls; path.push(vec(0.12 * D, y - Ls * 0.2, 0), vec(0.45 * D, y + Ls * 0.1, 0), vec(0.12 * D, y + Ls * 0.4, 0)); }
      path.push(vec(0, yH - 0.02 * D, 0), vec(Rch * 1.06, yH - 0.05 * D, 0), vec(Rch * 1.06, yS, 0), vec(0.3 * D, Hf * 0.42, 0), mports.discharge.pos.clone());
    }
    if (g.userData.shaftEnd) { const sx = g.userData.shaftEnd; mports.shaft = { pos: vec(sx, 0, 0), dir: vec(1, 0, 0) }; }
    boltFlanges(g);
    return { g, subLabels: sub, pieces, rotors, turns: num(q.turns, 4), mports, path, stages: nS };
  };

  B.motor = (p, s, q) => {
    const F = P2G.motorFrame(q), H = F.H, mount = q.mount === 'flange' || q.mount === 'vertical' ? q.mount : 'foot', M = q.material || 'motor';
    const Lb = num(s[0], 1.8 * F.B + 0.35 * H), Rb = num(s[1], 1.7 * H) / 2, g = new THREE.Group(), m = new THREE.Group(); m.name = 'motor (IEC ' + F.name + ')'; g.add(m);
    const sub = [], pieces = [], rotors = [], mports = {}, vec = (x, y, z) => new THREE.Vector3(x, y, z);
    const xD = Lb / 2, xN = -Lb / 2;   // drive end +x, non-drive end (fan) -x
    const frame = piece(m, 'stator frame');
    frame.add(shellX([[xN, Rb, Rb * 0.72], [xD, Rb, Rb * 0.72]], 'all', M, 'finned frame'));
    const nf = Math.round(20 + H * 80), fins = [];
    for (let k = 0; k < nf; k++) { const a = (k / nf) * TAU, sa = Math.sin(a), ca = Math.cos(a); if (mount === 'foot' && ca < -0.7) continue; if (ca > 0.95) continue; const f = new THREE.BoxGeometry(Lb * 0.96, Rb * 0.16, Math.max(0.003, H * 0.025)); f.translate(0, Rb * 1.07, 0); f.rotateX(a); fins.push(f); }
    frame.add(mesh(merge(fins), M, 'cooling fins'));
    frame.add(shellX([[xN + 0.02, Rb * 0.71, 0.56 * Rb], [xD - 0.02, Rb * 0.71, 0.56 * Rb]], 'all', 'lam', 'stator core (laminations)'));
    [xN + 0.04 * Lb, xD - 0.04 * Lb].forEach((x) => { const t = new THREE.Mesh(new THREE.TorusGeometry(Rb * 0.6, Rb * 0.08, 10, 36), mat('copper')); t.rotation.y = Math.PI / 2; t.position.x = x; t.name = 'stator winding end turns'; frame.add(t); });
    const tb = box(0.75 * H, 0.42 * H, 0.75 * H, M, 'terminal box'); tb.position.set(0.12 * Lb, Rb + 0.2 * H, 0); frame.add(tb); frame.add(boltHeads([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => v3(0.12 * Lb + a * 0.31 * H, Rb + 0.41 * H, b * 0.31 * H)), v3(0, 1, 0), Math.max(0.004, 0.035 * H)));
    const gl = cyl(0.06 * H, 0.15 * H, 'z', 'dark', 'cable gland'); gl.position.set(0.12 * Lb, Rb + 0.2 * H, 0.45 * H); frame.add(gl);
    const eye = new THREE.Mesh(new THREE.TorusGeometry(0.1 * H, 0.025 * H, 8, 16), mat('steel')); eye.position.set(-0.18 * Lb, Rb + 0.13 * H, 0); eye.name = 'lifting eye'; frame.add(eye);
    if (mount === 'foot') [-1, 1].forEach((sg) => { const ft = box(F.B + 0.25 * H, 0.22 * H, 0.2 * H, M, 'foot'); ft.position.set(0, -H + 0.11 * H, sg * (F.A / 2)); frame.add(ft); frame.add(boltHeads([-1, 1].map((sx) => v3(sx * F.B / 2, -H + 0.22 * H, sg * (F.A / 2))), v3(0, 1, 0), Math.max(0.008, 0.06 * H))); const web = box(F.B, H - Rb * 0.7, 0.08 * H, M, 'foot web'); web.position.set(0, -H + (H - Rb * 0.7) / 2 + 0.1 * H, sg * (F.A / 2 - 0.08 * H)); frame.add(web); });
    const de = piece(m, 'drive-end shield'), nde = piece(m, 'fan cover');
    de.add(cylX(Rb * 1.02, 0.12 * H, xD + 0.06 * H, M, 'drive-end shield')); de.add(cylX(0.32 * H, 0.12 * H, xD + 0.18 * H, M, 'bearing cap'));
    if (mount !== 'foot') { de.add(cylX(1.15 * H, 0.08 * H, xD + 0.16 * H, M, 'mounting flange (B5)')); }
    m.add(cylX(Rb * 1.02, 0.12 * H, xN - 0.06 * H, M, 'non-drive-end shield'));
    const Lc = 0.62 * H; nde.add(cylX(Rb * 1.12, Lc, xN - 0.12 * H - Lc / 2, M, 'fan cover')); nde.add(cylX(Rb * 0.95, 0.02, xN - 0.12 * H - Lc - 0.01, 'dark', 'air intake grille'));
    const R = rotorX('rotor + shaft'); m.add(R.w); rotors.push(R.r);
    R.r.add(at(cyl(Rb * 0.54, Lb * 0.9, 'y', 'lam', 'rotor core'), 0));
    [-1, 1].forEach((sg) => R.r.add(at(cyl(Rb * 0.5, 0.05 * H, 'y', 'alu', 'short-circuit ring'), sg * Lb * 0.46)));
    const shL = Lb + 0.3 * H + F.E; R.r.add(at(cyl(F.D / 2, shL, 'y', 'steel', 'shaft'), (xD + 0.24 * H + F.E) - shL / 2));
    const key = box(F.D * 0.3, F.E * 0.8, F.D * 0.3, 'dark', 'key'); key.position.set(F.D * 0.45, xD + 0.24 * H + F.E * 0.5, 0); R.r.add(key);
    const fan = rotorX('cooling fan'); fan.w.position.x = xN - 0.12 * H - Lc * 0.45; m.add(fan.w); rotors.push(fan.r);
    fan.r.add(vaneRing(0.25 * H, Rb * 1.0, 0.25 * H, 10, 'fanp', 'fan blades')); fan.r.add(cyl(0.28 * H, 0.26 * H, 'y', 'fanp', 'fan hub'));
    const shaftEnd = vec(xD + 0.24 * H + F.E, 0, 0); mports.shaft = { pos: shaftEnd, dir: vec(1, 0, 0) };
    lab(sub, vec(0.12 * Lb, Rb + 0.45 * H, 0.3 * H), 'terminal box', frame); lab(sub, vec(-0.3 * Lb, 0.2 * H, Rb + 0.1 * H), 'cooling fins (IEC ' + F.name + ')', frame);
    lab(sub, vec(xN - 0.12 * H - Lc / 2, Rb + 0.15 * H, 0), 'fan cover', nde); lab(sub, vec(0, -0.3 * H, 0.55 * Rb), 'rotor', R.w); lab(sub, vec(xN + 0.06 * Lb, Rb * 0.65, 0.3 * Rb), 'stator winding', frame);
    pieces.push({ node: nde, off: vec(-0.9 * H - Lc, 0, 0) }, { node: de, off: vec(0.9 * H, 0, 0) }, { node: R.w, off: vec(Lb * 1.05 + 0.9 * H, 0, 0) });
    if (mount === 'vertical') { m.rotation.z = -Math.PI / 2; m.position.y = xD + 0.2 * H; mports.shaft = { pos: vec(0, -F.E - 0.04 * H, 0), dir: vec(0, -1, 0) }; mports.top = { pos: vec(0, Lb + 0.95 * H + Lc, 0), dir: vec(0, 1, 0) }; pieces.splice(0, pieces.length, { node: nde, off: vec(-1.2 * H - Lc, 0, 0) }); }
    else if (mount === 'foot') mports.feet = { pos: vec(0, -H, 0), dir: vec(0, -1, 0) };
    return { g, subLabels: sub, pieces, rotors, turns: num(q.turns, 4), mports, frameName: F.name, frameH: H };
  };

  // steam turbine: horizontally split casing, nozzle diaphragms between rotor stages, blades longer towards the exhaust
  B.turbine = (p, s, q) => {
    const n = Math.max(1, Math.min(20, Math.round(num(q.stages, 8)))), L = num(q.length, num(s[0], 4)), Dx = num(q.diameter, num(s[1], 1.8)), M = q.material || 'tcase';
    const g = new THREE.Group(), sub = [], pieces = [], rotors = [], mports = {}, path = [], vec = (x, y, z) => new THREE.Vector3(x, y, z);
    const rh = 0.2 * Dx, Lf = 0.6 * L, xf0 = -0.3 * L + 0.12 * L, pitch = Lf / n, bl0 = 0.05 * Dx, bl1 = Math.max(bl0 * 1.2, 0.26 * Dx);
    const blen = (i) => bl0 * Math.pow(bl1 / bl0, n > 1 ? i / (n - 1) : 1);
    const up = piece(g, 'upper casing half'), lo = piece(g, 'lower casing half');
    const st = [[-L * 0.42, rh * 1.2, 0.12 * Dx], [xf0 - 0.06 * L, rh + bl0 + 0.12 * Dx, 0.12 * Dx]];
    for (let i = 0; i < n; i++) { const x = xf0 + (i + 0.5) * pitch, r = rh + blen(i) + 0.05 * Dx; st.push([x, r + 0.07 * Dx, r]); }
    st.push([xf0 + Lf + 0.04 * L, rh + bl1 + 0.14 * Dx, rh + bl1 + 0.05 * Dx], [L * 0.36, rh * 1.25, 0.09 * Dx]);
    up.add(shellX(st, 'upper', M, 'upper casing')); lo.add(shellX(st, 'lower', M, 'lower casing'));
    st.forEach((x, i) => { if (!i) return; const a = st[i - 1], len = x[0] - a[0], rr = Math.max(a[1], x[1]); [-1, 1].forEach((sg) => { const f = box(len, 0.05 * Dx, 0.1 * Dx, M, 'horizontal joint flange'); f.position.set((x[0] + a[0]) / 2, 0.025 * Dx, sg * (rr + 0.05 * Dx)); up.add(f); const f2 = f.clone(); f2.position.y = -0.025 * Dx; lo.add(f2); }); });
    const xin = xf0 - 0.02 * L, inl = cyl(0.11 * Dx, 0.6 * Dx, 'y', M, 'steam inlet'); inl.position.set(xin, rh + bl0 + 0.4 * Dx, 0); up.add(inl);
    const chest = cylX(0.2 * Dx, 0.5 * Dx, xin, M, 'steam chest (governor valves)'); chest.position.y = rh + bl0 + 0.72 * Dx; up.add(chest);
    up.add(Object.assign(flangeY(0.17 * Dx, xin, rh + bl0 + 0.95 * Dx, 0, M), {})); const stem = cyl(0.03 * Dx, 0.3 * Dx, 'y', 'steel', 'valve stem'); stem.position.set(xin + 0.12 * Dx, rh + bl0 + 0.95 * Dx, 0); up.add(stem);
    mports.steam_in = { pos: vec(xin, rh + bl0 + 0.97 * Dx, 0), dir: vec(0, 1, 0) };
    const xe = xf0 + Lf + 0.05 * L, ex = box(0.32 * L, 0.9 * Dx, 1.1 * (rh + bl1) * 2, M, 'exhaust hood'); ex.position.set(xe, -(rh + bl1) * 0.55 - 0.3 * Dx, 0); lo.add(ex);
    const exf = box(0.36 * L, 0.05 * Dx, 1.2 * (rh + bl1) * 2, M, 'condenser flange'); exf.position.set(xe, -(rh + bl1) * 0.55 - 0.75 * Dx, 0); lo.add(exf);
    mports.exhaust = { pos: vec(xe, -(rh + bl1) * 0.55 - 0.78 * Dx, 0), dir: vec(0, -1, 0) };
    const ped = (x, w, nm) => { const b = box(w, 0.9 * Dx, 0.75 * Dx, M, nm); b.position.set(x, -0.3 * Dx, 0); lo.add(b); const cap = cylX(0.14 * Dx, w * 0.8, x, 'dark', 'bearing'); cap.position.y = 0; lo.add(cap); };
    ped(-L * 0.47, 0.12 * L, 'front bearing pedestal (governor end)'); ped(L * 0.42, 0.08 * L, 'rear bearing pedestal');
    const gov = box(0.08 * L, 0.3 * Dx, 0.3 * Dx, 'dark', 'governor / trip block'); gov.position.set(-L * 0.47, 0.32 * Dx, 0); lo.add(gov);
    const R = rotorX('turbine rotor'); g.add(R.w); rotors.push(R.r);
    R.r.add(at(cyl(0.065 * Dx, 1.04 * L, 'y', 'steel', 'shaft'), 0.02 * L));
    R.r.add(at(cyl(0.2 * Dx, 0.03 * L, 'y', 'dark', 'coupling'), 0.53 * L));
    R.r.add(at(cyl(rh * 0.92, Lf, 'y', 'steel', 'rotor drum'), xf0 + Lf / 2));
    const lowerOnly = (a) => Math.cos(a) > 0, upperOnly = (a) => Math.cos(a) <= 0;   // after toX: y = -r cos(a)
    for (let i = 0; i < n; i++) {
      const x = xf0 + (i + 0.5) * pitch, bl = blen(i), ch = Math.min(pitch * 0.32, 0.06 * Dx + bl * 0.25), tw = (12 + 40 * (bl - bl0) / (bl1 - bl0 + 1e-9)) * deg;
      const cnt = Math.round(90 - 40 * i / Math.max(1, n - 1));
      const rb = bladeGeo(rh, rh + bl, cnt, ch, tw, 38 * deg); if (rb) { const m = mesh(rb, 'blade', 'rotor blades stage ' + (i + 1)); at(m, x + pitch * 0.2); R.r.add(m); }
      R.r.add(at(new THREE.Mesh(new THREE.CylinderGeometry(rh + bl + 0.008 * Dx, rh + bl + 0.008 * Dx, ch * 0.5, 48, 1, true), mat('steel')), x + pitch * 0.2));
      [['lower', lowerOnly, lo], ['upper', upperOnly, up]].forEach(([nm, f, pc]) => {
        const vb = bladeGeo(rh + 0.01 * Dx, rh + bl + 0.01 * Dx, Math.round(cnt * 0.8), ch, tw * 0.5, -40 * deg, f); if (!vb) return;
        const w = new THREE.Group(); w.name = 'nozzle diaphragm ' + (i + 1) + ' (' + nm + ' half)'; w.add(mesh(vb, 'dark', 'stationary nozzles'));
        const rg = shellGeo([[-ch * 0.3, rh + bl + 0.05 * Dx, rh + bl + 0.01 * Dx], [ch * 0.3, rh + bl + 0.05 * Dx, rh + bl + 0.01 * Dx]], nm === 'lower' ? 0 : Math.PI, Math.PI, 36);
        w.add(mesh(rg.body, 'dark', 'diaphragm rim')); alignY(w, vec(1, 0, 0)); w.position.x = x - pitch * 0.22; pc.add(w);
      });
    }
    lab(sub, vec(xf0 + Lf * 0.75, rh + blen(n - 1) * 0.6, 0.5 * Dx), 'rotor blades (longer at the exhaust end)', null); lab(sub, vec(xf0 + 0.6 * pitch, -(rh + blen(0)) - 0.05 * Dx, 0.35 * Dx), 'nozzle diaphragm', lo);
    lab(sub, vec(xin, rh + bl0 + 1.0 * Dx, 0.25 * Dx), 'steam inlet + governor valves', up); lab(sub, vec(xe, -(rh + bl1) * 0.6, (rh + bl1) * 1.15), 'exhaust to condenser', lo); lab(sub, vec(0, rh + bl1 * 0.5 + 0.12 * Dx, 0.4 * Dx), 'upper casing half', up);
    pieces.push({ node: up, off: vec(0, 1.6 * Dx, 0) });
    path.push(mports.steam_in.pos.clone(), vec(xin, rh + bl0 * 0.5, 0)); for (let i = 0; i < n; i++) { const x = xf0 + (i + 0.5) * pitch, r = rh + blen(i) * 0.5; path.push(vec(x, r * Math.cos(i * 0.9), r * Math.sin(i * 0.9))); }
    path.push(vec(xe, -(rh + bl1 * 0.5), 0), mports.exhaust.pos.clone());
    mports.shaft = { pos: vec(0.55 * L, 0, 0), dir: vec(1, 0, 0) };
    boltFlanges(g);
    return { g, subLabels: sub, pieces, rotors, turns: num(q.turns, 4), mports, path };
  };
  // ================= components (9 Dec): fasteners · conveyor · belt drive · valve · spark plug · piston engine · switch · contactor · switchgear =================
  // Extra returns used here: anims [{clip:'run'|'moving', make(T) -> tracks}] (own animation), solid [nodes] (stay solid in X-ray).
  Object.assign(MDEF, { belt: [0x1d1f22, 0.05, 0.85], ceramic: [0xf3f0e8, 0, 0.3], plastic: [0xaab0b7, 0.05, 0.55], plasticDark: [0x34373c, 0, 0.6], ore: [0x5e4a3a, 0.1, 0.95], carton: [0xb98b52, 0, 0.85], cubicle: [0xc9ccc6, 0.2, 0.55], ghostcase: [0x9aa4ad, 0.3, 0.4], red: [0xc0302a, 0.2, 0.5], green: [0x2f9e4f, 0.1, 0.4], white: [0xf4f4f0, 0, 0.5], spark: [0xdff2ff, 0, 0.2], combust: [0xff8a2a, 0, 0.4], nylon: [0x2f6fd0, 0, 0.5] });
  {
    const m1 = mat('ghostcase'); m1.transparent = true; m1.opacity = 0.2; m1.depthWrite = false; m1.side = THREE.DoubleSide;
    const m2 = mat('spark'); m2.emissive = new THREE.Color(0x9fd8ff); m2.emissiveIntensity = 2;
    const m3 = mat('combust'); m3.emissive = new THREE.Color(0xff6a10); m3.emissiveIntensity = 1.5; m3.transparent = true; m3.opacity = 0.75; m3.depthWrite = false;
    const m4 = mat('belt'); m4.side = THREE.DoubleSide;
  }
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const put = (o, x, y, z) => { o.position.set(x, y, z); return o; };
  const ez = (t) => t * t * (3 - 2 * t);
  const upDown = (u) => (u < 0.5 ? ez(u / 0.5) : ez(1 - (u - 0.5) / 0.5));   // 0 → 1 → 0
  const pFmt = (m) => { const v = m * 1000; return Math.abs(v - Math.round(v)) < 0.05 ? String(Math.round(v)) : v.toFixed(1).replace(/\.0$/, ''); };
  // open–close sequence for the "moving parts" animation: [{node, move:[dir, metres], rot:[axis, radians], shape(u)}], in the node's own frame
  function cycleAnim(list, nTurns) {
    return { clip: 'moving', make: (T) => {
      const out = [], n = Math.max(48, Math.round((nTurns || 1) * 24)), ts = []; for (let k = 0; k <= n; k++) ts.push((k / n) * T);
      list.forEach((e) => {
        const nd = e.node, p0 = nd.position.clone(), q0 = nd.quaternion.clone(), pv = [], qv = [];
        ts.forEach((t) => { const a = (e.shape || upDown)(t / T), pp = p0.clone(), qq = q0.clone(); if (e.move) pp.addScaledVector(e.move[0].clone().applyQuaternion(q0), e.move[1] * a); if (e.rot) qq.multiply(new THREE.Quaternion().setFromAxisAngle(e.rot[0], e.rot[1] * a)); pv.push(pp.x, pp.y, pp.z); qv.push(qq.x, qq.y, qq.z, qq.w); });
        if (e.move) out.push(new THREE.VectorKeyframeTrack(nd.uuid + '.position', ts, pv));
        if (e.rot) out.push(new THREE.QuaternionKeyframeTrack(nd.uuid + '.quaternion', ts, qv));
      });
      return out;
    } };
  }
  // ISO 261 coarse pitch for a nominal diameter (m)
  const ISO_PITCH = [[1.6, 0.35], [2, 0.4], [2.5, 0.45], [3, 0.5], [4, 0.7], [5, 0.8], [6, 1], [8, 1.25], [10, 1.5], [12, 1.75], [14, 2], [16, 2], [20, 2.5], [24, 3], [30, 3.5], [36, 4], [42, 4.5], [48, 5], [56, 5.5], [64, 6]];
  const isoPitch = (d) => { const mm = d * 1000, r = ISO_PITCH.reduce((a, c) => (Math.abs(c[0] - mm) < Math.abs(a[0] - mm) ? c : a)); return (r[1] / 1000) * (mm > 64 ? mm / 64 : mm < 1.6 ? mm / 1.6 : 1); };
  // right-hand helical thread ridge around Y from y0 to y1
  function threadGeo(r, y0, y1, pitch, wire) {
    const len = Math.abs(y1 - y0), turns = len / pitch, n = Math.max(8, Math.min(3000, Math.round(turns * 12))), pts = [];
    for (let i = 0; i <= n; i++) { const t = i / n, a = t * turns * TAU; pts.push(v3(r * Math.sin(a), y0 + (y1 - y0) * t, r * Math.cos(a))); }
    return sweep(pts, wire || Math.min(r * 0.14, pitch * 0.3), 5, false);
  }
  const hexGeo = (sAF, h) => new THREE.CylinderGeometry(sAF / Math.sqrt(3), sAF / Math.sqrt(3), h, 6);
  function hexNutGeo(sAF, h, hole) {
    const R = sAF / Math.sqrt(3), sh = new THREE.Shape();
    for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3 + Math.PI / 6; if (k) sh.lineTo(R * Math.cos(a), R * Math.sin(a)); else sh.moveTo(R * Math.cos(a), R * Math.sin(a)); }
    sh.closePath(); const hp = new THREE.Path(); hp.absarc(0, 0, hole, 0, TAU, true); sh.holes.push(hp);
    const g = new THREE.ExtrudeGeometry(sh, { depth: h * 0.9, bevelEnabled: true, bevelThickness: h * 0.05, bevelSize: sAF * 0.02, bevelSegments: 1, curveSegments: 20 });
    g.translate(0, 0, -h * 0.45); g.rotateX(-Math.PI / 2); return g;
  }
  const ringGeo = (rOut, rIn, h) => shellGeo([[-h / 2, rOut, rIn], [h / 2, rOut, rIn]], 0, TAU, 32).body;
  // samples a closed or open polyline by arc length: {L, at(d) -> {p, t}}
  function polyPath(pts) {
    const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
    const L = cum[cum.length - 1];
    return { L, at: (d) => { d = Math.max(0, Math.min(L, d)); let i = 1; while (i < cum.length - 1 && cum[i] < d) i++; const a = (d - cum[i - 1]) / Math.max(cum[i] - cum[i - 1], 1e-9), t = pts[i].clone().sub(pts[i - 1]); return { p: pts[i - 1].clone().lerp(pts[i], a), t: t.lengthSq() > 1e-12 ? t.normalize() : v3(1, 0, 0) }; } };
  }
  // objects that ride a path and move `shift` spacings in one animation cycle (seamless loop); closed paths wrap, open paths grow in and shrink out at the ends
  function rideTracks(objs, path, closed, shift, T, orient, fade) {
    const out = [], N = objs.length, sp = path.L / (closed ? N : Math.max(1, N)), steps = Math.max(24, Math.min(48, Math.round(shift * 16))), ts = [];   // capped: keeps AR files small
    for (let k = 0; k <= steps; k++) ts.push((k / steps) * T);
    objs.forEach((o, j) => {
      const pv = [], qv = [], sv = [], q = new THREE.Quaternion(), s0 = o.userData.s0 || 1;
      ts.forEach((t) => {
        let d = (j + (shift * t) / T) * sp; if (closed) d = ((d % path.L) + path.L) % path.L; else d = d % (N * sp);
        const r = path.at(d); pv.push(r.p.x, r.p.y, r.p.z);
        if (orient) { q.setFromUnitVectors(v3(1, 0, 0), r.t); qv.push(q.x, q.y, q.z, q.w); }
        const f = fade ? Math.max(1e-3, Math.min(1, d / fade, (path.L - d) / fade)) : 1; sv.push(f * s0, f * s0, f * s0);
      });
      out.push(new THREE.VectorKeyframeTrack(o.uuid + '.position', ts, pv));
      if (orient) out.push(new THREE.QuaternionKeyframeTrack(o.uuid + '.quaternion', ts, qv));
      if (fade) out.push(new THREE.VectorKeyframeTrack(o.uuid + '.scale', ts, sv));
    });
    return out;
  }
  // place a set of objects at their t = 0 positions on a path (so the still view shows them)
  function rideStart(objs, path, closed, orient, fade) {
    const N = objs.length, sp = path.L / Math.max(1, N);
    objs.forEach((o, j) => { const d = j * sp, r = path.at(d); o.position.copy(r.p); if (orient) o.quaternion.setFromUnitVectors(v3(1, 0, 0), r.t); if (fade) o.scale.setScalar(Math.max(1e-3, Math.min(1, d / fade, (path.L - d) / fade)) * (o.userData.s0 || 1)); });
  }
  const turnTrack = (node, axis, turnsPerT, T, base) => {
    const n = Math.max(16, Math.ceil(Math.abs(turnsPerT) * 8)), ts = [], qv = [], q = new THREE.Quaternion(), b = base || node.quaternion.clone();
    for (let k = 0; k <= n; k++) { const t = (k / n) * T; ts.push(t); q.setFromAxisAngle(axis, TAU * turnsPerT * (t / T)); const r = b.clone().multiply(q); qv.push(r.x, r.y, r.z, r.w); }
    return new THREE.QuaternionKeyframeTrack(node.uuid + '.quaternion', ts, qv);
  };
  const runT = () => { const sp = Math.max(0.25, Math.min(4, num((data.style || {}).speed, 1))); return Math.max(1.5, Math.min(16, 4 / sp)); };

  // ---------- fasteners (ISO 4017 / 4762 / 4032 / 7089 typical proportions; pitch ISO 261 coarse) ----------
  B.bolt = (p, s, q) => {
    const d = Math.max(0.002, num(s[0], 0.012)), L = Math.max(d * 1.5, num(s[1], d * 5)), pitch = num(q.pitch, isoPitch(d)), head = q.head || 'hex', M = q.material || 'steel';
    const g = new THREE.Group(), sub = [], pieces = [], anims = [], mports = {}, sAF = 1.5 * d + 0.001, k = 0.65 * d, top = L / 2;
    const bolt = piece(g, 'bolt');
    if (head === 'socket') { bolt.add(put(cyl(0.75 * d, d, 'y', M, 'socket head', 28), 0, top + d / 2, 0)); bolt.add(put(mesh(hexGeo(0.8 * d, 0.02 * d + 0.0002), 'dark', 'hex socket'), 0, top + d + 0.0001, 0)); }
    else if (head !== 'none') { bolt.add(put(mesh(hexGeo(sAF, k), M, 'hex head'), 0, top + k / 2, 0)); bolt.add(put(cyl(0.47 * sAF, 0.05 * d, 'y', M, 'washer face', 24), 0, top + 0.025 * d, 0)); }
    const b = Math.min(L, num(q.threadLength, head === 'none' ? L : L <= 0.125 ? 2 * d + 0.006 : L <= 0.2 ? 2 * d + 0.012 : 2 * d + 0.025)), yT = -L / 2 + b;
    bolt.add(put(cyl(d * 0.43, b, 'y', M, 'thread core', 20), 0, -L / 2 + b / 2, 0));
    if (L - b > 1e-4) bolt.add(put(cyl(d / 2, L - b, 'y', M, 'plain shank', 24), 0, (yT + top) / 2, 0));
    if (q.thread !== false) bolt.add(mesh(threadGeo(d * 0.44, -L / 2 + pitch * 0.5, yT - pitch * 0.2, pitch, Math.min(d * 0.07, pitch * 0.3)), M, 'thread'));
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(d * 0.43, d * 0.3, d * 0.12, 20), mat(M)); tip.name = 'chamfered point'; tip.position.y = -L / 2 - d * 0.06; bolt.add(tip);
    const thr = 'M' + pFmt(d) + ' × ' + pFmt(pitch);
    lab(sub, v3(d * 0.9, -L / 4, 0), 'thread ' + thr, bolt);
    if (head !== 'none') lab(sub, v3(sAF * 0.7, top + k, 0), head === 'socket' ? 'socket head (hex key ' + pFmt(0.8 * d) + ' mm)' : 'hex head, ' + pFmt(sAF) + ' mm across flats', bolt);
    const grip = Math.min(L - 0.1 * d, Math.max(0.2 * d, num(q.grip, L - b * 0.55))), yj = top - grip, t = 0.18 * d, m = 0.85 * d;
    let nut = null;
    if (q.washer === true || q.washer === 'head' || q.washer === 'both') { const w = put(mesh(ringGeo(d, 0.54 * d, t), M, 'washer (under head)'), 0, top - t / 2, 0); g.add(w); }
    if (q.nut) {
      const wOn = q.washer !== false && q.washer !== 'head';
      if (wOn) { const w = piece(g, 'washer'); w.add(put(mesh(ringGeo(d, 0.54 * d, t), M, 'flat washer'), 0, yj - t / 2, 0)); pieces.push({ node: w, off: v3(0, -L * 0.35, 0) }); }
      nut = piece(g, 'nut (turning)'); const yn = Math.max(-L / 2 + m / 2, yj - (wOn ? t : 0) - m / 2);
      nut.position.y = yn; nut.add(mesh(hexNutGeo(sAF, m, d * 0.5), M, 'hex nut'));
      lab(sub, v3(sAF * 0.7, yn, 0), 'hex nut M' + pFmt(d), null);
      pieces.push({ node: nut, off: v3(0, -L * 0.7, 0) });
      anims.push(cycleAnim([{ node: nut, rot: [v3(0, 1, 0), -2 * TAU], move: [v3(0, -1, 0), 2 * pitch] }], 2));
    } else anims.push(cycleAnim([{ node: bolt, rot: [v3(0, 1, 0), -2 * TAU], move: [v3(0, 1, 0), 2 * pitch] }], 2));
    mports.head = { pos: v3(0, top + (head === 'none' ? 0 : head === 'socket' ? d : k), 0), dir: v3(0, 1, 0) }; mports.tip = { pos: v3(0, -L / 2, 0), dir: v3(0, -1, 0) };
    return { g, subLabels: sub, pieces, anims, mports };
  };
  B.nut = (p, s, q) => {
    const d = Math.max(0.002, num(s[0], 0.012)), kind = q.kind || 'hex', sAF = 1.5 * d + 0.001, M = q.material || 'steel', pitch = num(q.pitch, isoPitch(d));
    const g = new THREE.Group(), body = new THREE.Group(); body.name = kind + ' nut (turning)'; g.add(body);
    const hh = kind === 'nyloc' ? 0.85 * d : 0.85 * d;
    body.add(put(mesh(hexNutGeo(sAF, hh, d * 0.5), M, 'hex nut'), 0, kind === 'nyloc' ? -0.18 * d : 0, 0));
    if (kind === 'nyloc') { body.add(put(mesh(ringGeo(0.46 * sAF, 0.5 * d, 0.36 * d), M, 'collar'), 0, 0.42 * d, 0)); body.add(put(mesh(ringGeo(0.5 * d + 0.0004, 0.42 * d, 0.3 * d), 'nylon', 'nylon locking insert'), 0, 0.42 * d, 0)); }
    if (kind === 'flange') body.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.5 * sAF, 0.72 * sAF, 0.2 * d, 32), mat(M)), 0, -hh / 2 - 0.1 * d, 0));
    body.add(mesh(threadGeo(d * 0.49, -hh / 2, hh / 2, pitch, Math.min(d * 0.05, pitch * 0.25)), 'dark', 'internal thread'));
    return { g, anims: [cycleAnim([{ node: body, rot: [v3(0, 1, 0), TAU] }], 1)], subLabels: [{ local: v3(sAF * 0.7, hh / 2, 0), text: (kind === 'nyloc' ? 'nylon-insert lock nut ' : kind === 'flange' ? 'flange nut ' : 'hex nut ') + 'M' + pFmt(d) + ', ' + pFmt(sAF) + ' mm A/F' }] };
  };
  B.washer = (p, s, q) => {
    const d = Math.max(0.002, num(s[0], 0.012)), kind = q.kind || 'flat', M = q.material || 'steel', g = new THREE.Group();
    if (kind === 'spring' || kind === 'split' || kind === 'lock') {
      const rm = 0.78 * d, t = 0.25 * d, pts = []; for (let i = 0; i <= 60; i++) { const a = (i / 60) * TAU * 0.94; pts.push(v3(rm * Math.sin(a), -t / 2 + t * (i / 60), rm * Math.cos(a))); }
      g.add(mesh(sweep(pts, t * 0.55, 8), M, 'split spring washer'));
    } else g.add(mesh(ringGeo(num(q.od, 2 * d) / 2, 0.54 * d, num(q.thickness, 0.18 * d)), M, 'flat washer'));
    return { g, subLabels: [{ local: v3(d, 0.2 * d, 0), text: (kind === 'flat' ? 'flat washer for M' : 'spring washer for M') + pFmt(d) }] };
  };

  // ---------- belt conveyor: head (drive) pulley at +x, tail at -x, top of the belt at y = 0, floor at y = -height ----------
  B.conveyor = (p, s, q) => {
    const L = Math.max(1, num(s[0], 6)), W = Math.max(0.15, num(s[1], 0.8)), H = Math.max(0.2, num(s[2], 0.9)), inc = (num(q.incline, 0) * Math.PI) / 180;
    const load = q.load === undefined ? 'boxes' : String(q.load), bulk = /bulk|ore|coal|sand|grain|pellet|dri|scrap|lump|stone/i.test(load), none = /none|empty|no/i.test(load);
    const trough = (num(q.trough, bulk ? 30 : 0) * Math.PI) / 180, Dp = bulk ? Math.min(0.9, Math.max(0.25, 0.5 * W)) : Math.min(0.32, Math.max(0.1, 0.22 * W)), rp = Dp / 2, Di = bulk ? 0.133 : 0.06, t = bulk ? 0.012 : 0.006, M = q.material || 'struct';
    const g = new THREE.Group(), sub = [], pieces = [], anims = [], solid = [], mports = {};
    const deck = new THREE.Group(); deck.name = 'conveyor (belt, pulleys, idlers)'; deck.rotation.z = inc; g.add(deck);
    const xt = -L / 2 + rp, xh = L / 2 - rp, yc = -(rp + t), Lr = xh - xt, lc = trough > 0 ? W * 0.38 : W, lw = (W - lc) / 2;
    // belt: top run (troughed: centre + two wings), return run, wraps round the pulleys
    const beltG = new THREE.Group(); beltG.name = 'belt'; deck.add(beltG);
    beltG.add(put(box(Lr, t, lc, 'belt', 'belt (carrying run)'), (xt + xh) / 2, -t / 2, 0));
    if (trough > 0) [-1, 1].forEach((sg) => { const w = box(Lr, t, lw, 'belt', 'belt wing'); w.rotation.x = -sg * trough; w.position.set((xt + xh) / 2, -t / 2 + Math.sin(trough) * lw / 2, sg * (lc / 2 + Math.cos(trough) * lw / 2)); beltG.add(w); });
    beltG.add(put(box(Lr, t, W, 'belt', 'belt (return run)'), (xt + xh) / 2, yc - rp - t / 2, 0));
    [[xh, 0], [xt, Math.PI]].forEach(([x, ph]) => { const sg = shellGeo([[-W / 2, rp + t, rp], [W / 2, rp + t, rp]], ph, Math.PI, 28).body; sg.rotateX(Math.PI / 2); const m = mesh(sg, 'belt', 'belt round the pulley'); m.position.set(x, yc, 0); beltG.add(m); });
    // pulleys (turning about z)
    const pul = (x, name, big) => { const n = new THREE.Group(); n.name = name + ' (turning)'; n.position.set(x, yc, 0); deck.add(n); n.add(cyl(rp, W * 1.06, 'z', big ? 'dark' : 'steel', name, 32)); [-1, 1].forEach((sg) => { n.add(put(cyl(rp * 0.6, 0.012, 'z', 'yellow', 'end disc'), 0, 0, sg * (W * 0.53 + 0.006))); n.add(put(box(rp * 1.1, rp * 0.14, 0.014, 'dark', 'end-disc marker'), 0, 0, sg * (W * 0.53 + 0.012))); }); n.add(cyl(Math.max(0.02, rp * 0.22), W + 0.5, 'z', 'steel', 'pulley shaft')); [-1, 1].forEach((sg) => deck.add(put(box(rp * 0.9, rp * 0.7, 0.12, 'dark', 'bearing block'), x, yc, sg * (W / 2 + 0.2)))); solid.push(n); return n; };
    const head = pul(xh, 'head (drive) pulley', true), tail = pul(xt, 'tail pulley', false);
    // idlers
    const idl = new THREE.Group(); idl.name = 'idlers'; deck.add(idl);
    const spC = bulk ? 1.2 : 0.5, nC = Math.max(1, Math.floor((Lr - 0.3) / spC)), rI = Di / 2;
    for (let i = 0; i < nC; i++) {
      const x = xt + 0.15 + ((i + 0.5) * (Lr - 0.3)) / nC;
      idl.add(put(cyl(rI, lc * 0.95, 'z', 'steel', 'carrying idler', 16), x, -t - rI, 0));
      if (trough > 0) [-1, 1].forEach((sg) => { const c = cyl(rI, lw * 0.95, 'z', 'steel', 'wing idler', 16); c.rotation.x = -sg * trough; const mid = v3(x, -t / 2 + Math.sin(trough) * lw / 2, sg * (lc / 2 + Math.cos(trough) * lw / 2)), nrm = v3(0, Math.cos(trough), -sg * Math.sin(trough)); c.position.copy(mid.addScaledVector(nrm, -(t / 2 + rI))); idl.add(c); });
      idl.add(put(box(0.05, 0.04, W * 1.12, M, 'idler frame'), x, -t - Di - 0.03, 0));
    }
    const nR = Math.max(1, Math.floor(Lr / 3)); for (let i = 0; i < nR; i++) { const x = xt + ((i + 0.5) * Lr) / nR; idl.add(put(cyl(rI, W * 0.95, 'z', 'steel', 'return idler', 16), x, yc - rp - t - rI, 0)); }
    // stringers and legs
    [-1, 1].forEach((sg) => deck.add(put(box(L - 0.05, Math.max(0.1, Di + 0.06), 0.05, M, 'stringer'), 0, -t - Di - 0.05, sg * (W / 2 + 0.12))));
    const nL = q.legs === false ? 0 : Math.max(2, Math.ceil(L / num(q.legSpacing, 2.5)) + 1);
    for (let i = 0; i < nL; i++) {
      const xd = -L / 2 + 0.3 + (i * (L - 0.6)) / (nL - 1), top = v3(xd, -t - Di - 0.1, 0).applyAxisAngle(v3(0, 0, 1), inc), hgt = top.y + H;
      if (hgt < 0.15) continue;
      [-1, 1].forEach((sg) => g.add(put(box(0.06, hgt, 0.06, M, 'leg'), top.x, top.y - hgt / 2, sg * (W / 2 + 0.12))));
      g.add(put(box(0.04, 0.04, W + 0.24, M, 'leg brace'), top.x, top.y - hgt * 0.6, 0));
    }
    if (q.cover) { const hg = shellGeo([[-Lr / 2, W * 0.62, W * 0.6], [Lr / 2, W * 0.62, W * 0.6]], Math.PI, Math.PI, 24).body; hg.rotateZ(-Math.PI / 2); const hm = mesh(hg, q.cover === 'solid' ? 'struct' : 'ghostcase', 'belt cover (hood)'); hm.position.set((xt + xh) / 2, 0.02, 0); deck.add(hm); const ribs = []; for (let x = xt + 0.5; x < xh; x += 1.5) { const t = new THREE.TorusGeometry(W * 0.62, 0.015, 4, 20, Math.PI); t.rotateY(Math.PI / 2); t.translate(x, 0.02, 0); ribs.push(t); } if (ribs.length) deck.add(mesh(merge(ribs), 'struct', 'hood hoops')); }
    if (bulk) [-1, 1].forEach((sg) => deck.add(put(box(Math.min(2, Lr * 0.35), 0.3, 0.012, 'struct', 'skirt board'), xt + Math.min(1, Lr * 0.18) + 0.2, 0.15, sg * W * 0.32)));
    // drive: shaft-mounted gearbox + motor on the +z side of the head pulley
    const drive = new THREE.Group(); drive.name = 'drive (motor + gearbox)'; drive.position.set(xh, yc, W / 2 + 0.33); deck.add(drive);
    const gb = Math.max(0.22, Dp * 0.75); drive.add(box(gb, gb, gb * 0.7, 'pump', 'gearbox')); drive.add(put(cyl(0.06, 0.35, 'z', 'steel', 'output shaft'), 0, 0, -0.18));
    const mot = B.motor(p, [], { kw: num(q.kw, bulk ? 11 : 1.5) }), mb = new THREE.Box3().setFromObject(mot.g); mot.g.position.set(-gb / 2 - mb.max.x - 0.02, gb * 0.15, 0); drive.add(mot.g);
    pieces.push({ node: drive, off: v3(0, 0, 0.8) });
    // load and belt marks ride round in the running animation
    const marks = [], loadObjs = [];
    const loopPts = []; { const R = rp + t / 2; loopPts.push(v3(xt, -t / 2, 0)); for (let k = 0; k <= 16; k++) { const a = Math.PI / 2 - (k / 16) * Math.PI; loopPts.push(v3(xh + R * Math.cos(a), yc + R * Math.sin(a), 0)); } for (let k = 0; k <= 16; k++) { const a = -Math.PI / 2 - (k / 16) * Math.PI; loopPts.push(v3(xt + R * Math.cos(a), yc + R * Math.sin(a), 0)); } }
    const loop = polyPath(loopPts), Tr = runT(), vWant = num(q.speed, bulk ? 0.6 : 0.3), mTurn = Math.max(1, Math.round((vWant * Tr) / (Math.PI * Dp))), dPerT = mTurn * Math.PI * Dp;
    const kM = Math.max(1, Math.ceil(dPerT / 0.6)), nMk = Math.max(4, Math.min(24, Math.round(loop.L / (dPerT / kM)))), mkG = new THREE.BoxGeometry(0.04, t * 1.5, lc * 0.92);
    for (let j = 0; j < nMk; j++) { const o = new THREE.Mesh(mkG, mat('white')); o.name = 'belt marking'; beltG.add(o); marks.push(o); }
    const shiftM = Math.max(1, Math.round((dPerT * nMk) / loop.L));
    rideStart(marks, loop, true, true, 0);
    let topPath = null, shiftL = 0;
    if (!none) {
      const x0 = xt + 0.05, x1 = xh + rp * 0.2; topPath = polyPath([v3(x0, 0, 0), v3(x1, 0, 0)]);
      const sp0 = Math.max(bulk ? 0.12 : Math.max(0.35, Math.min(1.2, W * 0.9)), topPath.L / 24), nI = Math.max(2, Math.round(topPath.L / sp0)); shiftL = Math.max(1, Math.round((dPerT * nI) / topPath.L));
      const ld = new THREE.Group(); ld.name = bulk ? 'bulk load' : 'cartons'; deck.add(ld);
      let seed = 11; const rr = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      for (let j = 0; j < nI; j++) {
        const o = new THREE.Group(); o.name = (bulk ? 'ore lumps ' : 'carton ') + (j + 1);
        if (bulk) { const lg = []; for (let k = 0; k < 3; k++) { const r = W * (0.035 + rr() * 0.03), dg = new THREE.DodecahedronGeometry(r, 0); dg.rotateX(rr() * 3); dg.rotateY(rr() * 3); dg.translate((rr() - 0.5) * 0.08, r * 0.8 + (k === 1 ? W * 0.03 : 0), (k - 1) * lc * 0.33); lg.push(dg); } const m = new THREE.Mesh(merge(lg), q.color ? fluidMat(q.color, 1, q.glow ? 0.8 : 0.05, 'load ' + q.color) : mat('ore')); m.name = 'lumps'; o.add(m); }   // one mesh per pile
        else { const bx = Math.min(0.45, W * 0.55), by = bx * 0.65, bz = W * 0.6; o.add(put(box(bx, by, bz, 'carton', 'carton'), 0, by / 2, 0)); o.add(put(box(bx * 1.002, by * 0.08, 0.05, 'yellow', 'tape'), 0, by, 0)); }
        ld.add(o); loadObjs.push(o); solid.push(o);
      }
      rideStart(loadObjs, topPath, false, false, 0.3);
    }
    anims.push({ clip: 'run', make: (T) => [turnTrack(head, v3(0, 0, 1), -mTurn, T), turnTrack(tail, v3(0, 0, 1), -mTurn, T)].concat(rideTracks(marks, loop, true, shiftM, T, true, 0), topPath ? rideTracks(loadObjs, topPath, false, shiftL, T, false, 0.3) : []) });
    const wpt = (x, y, z) => v3(x, y, z).applyAxisAngle(v3(0, 0, 1), inc);
    mports.feed = { pos: wpt(xt + 0.6, 0.5, 0), dir: v3(0, 1, 0) }; mports.discharge = { pos: wpt(xh + rp + 0.15, yc, 0), dir: v3(1, 0, 0).applyAxisAngle(v3(0, 0, 1), inc) };
    lab(sub, wpt(xh, yc + rp + 0.25, -W * 0.3), 'head (drive) pulley', null); lab(sub, wpt(xt, yc + rp + 0.25, -W * 0.3), 'tail pulley', null);
    lab(sub, wpt(xt + Lr * 0.35, -t - Di - 0.02, -W * 0.55), bulk ? 'troughed carrying idlers' : 'carrying rollers', null); lab(sub, wpt(xt + Lr * 0.6, yc - rp - 0.12, -W * 0.55), 'return idlers', null);
    lab(sub, wpt(xh - 0.4, 0.5, W / 2 + 0.33), 'drive: motor + gearbox', null); lab(sub, wpt(xt + Lr * 0.5, 0.12, W * 0.55), 'belt', null);
    return { g, subLabels: sub, pieces, anims, solid, mports, rotors: mot.rotors, turns: num(q.turns, 4) };
  };

  // ---------- belt or chain drive: shafts along z, driver at -x, driven at +x ----------
  B.belt = (p, s, q) => {
    const C = Math.max(0.05, num(s[0], 0.6)), D1 = Math.max(0.02, num(s[1], 0.15)), D2 = Math.max(0.02, num(s[2], D1 * 2)), r1 = D1 / 2, r2 = D2 / 2, kind = ['v_belt', 'flat', 'timing', 'chain'].includes(q.kind) ? q.kind : 'v_belt';
    const chain = kind === 'chain', nb = chain ? 1 : Math.max(1, Math.min(8, Math.round(num(q.grooves, kind === 'v_belt' ? 2 : 1)))), bw = kind === 'v_belt' ? Math.max(0.008, Math.min(0.022, D1 * 0.09)) : chain ? Math.max(0.006, D1 * 0.06) : Math.max(0.015, num(q.width, D1 * 0.4)), gap = bw * 0.4;
    const Wp = nb * bw + (nb - 1) * gap + bw * 0.8, x1 = -C / 2, x2 = C / 2, sb = Math.max(-0.95, Math.min(0.95, (r2 - r1) / C)), beta = Math.asin(sb);
    const g = new THREE.Group(), sub = [], anims = [], solid = [], mports = {}, pitchCh = [0.00635, 0.008, 0.009525, 0.0127, 0.015875, 0.01905, 0.0254, 0.03175, 0.0381, 0.0508].reduce((a, c) => (Math.abs(c - D1 * 0.12) < Math.abs(a - D1 * 0.12) ? c : a));
    const off = kind === 'v_belt' ? -bw * 0.15 : chain ? 0 : bw * 0.04, th = kind === 'v_belt' ? bw * 0.45 : Math.max(0.002, bw * 0.08);
    const loopAt = (R1, R2) => { const pts = [], aT = Math.PI / 2 + beta; for (let k = 0; k <= 40; k++) { const a = aT - (k / 40) * (Math.PI + 2 * beta); pts.push(v3(x2 + R2 * Math.cos(a), R2 * Math.sin(a), 0)); } for (let k = 0; k <= 30; k++) { const a = -aT - (k / 30) * (Math.PI - 2 * beta); pts.push(v3(x1 + R1 * Math.cos(a), R1 * Math.sin(a), 0)); } pts.push(pts[0].clone()); return pts; };
    const lp = loopAt(r1 + off, r2 + off), path = polyPath(lp);
    // pulleys / sprockets (turning about z)
    const wheel = (x, r, name) => {
      const n = new THREE.Group(); n.name = name + ' (turning)'; n.position.x = x; g.add(n); solid.push(n);
      if (chain) { n.add(cyl(r * 0.92, bw * 0.9, 'z', 'steel', name, 36)); const z = Math.max(9, Math.round((TAU * r) / pitchCh)); const tg = []; for (let k = 0; k < z; k++) { const b = new THREE.BoxGeometry(pitchCh * 0.45, r * 0.16, bw * 0.85); b.translate(0, r * 0.95, 0); b.rotateZ((k / z) * TAU); tg.push(b); } n.add(mesh(merge(tg), 'steel', 'teeth (' + z + ')')); n.userData.teeth = z; }
      else {
        n.add(cyl(r, Wp, 'z', 'dark', name + ' rim', 40));
        if (kind === 'v_belt') for (let k = 0; k < nb; k++) { const z = -Wp / 2 + bw * 0.4 + bw / 2 + k * (bw + gap); const gr = new THREE.Mesh(new THREE.TorusGeometry(r - bw * 0.1, bw * 0.38, 6, 40), mat('belt')); gr.position.z = z; gr.name = 'groove'; n.add(gr); }
        if (kind === 'timing') { const z = Math.max(12, Math.round((TAU * r) / 0.008)); const tg = []; for (let k = 0; k < z; k++) { const b = new THREE.BoxGeometry(0.004, 0.003, Wp); b.translate(0, r + 0.001, 0); b.rotateZ((k / z) * TAU); tg.push(b); } n.add(mesh(merge(tg), 'dark', 'pulley teeth')); }
      }
      n.add(cyl(r * 0.3, Wp * 1.25, 'z', 'steel', 'hub', 24));
      for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU, h = cyl(r * 0.16, Wp * 1.02 + 0.002, 'z', 'yellow', 'web hole', 16); h.position.set(r * 0.58 * Math.cos(a), r * 0.58 * Math.sin(a), 0); n.add(h); }
      g.add(put(cyl(Math.max(0.008, r * 0.12), Wp * 3, 'z', 'steel', 'shaft'), x, 0, 0));
      return n;
    };
    const w1 = wheel(x1, r1, chain ? 'driver sprocket' : 'driver pulley'), w2 = wheel(x2, r2, chain ? 'driven sprocket' : 'driven pulley');
    // belt strands / chain
    const movers = []; let nMv = 0;
    const turnsD = (() => { const ratio = r1 / r2; for (let m = 2; m <= 8; m++) if (Math.abs(m * ratio - Math.round(m * ratio)) < 0.06) return m; return 4; })(), Tr = runT(), dPerT = turnsD * TAU * (r1 + off);
    if (chain) {
      nMv = Math.max(8, Math.round(path.L / pitchCh)); const lg = new THREE.Group(); lg.name = 'roller chain'; g.add(lg);
      const plate = new THREE.BoxGeometry(pitchCh * 1.2, pitchCh * 0.5, bw * 0.1), roll = new THREE.CylinderGeometry(pitchCh * 0.3, pitchCh * 0.3, bw * 1.15, 10); roll.rotateX(Math.PI / 2);
      for (let j = 0; j < nMv; j++) { const o = new THREE.Group(); o.name = 'chain link ' + (j + 1); [-1, 1].forEach((sg) => { const m = new THREE.Mesh(plate, mat(j % 2 ? 'steel' : 'dark')); m.position.z = sg * bw * 0.55; o.add(m); }); o.add(new THREE.Mesh(roll, mat('steel'))); lg.add(o); movers.push(o); }
    } else {
      for (let k = 0; k < nb; k++) {
        const z = -Wp / 2 + bw * 0.4 + bw / 2 + k * (bw + gap), pts = lp.map((v) => v.clone().setZ(z));
        if (kind === 'v_belt') g.add(mesh(sweep(pts, th, 8, false), 'belt', 'V-belt'));
        else { const sg = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], len = a.distanceTo(b); if (len < 1e-6) continue; const bx = new THREE.BoxGeometry(len * 1.02, th * 2, bw); const ang = Math.atan2(b.y - a.y, b.x - a.x); bx.rotateZ(ang); bx.translate((a.x + b.x) / 2, (a.y + b.y) / 2, z); sg.push(bx); } g.add(mesh(merge(sg), 'belt', kind === 'timing' ? 'timing belt' : 'flat belt')); }
      }
      nMv = Math.max(6, Math.min(40, Math.round(path.L / 0.12))); const mg = new THREE.BoxGeometry(0.012, th * 2.6, Math.min(Wp, nb * (bw + gap)) * 0.95);
      for (let j = 0; j < nMv; j++) { const o = new THREE.Mesh(mg, mat('yellow')); o.name = 'belt marking'; g.add(o); movers.push(o); }
    }
    const shift = Math.max(1, Math.round((dPerT * nMv) / path.L));
    rideStart(movers, path, true, true, 0);
    anims.push({ clip: 'run', make: (T) => [turnTrack(w1, v3(0, 0, 1), -turnsD, T), turnTrack(w2, v3(0, 0, 1), -turnsD * (r1 + off) / (r2 + off), T)].concat(rideTracks(movers, path, true, shift, T, true, 0)) });
    if (q.guard) { const gd = box(C + D1 / 2 + D2 / 2 + 0.1, Math.max(D1, D2) + 0.1, Wp * 2.2, 'glass', 'belt guard (see-through)'); gd.position.x = (r2 - r1) / 4; g.add(gd); }
    mports.driver = { pos: v3(x1, 0, Wp * 1.5), dir: v3(0, 0, 1) }; mports.driven = { pos: v3(x2, 0, Wp * 1.5), dir: v3(0, 0, 1) };
    const nm = { v_belt: nb + ' × V-belt', flat: 'flat belt', timing: 'timing (toothed) belt', chain: 'roller chain, pitch ' + pFmt(pitchCh) + ' mm' }[kind];
    lab(sub, v3(x1, r1 + 0.05, 0), (chain ? 'driver sprocket' : 'driver pulley') + ' Ø' + pFmt(D1) + ' mm', null); lab(sub, v3(x2, r2 + 0.05, 0), (chain ? 'driven sprocket' : 'driven pulley') + ' Ø' + pFmt(D2) + ' mm', null);
    lab(sub, v3(0, -Math.max(r1, r2) - 0.06, 0), nm + ' · speed ratio 1 : ' + (D2 / D1).toFixed(2), null);
    return { g, subLabels: sub, anims, solid, mports };
  };

  // ---------- in-line valve: flow along x (ports in = -x, out = +x), stem up +y ----------
  P2G.VALVE_KINDS = ['gate', 'globe', 'ball', 'butterfly', 'check', 'control'];
  B.valve = (p, s, q) => {
    const D = Math.max(0.01, num(s[0], 0.1)), kind = P2G.VALVE_KINDS.includes(q.kind) ? q.kind : 'gate', M = q.material || 'valve';
    const quarter = kind === 'ball' || kind === 'butterfly', op = q.operator || (kind === 'check' ? 'none' : kind === 'control' ? 'actuator' : kind === 'ball' ? (D <= 0.1 ? 'lever' : 'gear') : kind === 'butterfly' ? (D <= 0.15 ? 'lever' : 'gear') : 'handwheel');
    const FF = { gate: [1.2, 0.1], globe: [1.6, 0.13], ball: [1.2, 0.1], butterfly: [0.25, 0.025], check: [1.6, 0.13], control: [1.6, 0.13] }[kind], F = num(q.length, FF[0] * D + FF[1]);
    const Df = 1.25 * D + 0.09, tf = 0.08 * D + 0.012, nBolt = D < 0.06 ? 4 : D < 0.2 ? 8 : D < 0.45 ? 12 : 16, bcd = Df - 0.025 - 0.07 * D, db = 0.012 + 0.04 * D;
    const g = new THREE.Group(), sub = [], anims = [], solid = [], mports = {}, open0 = num(q.open, 1) >= 0.5;
    const bodyG = new THREE.Group(); bodyG.name = kind + ' valve body'; g.add(bodyG);
    // ends: flanges + studs (wafer butterfly: through-studs only)
    const studs = [];
    if (kind === 'butterfly') { bodyG.add(shellX([[-F / 2, Df / 2 * 0.82, D / 2], [F / 2, Df / 2 * 0.82, D / 2]], 'all', M, 'wafer body')); for (let k = 0; k < nBolt; k++) { const a = ((k + 0.5) / nBolt) * TAU, c = new THREE.CylinderGeometry(db / 2, db / 2, F + 0.08, 8); c.rotateZ(Math.PI / 2); c.translate(0, (bcd / 2) * Math.cos(a), (bcd / 2) * Math.sin(a)); studs.push(c); } }
    else [-1, 1].forEach((sg) => { const x = sg * (F / 2 - tf / 2); bodyG.add(cylX(Df / 2, tf, x, M, 'end flange', 36)); for (let k = 0; k < nBolt; k++) { const a = ((k + 0.5) / nBolt) * TAU, c = new THREE.CylinderGeometry(db / 2, db / 2, tf + 0.03, 8); c.rotateZ(Math.PI / 2); c.translate(x + sg * 0.008, (bcd / 2) * Math.cos(a), (bcd / 2) * Math.sin(a)); studs.push(c); const n = hexGeo(db * 1.6, db * 0.9); n.rotateZ(Math.PI / 2); n.translate(x - sg * (tf / 2 + db * 0.45), (bcd / 2) * Math.cos(a), (bcd / 2) * Math.sin(a)); studs.push(n); } });
    if (studs.length) bodyG.add(mesh(merge(studs), 'dark', 'flange bolts'));
    const run = (r, len) => bodyG.add(cylX(r, len, 0, M, 'body run', 32));
    let stemTop = 0.9 * D, linear = null, qturn = null;
    const yoke = (y0, y1) => { [-1, 1].forEach((sg) => bodyG.add(put(box(0.07 * D + 0.006, y1 - y0, 0.12 * D + 0.01, M, 'yoke'), sg * (0.32 * D + 0.02), (y0 + y1) / 2, 0))); bodyG.add(put(cyl(0.12 * D + 0.012, 0.08 * D + 0.01, 'y', M, 'yoke bushing'), 0, y1, 0)); };
    if (kind === 'gate' || kind === 'globe' || kind === 'check' || kind === 'control') {
      run(kind === 'gate' ? 0.6 * D : 0.62 * D, F - 2 * tf + 0.002);
      if (kind === 'gate') { bodyG.add(put(cyl(0.58 * D, 1.4 * D, 'y', M, 'body (gate chamber)', 32), 0, 0.15 * D, 0)); bodyG.add(put(new THREE.Mesh(new THREE.SphereGeometry(0.58 * D, 24, 10, 0, TAU, Math.PI / 2, Math.PI / 2), mat(M)), 0, -0.55 * D, 0)); }
      else { const sp = new THREE.Mesh(new THREE.SphereGeometry(D * 0.95, 32, 20), mat(M)); sp.scale.set(1.1, 0.95, 0.9); sp.name = 'globe body'; bodyG.add(sp); }
      const yb = kind === 'gate' ? 0.85 * D : 0.82 * D;
      bodyG.add(put(cyl(0.66 * D, 0.07 * D + 0.006, 'y', M, kind === 'check' ? 'bolted cover' : 'bonnet flange', 32), 0, yb, 0));
      if (kind === 'check') {
        const hinge = new THREE.Group(); hinge.name = 'swing disc (opens with the flow)'; hinge.position.set(-0.32 * D, 0.42 * D, 0); g.add(hinge); solid.push(hinge);
        hinge.add(put(box(0.1 * D, 0.5 * D, 0.1 * D, 'steel', 'hinge arm'), 0.06 * D, -0.25 * D, 0)); hinge.add(put(cylX(0.44 * D, 0.08 * D, 0, 'steel', 'disc'), 0.12 * D, -0.44 * D, 0)); hinge.add(cyl(0.04 * D, 0.6 * D, 'z', 'steel', 'hinge pin'));
        anims.push(cycleAnim([{ node: hinge, rot: [v3(0, 0, 1), (65 * Math.PI) / 180] }]));
        const ar = new THREE.Group(); ar.name = 'flow arrow (cast on the body)'; ar.add(put(box(0.6 * D, 0.06 * D, 0.01, 'yellow', 'arrow'), -0.05 * D, 0, 0)); const cone = new THREE.Mesh(new THREE.ConeGeometry(0.09 * D, 0.18 * D, 3), mat('yellow')); cone.rotation.z = -Math.PI / 2; cone.position.x = 0.32 * D; ar.add(cone); ar.position.set(0, -0.1 * D, 0.86 * D); bodyG.add(ar);
        lab(sub, v3(0, yb + 0.15 * D, 0), 'swing check valve — flow only one way', null);
      } else {
        bodyG.add(put(cyl(0.38 * D, 0.55 * D, 'y', M, 'bonnet', 28), 0, yb + 0.3 * D, 0)); bodyG.add(put(cyl(0.2 * D, 0.2 * D, 'y', 'steel', 'packing gland'), 0, yb + 0.66 * D, 0));
        const yy0 = yb + 0.76 * D, yy1 = yy0 + (kind === 'gate' ? 1.0 : 0.75) * D; yoke(yy0, yy1); stemTop = yy1;
        linear = new THREE.Group(); linear.name = 'stem + ' + (kind === 'gate' ? 'gate wedge' : 'plug') + ' (moves up and down)'; g.add(linear); solid.push(linear);
        const stroke = kind === 'gate' ? 1.0 * D : 0.3 * D;
        linear.add(put(cyl(0.05 * D + 0.004, yy1 + 0.4 * D, 'y', 'steel', 'stem'), 0, (yy1 + 0.4 * D) / 2 - 0.1 * D, 0));
        if (kind === 'gate') linear.add(put(box(0.18 * D, 1.1 * D, 1.04 * D, 'steel', 'gate (wedge)'), 0, 0, 0));
        else linear.add(put(cyl(0.36 * D, 0.16 * D, 'y', 'steel', 'plug (disc)'), 0, 0.02 * D, 0));
        if (open0) linear.position.y = stroke;
        linear.userData.stroke = stroke;
        lab(sub, v3(0.4 * D, yb + 0.3 * D, 0.4 * D), 'bonnet', null); lab(sub, v3(0.32 * D + 0.04, (yy0 + yy1) / 2, 0.1 * D), 'yoke + rising stem', null);
        lab(sub, v3(0, -0.2 * D, 0.62 * D), kind === 'gate' ? 'gate wedge (inside)' : kind === 'control' ? 'plug + seat (inside, throttles the flow)' : 'disc + seat (inside)', null);
      }
    } else if (kind === 'ball') {
      run(0.62 * D, F - 2 * tf + 0.002); const bb = new THREE.Mesh(new THREE.SphereGeometry(0.9 * D, 32, 20), mat(M)); bb.scale.set(1.15, 0.95, 0.95); bb.name = 'ball valve body'; bodyG.add(bb);
      bodyG.add(put(cyl(0.16 * D + 0.006, 0.35 * D, 'y', M, 'stem neck'), 0, 0.95 * D, 0)); stemTop = 1.12 * D;
      qturn = new THREE.Group(); qturn.name = 'ball + stem (quarter turn)'; g.add(qturn); solid.push(qturn);
      qturn.add(new THREE.Mesh(new THREE.SphereGeometry(0.72 * D, 28, 18), mat('steel'))); qturn.add(cylX(0.5 * D, 1.46 * D, 0, 'dark', 'bore through the ball', 24)); qturn.add(put(cyl(0.07 * D + 0.004, 0.6 * D, 'y', 'steel', 'stem'), 0, 0.85 * D, 0));
      lab(sub, v3(0, -0.1 * D, 0.95 * D), 'ball with a bore (inside)', null);
    } else if (kind === 'butterfly') {
      const top = Df / 2 * 0.82; bodyG.add(put(cyl(0.16 * D + 0.01, 0.3 * D + 0.03, 'y', M, 'neck'), 0, top + 0.15 * D + 0.015, 0)); bodyG.add(put(box(0.3 * D + 0.04, 0.03, 0.3 * D + 0.04, M, 'top plate'), 0, top + 0.3 * D + 0.03, 0)); stemTop = top + 0.3 * D + 0.045;
      qturn = new THREE.Group(); qturn.name = 'disc + stem (quarter turn)'; g.add(qturn); solid.push(qturn);
      const dk = cyl(D * 0.49, 0.1 * D, 'z', 'steel', 'disc', 32); qturn.add(dk); qturn.add(put(cyl(0.05 * D + 0.004, top * 2 + 0.3 * D, 'y', 'steel', 'stem'), 0, 0.15 * D, 0));
      lab(sub, v3(0, D * 0.2, Df / 2), 'disc turns 90° in the flow', null);
    }
    // operator
    const opG = new THREE.Group(); opG.name = 'operator: ' + op; g.add(opG); let wheelNode = null;
    if (op === 'handwheel' || (op === 'gear' && !quarter)) {
      wheelNode = new THREE.Group(); wheelNode.name = 'handwheel (turning)'; wheelNode.position.y = stemTop + 0.06 * D + 0.01; opG.add(wheelNode);
      const R = 0.6 * D + 0.065, rim = new THREE.Mesh(new THREE.TorusGeometry(R, R * 0.07, 8, 40), mat('red')); rim.rotation.x = Math.PI / 2; rim.name = 'handwheel rim'; wheelNode.add(rim);
      for (let k = 0; k < 3; k++) { const sp = box(R * 2, R * 0.07, R * 0.12, 'red', 'spoke'); sp.rotation.y = (k * Math.PI) / 3; wheelNode.add(sp); } wheelNode.add(cyl(R * 0.18, R * 0.25, 'y', 'red', 'wheel hub'));
      lab(sub, v3(R, stemTop + 0.1 * D, 0), 'handwheel', null);
    } else if (op === 'lever') {
      const Ll = Math.max(0.15, 2.6 * D); wheelNode = new THREE.Group(); wheelNode.name = 'lever (turning)'; wheelNode.position.y = stemTop; opG.add(wheelNode);
      wheelNode.add(put(box(Ll, 0.012 + 0.04 * D, 0.03 + 0.08 * D, 'steel', 'lever'), Ll / 2 - 0.15 * D, 0.01, 0)); wheelNode.add(put(box(Ll * 0.35, 0.03 + 0.06 * D, 0.045 + 0.1 * D, 'red', 'lever grip'), Ll * 0.8 - 0.15 * D, 0.01, 0));
      lab(sub, v3(Ll * 0.6, stemTop + 0.05, 0), 'lever: along the pipe = open', null);
    } else if (op === 'gear') {
      const gb = 0.35 * D + 0.08; opG.add(put(box(gb, gb * 0.7, gb, 'pump', 'gearbox'), 0, stemTop + gb * 0.35, 0));
      wheelNode = new THREE.Group(); wheelNode.name = 'gearbox handwheel (turning)'; wheelNode.position.set(0, stemTop + gb * 0.35, gb / 2 + 0.05); opG.add(wheelNode);
      const R = 0.25 * D + 0.07, rim = new THREE.Mesh(new THREE.TorusGeometry(R, R * 0.08, 8, 32), mat('red')); rim.name = 'handwheel rim'; wheelNode.add(rim); for (let k = 0; k < 3; k++) { const sp = box(R * 2, R * 0.08, R * 0.12, 'red', 'spoke'); sp.rotation.z = (k * Math.PI) / 3; wheelNode.add(sp); }
      lab(sub, v3(0, stemTop + gb * 0.8, 0), 'worm gearbox', null);
    } else if (op === 'actuator') {
      if (quarter) { const w = 0.9 * D + 0.12; opG.add(put(box(0.04, 0.12 * D + 0.04, 0.04, M, 'bracket'), 0, stemTop + 0.06 * D + 0.02, 0)); opG.add(put(box(w, 0.35 * D + 0.08, 0.4 * D + 0.09, 'pump', 'rack-and-pinion actuator'), 0, stemTop + 0.12 * D + 0.04 + (0.35 * D + 0.08) / 2, 0)); [-1, 1].forEach((sg) => opG.add(put(box(0.02, 0.37 * D + 0.09, 0.42 * D + 0.1, 'steel', 'end cap'), sg * w / 2, stemTop + 0.12 * D + 0.04 + (0.35 * D + 0.08) / 2, 0)));
        wheelNode = new THREE.Group(); wheelNode.name = 'position indicator (turning)'; wheelNode.position.y = stemTop + 0.47 * D + 0.13; opG.add(wheelNode); wheelNode.add(put(box(0.2 * D + 0.04, 0.015, 0.03, 'yellow', 'indicator pointer'), 0, 0.008, 0)); lab(sub, v3(0, stemTop + 0.5 * D + 0.15, 0), 'pneumatic actuator', null); }
      else { const R = Math.max(0.12, 0.9 * D), yA = stemTop + 0.35 * R + 0.01; const dome = new THREE.Mesh(new THREE.SphereGeometry(R, 28, 10, 0, TAU, 0, Math.PI / 2), mat('pump')); dome.position.y = yA; dome.name = 'diaphragm housing (top)'; opG.add(dome); const lower = new THREE.Mesh(new THREE.SphereGeometry(R, 28, 10, 0, TAU, Math.PI / 2, Math.PI / 2), mat('pump')); lower.scale.y = 0.35; lower.position.y = yA; lower.name = 'diaphragm housing (bottom)'; opG.add(lower); opG.add(put(cyl(R * 1.04, 0.02, 'y', 'steel', 'diaphragm flange'), 0, yA, 0)); opG.add(put(box(0.1, 0.12, 0.06, 'box', 'positioner'), 0.32 * D + 0.1, stemTop - 0.25 * D, 0.05)); lab(sub, v3(R, yA + R * 0.6, 0), 'diaphragm actuator (air pressure moves the stem)', null); lab(sub, v3(0.32 * D + 0.18, stemTop - 0.25 * D, 0.05), 'positioner', null); }
    } else if (op === 'motor') {
      const bx = 0.45 * D + 0.14; opG.add(put(box(bx, bx * 0.8, bx * 0.8, 'pump', 'motor operator (gearbox)'), 0, stemTop + bx * 0.4, 0)); opG.add(put(cylX(bx * 0.28, bx * 0.8, 0, 'motor', 'electric motor'), -bx * 0.85, stemTop + bx * 0.45, 0)); lab(sub, v3(0, stemTop + bx, 0), 'electric actuator (MOV)', null);
    }
    // the open–close cycle in the moving-parts animation
    const sgn = open0 ? -1 : 1, list = [];
    if (linear) { list.push({ node: linear, move: [v3(0, 1, 0), sgn * linear.userData.stroke] }); if (wheelNode && op !== 'actuator') list.push({ node: wheelNode, rot: [op === 'gear' ? v3(0, 0, 1) : v3(0, 1, 0), sgn * 4 * TAU] }); }
    if (qturn) { list.push({ node: qturn, rot: [v3(0, 1, 0), sgn * Math.PI / 2] }); if (wheelNode) list.push({ node: wheelNode, rot: op === 'gear' ? [v3(0, 0, 1), sgn * 6 * TAU] : [v3(0, 1, 0), sgn * Math.PI / 2] }); }
    if (list.length) anims.push(cycleAnim(list, 6));
    if (qturn && !open0) qturn.rotation.y = Math.PI / 2;
    if (qturn && !open0 && wheelNode && op !== 'gear') wheelNode.rotation.y = Math.PI / 2;
    mports.in = { pos: v3(-F / 2, 0, 0), dir: v3(-1, 0, 0) }; mports.out = { pos: v3(F / 2, 0, 0), dir: v3(1, 0, 0) };
    lab(sub, v3(-F / 2, Df / 2 + 0.02, 0), 'DN' + Math.round(D * 1000) + ' flanged end', null);
    return { g, subLabels: sub, anims, solid, mports, path: [v3(-F / 2, 0, 0), v3(0, 0, 0), v3(F / 2, 0, 0)] };
  };

  // ---------- spark plug (M14 × 1.25, 19 mm reach, 16 mm hex; size = overall length): electrodes at the bottom ----------
  B.spark_plug = (p, s, q) => {
    const k = num(s[0], 0.075) / 0.079, u = (mm) => mm * 0.001 * k, g = new THREE.Group(), sub = [], y0 = 35;   // build in mm, centred on y = 35 mm
    const Y = (mm) => u(mm - y0), part = (geo, m, name, y) => { const o = mesh(geo, m, name); o.position.y = Y(y); g.add(o); return o; };
    part(new THREE.CylinderGeometry(u(6.1), u(6.1), u(19), 24), 'steel', 'thread core', 9.5);
    const th = threadGeo(u(6.4), Y(0.5), Y(18.5), u(1.25), u(0.35)); g.add(mesh(th, 'steel', 'thread M14 × 1.25'));
    part(ringGeo(u(10), u(7), u(1.5)), 'copper', 'sealing washer', 19.75);
    part(new THREE.CylinderGeometry(u(8.5), u(8.5), u(1.5), 28), 'steel', 'shell seat', 21.25);
    part(hexGeo(u(16), u(8.5)), 'steel', 'hex 16 mm', 26.25);
    part(new THREE.CylinderGeometry(u(7), u(8.2), u(3), 28), 'steel', 'crimp', 32);
    const prof = [[0, 33.5], [6.2, 33.5], [6.2, 38], [5.4, 39]]; for (let i = 0; i < 5; i++) { const yb = 40 + i * 3.6; prof.push([6.0, yb], [6.0, yb + 1.6], [5.4, yb + 2.2]); } prof.push([5.2, 59], [4.8, 61], [0, 61]);
    const ins = new THREE.Mesh(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(u(r), Y(y))), 28), mat('ceramic')); ins.name = 'ceramic insulator (ribbed)'; g.add(ins);
    part(new THREE.CylinderGeometry(u(2), u(2), u(5), 16), 'steel', 'terminal stud', 63.5);
    part(new THREE.CylinderGeometry(u(3.2), u(3.2), u(6), 20), 'steel', 'terminal nut', 69);
    const gr = new THREE.Mesh(new THREE.TorusGeometry(u(3.2), u(0.5), 6, 20), mat('dark')); gr.rotation.x = Math.PI / 2; gr.position.y = Y(68.5); gr.name = 'terminal groove'; g.add(gr);
    part(new THREE.CylinderGeometry(u(1.25), u(1.25), u(5.2), 16), 'steel', 'centre electrode', 0.4);
    part(new THREE.CylinderGeometry(u(2.4), u(1.6), u(2), 16), 'ceramic', 'insulator nose', 0.5);
    g.add(put(box(u(1.4), u(4.9), u(2.6), 'steel', 'ground electrode'), u(5.3), Y(-1.95), 0));
    g.add(put(box(u(6.7), u(1.4), u(2.6), 'steel', 'ground electrode (bent under the tip)'), u(2.65), Y(-3.7), 0));
    const sp = new THREE.Group(); sp.name = 'spark (flashes)'; sp.position.y = Y(-2.6); g.add(sp);
    sp.add(cyl(u(0.3), u(0.8), 'y', 'spark', 'spark')); sp.add(new THREE.Mesh(new THREE.SphereGeometry(u(1.4), 12, 8), mat('combust')));
    if (q.flash !== false) sp.scale.setScalar(1e-3);   // hidden until it flashes
    const flashes = Math.max(1, Math.round(num(q.sparks, 6)));
    const anims = q.flash === false ? [] : [{ clip: 'run', make: (T) => { const ts = [0], sv = [1e-3, 1e-3, 1e-3]; for (let i = 0; i < flashes; i++) { const tf = ((i + 0.5) / flashes) * T; [[tf - 0.02, 1e-3], [tf, 1], [tf + 0.05, 0.6], [tf + 0.12, 1e-3]].forEach(([t, v]) => { ts.push(t); sv.push(v, v, v); }); } ts.push(T); sv.push(1e-3, 1e-3, 1e-3); return [new THREE.VectorKeyframeTrack(sp.uuid + '.scale', ts, sv)]; } }];
    [[u(9), Y(66), 'terminal (HT lead clips on here)'], [u(7), Y(50), 'ceramic insulator'], [u(10), Y(26), 'hex 16 mm (spark-plug socket)'], [u(11), Y(19.8), 'sealing washer'], [u(9), Y(10), 'thread M14 × 1.25, 19 mm reach'], [u(-5), Y(-0.5), 'centre electrode'], [u(8), Y(-3.5), 'ground electrode · gap about 0.8 mm']].forEach(([x, y, t]) => sub.push({ local: v3(x, y, 0), text: t }));
    return { g, subLabels: sub, anims, sparkNode: sp, solid: [sp] };
  };

  // ---------- piston engine: crank along x, cylinders in a row along x, pistons move along y ----------
  B.piston = (p, s, q) => {
    const bore = Math.max(0.02, num(s[0], 0.086)), stroke = Math.max(0.01, num(s[1], bore)), r = stroke / 2, l = Math.max(r * 2.4, num(q.rod, stroke * 1.7)), n = Math.max(1, Math.min(8, Math.round(num(q.cylinders, 1))));
    const four = num(q.strokes, 4) !== 2, diesel = /diesel|compression|ci\b/i.test(String(q.ignition || '')), cr = num(q.compression, diesel ? 17 : 10), pitch = bore * 1.28;
    let turns = Math.max(1, Math.round(num(q.turns, 2))); if (four && turns % 2) turns += 1;
    const g = new THREE.Group(), sub = [], pieces = [], anims = [], solid = [], mports = {};
    const hp = 0.7 * bore, hTop = 0.42 * hp, clr = stroke / (cr - 1), yHead = r + l + hTop + clr, yLow = l - r - (hp - hTop) - 0.05 * bore, xs = [];
    for (let i = 0; i < n; i++) xs.push((i - (n - 1) / 2) * pitch);
    const Wb = n * pitch + 0.15 * bore, Db = bore * 1.45;
    const block = piece(g, 'cylinder block (see-through)'); block.add(put(box(Wb, yHead - yLow, Db, 'ghostcase', 'cylinder block'), 0, (yHead + yLow) / 2, 0));
    xs.forEach((x) => block.add(put(mesh(shellGeo([[yLow, bore / 2 + 0.06 * bore, bore / 2], [yHead, bore / 2 + 0.06 * bore, bore / 2]], 0, TAU, 32).body, 'glass', 'cylinder liner'), x, 0, 0)));
    const head = piece(g, 'cylinder head (see-through)'); head.add(put(box(Wb, 0.55 * bore, Db * 1.05, 'ghostcase', 'cylinder head'), 0, yHead + 0.275 * bore, 0));
    const pan = piece(g, 'crankcase + oil pan (see-through)'); const yPan = -r - 0.75 * bore; pan.add(put(box(Wb, yLow - yPan, Db * 1.15, 'ghostcase', 'crankcase'), 0, (yLow + yPan) / 2, 0));
    pieces.push({ node: head, off: v3(0, 0.9 * bore, 0) }, { node: pan, off: v3(0, -0.8 * bore, 0) });
    // crankshaft
    const crank = new THREE.Group(); crank.name = 'crankshaft (turning)'; g.add(crank); solid.push(crank);
    crank.add(cylX(0.22 * bore, Wb + 0.5 * bore, 0, 'steel', 'main journals', 24));
    const FIRE = { 1: [0], 2: [0, 360], 3: [0, 240, 480], 4: [0, 540, 180, 360], 5: [0, 144, 576, 288, 432], 6: [0, 480, 240, 600, 120, 360], 7: [0, 103, 206, 309, 411, 514, 617], 8: [0, 180, 450, 630, 270, 90, 540, 360] };   // crank angle at which each cylinder fires (inline: 1-3-4-2, 1-5-3-6-2-4 …)
    const cyc = xs.map((x, i) => (four ? FIRE[n][i] : (i * 360) / n)), psi = cyc.map((c) => ((c % 360) * Math.PI) / 180);
    xs.forEach((x, i) => {
      const th = new THREE.Group(); th.name = 'crank throw ' + (i + 1); th.position.x = x; th.rotation.x = psi[i]; crank.add(th);
      [-1, 1].forEach((sg) => { th.add(put(box(0.1 * bore, r + 0.5 * bore, 0.5 * bore, 'steel', 'crank web'), sg * 0.22 * bore, (r - 0.5 * bore) / 2 + 0.1 * bore, 0)); th.add(put(box(0.1 * bore, 0.4 * bore, 0.7 * bore, 'dark', 'counterweight'), sg * 0.22 * bore, -0.42 * bore, 0)); });
      th.add(put(cylX(0.18 * bore, 0.36 * bore, 0, 'steel', 'crankpin', 20), 0, r, 0));
    });
    const fly = new THREE.Group(); fly.name = 'flywheel'; fly.position.x = Wb / 2 + 0.3 * bore; crank.add(fly);
    fly.add(cylX(1.05 * bore, 0.14 * bore, 0, 'dark', 'flywheel', 40)); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU, h = cylX(0.12 * bore, 0.15 * bore, 0, 'yellow', 'flywheel mark', 12); h.position.set(0, 0.7 * bore * Math.cos(a), 0.7 * bore * Math.sin(a)); fly.add(h); }
    mports.crank = { pos: v3(Wb / 2 + 0.4 * bore, 0, 0), dir: v3(1, 0, 0) };
    // pistons, rods, valves, spark / injector, combustion
    const P = [], R = [], IV = [], EV = [], GL = [], SP = [], lift = 0.09 * bore;
    xs.forEach((x, i) => {
      const pn = new THREE.Group(); pn.name = 'piston ' + (i + 1); g.add(pn); solid.push(pn); P.push(pn);
      pn.add(put(cyl(bore / 2 * 0.985, hp, 'y', 'alu', 'piston', 32), 0, hTop - hp / 2, 0));
      [0.07, 0.13, 0.19].forEach((dy, k) => { const rg = new THREE.Mesh(new THREE.TorusGeometry(bore / 2 * 0.99, bore * 0.012, 6, 32), mat(k < 2 ? 'dark' : 'steel')); rg.rotation.x = Math.PI / 2; rg.position.y = hTop - dy * bore; rg.name = k < 2 ? 'compression ring' : 'oil ring'; pn.add(rg); });
      pn.add(cylX(0.12 * bore, 0.8 * bore, 0, 'steel', 'gudgeon pin', 16));
      const rn = new THREE.Group(); rn.name = 'connecting rod ' + (i + 1); g.add(rn); solid.push(rn); R.push(rn);
      rn.add(put(box(0.1 * bore, l - 0.4 * bore, 0.16 * bore, 'steel', 'connecting rod'), 0, l / 2, 0)); rn.add(cylX(0.3 * bore, 0.24 * bore, 0, 'steel', 'big end', 24)); rn.add(put(cylX(0.17 * bore, 0.2 * bore, 0, 'steel', 'small end', 16), 0, l, 0));
      if (four) [[-1, IV, 'intake valve'], [1, EV, 'exhaust valve']].forEach(([sg, arr, nm]) => { const vn = new THREE.Group(); vn.name = nm + ' ' + (i + 1); vn.position.set(x, yHead, sg * 0.22 * bore); g.add(vn); solid.push(vn); arr.push(vn); vn.add(put(cyl(0.17 * bore, 0.035 * bore, 'y', sg < 0 ? 'steel' : 'hot', nm + ' head'), 0, -0.018 * bore, 0)); vn.add(put(cyl(0.03 * bore, 0.6 * bore, 'y', 'steel', 'valve stem'), 0, 0.3 * bore, 0)); vn.add(put(mesh(threadGeo(0.08 * bore, 0.3 * bore, 0.55 * bore, 0.04 * bore, 0.012 * bore), 'steel', 'valve spring'), 0, 0, 0)); });
      const gl = new THREE.Group(); gl.name = 'combustion ' + (i + 1); gl.position.set(x, yHead, 0); g.add(gl); GL.push(gl); const gg = new THREE.CylinderGeometry(bore * 0.47, bore * 0.47, 1, 24); gg.translate(0, -0.5, 0); gl.add(mesh(gg, 'combust', 'burning mixture')); gl.scale.set(1e-3, 1e-3, 1e-3);
      if (!diesel) { const pl = B.spark_plug(p, [bore * 0.85], { flash: false }), pb = new THREE.Box3().setFromObject(pl.g); pl.g.position.set(x, yHead - pb.min.y - 0.06 * bore, 0); g.add(pl.g); SP.push(pl.sparkNode); pl.sparkNode.scale.setScalar(1e-3); }
      else { g.add(put(cyl(0.05 * bore, 0.7 * bore, 'y', 'steel', 'fuel injector'), x, yHead + 0.3 * bore, 0)); }
      [[-1, 'intake port'], [1, 'exhaust port']].forEach(([sg, nm]) => { head.add(put(cyl(0.16 * bore, 0.4 * bore, 'z', sg < 0 ? 'air' : 'hot', nm), x, yHead + 0.25 * bore, sg * (Db * 0.52 + 0.2 * bore))); });
    });
    mports.intake = { pos: v3(xs[0], yHead + 0.25 * bore, -(Db * 0.52 + 0.4 * bore)), dir: v3(0, 0, -1) }; mports.exhaust = { pos: v3(xs[0], yHead + 0.25 * bore, Db * 0.52 + 0.4 * bore), dir: v3(0, 0, 1) };
    const pose = (a, i) => { const th = a + psi[i], yc = r * Math.cos(th), zc = r * Math.sin(th), yp = yc + Math.sqrt(l * l - zc * zc); return { yc, zc, yp, chi: Math.asin(-zc / l) }; };
    // put the parts in their t = 0 pose
    xs.forEach((x, i) => { const o = pose(0, i); P[i].position.set(x, o.yp, 0); R[i].position.set(x, o.yc, o.zc); R[i].rotation.x = o.chi; });
    anims.push({ clip: 'run', make: (T) => {
      const N = Math.max(72, turns * 36), ts = []; for (let k = 0; k <= N; k++) ts.push((k / N) * T);
      const out = [turnTrack(crank, v3(1, 0, 0), turns, T, new THREE.Quaternion())], qq = new THREE.Quaternion();
      xs.forEach((x, i) => {
        const pp = [], rp = [], rq = [], iv = [], ev = [], gs = [], gp = [], ss = [];
        ts.forEach((t) => {
          const a = TAU * turns * (t / T), o = pose(a, i); pp.push(x, o.yp, 0); rp.push(x, o.yc, o.zc); qq.setFromAxisAngle(v3(1, 0, 0), o.chi); rq.push(qq.x, qq.y, qq.z, qq.w);
          const c = ((((a * 180) / Math.PI + cyc[i]) % (four ? 720 : 360)) + (four ? 720 : 360)) % (four ? 720 : 360);
          const li = four && c > 0 && c < 180 ? lift * Math.sin((Math.PI * c) / 180) : 0, le = four && c > 540 ? lift * Math.sin((Math.PI * (c - 540)) / 180) : 0;
          iv.push(x, yHead - li, -0.22 * bore); ev.push(x, yHead - le, 0.22 * bore);
          const per = four ? 720 : 360, cF = four ? 360 : 0, dc = ((((c - cF + per / 2) % per) + per) % per) - per / 2, f = dc >= -5 && dc < 10 ? (dc + 5) / 15 : dc >= 10 && dc < 110 ? 1 - (dc - 10) / 100 : 0;
          const hc = Math.max(1e-3, yHead - (o.yp + hTop)); gs.push(f > 0 ? f : 1e-3, f > 0 ? hc : 1e-3, f > 0 ? f : 1e-3);
          const sv = dc >= -6 && dc < 4 ? 1 : 1e-3; ss.push(sv, sv, sv);
        });
        out.push(new THREE.VectorKeyframeTrack(P[i].uuid + '.position', ts, pp), new THREE.VectorKeyframeTrack(R[i].uuid + '.position', ts, rp), new THREE.QuaternionKeyframeTrack(R[i].uuid + '.quaternion', ts, rq), new THREE.VectorKeyframeTrack(GL[i].uuid + '.scale', ts, gs));
        if (four) out.push(new THREE.VectorKeyframeTrack(IV[i].uuid + '.position', ts, iv), new THREE.VectorKeyframeTrack(EV[i].uuid + '.position', ts, ev));
        if (SP[i]) out.push(new THREE.VectorKeyframeTrack(SP[i].uuid + '.scale', ts, ss));
      });
      return out;
    } });
    const x0 = xs[0];
    [[v3(x0 + bore * 0.55, yHead - clr - hTop - stroke * 0.3, bore * 0.3), 'piston + rings'], [v3(x0 + bore * 0.3, (r + l) / 2, bore * 0.35), 'connecting rod'], [v3(x0, -r - 0.35 * bore, bore * 0.5), 'crankshaft + counterweights'], [v3(Wb / 2 + 0.3 * bore, 1.15 * bore, 0), 'flywheel'], [v3(x0, yHead + 0.65 * bore, -0.4 * bore), four ? 'intake valve (blue air side)' : 'transfer ports'], [v3(x0, yHead + 0.65 * bore, 0.45 * bore), four ? 'exhaust valve' : 'exhaust port'], [v3(x0, yHead + (diesel ? 0.8 : 1.05) * bore, 0), diesel ? 'fuel injector' : 'spark plug'], [v3(x0 - bore * 0.55, (yHead + yLow) / 2, bore * 0.5), 'cylinder (bore ' + pFmt(bore) + ' mm, stroke ' + pFmt(stroke) + ' mm)']]
      .forEach(([v, t]) => sub.push({ local: v, text: t }));
    return { g, subLabels: sub, pieces, anims, solid, mports };
  };

  // ---------- switch: rotary isolator · moulded-case breaker · open knife switch ----------
  B.switch = (p, s, q) => {
    const kind = ['isolator', 'breaker', 'knife'].includes(q.kind) ? q.kind : 'isolator', def = { isolator: [0.2, 0.25, 0.15], breaker: [0.105, 0.165, 0.09], knife: [0.3, 0.38, 0.03] }[kind];
    const w = num(s[0], def[0]), h = num(s[1], def[1]), d = num(s[2], def[2]), g = new THREE.Group(), sub = [], anims = [], solid = [], mports = {}, sc = Math.min(w, h) / 0.2;
    if (kind === 'isolator') {
      g.add(box(w, h, d, 'plastic', 'enclosure')); g.add(put(box(w * 0.94, h * 0.94, 0.008, 'plastic', 'front cover'), 0, 0, d / 2 + 0.004));
      g.add(put(box(w * 0.6, w * 0.6, 0.004, 'yellow', 'handle plate'), 0, h * 0.08, d / 2 + 0.01));
      const hd = new THREE.Group(); hd.name = 'rotary handle (turning)'; hd.position.set(0, h * 0.08, d / 2 + 0.012); g.add(hd); solid.push(hd);
      hd.add(cyl(w * 0.11, 0.03 * sc, 'z', 'red', 'handle hub')); hd.add(put(box(w * 0.46, w * 0.11, 0.04 * sc, 'red', 'handle'), 0, 0, 0.012 * sc));
      for (let k = 0; k < 3; k++) g.add(put(box(w * 0.2, h * 0.3, d * 0.5, 'white', 'contact block'), (k - 1) * w * 0.27, -h * 0.05, -d * 0.05));
      [-1, 1].forEach((sg) => g.add(put(cyl(0.012 * sc, 0.03 * sc, 'y', 'dark', 'cable gland'), sg * w * 0.25, -h / 2 - 0.015 * sc, 0)));
      anims.push(cycleAnim([{ node: hd, rot: [v3(0, 0, 1), -Math.PI / 2] }]));
      lab(sub, v3(w * 0.35, h * 0.3, d / 2), 'rotary handle: I = on, 0 = off (lockable)', null); lab(sub, v3(0, -h * 0.2, d / 2), 'three-pole isolator switch', null);
    } else if (kind === 'breaker') {
      g.add(box(w, h, d, 'plasticDark', 'moulded case')); g.add(put(box(w * 0.7, h * 0.5, 0.015, 'plasticDark', 'raised front'), 0, 0, d / 2 + 0.007)); g.add(put(box(w * 0.5, h * 0.12, 0.002, 'white', 'rating plate'), 0, -h * 0.17, d / 2 + 0.015));
      const tg = new THREE.Group(); tg.name = 'toggle (moves)'; tg.position.set(0, h * 0.06, d / 2 + 0.015); g.add(tg); solid.push(tg);
      tg.add(put(box(w * 0.18, h * 0.16, w * 0.12, 'white', 'toggle'), 0, h * 0.07, w * 0.04)); tg.rotation.x = -0.45;
      [-1, 1].forEach((sg) => { for (let k = 0; k < 3; k++) g.add(put(cyl(w * 0.05, 0.004, 'z', 'steel', 'terminal screw'), (k - 1) * w * 0.3, sg * h * 0.42, d / 2 + 0.002)); });
      anims.push(cycleAnim([{ node: tg, rot: [v3(1, 0, 0), 0.9] }]));
      lab(sub, v3(w * 0.5, h * 0.2, d / 2), 'toggle: up = on, down = off / tripped', null); lab(sub, v3(0, h / 2 + 0.01, 0), 'line terminals', null); lab(sub, v3(0, -h / 2 - 0.02, 0), 'load terminals', null);
    } else {
      g.add(box(w, h, d, 'plasticDark', 'insulating base'));
      const bl = new THREE.Group(); bl.name = 'blades + handle (swinging)'; bl.position.set(0, -h * 0.35, d / 2 + 0.03 * sc); g.add(bl); solid.push(bl);
      for (let k = 0; k < 3; k++) {
        const x = (k - 1) * w * 0.3;
        g.add(put(cyl(0.012 * sc, 0.03 * sc, 'z', 'ceramic', 'insulator'), x, -h * 0.35, d / 2 + 0.015 * sc)); g.add(put(box(0.03 * sc, 0.03 * sc, 0.03 * sc, 'copper', 'hinge clip (load)'), x, -h * 0.35, d / 2 + 0.03 * sc));
        g.add(put(cyl(0.012 * sc, 0.03 * sc, 'z', 'ceramic', 'insulator'), x, h * 0.35, d / 2 + 0.015 * sc)); [-1, 1].forEach((sg) => g.add(put(box(0.006 * sc, 0.05 * sc, 0.035 * sc, 'copper', 'jaw clip (line)'), x + sg * 0.009 * sc, h * 0.35, d / 2 + 0.035 * sc)));
        bl.add(put(box(0.01 * sc, h * 0.72, 0.022 * sc, 'copper', 'blade'), x, h * 0.36, 0));
      }
      bl.add(put(box(w * 0.75, 0.02 * sc, 0.02 * sc, 'plasticDark', 'insulated cross-bar'), 0, h * 0.62, 0.02 * sc)); bl.add(put(cyl(0.012 * sc, 0.1 * sc, 'z', 'red', 'handle'), 0, h * 0.62, 0.07 * sc));
      anims.push(cycleAnim([{ node: bl, rot: [v3(1, 0, 0), (75 * Math.PI) / 180] }]));
      lab(sub, v3(w * 0.45, h * 0.35, d), 'jaw clips (line side)', null); lab(sub, v3(w * 0.45, -h * 0.35, d), 'hinge (load side)', null); lab(sub, v3(0, h * 0.7, d), 'knife blades — open = visible break', null);
    }
    mports.line = { pos: v3(0, h / 2, 0), dir: v3(0, 1, 0) }; mports.load = { pos: v3(0, -h / 2, 0), dir: v3(0, -1, 0) };
    return { g, subLabels: sub, anims, solid, mports };
  };

  // ---------- contactor (IEC, 3-pole, AC-3), optional thermal overload relay below ----------
  B.contactor = (p, s, q) => {
    const w = num(s[0], 0.045), h = num(s[1], 0.085), d = num(s[2], 0.1), sc = w / 0.045, g = new THREE.Group(), sub = [], anims = [], solid = [], mports = {};
    const front = d * 0.45, zf = d / 2;
    g.add(put(box(w, h, d * 0.55, 'plastic', 'base (DIN-rail side)'), 0, 0, -d / 2 + d * 0.275)); g.add(put(box(w * 0.94, h * 0.62, front, 'plastic', 'front housing'), 0, 0, zf - front / 2));
    const screws = [];
    [[1, ['1/L1', '3/L2', '5/L3']], [-1, ['2/T1', '4/T2', '6/T3']]].forEach(([sg, names]) => names.forEach((nm, k) => { const x = (k - 1) * w * 0.3, y = sg * h * 0.4, sw = cyl(0.0035 * sc, 0.004, 'z', 'steel', 'terminal screw ' + nm); sw.position.set(x, y, 0.005 * sc); g.add(sw); screws.push(sw); g.add(put(box(0.007 * sc, 0.006 * sc, 0.01 * sc, 'dark', 'wire entry'), x, sg * (h / 2 - 0.004 * sc), 0.0)); }));
    g.add(put(cyl(0.0025 * sc, 0.004, 'z', 'steel', 'coil terminal A1'), -w * 0.38, h * 0.27, zf - front + 0.003)); g.add(put(cyl(0.0025 * sc, 0.004, 'z', 'steel', 'coil terminal A2'), w * 0.38, -h * 0.27, zf - front + 0.003));
    g.add(put(box(w * 0.82, h * 0.22, 0.018 * sc, 'plastic', 'auxiliary contact block (13–14 NO)'), 0, h * 0.12, zf + 0.009 * sc)); [-1, 1].forEach((sg) => g.add(put(cyl(0.0025 * sc, 0.003, 'z', 'steel', 'aux terminal'), sg * w * 0.28, h * 0.12, zf + 0.019 * sc)));
    g.add(put(box(w * 0.3, h * 0.12, 0.002, 'dark', 'indicator window'), 0, -h * 0.12, zf + 0.001));
    const mv = new THREE.Group(); mv.name = 'armature + contact carrier (moves when the coil is on)'; g.add(mv); solid.push(mv);
    mv.add(put(box(w * 0.12, h * 0.05, 0.004, 'yellow', 'position indicator'), 0, -h * 0.12, zf + 0.002));
    mv.add(put(box(w * 0.7, h * 0.12, 0.012 * sc, 'lam', 'moving armature'), 0, -h * 0.02, -d * 0.02)); mv.add(put(box(w * 0.86, h * 0.5, 0.008 * sc, 'white', 'contact carrier'), 0, 0, d * 0.08));
    for (let k = 0; k < 3; k++) mv.add(put(box(w * 0.07, h * 0.36, 0.004 * sc, 'copper', 'moving contact bridge'), (k - 1) * w * 0.3, 0, d * 0.1));
    for (let k = 0; k < 3; k++) [-1, 1].forEach((sg) => g.add(put(box(w * 0.08, h * 0.08, 0.006 * sc, 'copper', 'fixed contact'), (k - 1) * w * 0.3, sg * h * 0.2, d * 0.1 - 0.006 * sc)));
    const core = new THREE.Group(); core.name = 'magnet core + coil'; g.add(core); core.position.z = -d * 0.18; solid.push(core);
    [-1, 0, 1].forEach((k) => core.add(put(box(w * 0.14, h * 0.14, 0.03 * sc, 'lam', 'fixed core (E)'), k * w * 0.28, -h * 0.02, 0))); core.add(put(box(w * 0.7, h * 0.14, 0.01 * sc, 'lam', 'core back'), 0, -h * 0.02, -0.018 * sc));
    const coil = new THREE.Mesh(new THREE.TorusGeometry(w * 0.15, w * 0.07, 10, 24), mat('copper')); coil.scale.set(1.4, 1, 1); coil.position.set(0, -h * 0.02, 0.002); coil.name = 'coil (A1–A2)'; core.add(coil);
    let yBot = -h / 2;
    if (q.overload) { const ho = 0.055 * sc; yBot -= ho; const ol = new THREE.Group(); ol.name = 'thermal overload relay'; g.add(ol); ol.add(put(box(w, ho, d * 0.85, 'plastic', 'overload relay'), 0, -h / 2 - ho / 2, -d * 0.07)); ol.add(put(cyl(0.004 * sc, 0.006, 'z', 'nylon', 'reset button'), -w * 0.25, -h / 2 - ho * 0.45, d * 0.36)); ol.add(put(cyl(0.007 * sc, 0.003, 'z', 'white', 'current setting dial'), w * 0.2, -h / 2 - ho * 0.45, d * 0.36)); for (let k = 0; k < 3; k++) ol.add(put(cyl(0.0035 * sc, 0.004, 'z', 'steel', 'load terminal'), (k - 1) * w * 0.3, -h / 2 - ho * 0.8, d * 0.2)); lab(sub, v3(w * 0.6, -h / 2 - ho / 2, d * 0.3), 'thermal overload relay (95–96 trips the coil)', null); }
    if (q.rail !== false) g.add(put(box(Math.max(0.15, w * 3), 0.035, 0.0075, 'steel', 'DIN rail 35 mm'), 0, 0, -d / 2 - 0.004));
    anims.push(cycleAnim([{ node: mv, move: [v3(0, 0, -1), 0.0035 * sc], shape: (u) => (u < 0.1 ? 0 : u < 0.16 ? (u - 0.1) / 0.06 : u < 0.6 ? 1 : u < 0.66 ? 1 - (u - 0.6) / 0.06 : 0) }]));
    lab(sub, v3(0, h / 2 + 0.008, 0), 'line terminals 1/L1 3/L2 5/L3', null); lab(sub, v3(0, yBot - 0.01, 0), q.overload ? 'load terminals (via overload) T1 T2 T3' : 'load terminals 2/T1 4/T2 6/T3', null);
    lab(sub, v3(-w * 0.6, h * 0.27, 0), 'coil A1', null); lab(sub, v3(w * 0.6, -h * 0.27, 0), 'coil A2', null); lab(sub, v3(0, h * 0.24, zf + 0.02), 'auxiliary contact 13–14 (NO)', null);
    mports.line = { pos: v3(0, h / 2, 0), dir: v3(0, 1, 0) }; mports.load = { pos: v3(0, yBot, 0), dir: v3(0, -1, 0) };
    return { g, subLabels: sub, anims, solid, mports };
  };

  // ---------- switchgear lineup: MV (withdrawable vacuum breakers) or LV (ACB incomer + feeder modules); front = +z ----------
  B.switchgear = (p, s, q) => {
    const n = Math.max(1, Math.min(20, Math.round(num(q.panels, 4)))), lv = /lv|low/i.test(String(q.kind || ''));
    const W = num(s[0], n * (lv ? 0.6 : 0.75)), H = num(s[1], lv ? 2.2 : 2.3), D = num(s[2], lv ? 0.8 : 1.4), w = W / n, M = q.material || 'cubicle';
    const g = new THREE.Group(), sub = [], pieces = [], anims = [], solid = [], mports = {}, names = Array.isArray(q.names) ? q.names : [], openI = Math.max(0, Math.min(n - 1, Math.round(num(q.open, 0))));
    const zF = D / 2;
    // busbars along the whole lineup (top rear)
    const bus = new THREE.Group(); bus.name = 'main busbars (L1 L2 L3)'; g.add(bus); solid.push(bus);
    for (let k = 0; k < 3; k++) bus.add(put(box(W - 0.04, 0.1, 0.012, 'copper', 'busbar L' + (k + 1)), 0, H / 2 - 0.3 - k * 0.14, -D / 2 + 0.25));
    for (let i = 0; i < n; i++) {
      const x = -W / 2 + (i + 0.5) * w, pn = new THREE.Group(); pn.name = 'panel ' + (i + 1) + (names[i] ? ' — ' + names[i] : ''); g.add(pn);
      pn.add(put(box(w * 0.995, H, D * 0.985, M, 'cubicle'), x, 0, -D * 0.0075)); pn.add(put(box(w * 0.995, 0.08, D * 0.985, 'dark', 'base frame'), x, -H / 2 + 0.04, 0));
      pn.add(put(box(w * 0.8, 0.02, D * 0.3, M, 'pressure-relief flap'), x, H / 2 + 0.01, -D * 0.2));
      const door = (y0, y1, name, hinge) => { const dg = new THREE.Group(); dg.name = name + ' (door)'; dg.position.set(x - w / 2 + 0.012, (y0 + y1) / 2, zF + 0.012); pn.add(dg); dg.add(put(box(w - 0.024, y1 - y0 - 0.01, 0.02, M, name), (w - 0.024) / 2, 0, 0)); dg.add(put(box(0.02, 0.12, 0.03, 'dark', 'door handle'), w - 0.07, 0, 0.02)); return dg; };
      for (let c = 0; c < 3; c++) pn.add(put(cyl(0.025, 0.4, 'y', 'dark', 'cable'), x + (c - 1) * 0.12, -H / 2 + 0.2, -D * 0.1));
      mports['cable' + (i + 1)] = { pos: v3(x, -H / 2, -D * 0.1), dir: v3(0, -1, 0) };
      if (!lv) {
        const lvDoor = door(H / 2 - 0.6, H / 2 - 0.02, 'low-voltage compartment');
        lvDoor.add(put(box(0.16, 0.13, 0.03, 'plasticDark', 'protection relay'), w * 0.3, 0.06, 0.02)); lvDoor.add(put(box(0.1, 0.1, 0.02, 'white', 'meter'), w * 0.62, 0.08, 0.02));
        [['red', 0.25], ['green', 0.4], ['white', 0.55]].forEach(([c, f]) => lvDoor.add(put(cyl(0.012, 0.02, 'z', c, c + ' indicator lamp'), w * f, -0.15, 0.02)));
        const bDoor = door(-0.2, H / 2 - 0.62, 'circuit-breaker compartment');
        bDoor.add(put(box(w * 0.4, 0.3, 0.005, 'glass', 'viewing window'), w * 0.45, 0.25, 0.012)); bDoor.add(put(box(0.04, 0.02, 0.012, 'dark', 'racking slot'), w * 0.45, -0.25, 0.012));
        bDoor.add(put(box(w - 0.03, 0.012, 0.004, 'dark', 'mimic busbar'), (w - 0.024) / 2, 0.55, 0.012)); bDoor.add(put(box(0.012, 0.5, 0.004, 'dark', 'mimic line'), w * 0.2, 0.3, 0.012)); bDoor.add(put(box(0.05, 0.05, 0.005, 'green', 'mimic breaker (open)'), w * 0.2, 0.25, 0.014));
        door(-H / 2 + 0.1, -0.22, 'cable compartment cover');
        const vcb = new THREE.Group(); vcb.name = 'vacuum circuit breaker ' + (i + 1) + ' (withdrawable)'; vcb.position.set(x, 0.25, D * 0.05); pn.add(vcb); solid.push(vcb);
        vcb.add(put(box(w * 0.7, 0.55, D * 0.35, 'plasticDark', 'breaker mechanism'), 0, 0, D * 0.05)); for (let c = 0; c < 3; c++) { const xx = (c - 1) * w * 0.2; vcb.add(put(cyl(0.05, 0.28, 'y', 'ceramic', 'vacuum interrupter'), xx, 0.05, -D * 0.17)); [0.16, -0.06].forEach((yy) => vcb.add(put(cyl(0.018, D * 0.2, 'z', 'copper', 'primary contact arm'), xx, yy, -D * 0.3))); }
        [-1, 1].forEach((sg) => [-1, 1].forEach((sz) => vcb.add(put(cylX(0.04, 0.03, 0, 'dark', 'wheel'), sg * w * 0.32, -0.3, sz * D * 0.12))));
        if (i === openI) anims.push(cycleAnim([{ node: bDoor, rot: [v3(0, 1, 0), -1.75], shape: (u) => (u < 0.2 ? ez(u / 0.2) : u < 0.8 ? 1 : ez(1 - (u - 0.8) / 0.2)) }, { node: vcb, move: [v3(0, 0, 1), D * 0.42], shape: (u) => (u < 0.25 ? 0 : u < 0.45 ? ez((u - 0.25) / 0.2) : u < 0.55 ? 1 : u < 0.75 ? ez(1 - (u - 0.55) / 0.2) : 0) }]));
        pieces.push({ node: vcb, off: v3(0, 0, D * 0.75) });
        if (i === 0) { lab(sub, v3(x, H / 2 - 0.3, zF + 0.1), 'protection relay + meters', null); lab(sub, v3(x, 0.25, zF + 0.15), 'circuit breaker (withdrawable)', null); lab(sub, v3(x, -H / 2 + 0.4, zF + 0.1), 'cable compartment', null); }
      } else {
        if (i === 0) { const acb = door(H / 2 - 0.9, H / 2 - 0.05, 'air circuit breaker'); acb.add(put(box(w * 0.7, 0.55, 0.12, 'plasticDark', 'ACB fascia'), (w - 0.024) / 2, 0, 0.06)); [['green', -0.12], ['red', 0.12]].forEach(([c, dx]) => acb.add(put(cyl(0.018, 0.02, 'z', c, c === 'green' ? 'ON push button' : 'OFF push button'), (w - 0.024) / 2 + dx, 0.1, 0.13))); acb.add(put(box(0.08, 0.03, 0.04, 'dark', 'charging handle'), (w - 0.024) / 2, -0.12, 0.14)); door(-H / 2 + 0.1, H / 2 - 0.95, 'incomer cable compartment'); if (i === openI) anims.push(cycleAnim([{ node: acb, rot: [v3(0, 1, 0), -1.6] }])); lab(sub, v3(x, H / 2 - 0.45, zF + 0.2), 'air circuit breaker (incomer)', null); }
        else { const hM = (H - 0.15) / 4; for (let m = 0; m < 4; m++) { const y0 = -H / 2 + 0.1 + m * hM, dr = door(y0, y0 + hM - 0.01, 'feeder module ' + (m + 1)); dr.add(put(box(0.05, 0.08, 0.03, 'red', 'MCCB handle'), w * 0.4, 0, 0.02)); dr.add(put(box(0.06, 0.04, 0.005, 'white', 'label'), w * 0.65, 0.04, 0.012)); if (i === openI && m === 3) anims.push(cycleAnim([{ node: dr, rot: [v3(0, 1, 0), -1.6] }])); } if (i === 1) lab(sub, v3(x, 0, zF + 0.1), 'feeder modules (MCCBs)', null); }
      }
      lab(sub, v3(x, H / 2 + 0.12, zF), names[i] || (i === 0 ? 'Incomer' : 'Feeder ' + i), null);
    }
    lab(sub, v3(0, H / 2 - 0.3, -D / 2 + 0.3), 'main busbars (copper, L1 L2 L3)', null);
    mports.busduct = { pos: v3(-W / 2 + w / 2, H / 2, -D * 0.25), dir: v3(0, 1, 0) };
    return { g, subLabels: sub, pieces, anims, solid, mports };
  };

  // ================= components, batch 2 (9 Dec): heat exchangers · screw compressor · transformer · capacitor bank · overhead crane · steam trap =================
  Object.assign(MDEF, { oil: [0x7a5a2a, 0.1, 0.5], porcelain: [0x8a5a3c, 0.05, 0.25], epoxy: [0x3c4a3a, 0.1, 0.5], gasket: [0x22242a, 0, 0.9], rope: [0x55595e, 0.7, 0.5], hook: [0xf2b705, 0.3, 0.45], tx: [0x6f7f73, 0.3, 0.5], ral7035: [0xc9ccc6, 0.15, 0.55] });
  // studs with hex nuts on a bolt circle: ring around `axis` ('x'|'y'|'z') at centre c, radius R; nuts on the +axis side (both: also on the -axis side)
  function boltRing(axis, c, R, n, d, L, both, k) {
    const gs = [];
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * TAU, x = R * Math.cos(a), z = R * Math.sin(a);
      const st = new THREE.CylinderGeometry(d / 2, d / 2, L, 6); st.translate(x, 0, z); gs.push(st);
      [1].concat(both ? [-1] : []).forEach((sg) => { const nt = hexGeo(1.6 * d, 0.8 * d); nt.translate(x, sg * (L / 2 - 0.4 * d), z); gs.push(nt); });
    }
    const g = merge(gs); if (axis === 'x') g.rotateZ(-Math.PI / 2); else if (axis === 'z') g.rotateX(Math.PI / 2);
    g.translate(c.x, c.y, c.z); return mesh(g, k || 'dark', 'bolts');
  }
  // a row of hex bolt heads (for covers, lids, splice plates): points along a list, head axis = dir
  function boltHeads(pts, dir, d, k) {
    const gs = []; pts.forEach((p0) => { const h = hexGeo(1.6 * d, 0.65 * d); const q0 = new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), dir.clone().normalize()); h.applyQuaternion(q0); h.translate(p0.x + dir.x * 0.32 * d, p0.y + dir.y * 0.32 * d, p0.z + dir.z * 0.32 * d); gs.push(h); });
    return gs.length ? mesh(merge(gs), k || 'dark', 'bolt heads') : new THREE.Group();
  }
  // flange with bolts on a nozzle: disc of radius rf on axis `dir` at point p
  function nozzle(g, p, dir, r, len, k, name) {
    const d = dir.clone().normalize(), n = new THREE.Group(); n.name = name; g.add(n);
    const pipe = cyl(r, len, 'y', k, name); alignY(pipe, d); pipe.position.copy(p).addScaledVector(d, -len / 2); n.add(pipe);
    const rf = r * 1.9 + 0.02, tf = Math.max(0.012, r * 0.25), f = cyl(rf, tf, 'y', k, name + ' flange', 28); alignY(f, d); f.position.copy(p).addScaledVector(d, -tf / 2); n.add(f);
    const nb = r < 0.04 ? 4 : r < 0.12 ? 8 : 12, bm = boltRing('y', v3(0, 0, 0), (rf + r) / 2 + 0.004, nb, Math.max(0.008, r * 0.22), tf + 0.03, true);
    alignY(bm, d); bm.position.copy(p).addScaledVector(d, -tf / 2); n.add(bm);
    return { pos: p.clone(), dir: d };
  }
  // coloured dots that flow along a path; the colour changes in steps from cA to cB (seamless loop in the running animation)
  function flowDots(g, pts, cA, cB, nSeg, r, spacing, name, shift) {
    const P = polyPath(pts), sets = [], geo = new THREE.SphereGeometry(r, 8, 6);
    for (let k = 0; k < nSeg; k++) {
      const d0 = (k / nSeg) * P.L, d1 = ((k + 1) / nSeg) * P.L, seg = []; for (let i = 0; i <= 12; i++) seg.push(P.at(d0 + ((d1 - d0) * i) / 12).p);
      const SP = polyPath(seg), n = Math.max(2, Math.round(SP.L / spacing)), col = '#' + new THREE.Color(cA).lerp(new THREE.Color(cB), nSeg > 1 ? k / (nSeg - 1) : 0).getHexString(), m = fluidMat(col, 0.9, 0.7, 'fluid ' + name);
      const objs = []; for (let j = 0; j < n; j++) { const o = new THREE.Mesh(geo, m); o.name = name + ' ' + (k + 1) + '.' + (j + 1); g.add(o); objs.push(o); }
      const fade = Math.min(r * 2, SP.L / 4); rideStart(objs, SP, false, false, fade); sets.push({ objs, SP, fade });
    }
    return { clip: 'run', make: (T) => [].concat(...sets.map((s) => rideTracks(s.objs, s.SP, false, shift || 2, T, false, s.fade))) };
  }
  const iBeam = (len, h, b, k, name) => { const g = new THREE.Group(); g.name = name; const tf = Math.max(0.008, h * 0.07), tw = Math.max(0.006, h * 0.045); g.add(put(box(len, tf, b, k, name + ' top flange'), 0, h / 2 - tf / 2, 0), put(box(len, tf, b, k, name + ' bottom flange'), 0, -h / 2 + tf / 2, 0), box(len, h - 2 * tf, tw, k, name + ' web')); return g; };
  // porcelain bushing with sheds along +y from 0 to h
  function bushing(h, r, sheds, k) {
    const pts = [[0, 0], [r * 1.25, 0], [r * 1.25, h * 0.12], [r, h * 0.14]]; const n = Math.max(3, sheds);
    for (let i = 0; i < n; i++) { const y = h * 0.16 + (i * h * 0.74) / n; pts.push([r, y], [r * (i % 2 ? 1.55 : 1.85), y + h * 0.03], [r, y + h * 0.06]); }
    pts.push([r * 0.9, h * 0.94], [r * 0.45, h * 0.96], [r * 0.45, h], [0, h]);
    const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 20), mat(k || 'porcelain')); m.name = 'bushing'; return m;
  }

  // ---------- shell-and-tube heat exchanger (TEMA fixed tubesheet, horizontal along x; channel at -x) ----------
  B.heat_exchanger = (p, s, q) => {
    const L = Math.max(0.6, num(s[0], 4)), D = Math.max(0.15, num(s[1], 0.6)), R = D / 2, passes = [1, 2, 4].includes(+q.passes) ? +q.passes : 2, nb = Math.max(2, Math.round(num(q.baffles, 6))), M = q.material || 'steel';
    const g = new THREE.Group(), sub = [], pieces = [], anims = [], solid = [], mports = {}, paths = {};
    const Lc = Math.max(0.2, 0.55 * D), x0 = -L / 2, x1 = L / 2, xs0 = x0 + Lc, rf = R * 1.16, tf = Math.max(0.03, 0.07 * D), nBolt = Math.max(8, Math.min(48, Math.round((TAU * R) / 0.11 / 2) * 2)), db = Math.max(0.012, 0.03 * D);
    const shell = piece(g, 'shell'), chan = piece(g, 'channel (tube-side head)'), rear = piece(g, 'rear head');
    shell.add(cylX(R, x1 - xs0 - 0.02, (xs0 + x1) / 2, M, 'shell', 40));
    // girth flanges + bolts at the channel joint, channel, cover
    shell.add(cylX(rf, tf, xs0 + tf / 2, M, 'shell flange', 48)); chan.add(cylX(rf, tf, xs0 - tf / 2, M, 'channel flange', 48));
    chan.add(boltRing('x', v3(xs0, 0, 0), (rf + R) / 2 + 0.005, nBolt, db, 2 * tf + 0.04, true));
    chan.add(cylX(R, Lc - 2 * tf, xs0 - Lc / 2, M, 'channel barrel', 40)); chan.add(cylX(rf, tf, x0 + tf * 1.5, M, 'channel flange (cover side)', 48)); chan.add(cylX(rf, tf, x0 + tf / 2, M, 'channel cover', 48));
    chan.add(boltRing('x', v3(x0 + tf, 0, 0), (rf + R) / 2 + 0.005, nBolt, db, 2 * tf + 0.04, true));
    const dh = new THREE.Mesh(new THREE.SphereGeometry(R, 32, 12, 0, TAU, 0, Math.PI / 2), mat(M)); dh.scale.set(1, 0.5, 1); dh.rotation.z = -Math.PI / 2; dh.position.x = x1 - 0.02; dh.name = 'rear dished head'; rear.add(dh);
    // tubesheets, tubes, baffles, tie rods (inside)
    const inner = new THREE.Group(); inner.name = 'tube bundle (inside)'; g.add(inner); solid.push(inner);
    [xs0 + 0.01, x1 - 0.03].forEach((x) => inner.add(cylX(R * 0.98, 0.03, x, 'steel', 'tubesheet', 40)));
    const rt = Math.max(0.008, D * 0.022), pitch = rt * 3.2, tubes = [];
    for (let yy = -R * 0.8; yy <= R * 0.8; yy += pitch * 0.866) for (let zz = -R * 0.8; zz <= R * 0.8; zz += pitch) { const zz2 = zz + (Math.round(yy / (pitch * 0.866)) % 2 ? pitch / 2 : 0); if (yy * yy + zz2 * zz2 < (R * 0.82) ** 2 && tubes.length < 160) tubes.push([yy, zz2]); }
    const tg = tubes.map(([yy, zz]) => { const c = new THREE.CylinderGeometry(rt, rt, x1 - xs0 - 0.04, 8); c.rotateZ(Math.PI / 2); c.translate((xs0 + x1) / 2 - 0.01, yy, zz); return c; });
    inner.add(mesh(merge(tg), 'copper', 'tubes (' + tubes.length + ' shown)'));
    const bsh = new THREE.Shape(); bsh.absarc(0, 0, R * 0.97, Math.PI * 0.5 - 1.2, Math.PI * 0.5 + 1.2, true); bsh.closePath();
    for (let i = 0; i < nb; i++) { const x = xs0 + ((i + 1) * (x1 - xs0)) / (nb + 1), bg = new THREE.ExtrudeGeometry(bsh, { depth: 0.012, bevelEnabled: false, curveSegments: 24 }); bg.rotateY(Math.PI / 2); if (i % 2) bg.rotateX(Math.PI); bg.translate(x, 0, 0); inner.add(mesh(bg, 'dark', 'segmental baffle ' + (i + 1))); }
    [[R * 0.55, 0], [-R * 0.55, 0], [0, R * 0.6]].forEach(([yy, zz]) => { const c = cylX(0.008 + D * 0.008, x1 - xs0, (xs0 + x1) / 2, 'steel', 'tie rod', 8); c.position.y = yy; c.position.z = zz; inner.add(c); });
    if (passes > 1) chan.add(put(box(Lc - 2 * tf, 0.012, D * 0.96, 'steel', 'pass partition plate'), xs0 - Lc / 2, 0, 0));
    // nozzles with flanges and bolts
    const rn = Math.max(0.03, D * 0.16);
    mports.tube_in = nozzle(chan, v3(xs0 - Lc / 2, passes > 1 ? -R - 0.25 * D : R + 0.25 * D, 0), v3(0, passes > 1 ? -1 : 1, 0), rn, 0.25 * D + 0.05, M, 'tube-side inlet nozzle');
    mports.tube_out = passes > 1 ? nozzle(chan, v3(xs0 - Lc / 2, R + 0.25 * D, 0), v3(0, 1, 0), rn, 0.25 * D + 0.05, M, 'tube-side outlet nozzle') : nozzle(rear, v3(x1 - 0.1 * D, R + 0.25 * D, 0), v3(0, 1, 0), rn, 0.25 * D + 0.05, M, 'tube-side outlet nozzle');
    mports.shell_in = nozzle(shell, v3(xs0 + 0.3 * D, R + 0.25 * D, 0), v3(0, 1, 0), rn * 1.1, 0.25 * D + 0.05, M, 'shell-side inlet nozzle');
    mports.shell_out = nozzle(shell, v3(x1 - 0.4 * D, -R - 0.25 * D, 0), v3(0, -1, 0), rn * 1.1, 0.25 * D + 0.05, M, 'shell-side outlet nozzle');
    // saddles with anchor bolts, lifting lugs, nameplate
    const yF = -R - Math.max(0.15, 0.35 * D);
    [x0 + Lc + 0.2 * (L - Lc), x1 - 0.2 * (L - Lc)].forEach((x) => { const sd = new THREE.Group(); sd.name = 'saddle'; g.add(sd); sd.add(put(box(0.12 + 0.05 * D, -yF - R * 0.55, D * 0.85, 'dark', 'saddle web'), x, (yF - R * 0.55) / 2, 0)); sd.add(put(box(0.2 + 0.08 * D, 0.02, D, 'dark', 'saddle base plate'), x, yF + 0.01, 0)); sd.add(boltHeads([v3(x - 0.06, yF + 0.02, -D * 0.4), v3(x + 0.06, yF + 0.02, -D * 0.4), v3(x - 0.06, yF + 0.02, D * 0.4), v3(x + 0.06, yF + 0.02, D * 0.4)], v3(0, 1, 0), 0.02)); });
    [xs0 + 0.15 * L, x1 - 0.15 * L].forEach((x) => shell.add(put(box(0.03, 0.08 + 0.05 * D, 0.012, M, 'lifting lug'), x, R + 0.03, 0)));
    shell.add(put(box(0.16, 0.1, 0.004, 'white', 'nameplate'), (xs0 + x1) / 2, 0.1 * R, R + 0.002));
    pieces.push({ node: chan, off: v3(-0.6 * D - 0.2, 0, 0) }, { node: rear, off: v3(0.4 * D, 0, 0) }, { node: inner, off: v3(0, 0, 0) });
    // flows: tube side (cold → warm) and shell side (hot → cooled) zig-zag past the baffles
    const tubeY = passes > 1 ? -R * 0.45 : 0, tPts = [mports.tube_in.pos.clone(), v3(xs0 - Lc / 2, tubeY, 0), v3(x1 - 0.04, tubeY, R * 0.3)];
    if (passes > 1) tPts.push(v3(x1 - 0.04, R * 0.45, R * 0.3), v3(xs0 - Lc / 2, R * 0.45, 0)); tPts.push(passes > 1 ? mports.tube_out.pos.clone() : v3(x1 - 0.1 * D, R * 0.3, 0), passes > 1 ? mports.tube_out.pos.clone() : mports.tube_out.pos.clone());
    const sPts = [mports.shell_in.pos.clone(), v3(xs0 + 0.3 * D, R * 0.6, -R * 0.55)]; for (let i = 0; i < nb; i++) { const x = xs0 + ((i + 1) * (x1 - xs0)) / (nb + 1); sPts.push(v3(x - 0.05, i % 2 ? R * 0.75 : -R * 0.75, -R * 0.55), v3(x + 0.05, i % 2 ? R * 0.75 : -R * 0.75, -R * 0.55)); } sPts.push(v3(x1 - 0.4 * D, -R * 0.6, -R * 0.55), mports.shell_out.pos.clone());
    paths.tube = tPts; paths.shell = sPts;
    if (q.flows !== false) { const fl = new THREE.Group(); fl.name = 'flows (tube side, shell side)'; g.add(fl); const cT = q.tubeColor || '#38b6ff', cT2 = q.tubeColorOut || '#ff9a3d', cS = q.shellColor || '#ff4d00', cS2 = q.shellColorOut || '#8a8a8a'; anims.push(flowDots(fl, tPts, cT, cT2, 4, rt * 1.8, 0.12, 'tube-side fluid', 2), flowDots(fl, sPts, cS, cS2, 4, rt * 2.2, 0.15, 'shell-side fluid', 2)); }
    lab(sub, v3(xs0 - Lc / 2, R + 0.1, R * 0.5), 'channel + pass partition', chan); lab(sub, v3(0, R + 0.12, R * 0.6), 'shell', null); lab(sub, v3(x1 - 0.3 * L, -R * 0.2, R + 0.05), 'tubes + segmental baffles (inside)', null);
    lab(sub, v3(xs0, R * 1.25, 0), 'girth flange: ' + nBolt + ' studs + nuts', null); lab(sub, v3(x1, -R * 0.2, 0), 'rear head', rear);
    return { g, subLabels: sub, pieces, anims, solid, mports, path: tPts, paths };
  };

  // ---------- plate heat exchanger: frame plate at -x (4 ports), pressure plate at +x, plates between ----------
  B.plate_hx = (p, s, q) => {
    const W = num(s[0], 0.5), H = num(s[1], 1.2), Lp = num(s[2], 0.5), n = Math.max(6, Math.min(120, Math.round(num(q.plates, Lp / 0.006)))), g = new THREE.Group(), sub = [], anims = [], solid = [], mports = {}, M = q.material || 'pump';
    const xF = -Lp / 2 - 0.05, xP = Lp / 2 + 0.04, pitch = Lp / n, rp = Math.max(0.025, W * 0.09);
    g.add(put(box(0.06, H * 1.12, W * 1.25, M, 'fixed frame plate'), xF, 0, 0)); g.add(put(box(0.05, H * 1.1, W * 1.2, M, 'pressure plate (moves to open)'), xP, 0, 0));
    const xEnd = xP + Math.max(0.4, Lp * 0.8); g.add(put(box(xEnd - xF, 0.05, 0.05, 'steel', 'carrying bar (top)'), (xF + xEnd) / 2, H * 0.58, 0)); g.add(put(box(xEnd - xF, 0.04, 0.04, 'steel', 'guide bar (bottom)'), (xF + xEnd) / 2, -H * 0.58, 0)); g.add(put(box(0.06, H * 1.25, 0.12, M, 'support column'), xEnd, -0.02, 0));
    const pg = []; for (let i = 0; i < n; i++) { const b = new THREE.BoxGeometry(pitch * 0.5, H, W); b.translate(-Lp / 2 + (i + 0.5) * pitch, 0, 0); pg.push(b); }
    const pack = new THREE.Group(); pack.name = 'plate pack (' + n + ' plates)'; g.add(pack); pack.add(mesh(merge(pg), 'steel', 'plates'));
    const gk = []; for (let i = 0; i < n; i++) { const b = new THREE.BoxGeometry(pitch * 0.45, H * 1.004, W * 1.004); b.translate(-Lp / 2 + (i + 1) * pitch - pitch * 0.25, 0, 0); gk.push(b); } pack.add(mesh(merge(gk), 'gasket', 'gaskets'));
    // tightening bolts: long threaded rods with nuts on both plates
    const rods = []; [[H * 0.53, W * 0.66], [-H * 0.53, W * 0.66], [H * 0.53, -W * 0.66], [-H * 0.53, -W * 0.66], [0, W * 0.66], [0, -W * 0.66]].forEach(([y, z]) => { const c = new THREE.CylinderGeometry(0.012, 0.012, xEnd - xF - 0.2, 8); c.rotateZ(Math.PI / 2); c.translate((xF + xP) / 2 + 0.05, y, z); rods.push(c); [xF - 0.045, xP + 0.04].forEach((x) => { const nt = hexGeo(0.045, 0.035); nt.rotateZ(Math.PI / 2); nt.translate(x, y, z); rods.push(nt); }); });
    g.add(mesh(merge(rods), 'dark', 'tightening bolts + nuts'));
    // four ports on the frame plate
    const ports = { hot_in: [H * 0.38, W * 0.3], hot_out: [-H * 0.38, W * 0.3], cold_in: [-H * 0.38, -W * 0.3], cold_out: [H * 0.38, -W * 0.3] };
    Object.entries(ports).forEach(([k, [y, z]]) => { mports[k] = nozzle(g, v3(xF - 0.03 - 0.15, y, z), v3(-1, 0, 0), rp, 0.15, M, k.replace('_', ' ') + ' port'); });
    const fl = new THREE.Group(); fl.name = 'flows (hot, cold)'; g.add(fl);
    const hot = [mports.hot_in.pos.clone(), v3(-Lp / 2, H * 0.38, W * 0.3), v3(0, H * 0.3, W * 0.15), v3(Lp / 2 - 0.02, -H * 0.3, W * 0.15), v3(0, -H * 0.38, W * 0.3), v3(-Lp / 2, -H * 0.38, W * 0.3), mports.hot_out.pos.clone()];
    const cold = [mports.cold_in.pos.clone(), v3(-Lp / 2, -H * 0.38, -W * 0.3), v3(0, -H * 0.3, -W * 0.15), v3(Lp / 2 - 0.02, H * 0.3, -W * 0.15), v3(0, H * 0.38, -W * 0.3), v3(-Lp / 2, H * 0.38, -W * 0.3), mports.cold_out.pos.clone()];
    if (q.flows !== false) anims.push(flowDots(fl, hot, q.hotColor || '#ff4d00', q.hotColorOut || '#ffb27a', 4, rp * 0.35, 0.09, 'hot fluid', 2), flowDots(fl, cold, q.coldColor || '#1e8bff', q.coldColorOut || '#a3d8ff', 4, rp * 0.35, 0.09, 'cold fluid', 2));
    lab(sub, v3(xF, H * 0.62, 0), 'fixed frame plate (4 ports)', null); lab(sub, v3(0, H * 0.55, W * 0.55), n + ' corrugated plates + gaskets', null); lab(sub, v3(xP, -H * 0.6, W * 0.7), 'tightening bolts', null); lab(sub, v3(xEnd, H * 0.66, 0), 'carrying bar + support column', null);
    return { g, subLabels: sub, anims, solid, mports, path: hot, paths: { hot, cold } };
  };

  // ---------- oil-injected rotary screw compressor package (enclosure see-through); motor drives the airend along x ----------
  function rotorGeo(nL, R, len, wrap, male) {
    const ns = 56, nz = 28, pos = [], idx = [];
    const rad = (a) => (male ? R * (0.72 + 0.28 * Math.pow(Math.max(0, Math.cos((nL * a) / 2) ** 2), 0.7)) : R * (0.86 - 0.18 * Math.pow(Math.max(0, Math.cos((nL * a) / 2) ** 2), 2)));
    for (let k = 0; k <= nz; k++) { const z = (k / nz) * len - len / 2, tw = (male ? 1 : -1) * wrap * (k / nz); for (let i = 0; i < ns; i++) { const a = (i / ns) * TAU, r = rad(a); pos.push(z, r * Math.cos(a + tw), r * Math.sin(a + tw)); } }
    for (let k = 0; k < nz; k++) for (let i = 0; i < ns; i++) { const a = k * ns + i, b = k * ns + ((i + 1) % ns), c = a + ns, d = b + ns; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  B.screw_compressor = (p, s, q) => {
    const kw = num(q.kw, 55), g = new THREE.Group(), sub = [], pieces = [], anims = [], solid = [], mports = {};
    // layout along x: motor → airend → oil separator → cooler; the package grows to fit the motor for this power
    const mot = B.motor(p, [], { kw }), mb = new THREE.Box3().setFromObject(mot.g), mL = mb.max.x - mb.min.x, Ra = Math.max(0.07, Math.min(0.16, 0.012 * Math.sqrt(kw))), La = Ra * 4.2, rs0 = Math.max(0.12, Math.min(0.2, 0.025 * Math.sqrt(kw)));
    const Wneed = 0.1 + mL + 0.08 + La + 0.1 + 2 * rs0 + 0.12 + 0.3, W = Math.max(num(s[0], 0), Wneed), H = Math.max(num(s[1], 0), 1.3, (mb.max.y - mb.min.y) + 0.9), Dd = Math.max(num(s[2], 0), 0.9, (mb.max.z - mb.min.z) + 0.5);
    const yB = -H / 2;
    g.add(put(box(W, 0.1, Dd, 'dark', 'base frame'), 0, yB + 0.05, 0));
    const enc = new THREE.Group(); enc.name = 'enclosure (see-through)'; g.add(enc); if (q.enclosure !== false) { enc.add(put(box(W, H - 0.1, Dd, 'ghostcase', 'acoustic enclosure'), 0, 0.05, 0)); enc.add(put(box(W * 0.25, H * 0.3, 0.02, 'plastic', 'control panel'), W * 0.3, H * 0.15, Dd / 2 + 0.01)); enc.add(put(box(W * 0.12, H * 0.08, 0.01, 'dark', 'display'), W * 0.3, H * 0.22, Dd / 2 + 0.025)); enc.add(put(cyl(0.025, 0.02, 'z', 'red', 'emergency stop'), W * 0.38, H * 0.08, Dd / 2 + 0.03)); pieces.push({ node: enc, off: v3(0, H * 0.9, 0) }); }
    // motor (IEC by kW) and airend on the base
    mot.g.position.set(-W / 2 + 0.1 - mb.min.x, yB + 0.1 - mb.min.y, -Dd * 0.12); g.add(mot.g);
    const xA = mot.g.position.x + mb.max.x + 0.08, ya = mot.g.position.y;
    const air = new THREE.Group(); air.name = 'airend (two meshing screw rotors)'; air.position.set(xA + La / 2, ya, -Dd * 0.12); g.add(air);
    air.add(put(cylX(0.06, 0.12, 0, 'dark', 'coupling'), -La / 2 - 0.03, 0, 0));
    const cas = new THREE.Group(); cas.name = 'rotor casing (see-through)'; air.add(cas);
    cas.add(put(box(La, Ra * 2.6, Ra * 4.4, 'ghostcase', 'rotor housing'), 0, 0, Ra * 0.9));
    [-1, 1].forEach((sg) => { cas.add(put(box(0.04, Ra * 2.9, Ra * 4.7, 'pump', 'bearing cover'), sg * (La / 2 + 0.02), 0, Ra * 0.9)); const pts = []; for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; pts.push(v3(sg * (La / 2 + 0.04), Ra * 1.25 * Math.cos(a), Ra * 0.9 + Ra * 2.1 * Math.sin(a))); } cas.add(boltHeads(pts, v3(sg, 0, 0), 0.012)); });
    const male = new THREE.Group(); male.name = 'male rotor, 4 lobes (turning)'; air.add(male); male.add(mesh(rotorGeo(4, Ra, La * 0.92, Math.PI * 0.9, true), 'steel', 'male rotor')); male.add(cylX(Ra * 0.25, La + 0.1, 0, 'steel', 'male shaft'));
    const fem = new THREE.Group(); fem.name = 'female rotor, 6 flutes (turning)'; fem.position.z = Ra * 1.75; air.add(fem); fem.add(mesh(rotorGeo(6, Ra * 0.92, La * 0.92, Math.PI * 0.6, false), 'alu', 'female rotor')); fem.add(cylX(Ra * 0.22, La + 0.06, 0, 'steel', 'female shaft'));
    solid.push(male, fem);
    anims.push({ clip: 'run', make: (T) => [turnTrack(male, v3(1, 0, 0), 6, T), turnTrack(fem, v3(1, 0, 0), -4, T)] });
    // oil separator vessel with bolted cover, oil/air cooler with fan, intake filter, minimum-pressure valve
    const rs = rs0, xs = xA + La + 0.1 + rs, hs = H * 0.6, ys = yB + 0.1 + hs / 2, zs = Dd * 0.12;
    g.add(put(cyl(rs, hs, 'y', 'tank', 'oil separator vessel', 28), xs, ys, zs)); g.add(put(cyl(rs * 1.2, 0.03, 'y', 'tank', 'separator cover flange', 28), xs, ys + hs / 2 + 0.015, zs));
    g.add(boltRing('y', v3(xs, ys + hs / 2 + 0.015, zs), rs * 1.08, 12, 0.012, 0.06, false)); g.add(put(cyl(0.02, 0.12, 'z', 'glass', 'oil level sight glass'), xs, ys - hs * 0.25, zs + rs));
    const xc = W / 2 - 0.12; g.add(put(box(0.06, H * 0.55, Dd * 0.75, 'fin', 'oil + air cooler (finned)'), xc, yB + 0.1 + H * 0.35, 0));
    const fan = new THREE.Group(); fan.name = 'cooling fan (turning)'; fan.position.set(xc - 0.12, yB + 0.1 + H * 0.35, 0); g.add(fan); solid.push(fan); { const ring = new THREE.Mesh(new THREE.TorusGeometry(H * 0.22, 0.01, 6, 32), mat('steel')); ring.rotation.y = Math.PI / 2; ring.name = 'fan ring'; fan.add(ring); } for (let k = 0; k < 6; k++) { const b = box(0.01, H * 0.19, 0.08, 'fanp', 'fan blade'); b.position.y = 0; b.geometry.translate(0, H * 0.1, 0); b.rotation.x = (k / 6) * TAU; fan.add(b); }
    anims.push({ clip: 'run', make: (T) => [turnTrack(fan, v3(1, 0, 0), 8, T)] });
    g.add(put(cyl(0.09, 0.2, 'y', 'dark', 'air intake filter'), xA + La * 0.3, ya + Ra * 2 + 0.15, -Dd * 0.12)); g.add(put(cyl(0.05, 0.12, 'y', 'dark', 'intake valve'), xA + La * 0.3, ya + Ra * 1.6, -Dd * 0.12));
    mports.discharge = nozzle(g, v3(W / 2 + 0.12, yB + H * 0.75, Dd * 0.28), v3(1, 0, 0), 0.04, 0.2, 'steel', 'compressed-air outlet'); mports.intake = { pos: v3(xA + La * 0.3, ya + Ra * 2 + 0.25, -Dd * 0.12), dir: v3(0, 1, 0) };
    // air path: intake → rotors → separator → cooler → outlet
    const fl = new THREE.Group(); fl.name = 'air flow'; g.add(fl);
    if (q.flows !== false) anims.push(flowDots(fl, [mports.intake.pos.clone(), v3(xA + La * 0.3, ya + 0.02, -Dd * 0.12 + Ra * 0.9), v3(xA + La * 0.9, ya - 0.02, -Dd * 0.12 + Ra * 0.9), v3(xs, ys - hs * 0.2, zs), v3(xs, ys + hs * 0.45, zs), v3(xc - 0.04, yB + H * 0.75, zs * 0.5), mports.discharge.pos.clone()], '#d9f0ff', '#ff9a3d', 3, 0.018, 0.08, 'air', 3));
    lab(sub, v3(xA + La / 2, ya + Ra * 1.6, Dd * 0.2), 'airend: male + female screw rotors', null); lab(sub, v3(xs, ys + hs / 2 + 0.12, zs), 'oil separator', null); lab(sub, v3(xc, yB + H * 0.68, 0), 'oil + air cooler, fan', null); lab(sub, v3(mot.g.position.x, ya + 0.3, 0), 'motor ' + kw + ' kW (IEC ' + mot.frameName + ')', null); lab(sub, v3(W * 0.3, H * 0.33, Dd / 2), 'controller', null);
    return { g, subLabels: sub, pieces, anims, solid, mports, rotors: mot.rotors, turns: num(q.turns, 4) };
  };

  // ---------- oil-immersed power transformer (tank, radiators, conservator, bushings); HV side +z ----------
  B.transformer = (p, s, q) => {
    const W = num(s[0], 2.2), H = num(s[1], 1.8), Dd = num(s[2], 1.3), kva = num(q.kva, 1600), dry = /dry|cast/i.test(String(q.kind || '')), g = new THREE.Group(), sub = [], pieces = [], anims = [], solid = [], mports = {}, M = q.material || 'tx';
    const yB = -H / 2, core = new THREE.Group(); core.name = 'core + windings (inside)'; g.add(core); solid.push(core);
    const hc = H * 0.72, wl = W * 0.16, xs = [-W * 0.3, 0, W * 0.3];
    xs.forEach((x, i) => { core.add(put(box(wl * 0.55, hc, wl * 0.55, 'lam', 'core limb'), x, yB + 0.1 + hc / 2 + 0.05, 0)); core.add(put(cyl(wl * 0.55, hc * 0.72, 'y', 'copper', 'LV winding', 28), x, yB + 0.1 + hc / 2 + 0.05, 0)); core.add(put(mesh(shellGeo([[-hc * 0.38, wl * 0.92, wl * 0.66], [hc * 0.38, wl * 0.92, wl * 0.66]], 0, TAU, 28).body, dry ? 'epoxy' : 'copper', 'HV winding'), x, yB + 0.1 + hc / 2 + 0.05, 0)); });
    [yB + 0.15, yB + 0.15 + hc].forEach((y) => core.add(put(box(W * 0.78, wl * 0.6, wl * 0.55, 'lam', 'yoke'), 0, y, 0)));
    [yB + 0.15, yB + 0.15 + hc].forEach((y) => [-1, 1].forEach((sg) => { core.add(put(box(W * 0.82, wl * 0.35, 0.02, 'dark', 'core clamp'), 0, y, sg * wl * 0.32)); core.add(boltHeads([-0.38, -0.2, 0, 0.2, 0.38].map((f) => v3(W * f, y, sg * (wl * 0.32 + 0.01))), v3(0, 0, sg), 0.016)); }));
    if (dry) {
      g.add(put(box(W * 1.05, 0.12, Dd * 0.8, 'dark', 'base frame + wheels'), 0, yB + 0.06, 0));
      xs.forEach((x, i) => { g.add(put(bushing(0.12, 0.02, 2, 'epoxy'), x, yB + 0.15 + hc + 0.05, 0)); });
      lab(sub, v3(0, yB + hc + 0.4, 0), 'cast-resin dry-type transformer ' + kva + ' kVA', null);
    } else {
      const tank = new THREE.Group(); tank.name = 'tank'; g.add(tank);
      tank.add(put(box(W, H * 0.86, Dd, M, 'tank'), 0, yB + 0.12 + H * 0.43, 0)); const yLid = yB + 0.12 + H * 0.86;
      tank.add(put(box(W * 1.04, 0.04, Dd * 1.06, M, 'tank cover'), 0, yLid + 0.02, 0)); tank.add(put(box(W * 1.06, 0.03, Dd * 1.08, M, 'cover flange'), 0, yLid, 0));
      const bp = []; for (let i = 0; i <= 14; i++) { const x = -W * 0.5 + (i / 14) * W; bp.push(v3(x, yLid + 0.04, Dd * 0.51), v3(x, yLid + 0.04, -Dd * 0.51)); } for (let i = 1; i < 8; i++) { const z = -Dd * 0.5 + (i / 8) * Dd; bp.push(v3(W * 0.51, yLid + 0.04, z), v3(-W * 0.51, yLid + 0.04, z)); }
      tank.add(boltHeads(bp, v3(0, 1, 0), 0.014));
      tank.add(put(box(W * 1.1, 0.12, Dd * 0.9, 'dark', 'skid base'), 0, yB + 0.06, 0)); [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => tank.add(put(cyl(0.07, 0.06, 'x', 'dark', 'wheel'), sx * W * 0.4, yB + 0.07, sz * Dd * 0.35))));
      // radiator banks on both long sides (±z)
      const nr = Math.max(4, Math.round(W / 0.12)), hr = H * 0.62, yr = yB + 0.12 + H * 0.45;
      [-1, 1].forEach((sz) => { const rg = []; for (let i = 0; i < nr; i++) { const x = -W * 0.42 + (i / (nr - 1)) * W * 0.84, b = new THREE.BoxGeometry(0.012, hr, Dd * 0.32); b.translate(x, yr, sz * (Dd / 2 + 0.04 + Dd * 0.16)); rg.push(b); } const rm = mesh(merge(rg), M, 'radiator fins'); tank.add(rm); [yr + hr / 2, yr - hr / 2].forEach((y) => { tank.add(put(cylX(0.035, W * 0.86, 0, M, 'radiator header'), 0, y, sz * (Dd / 2 + 0.04 + Dd * 0.16))); tank.add(put(cyl(0.035, 0.12, 'z', M, 'radiator valve stub'), -W * 0.42, y, sz * (Dd / 2 + 0.04))); }); });
      // conservator with oil gauge, Buchholz relay, breather
      const yC = yLid + 0.55, rC = Math.max(0.15, Dd * 0.17); tank.add(put(cylX(rC, W * 0.6, 0, M, 'conservator', 28), -W * 0.15, yC, -Dd * 0.3)); [-1, 1].forEach((sg) => tank.add(put(box(0.06, yC - yLid, 0.06, M, 'conservator support'), -W * 0.15 + sg * W * 0.25, (yC + yLid) / 2, -Dd * 0.3)));
      tank.add(put(cylX(rC * 0.45, 0.02, 0, 'white', 'oil level gauge'), W * 0.15 + 0.01, yC, -Dd * 0.3)); tank.add(put(cyl(0.025, 0.4, 'y', M, 'pipe to tank'), -W * 0.38, yLid + 0.22, -Dd * 0.3)); tank.add(put(box(0.12, 0.1, 0.1, 'dark', 'Buchholz relay'), -W * 0.38, yLid + 0.25, -Dd * 0.3));
      tank.add(put(cyl(0.05, 0.18, 'y', 'glass', 'silica-gel breather'), -W * 0.48, yC - 0.3, -Dd * 0.3));
      // bushings: 3 HV (tall) +z, 4 LV (short) -z
      xs.forEach((x, i) => { const hb = Math.max(0.35, Math.min(1.4, H * 0.3)), b = bushing(hb, 0.035 + hb * 0.02, 6); b.position.set(x, yLid + 0.04, Dd * 0.28); b.name = 'HV bushing ' + 'UVW'[i]; tank.add(b); mports['hv' + (i + 1)] = { pos: v3(x, yLid + 0.04 + hb, Dd * 0.28), dir: v3(0, 1, 0) }; });
      [-0.36, -0.12, 0.12, 0.36].forEach((f, i) => { const b = bushing(0.22, 0.03, 3); b.position.set(W * f, yLid + 0.04, -Dd * 0.1); b.name = 'LV bushing ' + ['n', 'u', 'v', 'w'][i]; tank.add(b); });
      tank.add(put(box(0.25, 0.3, 0.14, M, 'tap changer drive'), W * 0.52, yLid - 0.35, 0)); tank.add(put(cyl(0.06, 0.03, 'x', 'red', 'tap changer handle'), W * 0.52 + 0.08, yLid - 0.35, 0));
      tank.add(put(box(0.3, 0.2, 0.005, 'white', 'rating plate'), -W * 0.2, yB + H * 0.45, Dd / 2 + 0.003)); tank.add(put(box(0.08, 0.04, 0.02, 'copper', 'earthing pad'), W * 0.45, yB + 0.25, Dd / 2 + 0.01));
      tank.add(put(cyl(0.05, 0.03, 'z', 'white', 'oil temperature indicator'), W * 0.3, yB + H * 0.6, Dd / 2 + 0.015)); tank.add(put(cyl(0.03, 0.08, 'z', M, 'drain valve'), -W * 0.42, yB + 0.22, Dd / 2 + 0.04));
      pieces.push({ node: tank, off: v3(0, H * 0.9, 0) });
      // oil circulation: hot oil rises in the tank, enters the radiators at the top, cools on the way down
      const fl = new THREE.Group(); fl.name = 'oil circulation'; g.add(fl); const zr = Dd / 2 + 0.04 + Dd * 0.16;
      if (q.flows !== false) [-1, 1].forEach((sz) => anims.push(flowDots(fl, [v3(-W * 0.1, yB + 0.3, sz * Dd * 0.3), v3(-W * 0.1, yr + hr / 2 - 0.05, sz * Dd * 0.35), v3(W * 0.2, yr + hr / 2, sz * zr), v3(W * 0.2, yr - hr / 2, sz * zr), v3(-W * 0.1, yr - hr / 2, sz * Dd * 0.35), v3(-W * 0.1, yB + 0.3, sz * Dd * 0.3)], '#ff8a2a', '#7a5a2a', 4, 0.035, 0.3, 'oil', 1)));
      lab(sub, v3(0, yLid + Math.max(0.45, Math.min(1.5, H * 0.33)), Dd * 0.28), 'HV bushings', null); lab(sub, v3(0, yLid + 0.45, -Dd * 0.1), 'LV bushings', null); lab(sub, v3(-W * 0.15, yC + rC + 0.1, -Dd * 0.3), 'conservator + oil gauge', null); lab(sub, v3(W * 0.3, yr, Dd * 0.85), 'radiators', null);
      lab(sub, v3(-W * 0.38, yLid + 0.4, -Dd * 0.45), 'Buchholz relay', null); lab(sub, v3(W * 0.55, yLid - 0.15, 0), 'tap changer', null); lab(sub, v3(0, yB + hc * 0.6, Dd * 0.4), 'core + windings (inside, in oil)', null);
    }
    mports.lv = { pos: v3(0, yB + H, -Dd * 0.1), dir: v3(0, 1, 0) }; mports.hv = mports.hv2 || { pos: v3(0, yB + H, 0), dir: v3(0, 1, 0) };
    return { g, subLabels: sub, pieces, anims, solid, mports };
  };

  // ---------- automatic power-factor capacitor bank (cubicle, front +z, door with window) ----------
  B.capacitor_bank = (p, s, q) => {
    const W = num(s[0], 0.8), H = num(s[1], 2.0), Dd = num(s[2], 0.6), steps = Math.max(2, Math.min(12, Math.round(num(q.steps, 6)))), kvar = num(q.kvar, 50), g = new THREE.Group(), sub = [], anims = [], solid = [], mports = {};
    g.add(put(box(W, H, Dd, 'ral7035', 'cubicle'), 0, 0, -0.01)); g.add(put(box(W, 0.08, Dd, 'dark', 'plinth'), 0, -H / 2 + 0.04, 0));
    const door = new THREE.Group(); door.name = 'door'; door.position.set(-W / 2 + 0.01, 0, Dd / 2 + 0.01); g.add(door);
    door.add(put(box(W - 0.02, H * 0.25, 0.02, 'ral7035', 'door (upper)'), W / 2, H * 0.36, 0)); door.add(put(box(W - 0.02, H * 0.08, 0.02, 'ral7035', 'door (lower)'), W / 2, -H * 0.44, 0)); door.add(put(box(W - 0.02, H * 0.64, 0.008, 'glass', 'door window'), W / 2, -H * 0.08, 0)); [-1, 1].forEach((sg) => door.add(put(box(0.04, H * 0.64, 0.022, 'ral7035', 'door frame'), W / 2 + sg * (W / 2 - 0.03), -H * 0.08, 0)));
    door.add(put(box(0.14, 0.14, 0.04, 'plasticDark', 'PF controller'), W * 0.35, H * 0.38, 0.02)); door.add(put(box(0.09, 0.04, 0.005, 'green', 'controller display'), W * 0.35, H * 0.4, 0.043));
    const lamps = []; for (let k = 0; k < steps; k++) { const l = put(cyl(0.012, 0.015, 'z', 'yellow', 'step lamp ' + (k + 1)), W * 0.15 + (k * W * 0.7) / (steps - 1), H * 0.29, 0.02); door.add(l); lamps.push(l); }
    door.add(put(box(0.02, 0.12, 0.03, 'dark', 'door handle'), W - 0.06, H * 0.1, 0.02));
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sy]) => g.add(put(box(0.12, 0.08, 0.01, 'dark', 'vent grille'), sx * W * 0.3, sy > 0 ? H * 0.45 : -H * 0.38, Dd / 2 + 0.005)));
    // inside: busbars, step contactors, fuses, capacitor cans, detuning reactors
    const bus = new THREE.Group(); bus.name = 'busbars'; g.add(bus); solid.push(bus); for (let k = 0; k < 3; k++) bus.add(put(box(W * 0.9, 0.03, 0.006, 'copper', 'busbar L' + (k + 1)), 0, H * 0.4 - k * 0.05, -Dd * 0.35));
    const perRow = Math.min(steps, 3), rows = Math.ceil(steps / perRow);
    for (let k = 0; k < steps; k++) {
      const col = k % perRow, row = Math.floor(k / perRow), x = -W * 0.3 + (col * W * 0.6) / Math.max(1, perRow - 1), y0 = H * 0.18 - row * (H * 0.62 / rows);
      const kc = B.contactor(p, [0.045 * 1.2, 0.085 * 1.2, 0.1 * 1.2], { rail: false }); kc.g.position.set(x, y0, -Dd * 0.12); kc.g.scale.setScalar(1); g.add(kc.g); solid.push(kc.g);
      for (let f = 0; f < 3; f++) g.add(put(cyl(0.008, 0.05, 'y', 'ceramic', 'fuse'), x + (f - 1) * 0.02, y0 + 0.1, -Dd * 0.12));
      for (let c = 0; c < 2; c++) { const can = put(cyl(0.04, H * 0.14, 'y', 'alu', 'capacitor can'), x + (c - 0.5) * 0.095, y0 - H * 0.16, -Dd * 0.1); g.add(can); solid.push(can); g.add(put(cyl(0.012, 0.02, 'y', 'dark', 'capacitor terminal'), x + (c - 0.5) * 0.095, y0 - H * 0.16 + H * 0.07 + 0.01, -Dd * 0.1)); }
      if (q.reactors !== false) { const r = put(box(0.12, 0.1, 0.09, 'lam', 'detuning reactor'), x, y0 - H * 0.3, -Dd * 0.2); g.add(r); g.add(put(cyl(0.035, 0.08, 'x', 'copper', 'reactor coil'), x, y0 - H * 0.3, -Dd * 0.2 + 0.05)); }
    }
    const fan = new THREE.Group(); fan.name = 'roof fan (turning)'; fan.position.set(0, H / 2 + 0.02, 0); g.add(fan); solid.push(fan); fan.add(cyl(0.14, 0.04, 'y', 'dark', 'fan housing')); for (let k = 0; k < 5; k++) { const b = box(0.12, 0.005, 0.04, 'steel', 'fan blade'); b.geometry.translate(0.06, 0.025, 0); b.rotation.y = (k / 5) * TAU; fan.add(b); }
    // steps switch in one by one in the running animation (lamps light)
    anims.push({ clip: 'run', make: (T) => { const out = [turnTrack(fan, v3(0, 1, 0), 6, T)]; lamps.forEach((l, k) => { const t0 = ((k + 0.5) / (steps + 2)) * T, ts = [0, Math.max(0.001, t0 - 0.01), t0, T * 0.92, T * 0.95, T], sv = [1, 1, 1, 1, 1, 1, 1.9, 1.9, 1.9, 1.9, 1.9, 1.9, 1, 1, 1, 1, 1, 1]; out.push(new THREE.VectorKeyframeTrack(l.uuid + '.scale', ts, sv)); }); return out; } });
    anims.push(cycleAnim([{ node: door, rot: [v3(0, 1, 0), -1.7] }]));
    mports.supply = { pos: v3(0, -H / 2, -Dd * 0.2), dir: v3(0, -1, 0) };
    lab(sub, v3(W * 0.35, H * 0.5, Dd / 2 + 0.05), 'power-factor controller', null); lab(sub, v3(0, H * 0.25, Dd / 2 + 0.05), steps + ' steps × ' + kvar + ' kvar (lamps light as steps switch in)', null);
    lab(sub, v3(0, -H * 0.05, Dd * 0.1), 'capacitor cans + step contactors', null); if (q.reactors !== false) lab(sub, v3(0, -H * 0.2, -Dd * 0.4), 'detuning reactors (block harmonics)', null);
    return { g, subLabels: sub, anims, solid, mports };
  };

  // ---------- electric overhead travelling (EOT) crane: runway along z, bridge spans x, hook moves ----------
  // ---------- piping set (14 Dec): fittings, flanges, line items, supports and instruments ----------
  // size[0] is the pipe outside diameter (m). The nearest NPS gives the ASME B16.5 class 150 flange
  // [NPS, pipe OD, flange OD, thickness, bolt circle, bolts, bolt hole] in inches; class 300 / 600 are scaled (approximate).
  const IN = 0.0254;
  const B165 = [[0.5, 0.84, 3.5, 0.44, 2.38, 4, 0.62], [0.75, 1.05, 3.88, 0.5, 2.75, 4, 0.62], [1, 1.315, 4.25, 0.56, 3.12, 4, 0.62], [1.25, 1.66, 4.62, 0.62, 3.5, 4, 0.62], [1.5, 1.9, 5, 0.69, 3.88, 4, 0.62], [2, 2.375, 6, 0.75, 4.75, 4, 0.75], [2.5, 2.875, 7, 0.88, 5.5, 4, 0.75], [3, 3.5, 7.5, 0.94, 6, 4, 0.75], [4, 4.5, 9, 0.94, 7.5, 8, 0.75], [5, 5.563, 10, 0.94, 8.5, 8, 0.88], [6, 6.625, 11, 1, 9.5, 8, 0.88], [8, 8.625, 13.5, 1.12, 11.75, 8, 0.88], [10, 10.75, 16, 1.19, 14.25, 12, 1], [12, 12.75, 19, 1.25, 17, 12, 1], [14, 14, 21, 1.38, 18.75, 12, 1.12], [16, 16, 23.5, 1.44, 21.25, 16, 1.12], [18, 18, 25, 1.56, 22.75, 16, 1.25], [20, 20, 27.5, 1.69, 25, 20, 1.25], [24, 24, 32, 1.88, 29.5, 20, 1.38]];
  const flg = (od, cls) => {
    const oi = od / IN, row = B165.reduce((a, r) => (Math.abs(r[1] - oi) < Math.abs(a[1] - oi) ? r : a)), sc = oi > 24 ? oi / 24 : oi < 0.84 ? oi / 0.84 : 1;
    const c = [150, 300, 600].includes(num(cls, 150)) ? num(cls, 150) : 150, k = c >= 600 ? 1.22 : c >= 300 ? 1.1 : 1, kt = c >= 600 ? 1.9 : c >= 300 ? 1.4 : 1;
    return { nps: oi > 24.5 ? Math.round(oi) : row[0], D: row[2] * IN * sc * k, t: row[3] * IN * sc * kt, bc: row[4] * IN * sc * k, n: c >= 300 ? Math.max(8, row[5]) : row[5], bd: row[6] * IN * 0.85 * Math.min(Math.max(sc, 0.6), 1.4), cls: c };
  };
  const npsTxt = (f) => { const n = f.nps, w = Math.floor(n), fr = n - w, s = fr > 0.6 ? '¾' : fr > 0.4 ? '½' : fr > 0.1 ? '¼' : ''; return (w ? w : '') + s + '"'; };
  // one flange: joint face at x0, the body runs towards `side` (−1 = −x, +1 = +x)
  const flangeG = (f, od, kind, x0, side, k) => {
    const g = new THREE.Group(), R = f.D / 2, t = f.t, rf = Math.min(R * 0.96, f.bc / 2 - f.bd * 0.85), h = 0.0016, at = (a, b) => x0 + (side * (a + b)) / 2;
    g.name = (kind === 'blind' ? 'blind flange ' : kind === 'slip_on' ? 'slip-on flange ' : 'weld-neck flange ') + npsTxt(f) + ' class ' + f.cls;
    g.add(put(cyl(rf, h, 'x', k, 'raised face', 40), at(0, h), 0, 0));
    g.add(put(cyl(R, t, 'x', k, 'flange ring', 48), at(h, h + t), 0, 0));
    if (kind === 'weld_neck') {
      const hl = Math.max(t * 1.5, od * 0.4), hr = Math.min(R * 0.86, od / 2 + Math.max(0.005, od * 0.12)), cone = new THREE.CylinderGeometry(od / 2, hr, hl, 36);
      cone.rotateZ(-side * Math.PI / 2); const m = mesh(cone, k, 'weld-neck hub'); m.position.x = at(h + t, h + t + hl); g.add(m);
      const w = new THREE.Mesh(new THREE.TorusGeometry(od / 2 + 0.0008, Math.max(0.0012, od * 0.02), 6, 36), mat('dark')); w.name = 'butt weld'; w.rotation.y = Math.PI / 2; w.position.x = x0 + side * (h + t + hl); g.add(w);
    } else if (kind === 'slip_on') {
      const hr = Math.min(R * 0.86, od / 2 + Math.max(0.005, od * 0.1)); g.add(put(cyl(hr, t * 0.45, 'x', k, 'slip-on hub', 36), at(h + t, h + t * 1.45), 0, 0));
      const w = new THREE.Mesh(new THREE.TorusGeometry(od / 2 + 0.001, Math.max(0.0015, od * 0.025), 6, 36), mat('dark')); w.name = 'fillet weld'; w.rotation.y = Math.PI / 2; w.position.x = x0 + side * (h + t * 1.45); g.add(w);
    }
    return g;
  };
  const flangeBolts = (f, x0, gap) => { const b = boltRing('x', v3(x0, 0, 0), f.bc / 2, f.n, f.bd, 2 * (f.t + 0.0016) + gap + 2.6 * f.bd, true); b.name = 'stud bolts + nuts'; return b; };
  const gasket = (f, od, x0, th) => { const g = new THREE.Group(); g.name = 'spiral-wound gasket'; const rf = Math.min(f.D / 2 * 0.96, f.bc / 2 - f.bd * 0.85); g.add(put(cyl(rf * 0.98, th, 'x', 'gasket', 'gasket outer ring', 40), x0, 0, 0)); return g; };
  const ringX = (ro, ri, th) => { const sh = new THREE.Shape(); sh.absarc(0, 0, ro, 0, Math.PI * 2, false); if (ri > 0) { const h = new THREE.Path(); h.absarc(0, 0, ri, 0, Math.PI * 2, true); sh.holes.push(h); } const geo = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: false, curveSegments: 32 }); geo.translate(0, 0, -th / 2); geo.rotateY(Math.PI / 2); return geo; };
  const pipeStub = (od, x0, x1, k) => { const L = Math.abs(x1 - x0); return put(cyl(od / 2, L, 'x', k || 'pipe', 'pipe', 28), (x0 + x1) / 2, 0, 0); };
  const insul = (g, geo, name) => { const m = mesh(geo, 'clad', name || 'insulation (aluminium jacket)'); g.add(m); return m; };
  B.flange = (p, s, q) => {
    const od = Math.max(0.01, num(s[0], 0.1143)), f = flg(od, q.class), kind = ['weld_neck', 'slip_on', 'blind', 'spectacle'].includes(q.kind) ? q.kind : 'weld_neck', M = q.material || 'steel';
    const g = new THREE.Group(), sub = [], mports = {}, stub = Math.max(0, num(q.stub, od * 1.2)), PM = q.pipe || 'pipe';
    const gap = kind === 'spectacle' ? Math.max(0.006, f.t * 0.45) : 0.003, near = kind === 'slip_on' ? 'slip_on' : 'weld_neck';
    g.add(flangeG(f, od, near, -gap / 2, -1, M));
    const back1 = -gap / 2 - (0.0016 + f.t + (near === 'weld_neck' ? Math.max(f.t * 1.5, od * 0.4) : f.t * 0.45));
    if (stub > 0) g.add(pipeStub(od, back1 - stub, back1 + 0.002, PM));
    mports.in = { pos: v3(back1 - stub, 0, 0), dir: v3(-1, 0, 0) };
    if (q.pair !== false || kind === 'blind' || kind === 'spectacle') {
      g.add(flangeG(f, od, kind === 'blind' ? 'blind' : near, gap / 2, 1, M));
      if (kind !== 'blind') { const back2 = gap / 2 + (0.0016 + f.t + (near === 'weld_neck' ? Math.max(f.t * 1.5, od * 0.4) : f.t * 0.45)); if (stub > 0) g.add(pipeStub(od, back2 - 0.002, back2 + stub, PM)); mports.out = { pos: v3(back2 + stub, 0, 0), dir: v3(1, 0, 0) }; }
      g.add(flangeBolts(f, 0, gap));
      if (kind === 'spectacle') {
        const sp = new THREE.Group(); sp.name = 'spectacle blind (figure 8)'; g.add(sp);
        const rf = Math.min(f.D / 2 * 0.96, f.bc / 2 - f.bd * 0.85), dc = f.D * 0.55 + rf, closed = !!q.closed;
        sp.add(mesh(ringX(rf, closed ? 0 : od / 2 - 0.002, gap * 0.9), 'yellow', closed ? 'blind side (in line: line closed)' : 'open ring (in line: line open)'));
        const other = mesh(ringX(rf, closed ? od / 2 - 0.002 : 0, gap * 0.9), 'yellow', closed ? 'open ring (swung out)' : 'blind side (swung out)'); other.position.y = dc; sp.add(other);
        sp.add(put(box(gap * 0.9, dc - 2 * rf * 0.85, rf * 0.5, 'yellow', 'web'), 0, dc / 2, 0));
        lab(sub, v3(0, dc + rf + 0.03, 0), closed ? 'spectacle blind: CLOSED' : 'spectacle blind: open', null);
      } else g.add(gasket(f, od, 0, gap * 0.95));
    } else { mports.out = { pos: v3(gap / 2, 0, 0), dir: v3(1, 0, 0) }; }
    lab(sub, v3(0, f.D / 2 + 0.04, 0), npsTxt(f) + ' class ' + f.cls + ' ' + (kind === 'blind' ? 'blind flange' : kind === 'spectacle' ? 'flanges + spectacle blind' : kind.replace('_', '-') + ' flanges'), null);
    return { g, subLabels: sub, mports };
  };
  B.elbow = (p, s, q) => {
    const od = Math.max(0.01, num(s[0], 0.1143)), r = od / 2, A = Math.max(5, Math.min(180, num(q.angle, 90))) * deg, f = flg(od, q.class);
    const R = typeof q.radius === 'number' ? q.radius : q.radius === 'short' ? f.nps * IN * 1.0 || od : Math.max(od * 0.8, f.nps * IN * 1.5), M = q.material || 'pipe';
    const g = new THREE.Group(), sub = [], mports = {}, seg = Math.max(8, Math.round(A / deg / 4));
    const tg = new THREE.TorusGeometry(R, r, 18, seg, A); tg.rotateZ(-Math.PI / 2); tg.translate(0, R, 0); g.add(mesh(tg, M, 'elbow'));
    const end = v3(R * Math.sin(A), R - R * Math.cos(A), 0), dir = v3(Math.cos(A), Math.sin(A), 0);
    if (num(q.insulation, 0) > 0) { const ig = new THREE.TorusGeometry(R, r + num(q.insulation, 0), 18, seg, A); ig.rotateZ(-Math.PI / 2); ig.translate(0, R, 0); insul(g, ig); }
    const endG = (pos, d, flanged, name) => { const e = new THREE.Group(); e.name = name; e.position.copy(pos); e.quaternion.setFromUnitVectors(v3(1, 0, 0), d); g.add(e);
      if (flanged) e.add(flangeG(f, od, 'weld_neck', 0, -1, 'steel')); else { const w = new THREE.Mesh(new THREE.TorusGeometry(r + 0.0006, Math.max(0.0012, od * 0.02), 6, 32), mat('dark')); w.name = 'weld bevel'; w.rotation.y = Math.PI / 2; e.add(w); } };
    const fl = q.ends === 'flanged';
    endG(v3(0, 0, 0), v3(-1, 0, 0), fl, 'inlet end'); endG(end, dir, fl, 'outlet end');
    mports.in = { pos: v3(0, 0, 0), dir: v3(-1, 0, 0) }; mports.out = { pos: end.clone(), dir: dir.clone() };
    lab(sub, v3(R * 0.35, R * 0.35 + r + 0.03, 0), npsTxt(f) + ' ' + Math.round(A / deg) + '° ' + (q.radius === 'short' ? 'short' : 'long') + '-radius elbow', null);
    return { g, subLabels: sub, mports };
  };
  B.tee = (p, s, q) => {
    const od = Math.max(0.01, num(s[0], 0.1143)), ob = Math.min(od, Math.max(0.006, num(s[1], od))), r = od / 2, rb = ob / 2, f = flg(od), M = q.material || 'pipe';
    const C = Math.max(od * 0.95, 0.03), H = ob >= od * 0.999 ? C : Math.max(C * 0.9, r + rb + 0.01), g = new THREE.Group(), sub = [], mports = {};
    g.add(cylX(r, 2 * C, 0, M, 'tee run', 32)); g.add(put(cyl(rb, H, 'y', M, 'tee branch', 32), 0, H / 2, 0));
    const cr = new THREE.Mesh(new THREE.TorusGeometry(rb + rb * 0.06, rb * 0.12, 8, 32), mat(M)); cr.name = 'crotch'; cr.rotation.x = Math.PI / 2; cr.position.y = r * 0.9; g.add(cr);
    [[v3(-C, 0, 0), 'x'], [v3(C, 0, 0), 'x'], [v3(0, H, 0), 'y']].forEach(([pp, a], i) => { const w = new THREE.Mesh(new THREE.TorusGeometry((i < 2 ? r : rb) + 0.0006, Math.max(0.0012, od * 0.02), 6, 32), mat('dark')); w.name = 'weld bevel'; if (a === 'x') w.rotation.y = Math.PI / 2; else w.rotation.x = Math.PI / 2; w.position.copy(pp); g.add(w); });
    if (num(q.insulation, 0) > 0) { const t = num(q.insulation, 0); insul(g, cyl(r + t, 2 * C, 'x', 'clad', 'x').geometry); insul(g, (() => { const c = cyl(rb + t, H - r, 'y', 'clad', 'x').geometry; c.translate(0, (H + r) / 2, 0); return c; })()); }
    mports.run1 = { pos: v3(-C, 0, 0), dir: v3(-1, 0, 0) }; mports.run2 = { pos: v3(C, 0, 0), dir: v3(1, 0, 0) }; mports.branch = { pos: v3(0, H, 0), dir: v3(0, 1, 0) };
    lab(sub, v3(0, H + 0.04, 0), ob < od * 0.999 ? npsTxt(f) + ' × ' + npsTxt(flg(ob)) + ' reducing tee' : npsTxt(f) + ' equal tee', null);
    return { g, subLabels: sub, mports };
  };
  B.reducer = (p, s, q) => {
    const D = Math.max(0.012, num(s[0], 0.1683)), d = Math.min(D * 0.98, Math.max(0.006, num(s[1], D * 0.66))), rL = D / 2, rS = d / 2, L = Math.max(0.03, num(s[2], D * 0.9)), ecc = q.kind === 'eccentric', top = q.flat !== 'bottom';
    const g = new THREE.Group(), sub = [], mports = {}, M = q.material || 'pipe';
    const geo = new THREE.CylinderGeometry(rS, rL, L, 40, 8, false), pa = geo.attributes.position;
    if (ecc) for (let i = 0; i < pa.count; i++) { const y = pa.getY(i), rr = rL + ((rS - rL) * (y + L / 2)) / L; pa.setX(i, pa.getX(i) - (top ? 1 : -1) * (rL - rr)); }
    geo.rotateZ(-Math.PI / 2); geo.computeVertexNormals(); g.add(mesh(geo, M, ecc ? 'eccentric reducer' : 'concentric reducer'));
    const off = ecc ? (top ? 1 : -1) * (rL - rS) : 0;
    mports.large = { pos: v3(-L / 2, 0, 0), dir: v3(-1, 0, 0) }; mports.small = { pos: v3(L / 2, off, 0), dir: v3(1, 0, 0) };
    lab(sub, v3(0, rL + 0.04, 0), npsTxt(flg(D)) + ' × ' + npsTxt(flg(d)) + (ecc ? ' eccentric reducer (flat on ' + (top ? 'top' : 'bottom') + ')' : ' concentric reducer'), null);
    return { g, subLabels: sub, mports };
  };
  B.cap = (p, s, q) => {
    const od = Math.max(0.01, num(s[0], 0.1143)), r = od / 2, g = new THREE.Group(), mports = {}, M = q.material || 'pipe';
    g.add(cylX(r, od * 0.15, od * 0.075, M, 'cap skirt', 32));
    const dome = new THREE.SphereGeometry(r, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2); dome.scale(1, 0.5, 1); dome.rotateZ(-Math.PI / 2); dome.translate(od * 0.15, 0, 0); g.add(mesh(dome, M, 'cap head'));
    mports.in = { pos: v3(0, 0, 0), dir: v3(-1, 0, 0) };
    return { g, mports };
  };
  B.bellows = (p, s, q) => {
    const od = Math.max(0.02, num(s[0], 0.1683)), L = Math.max(od * 1.2, num(s[1], od * 2.2)), r = od / 2, f = flg(od, q.class), g = new THREE.Group(), sub = [], mports = {};
    [-1, 1].forEach((k) => g.add(flangeG(f, od, 'weld_neck', (k * L) / 2, -k, 'steel')));
    const hl = Math.max(f.t * 1.5, od * 0.4), Lb = L - 2 * (f.t + hl + 0.0016), n = Math.max(3, Math.min(24, Math.round(num(q.convolutions, Lb / Math.max(0.012, od * 0.12)))));
    g.add(cylX(r * 0.98, Lb + 0.004, 0, 'steel', 'inner sleeve', 32));
    const tor = new THREE.TorusGeometry(r * 1.12, r * 0.12 + 0.002, 10, 40); tor.rotateY(Math.PI / 2);
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(tor, mat('bend')); m.name = 'bellows convolution'; m.position.x = -Lb / 2 + ((i + 0.5) * Lb) / n; g.add(m); }
    if (q.tieRods !== false) for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4, y = (f.D / 2 + 0.02) * Math.cos(a), z = (f.D / 2 + 0.02) * Math.sin(a); g.add(put(cyl(Math.max(0.005, f.bd * 0.45), L + 0.06, 'x', 'steel', 'tie rod', 10), 0, y, z)); [-1, 1].forEach((k) => g.add(put(box(0.02, Math.max(0.03, f.bd * 1.6), Math.max(0.03, f.bd * 1.6), 'steel', 'tie-rod lug'), (k * (L / 2 + 0.03)), y, z))); }
    mports.in = { pos: v3(-L / 2, 0, 0), dir: v3(-1, 0, 0) }; mports.out = { pos: v3(L / 2, 0, 0), dir: v3(1, 0, 0) };
    lab(sub, v3(0, f.D / 2 + 0.06, 0), npsTxt(f) + ' expansion bellows, ' + n + ' convolutions', null);
    return { g, subLabels: sub, mports };
  };
  B.strainer = (p, s, q) => {
    const od = Math.max(0.012, num(s[0], 0.1143)), r = od / 2, f = flg(od, q.class), kind = q.kind === 'basket' ? 'basket' : 'y', g = new THREE.Group(), sub = [], mports = {}, M = q.material || 'valve';
    const L = Math.max(od * 2.4, f.D * 1.6), fe = (k) => g.add(flangeG(f, od, 'weld_neck', (k * L) / 2, -k, 'steel'));
    if (kind === 'y') {
      g.add(cylX(r * 1.15, L * 0.7, 0, M, 'strainer body', 32)); fe(-1); fe(1);
      const leg = new THREE.Group(); leg.name = 'screen chamber (Y leg)'; leg.rotation.z = -Math.PI / 4 - Math.PI / 2; g.add(leg);
      const Ll = od * 1.7; leg.add(put(cyl(r * 0.85, Ll, 'y', M, 'Y leg', 28), 0, Ll / 2, 0)); leg.add(put(cyl(r * 1.05, od * 0.18, 'y', M, 'cap flange', 28), 0, Ll, 0));
      leg.add(put(cyl(r * 0.6, Ll * 0.95, 'y', 'grating', 'mesh screen', 20), 0, Ll * 0.5, 0)); leg.add(put(cyl(Math.max(0.006, r * 0.18), od * 0.15, 'y', 'dark', 'drain plug', 10), 0, Ll + od * 0.13, 0));
      leg.add(boltRing('y', v3(0, Ll, 0), r * 0.9, 6, Math.max(0.005, f.bd * 0.6), od * 0.25, false));
    } else {
      const H = od * 2.3, Rb = Math.max(r * 1.6, od * 0.85);
      g.add(put(cyl(Rb, H, 'y', M, 'basket chamber', 36), 0, r * 0.4 - H / 2, 0));
      const dish = new THREE.SphereGeometry(Rb, 32, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); dish.scale(1, 0.45, 1); dish.translate(0, r * 0.4 - H, 0); g.add(mesh(dish, M, 'bottom head'));
      g.add(put(cyl(Rb * 1.18, od * 0.14, 'y', 'steel', 'cover', 36), 0, r * 0.4 + od * 0.07, 0)); g.add(boltRing('y', v3(0, r * 0.4 + od * 0.07, 0), Rb * 1.06, 8, Math.max(0.006, f.bd * 0.7), od * 0.35, false));
      g.add(put(cyl(Rb * 0.8, H * 0.85, 'y', 'grating', 'basket screen', 24), 0, r * 0.4 - H * 0.48, 0));
      [-1, 1].forEach((k) => g.add(cylX(r, L / 2 - Rb * 0.8, (k * (L / 2 + Rb * 0.8)) / 2, M, 'nozzle', 28))); fe(-1); fe(1);
      g.add(put(cyl(Math.max(0.006, r * 0.2), od * 0.3, 'y', 'dark', 'drain', 10), 0, r * 0.4 - H - Rb * 0.45 - od * 0.12, 0));
    }
    mports.in = { pos: v3(-L / 2, 0, 0), dir: v3(-1, 0, 0) }; mports.out = { pos: v3(L / 2, 0, 0), dir: v3(1, 0, 0) };
    lab(sub, v3(0, f.D / 2 + 0.05, 0), npsTxt(f) + (kind === 'y' ? ' Y-strainer' : ' basket strainer'), null);
    return { g, subLabels: sub, mports };
  };
  B.support = (p, s, q) => {
    const od = Math.max(0.012, num(s[0], 0.1683)), r = od / 2, kinds = ['shoe', 'guide', 'anchor', 'u_bolt', 'spring_hanger', 'rod_hanger'], kind = kinds.includes(q.kind) ? q.kind : 'shoe', M = q.material || 'steel';
    const g = new THREE.Group(), sub = [], hang = /hanger/.test(kind), H = num(q.height, hang ? r + 0.7 : kind === 'u_bolt' ? r : r + 0.12), steel = q.steel !== false;
    const bw = Math.max(0.1, Math.min(0.3, od * 0.7)), bdp = Math.max(0.12, Math.min(0.45, od)), Lb = Math.max(0.5, od * 4), tf = Math.max(0.008, bdp * 0.06);
    const beam = (yTop) => { const b = new THREE.Group(); b.name = 'support steel (I-beam)'; b.add(put(box(bw, tf, Lb, 'struct', 'top flange'), 0, yTop - tf / 2, 0)); b.add(put(box(tf * 0.7, bdp - 2 * tf, Lb, 'struct', 'web'), 0, yTop - bdp / 2, 0)); b.add(put(box(bw, tf, Lb, 'struct', 'bottom flange'), 0, yTop - bdp + tf / 2, 0)); g.add(b); };
    const sL = Math.max(0.15, od * 1.6), sW = Math.max(0.08, od * 0.75), pl = Math.max(0.008, od * 0.06);
    const shoe = () => {
      const sh = new THREE.Group(); sh.name = 'pipe shoe'; g.add(sh);
      sh.add(put(box(sL, pl, sW, M, 'shoe base plate'), 0, -H + pl / 2, 0)); sh.add(put(box(sL, Math.max(0.005, H - r - pl), pl, M, 'shoe web'), 0, (-H + pl - r) / 2, 0));
      const sd = new THREE.CylinderGeometry(r + pl * 0.6, r + pl * 0.6, sL * 0.9, 28, 1, true, Math.PI / 2, Math.PI); sd.rotateZ(Math.PI / 2); const m = new THREE.Mesh(sd, mat('fin')); m.material = mat(M).clone(); m.material.side = THREE.DoubleSide; m.name = 'saddle'; sh.add(m);
    };
    if (kind === 'shoe' || kind === 'guide' || kind === 'anchor') {
      shoe(); if (steel) beam(-H);
      if (kind === 'guide') [-1, 1].forEach((k) => g.add(put(box(sL * 0.5, 0.06, pl * 1.4, M, 'guide angle'), 0, -H + 0.03, k * (sW / 2 + pl))));
      if (kind === 'anchor') [-1, 1].forEach((k) => { g.add(put(box(pl * 1.4, 0.07, sW * 1.2, M, 'anchor stop'), k * (sL / 2 + pl), -H + 0.035, 0)); g.add(put(box(pl, Math.max(0.03, (H - r) * 0.8), sW * 0.6, M, 'gusset'), k * sL * 0.3, (-H + pl - r) / 2, 0)); });
    } else if (kind === 'u_bolt') {
      if (steel) beam(-H);
      const rd = Math.max(0.005, od * 0.06), u = new THREE.Mesh(new THREE.TorusGeometry(r + rd, rd, 8, 28, Math.PI), mat(M)); u.name = 'U-bolt'; u.rotation.y = Math.PI / 2; g.add(u);
      [-1, 1].forEach((k) => { g.add(put(cyl(rd, H + tf * 2, 'y', M, 'U-bolt leg', 10), 0, -(H) / 2 - tf, k * (r + rd))); g.add(put(mesh(hexGeo(rd * 3.2, rd * 1.6), 'dark', 'nut'), 0, -H + rd * 0.8, k * (r + rd))); });
    } else {
      if (steel) beam(H + bdp);
      const rd = Math.max(0.008, od * 0.05), cl = new THREE.Mesh(new THREE.TorusGeometry(r + pl * 0.6, pl * 0.6, 8, 36), mat(M)); cl.name = 'pipe clamp'; cl.rotation.y = Math.PI / 2; g.add(cl);
      g.add(put(box(pl * 2, 0.05, pl * 5, M, 'clamp ears'), 0, r + 0.03, 0)); g.add(put(cyl(rd * 0.7, pl * 7, 'z', 'dark', 'clamp bolt', 10), 0, r + 0.035, 0));
      const top = H, yC = r + 0.055;
      if (kind === 'spring_hanger') {
        const cH = Math.min(0.32, Math.max(0.18, (top - yC) * 0.45)), cR = Math.max(0.05, Math.min(0.16, od * 0.45)), yCan = top - cH / 2 - 0.02;
        g.add(put(cyl(cR, cH, 'y', 'pump', 'spring can', 28), 0, yCan, 0)); g.add(put(box(cR * 2.2, 0.02, cR * 2.2, M, 'top plate'), 0, top - 0.01, 0));
        g.add(put(box(0.012, cH * 0.7, 0.03, 'yellow', 'load indicator scale'), 0, yCan, cR + 0.006)); g.add(put(box(0.02, 0.01, 0.035, 'valve', 'travel indicator'), 0, yCan + cH * 0.1, cR + 0.012));
        g.add(put(cyl(rd, yCan - cH / 2 - yC, 'y', 'steel', 'hanger rod', 10), 0, (yCan - cH / 2 + yC) / 2, 0));
        g.add(put(cyl(rd * 1.8, 0.09, 'y', 'dark', 'turnbuckle', 6), 0, (yCan - cH / 2 + yC) / 2, 0));
        lab(sub, v3(cR + 0.05, yCan, 0), 'variable spring hanger', null);
      } else { g.add(put(cyl(rd, top - yC, 'y', 'steel', 'hanger rod', 10), 0, (top + yC) / 2, 0)); g.add(put(cyl(rd * 1.8, 0.09, 'y', 'dark', 'turnbuckle', 6), 0, (top + yC) / 2, 0)); }
    }
    if (q.pipe) g.add(cylX(r, Math.max(0.6, od * 5), 0, 'pipe', 'pipe (shown)', 28));
    lab(sub, v3(0, hang ? -r - 0.05 : r + 0.06, 0), ({ shoe: 'pipe shoe (rest)', guide: 'guide', anchor: 'anchor', u_bolt: 'U-bolt', spring_hanger: 'spring hanger', rod_hanger: 'rod hanger' })[kind], null);
    return { g, subLabels: sub, mports: { pipe: { pos: v3(0, 0, 0), dir: v3(1, 0, 0) } } };
  };
  // dial faces (gauges, thermometers): drawn once per scale on a canvas; plain white where there is no canvas
  const dialCache = {};
  const dialMat = (unit, max) => {
    const key = unit + max; if (dialCache[key]) return dialCache[key];
    let m;
    if (typeof document === 'undefined') m = new THREE.MeshStandardMaterial({ color: 0xf6f6f2, roughness: 0.5 });
    else {
      const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
      x.fillStyle = '#f7f7f3'; x.beginPath(); x.arc(128, 128, 128, 0, Math.PI * 2); x.fill(); x.strokeStyle = '#222'; x.fillStyle = '#222'; x.textAlign = 'center'; x.textBaseline = 'middle';
      const a0 = (135 * Math.PI) / 180, sw = (270 * Math.PI) / 180;
      for (let i = 0; i <= 50; i++) { const a = a0 + (i / 50) * sw, L = i % 5 ? 10 : 20; x.lineWidth = i % 5 ? 2 : 4; x.beginPath(); x.moveTo(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112); x.lineTo(128 + Math.cos(a) * (112 - L), 128 + Math.sin(a) * (112 - L)); x.stroke(); }
      x.font = 'bold 22px sans-serif'; for (let i = 0; i <= 10; i++) { const a = a0 + (i / 10) * sw; x.fillText(String(Math.round((max * i) / 10)), 128 + Math.cos(a) * 72, 128 + Math.sin(a) * 72); }
      x.fillStyle = '#c0392b'; x.beginPath(); x.arc(128, 128, 112, a0 + sw * 0.85, a0 + sw, false); x.arc(128, 128, 104, a0 + sw, a0 + sw * 0.85, true); x.fill();
      x.fillStyle = '#222'; x.font = 'bold 24px sans-serif'; x.fillText(unit, 128, 182);
      const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.45 });
    }
    m.name = 'dial'; return (dialCache[key] = m);
  };
  const dialFace = (g, R, y, z, unit, max, reading) => {
    const d = new THREE.Group(); d.name = 'dial'; d.position.set(0, y, z); g.add(d);
    d.add(put(cyl(R * 1.08, R * 0.55, 'z', 'steel', 'gauge case', 32), 0, 0, -R * 0.275));
    const bz = new THREE.Mesh(new THREE.TorusGeometry(R * 1.04, R * 0.07, 8, 36), mat('steel')); bz.name = 'bezel'; d.add(bz);
    const face = new THREE.Mesh(new THREE.CircleGeometry(R, 40), dialMat(unit, max)); face.name = 'dial face'; face.position.z = 0.001; d.add(face);
    const ptr = new THREE.Group(); ptr.name = 'pointer'; ptr.position.z = 0.004; ptr.rotation.z = -((135 + 270 * Math.max(0, Math.min(1, reading))) * Math.PI) / 180 + Math.PI; d.add(ptr);
    const nd = new THREE.Mesh(new THREE.BoxGeometry(R * 0.8, R * 0.05, 0.002), mat('valve')); nd.name = 'needle'; nd.position.x = -R * 0.32; ptr.add(nd);
    ptr.add(put(cyl(R * 0.07, 0.004, 'z', 'dark', 'pointer hub', 12), 0, 0, 0.001));
    const gl = new THREE.Mesh(new THREE.CircleGeometry(R * 1.02, 40), mat('glass')); gl.name = 'window'; gl.position.z = R * 0.08; d.add(gl);
    return d;
  };
  B.gauge = (p, s, q) => {
    const Dd = Math.max(0.04, num(s[0], 0.1)), R = Dd / 2, g = new THREE.Group(), sub = [], mports = {};
    let y = 0; const ni = Math.max(0.008, Dd * 0.11);
    g.add(put(cyl(ni, 0.03, 'y', 'steel', '½" NPT nipple', 12), 0, 0.015, 0)); y = 0.03;
    if (q.valve !== false) { g.add(put(box(Dd * 0.35, Dd * 0.35, Dd * 0.3, 'steel', 'needle (root) valve'), 0, y + Dd * 0.17, 0)); g.add(put(cyl(0.004, Dd * 0.45, 'z', 'steel', 'valve stem', 8), 0, y + Dd * 0.17, Dd * 0.3)); g.add(put(box(Dd * 0.35, 0.008, 0.008, 'dark', 'T handle'), 0, y + Dd * 0.17, Dd * 0.53)); y += Dd * 0.34; }
    if (q.siphon) { const t = new THREE.Mesh(new THREE.TorusGeometry(Dd * 0.22, ni * 0.55, 8, 28), mat('copper')); t.name = 'pigtail siphon'; t.position.set(Dd * 0.22, y + Dd * 0.22, 0); g.add(t); y += Dd * 0.44; }
    g.add(put(cyl(ni, Dd * 0.22, 'y', 'bronze', 'gauge socket', 12), 0, y + Dd * 0.11, 0)); y += Dd * 0.22;
    g.add(put(mesh(hexGeo(ni * 2.6, Dd * 0.08), 'bronze', 'wrench flats'), 0, y - Dd * 0.06, 0));
    dialFace(g, R, y + R, ni * 1.2, q.unit || 'bar', num(q.max, 10), num(q.reading, 0.55));
    mports.process = { pos: v3(0, 0, 0), dir: v3(0, -1, 0) };
    lab(sub, v3(R + 0.03, y + R, 0), 'pressure gauge 0–' + num(q.max, 10) + ' ' + (q.unit || 'bar'), null);
    return { g, subLabels: sub, mports };
  };
  B.thermowell = (p, s, q) => {
    const U = Math.max(0.03, num(s[0], 0.25)), od = Math.max(0.008, num(s[1], 0.022)), head = ['gauge', 'transmitter', 'none'].includes(q.head) ? q.head : 'gauge', g = new THREE.Group(), sub = [], mports = {};
    const w = new THREE.CylinderGeometry(od * 0.38, od / 2, U, 20); w.translate(0, -U / 2, 0); g.add(mesh(w, 'steel', 'thermowell (in the pipe)'));
    const tip = new THREE.SphereGeometry(od * 0.38, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); tip.translate(0, -U, 0); g.add(mesh(tip, 'steel', 'well tip'));
    let y = 0;
    if (q.connection === 'threaded') { g.add(put(mesh(hexGeo(od * 1.9, od * 0.7), 'steel', 'hex (threaded well)'), 0, od * 0.35, 0)); y = od * 0.7; }
    else { const f = flg(Math.max(0.021, od * 1.2), q.class); g.add(put(cyl(f.D / 2, f.t, 'y', 'steel', 'well flange', 32), 0, f.t / 2, 0)); g.add(boltRing('y', v3(0, f.t / 2, 0), f.bc / 2, f.n, f.bd, f.t * 2.6, false)); y = f.t; }
    g.add(put(cyl(od * 0.4, 0.08, 'y', 'steel', 'lagging extension', 14), 0, y + 0.04, 0)); y += 0.08;
    if (head === 'gauge') { const R = 0.05; g.add(put(cyl(od * 0.25, 0.03, 'y', 'steel', 'stem', 10), 0, y + 0.015, 0)); dialFace(g, R, y + 0.03 + R, 0.012, '°C', num(q.max, 200), num(q.reading, 0.45)); lab(sub, v3(R + 0.03, y + 0.08, 0), 'bimetal thermometer in a thermowell', null); }
    else if (head === 'transmitter') { const hd = new THREE.Group(); hd.name = 'temperature transmitter head'; hd.position.y = y + 0.05; g.add(hd); hd.add(cyl(0.045, 0.07, 'y', 'alu', 'head housing', 28)); const dm = new THREE.SphereGeometry(0.045, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2); dm.scale(1, 0.4, 1); dm.translate(0, 0.035, 0); hd.add(mesh(dm, 'alu', 'screw cover')); hd.add(put(cyl(0.008, 0.03, 'x', 'dark', 'cable gland', 10), 0.055, 0, 0)); lab(sub, v3(0.08, y + 0.05, 0), 'RTD + temperature transmitter', null); }
    mports.process = { pos: v3(0, 0, 0), dir: v3(0, -1, 0) };
    return { g, subLabels: sub, mports };
  };
  B.orifice = (p, s, q) => {
    const od = Math.max(0.015, num(s[0], 0.1683)), f = flg(od, num(q.class, 300)), beta = Math.max(0.2, Math.min(0.75, num(q.beta, 0.6))), g = new THREE.Group(), sub = [], mports = {}, gap = 0.006;
    g.add(flangeG(f, od, 'weld_neck', -gap / 2, -1, 'steel')); g.add(flangeG(f, od, 'weld_neck', gap / 2, 1, 'steel')); g.add(flangeBolts(f, 0, gap));
    const rf = Math.min(f.D / 2 * 0.96, f.bc / 2 - f.bd * 0.85), pl = new THREE.Group(); pl.name = 'orifice plate'; g.add(pl);
    pl.add(mesh(ringX(rf, (od / 2) * beta * 0.94, 0.003), 'bend', 'orifice plate (bore β = ' + beta + ')'));
    pl.add(put(box(0.003, f.D * 0.35, Math.max(0.03, od * 0.35), 'bend', 'handle tab (size, β, ID stamped)'), 0, rf + f.D * 0.15, 0));
    const hl = Math.max(f.t * 1.5, od * 0.4), stub = od * 1.2, back = gap / 2 + 0.0016 + f.t + hl;
    g.add(pipeStub(od, -back - stub, -back + 0.002)); g.add(pipeStub(od, back - 0.002, back + stub));
    [-1, 1].forEach((k) => { const x = k * (gap / 2 + 0.0016 + f.t / 2); g.add(put(cyl(0.007, 0.06, 'z', 'steel', k < 0 ? 'upstream (+) tap' : 'downstream (−) tap', 10), x, 0, f.D / 2 + 0.03)); g.add(put(box(0.025, 0.025, 0.035, 'steel', 'tap root valve'), x, 0, f.D / 2 + 0.07)); });
    mports.in = { pos: v3(-back - stub, 0, 0), dir: v3(-1, 0, 0) }; mports.out = { pos: v3(back + stub, 0, 0), dir: v3(1, 0, 0) }; mports.tap_high = { pos: v3(-gap, 0, f.D / 2 + 0.09), dir: v3(0, 0, 1) }; mports.tap_low = { pos: v3(gap, 0, f.D / 2 + 0.09), dir: v3(0, 0, 1) };
    lab(sub, v3(0, rf + f.D * 0.35, 0), npsTxt(f) + ' orifice plate, flange taps, β ' + beta, null);
    return { g, subLabels: sub, mports };
  };
  const converter = (g, y, sub, name) => { const c = new THREE.Group(); c.name = name || 'transmitter / converter head'; c.position.y = y; g.add(c);
    c.add(put(cyl(0.022, 0.06, 'y', 'alu', 'neck', 16), 0, 0.03, 0)); c.add(put(cyl(0.06, 0.12, 'x', 'alu', 'electronics housing', 28), 0, 0.1, 0));
    [-1, 1].forEach((k) => c.add(put(cyl(0.064, 0.015, 'x', 'alu', 'screw cover', 28), k * 0.067, 0.1, 0)));
    c.add(put(cyl(0.035, 0.004, 'x', 'glass', 'display window', 24), 0.075, 0.1, 0)); c.add(put(cyl(0.03, 0.002, 'x', 'panel', 'display', 24), 0.074, 0.1, 0));
    c.add(put(cyl(0.009, 0.03, 'z', 'dark', 'cable gland', 10), 0, 0.1, 0.07)); return c; };
  B.flowmeter = (p, s, q) => {
    const od = Math.max(0.015, num(s[0], 0.1143)), r = od / 2, f = flg(od, q.class), kind = ['magnetic', 'vortex', 'turbine', 'coriolis'].includes(q.kind) ? q.kind : 'magnetic', g = new THREE.Group(), sub = [], mports = {};
    const L = kind === 'vortex' ? Math.max(od * 1.3, f.D * 0.9) : Math.max(od * 2, f.D * 1.3);
    [-1, 1].forEach((k) => g.add(flangeG(f, od, 'weld_neck', (k * L) / 2, -k, 'steel')));
    const top = (h) => converter(g, h, sub);
    if (kind === 'magnetic') { g.add(cylX(r * 1.02, L * 0.9, 0, 'steel', 'measuring tube', 32)); g.add(cylX(f.D / 2 * 0.9, L * 0.5, 0, 'pump', 'coil housing', 36)); g.add(put(cyl(r * 0.96, L * 0.9, 'x', 'dark', 'PTFE liner', 32), 0, 0, 0)); top(f.D / 2 * 0.9); }
    else if (kind === 'vortex') { g.add(cylX(r * 1.1, L * 0.7, 0, 'steel', 'meter body', 32)); g.add(put(box(0.01, od * 0.9, 0.01, 'dark', 'bluff body (shedder bar)'), 0, 0, 0)); top(r * 1.1); }
    else if (kind === 'turbine') { g.add(cylX(r * 1.15, L * 0.85, 0, 'steel', 'meter body', 32)); const rot = new THREE.Group(); rot.name = 'turbine rotor (turning)'; g.add(rot); for (let i = 0; i < 6; i++) { const b = box(0.004, od * 0.42, od * 0.12, 'bend', 'rotor blade'); b.rotation.x = (i / 6) * Math.PI * 2; b.rotation.y = 0.5; rot.add(b); } g.add(put(cyl(0.012, 0.05, 'y', 'dark', 'magnetic pickup', 12), 0, r * 1.15 + 0.025, 0)); top(r * 1.15 + 0.05); }
    else { const R = L * 0.32, t1 = new THREE.Mesh(new THREE.TorusGeometry(R, od * 0.42, 14, 36, Math.PI), mat('steel')); t1.name = 'sensor housing (twin bent tubes inside)'; t1.rotation.z = Math.PI; g.add(t1); g.add(cylX(r * 1.05, L * 0.9, 0, 'steel', 'manifold', 32)); top(r * 1.05); }
    mports.in = { pos: v3(-L / 2, 0, 0), dir: v3(-1, 0, 0) }; mports.out = { pos: v3(L / 2, 0, 0), dir: v3(1, 0, 0) };
    lab(sub, v3(0, f.D / 2 + 0.25, 0), npsTxt(f) + ' ' + kind + ' flow meter', null);
    return { g, subLabels: sub, mports };
  };
  B.transmitter = (p, s, q) => {
    const kind = q.kind === 'dp' ? 'dp' : 'pressure', g = new THREE.Group(), sub = [], mports = {};
    if (kind === 'dp') { g.add(put(box(0.09, 0.05, 0.09, 'steel', 'coplanar flange'), 0, 0.025, 0)); g.add(put(box(0.11, 0.035, 0.11, 'steel', '3-valve manifold'), 0, -0.018, 0)); [-1, 1].forEach((k) => g.add(put(cyl(0.004, 0.05, 'y', 'dark', k < 0 ? 'valve handle (high)' : 'valve handle (low)', 8), k * 0.04, -0.018, 0.07))); g.add(put(cyl(0.022, 0.07, 'y', 'steel', 'sensor module', 20), 0, 0.085, 0)); mports.high = { pos: v3(-0.025, -0.036, 0), dir: v3(0, -1, 0) }; mports.low = { pos: v3(0.025, -0.036, 0), dir: v3(0, -1, 0) }; }
    else { g.add(put(cyl(0.008, 0.03, 'y', 'steel', '½" NPT connection', 10), 0, 0.015, 0)); g.add(put(mesh(hexGeo(0.027, 0.02), 'steel', 'hex'), 0, 0.04, 0)); g.add(put(cyl(0.02, 0.06, 'y', 'steel', 'sensor module', 20), 0, 0.08, 0)); mports.process = { pos: v3(0, 0, 0), dir: v3(0, -1, 0) }; }
    converter(g, kind === 'dp' ? 0.12 : 0.11, sub, kind === 'dp' ? 'DP transmitter electronics' : 'pressure transmitter electronics');
    if (q.stand) { g.add(put(cyl(0.03, 1.2, 'y', 'steel', '2" instrument stand', 18), -0.12, -0.6, 0)); g.add(put(box(0.3, 0.012, 0.3, 'steel', 'stand base plate'), -0.12, -1.2, 0)); g.add(put(box(0.06, 0.12, 0.004, 'steel', 'mounting bracket'), -0.07, 0.05, 0)); }
    lab(sub, v3(0.1, 0.25, 0), kind === 'dp' ? 'DP transmitter + 3-valve manifold' : 'pressure transmitter', null);
    return { g, subLabels: sub, mports };
  };
  B.level_gauge = (p, s, q) => {
    const H = Math.max(0.2, num(s[0], 1.2)), lv = Math.max(0, Math.min(1, num(q.level, 0.6))), g = new THREE.Group(), sub = [], mports = {}, r = 0.03, f = flg(0.0483, q.class);
    g.add(put(cyl(r, H + 0.3, 'y', 'steel', 'float chamber', 24), 0, H / 2, 0));
    [0, H].forEach((y, i) => { g.add(put(cyl(0.024, 0.15, 'z', 'steel', i ? 'top process connection' : 'bottom process connection', 16), 0, y, -0.1)); g.add(put(cyl(f.D / 2, f.t, 'z', 'steel', 'connection flange', 28), 0, y, -0.18)); });
    [-0.15, H + 0.15].forEach((y, i) => g.add(put(cyl(r * 1.25, 0.03, 'y', 'steel', i ? 'vent cap' : 'drain cap', 20), 0, y, 0)));
    const rail = new THREE.Group(); rail.name = 'indicator rail (magnetic flaps)'; rail.position.z = r + 0.012; g.add(rail);
    rail.add(put(box(0.03, H * lv, 0.01, 'valve', 'flaps: red = liquid'), 0, (H * lv) / 2, 0)); rail.add(put(box(0.03, H * (1 - lv), 0.01, 'box', 'flaps: white = empty'), 0, H * lv + (H * (1 - lv)) / 2, 0));
    rail.add(put(box(0.012, H, 0.004, 'yellow', 'scale'), 0.024, H / 2, 0));
    mports.nozzle_top = { pos: v3(0, H, -0.18), dir: v3(0, 0, -1) }; mports.nozzle_bottom = { pos: v3(0, 0, -0.18), dir: v3(0, 0, -1) };
    lab(sub, v3(0.06, H * lv, 0.05), 'magnetic level gauge — ' + Math.round(lv * 100) + ' %', null);
    return { g, subLabels: sub, mports };
  };
  // ---------- spur gear and transmission shaft (14 Dec: Assembly editor step 4) ----------
  // Both are built in a holder whose local z is the shaft direction (axis x, y or z); the turning node spins about that z.
  const AXB = { x: [[0, 1, 0], [0, 0, 1], [1, 0, 0]], y: [[0, 0, 1], [1, 0, 0], [0, 1, 0]], z: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] };
  const axisHolder = (axis) => { const b = (AXB[axis] || AXB.z).map((a) => v3(a[0], a[1], a[2])), h = new THREE.Group(); h.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(b[0], b[1], b[2])); return { h, e3: b[2] }; };
  B.gear = (p, s, q) => {
    const d = Math.max(0.01, num(s[0], 0.1)), z = Math.max(6, Math.min(300, Math.round(num(q.teeth, 20)))), b = Math.max(0.002, num(s[1], Math.max(0.006, d * 0.25))), m = d / z;
    const ra = d / 2 + m, rf = Math.max(d / 2 - 1.25 * m, d * 0.18), rb = Math.max(0.002, Math.min(num(q.bore, d * 0.2) / 2, rf * 0.6)), rh = Math.min(rf * 0.78, rb * 2.1);
    const ax = ['x', 'y', 'z'].includes(q.axis) ? q.axis : 'z', { h, e3 } = axisHolder(ax), g = new THREE.Group(), sub = [], anims = [], mports = {}, M = q.material || 'steel';
    g.add(h); const rot = new THREE.Group(); rot.name = 'gear (turning)'; rot.rotation.z = num(q.offset, 0) * deg; h.add(rot);
    const P = Math.PI / z, sh = new THREE.Shape(), pt = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
    for (let k = 0; k < z; k++) {
      const a = k * 2 * P, pts = [pt(rf, a - P), pt(rf, a - P * 0.62), pt(ra, a - P * 0.28), pt(ra, a + P * 0.28), pt(rf, a + P * 0.62)];
      pts.forEach(([x, y], i) => (k === 0 && i === 0 ? sh.moveTo(x, y) : sh.lineTo(x, y)));
    }
    sh.closePath();
    const hole = (cx, cy, r) => { const c = new THREE.Path(); c.absarc(cx, cy, r, 0, Math.PI * 2, true); return c; };
    const web = d > 0.2 && rf * 0.72 - rh > d * 0.08;
    if (web) { const rr = (rh + rf * 0.72) / 2, hr = (rf * 0.72 - rh) * 0.36; for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + P; sh.holes.push(hole(rr * Math.cos(a), rr * Math.sin(a), hr)); } }
    sh.holes.push(hole(0, 0, rh * 0.98));
    const ext = (shape, depth) => { const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 18 }); geo.translate(0, 0, -depth / 2); return geo; };
    rot.add(mesh(ext(sh, b), M, 'gear teeth'));
    const hub = new THREE.Shape(); hub.absarc(0, 0, rh, 0, Math.PI * 2, false);
    const bore = new THREE.Path(); bore.moveTo(rb, 0); bore.absarc(0, 0, rb, 0, Math.PI * 1.88, false); bore.lineTo(rb * 1.25 * Math.cos(Math.PI * 1.88), rb * 1.25 * Math.sin(Math.PI * 1.88)); bore.lineTo(rb * 1.25, 0); bore.closePath(); hub.holes.push(bore);
    rot.add(mesh(ext(hub, q.hub === false ? b : b * 1.5), q.hub === false ? M : 'dark', 'hub with keyway'));
    mports.hub_front = { pos: e3.clone().multiplyScalar(b * 0.75), dir: e3.clone() }; mports.hub_back = { pos: e3.clone().multiplyScalar(-b * 0.75), dir: e3.clone().negate() };
    lab(sub, e3.clone().multiplyScalar(b), z + ' teeth · module ' + (m * 1000).toFixed(1) + ' mm', null);
    const turns = num(q.turns, 2); anims.push({ clip: 'run', make: (T) => [turnTrack(rot, v3(0, 0, 1), turns, T)] });
    return { g, subLabels: sub, anims, mports };
  };
  B.shaft = (p, s, q) => {
    const L = Math.max(0.02, num(s[0], 0.6)), r = Math.max(0.003, num(s[1], 0.05) / 2), ax = ['x', 'y', 'z'].includes(q.axis) ? q.axis : 'x', { h, e3 } = axisHolder(ax);
    const g = new THREE.Group(), sub = [], anims = [], mports = {}, M = q.material || 'steel';
    g.add(h); const rot = new THREE.Group(); rot.name = 'shaft (turning)'; h.add(rot);
    rot.add(cyl(r, L, 'z', M, 'shaft', 28));
    if (q.keys !== false) [-1, 1].forEach((k) => rot.add(put(box(r * 0.5, r * 0.3, Math.min(L * 0.2, r * 5), 'dark', 'key'), 0, r * 0.92, k * (L / 2 - Math.min(L * 0.12, r * 3)))));
    if (q.coupling !== false) [-1, 1].forEach((k) => {
      const c = new THREE.Group(); c.name = 'coupling half'; c.position.z = k * (L / 2 - r * 1.1); rot.add(c);
      c.add(cyl(r * 2.1, r * 1.8, 'z', 'dark', 'coupling hub', 28)); c.add(put(cyl(r * 3.1, r * 0.5, 'z', M, 'coupling flange', 32), 0, 0, k * r * 0.9));
      for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4; c.add(put(cyl(r * 0.22, r * 0.9, 'z', 'dark', 'coupling bolt', 10), r * 2.5 * Math.cos(a), r * 2.5 * Math.sin(a), k * r * 0.9)); }
    });
    mports.end1 = { pos: e3.clone().multiplyScalar(-L / 2), dir: e3.clone().negate() }; mports.end2 = { pos: e3.clone().multiplyScalar(L / 2), dir: e3.clone() };
    const turns = num(q.turns, 4); anims.push({ clip: 'run', make: (T) => [turnTrack(rot, v3(0, 0, 1), turns, T)] });
    return { g, subLabels: sub, anims, mports };
  };
  // ---------- cut-away process parts (drawn from catalogue cut-aways K sent, 2026-12-15) ----------
  Object.assign(MDEF, { section: [0xc8322a, 0.1, 0.6], castBlue: [0x3d6b94, 0.35, 0.5], ss: [0xc9ced3, 0.8, 0.28], spring: [0x6d747b, 0.75, 0.35], frp: [0x7d939e, 0.1, 0.6], concrete: [0xa7a49c, 0, 0.9] });
  function matD(k) { const key = k + '|ds'; if (mats[key]) return mats[key]; const m = mat(k).clone(); m.side = THREE.DoubleSide; m.name = k; return (mats[key] = m); }
  const CUTS = { half: [Math.PI / 2, Math.PI], quarter: [Math.PI / 2, 1.5 * Math.PI], none: [0, 2 * Math.PI] };
  const cutOf = (v, dflt) => (v === false || v === 'none' || v === 0 ? 'none' : v === 'half' || v === 'quarter' ? v : dflt);
  // revolve a closed (r, y) profile about y; the cut removes the +x/+z quarter (or the +z half) and shows red section faces
  function revCut(prof, k, name, cut, seg, secK) {
    const [a0, al] = CUTS[cut] || CUTS.none, n = Math.max(8, Math.round(((seg || 40) * al) / (2 * Math.PI))), gs = [];
    for (let i = 0; i < prof.length; i++) {
      const a = prof[i], b = prof[(i + 1) % prof.length];
      if ((a[0] < 1e-7 && b[0] < 1e-7) || Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-7) continue;
      gs.push(new THREE.LatheGeometry([new THREE.Vector2(a[0], a[1]), new THREE.Vector2(b[0], b[1])], n, a0, al));
    }
    const grp = new THREE.Group(); grp.name = name;
    const m = new THREE.Mesh(merge(gs), matD(k)); m.name = name; grp.add(m);
    if (al < 2 * Math.PI - 1e-6) {
      const sh = new THREE.Shape(prof.map(([r, y]) => new THREE.Vector2(r, y)));
      [a0, a0 + al].forEach((th) => { const f = new THREE.ShapeGeometry(sh); f.rotateY(th - Math.PI / 2); const fm = new THREE.Mesh(f, matD(secK || 'section')); fm.name = name + ' (cut face)'; grp.add(fm); });
    }
    return grp;
  }
  const tube = (ri, ro, a, b) => [[ri, a], [ro, a], [ro, b], [ri, b]];
  // same, revolved about x (the cut stays on the +z side)
  function revX(prof, k, name, cut, x, y, secK) { const g0 = revCut(prof, k, name, cut, 32, secK); g0.rotation.z = -Math.PI / 2; g0.position.set(x || 0, y || 0, 0); return g0; }
  function fluidRev(prof, hex, op, name, cut) { const g0 = revCut(prof, 'water', name, cut, 40, 'water'); g0.traverse((o) => { if (o.isMesh) o.material = fluidMat(hex, op, 0.15, name); }); return g0; }
  // sampled keyframes: list of {node, y:(u)=>dy, sy:(u)=>scale y, s:(u)=>uniform scale, rz:(u)=>angle about z}
  function keyAnim(list, clip) {
    return { clip: clip || 'run', make: (T) => {
      const n = 96, ts = []; for (let i = 0; i <= n; i++) ts.push((i / n) * T); const out = [];
      list.forEach((e) => {
        const nd = e.node, p0 = nd.position.clone(), s0 = nd.scale.clone(), q0 = nd.quaternion.clone();
        if (e.y) out.push(new THREE.VectorKeyframeTrack(nd.uuid + '.position', ts, [].concat(...ts.map((t) => [p0.x, p0.y + e.y(t / T), p0.z]))));
        if (e.sy || e.s) out.push(new THREE.VectorKeyframeTrack(nd.uuid + '.scale', ts, [].concat(...ts.map((t) => { const u = t / T; if (e.s) { const v = Math.max(1e-3, e.s(u)); return [v, v, v]; } return [s0.x, Math.max(1e-3, e.sy(u)), s0.z]; }))));
        if (e.rz) out.push(new THREE.QuaternionKeyframeTrack(nd.uuid + '.quaternion', ts, [].concat(...ts.map((t) => { const qq = q0.clone().multiply(new THREE.Quaternion().setFromAxisAngle(v3(0, 0, 1), e.rz(t / T))); return [qq.x, qq.y, qq.z, qq.w]; }))));
      });
      return out;
    } };
  }
  // piecewise-linear [[u, v], ...] with smooth steps
  const ramp = (pts) => (u) => { for (let i = 1; i < pts.length; i++) if (u <= pts[i][0]) { const [u0, v0] = pts[i - 1], [u1, v1] = pts[i]; return v0 + (v1 - v0) * ez(u1 > u0 ? (u - u0) / (u1 - u0) : 1); } return pts[pts.length - 1][1]; };

  // inverted-bucket steam trap: half section; bucket sinks (valve open, condensate out) / floats on steam (valve shut)
  B.bucket_trap = (p, s, q) => {
    const D = Math.max(0.012, num(s[0], 0.025)), k = D / 0.025, cut = cutOf(q.cutaway, 'half');
    const g = new THREE.Group(), S = new THREE.Group(), sub = [], anims = [], solid = [], mports = {}; S.name = 'trap (scale)'; S.scale.setScalar(k); g.add(S);
    const L = (v, t) => lab(sub, v.clone().multiplyScalar(k), t, null);
    S.add(revCut([[0, -0.14], [0.05, -0.14], [0.062, -0.128], [0.062, 0.05], [0.076, 0.05], [0.076, 0.064], [0.055, 0.064], [0.055, -0.122], [0.046, -0.132], [0, -0.132]], 'castBlue', 'trap body', cut));
    S.add(revCut([[0, 0.064], [0.076, 0.064], [0.076, 0.078], [0.05, 0.078], [0.046, 0.112], [0, 0.116]], 'castBlue', 'cover (cap)', cut));
    S.add(boltRing('y', v3(0, 0.071, 0), 0.068, 6, 0.007, 0.03, false));
    [-1, 1].forEach((sg) => { const c0 = revX(tube(0.0135, 0.022, 0.03, 0.105), 'castBlue', sg < 0 ? 'inlet connection' : 'outlet connection', cut, 0, 0.095); c0.rotation.z = (-sg * Math.PI) / 2; S.add(c0); });
    S.add(put(mesh(hexGeo(0.026, 0.012), 'dark', 'test / drain plug'), 0, -0.146, 0));
    // water filling the body (condensate)
    S.add(fluidRev([[0, -0.132], [0.054, -0.132], [0.054, 0.062], [0, 0.062]], '#1e8bff', 0.18, 'condensate in body', cut));
    // inlet riser: down beside the bucket, across the bottom, up inside the bucket
    S.add(mesh(sweep(roundPath([v3(-0.03, 0.095, 0), v3(-0.047, 0.095, 0), v3(-0.047, -0.118, 0), v3(0, -0.118, 0), v3(0, -0.008, 0)], 0.008), 0.0055, 12), 'ss', 'inlet riser tube'));
    S.add(put(cyl(0.0095, 0.08, 'y', 'grating', 'built-in strainer screen', 16), -0.047, -0.03, 0));
    S.add(put(cyl(0.0068, 0.008, 'y', 'dark', 'check valve (anti water-hammer)', 16), -0.047, 0.07, 0));
    // valve seat at the outlet and the moving parts
    S.add(put(cyl(0.006, 0.01, 'y', 'ss', 'valve seat (orifice)', 16), 0.03, 0.059, 0));
    const lever = new THREE.Group(); lever.name = 'lever (moves)'; lever.position.set(0.05, 0.047, 0); S.add(lever); solid.push(lever);
    lever.add(put(box(0.058, 0.003, 0.008, 'ss', 'lever arm'), -0.027, 0, 0)); lever.add(put(cyl(0.003, 0.012, 'z', 'dark', 'lever pivot', 10), 0, 0, 0));
    lever.add(put(new THREE.Mesh(new THREE.SphereGeometry(0.0055, 16, 10), mat('ss')), -0.02, 0.0045, 0)); lever.children[2].name = 'valve head';
    S.add(put(box(0.006, 0.016, 0.01, 'ss', 'lever bracket'), 0.05, 0.056, 0));
    const bk = new THREE.Group(); bk.name = 'inverted bucket (moves)'; S.add(bk); solid.push(bk);
    const top = 0.033, bot = top - 0.1, R = 0.042, tw = 0.0025;
    bk.add(revCut([[0, top], [R, top], [R, bot], [R - tw, bot], [R - tw, top - tw], [0, top - tw]], 'ss', 'inverted bucket', cut, 40, 'ss'));
    bk.add(put(cyl(0.0022, 0.012, 'y', 'ss', 'bail (hangs on lever)', 8), 0.002, top + 0.006, 0));
    bk.add(put(cyl(0.0022, 0.004, 'y', 'dark', 'vent hole', 8), 0.016, top - 0.001, 0));
    const steam = new THREE.Group(); steam.name = 'steam trapped in the bucket'; steam.position.y = top - tw; bk.add(steam);
    { const sg = fluidRev([[0, -0.06], [R - tw - 0.001, -0.06], [R - tw - 0.001, 0], [0, 0]], '#f2f6fa', 0.55, 'steam', cut); steam.add(sg); }
    const drip = new THREE.Group(); drip.name = 'condensate discharge'; drip.position.set(0.03, 0.062, 0); S.add(drip);
    const dots = flowDots(drip, [v3(0, -0.006, 0), v3(0, 0.03, 0), v3(0.075, 0.033, 0)], '#1e8bff', '#5fd3ff', 1, 0.0035, 0.01, 'condensate', 2); anims.push(dots);
    // cycle: I open (bucket down) → II steam arrives, bucket floats, valve shuts → III steam vents & condenses, bucket sinks
    const lift = ramp([[0, 0], [0.34, 0], [0.42, 0.15], [0.48, 1], [0.8, 1], [0.86, 0], [1, 0]]), steamV = ramp([[0, 0.05], [0.33, 0.05], [0.44, 1], [0.6, 0.9], [0.82, 0.3], [0.88, 0.08], [1, 0.05]]);
    anims.push(keyAnim([
      { node: bk, y: (u) => -0.02 * (1 - lift(u)) },
      { node: lever, rz: (u) => 0.41 * (1 - lift(u)) },
      { node: steam, sy: (u) => steamV(u) },
      { node: drip, s: (u) => (lift(u) > 0.6 ? 1e-3 : 1 - lift(u) / 0.6) }
    ]));
    L(v3(-0.03, 0.0, 0.05), 'inverted bucket: floats on steam → shuts the valve'); L(v3(0.03, 0.075, 0.02), 'valve & seat (top of the trap)'); L(v3(0.04, 0.04, 0.03), 'lever');
    L(v3(-0.06, -0.05, 0.02), 'strainer screen on the inlet riser'); L(v3(-0.06, 0.07, 0.02), 'check valve'); L(v3(0.016, top + 0.01, 0.03), 'vent hole: steam bleeds out & condenses');
    L(v3(-0.1, 0.12, 0), 'steam + condensate IN'); L(v3(0.1, 0.12, 0), 'condensate OUT');
    mports.in = { pos: v3(-0.105 * k, 0.095 * k, 0), dir: v3(-1, 0, 0) }; mports.out = { pos: v3(0.105 * k, 0.095 * k, 0), dir: v3(1, 0, 0) };
    return { g, subLabels: sub, anims, solid, mports };
  };

  // spring-loaded safety (relief) valve: half section; closed → simmer → pop to full lift → blowdown → reseat
  B.safety_valve = (p, s, q) => {
    const D = Math.max(0.015, num(s[0], 0.05)), k = D / 0.05, cut = cutOf(q.cutaway, 'half'), M = q.material || 'castBlue';
    const g = new THREE.Group(), S = new THREE.Group(), sub = [], anims = [], solid = [], mports = {}; S.name = 'valve (scale)'; S.scale.setScalar(k); g.add(S);
    const L = (v, t) => lab(sub, v.clone().multiplyScalar(k), t, null);
    S.add(revCut([[0.025, 0], [0.0825, 0], [0.0825, 0.02], [0.03, 0.02]], M, 'inlet flange (bottom)', cut));
    S.add(boltRing('y', v3(0, 0.01, 0), 0.064, 8, 0.012, 0.04, true));
    S.add(revCut([[0.021, 0], [0.03, 0], [0.03, 0.094], [0.027, 0.1], [0.021, 0.1]], 'ss', 'nozzle (seat on top)', cut, 40, 'ss'));
    S.add(revCut([[0.03, 0.02], [0.075, 0.02], [0.088, 0.06], [0.088, 0.13], [0.064, 0.165], [0.092, 0.165], [0.092, 0.182], [0.03, 0.182], [0.03, 0.168], [0.052, 0.15], [0.076, 0.125], [0.076, 0.06], [0.064, 0.032], [0.03, 0.032]], M, 'body', cut));
    S.add(revX(tube(0.04, 0.05, 0.06, 0.165), M, 'outlet nozzle (side)', cut, 0, 0.095)); S.add(revX(tube(0.04, 0.1, 0.165, 0.183), M, 'outlet flange', cut, 0, 0.095));
    S.add(revCut([[0.03, 0.084], [0.041, 0.084], [0.041, 0.097], [0.03, 0.097]], 'bronze', 'adjusting ring (blowdown ring)', cut, 40, 'bronze'));
    S.add(revCut([[0.03, 0.182], [0.092, 0.182], [0.092, 0.196], [0.046, 0.196], [0.046, 0.36], [0.014, 0.36], [0.014, 0.35], [0.038, 0.35], [0.038, 0.196], [0.03, 0.196]], M, 'bonnet', cut));
    S.add(boltRing('y', v3(0, 0.189, 0), 0.08, 8, 0.01, 0.05, true));
    // moving parts
    const lift = new THREE.Group(); lift.name = 'disc + spindle (lifts)'; S.add(lift); solid.push(lift);
    lift.add(revCut([[0, 0.1], [0.033, 0.1], [0.033, 0.111], [0.026, 0.119], [0, 0.119]], 'ss', 'disc', cut, 40, 'ss'));
    lift.add(revCut([[0, 0.119], [0.04, 0.119], [0.04, 0.137], [0.018, 0.15], [0, 0.15]], 'steel', 'disc holder', cut, 40, 'steel'));
    lift.add(put(cyl(0.008, 0.29, 'y', 'ss', 'spindle', 16), 0, 0.15 + 0.145, 0));
    lift.add(put(cyl(0.034, 0.007, 'y', 'steel', 'lower spring seat', 32), 0, 0.2, 0));
    lift.add(put(mesh(hexGeo(0.022, 0.01), 'dark', 'lifting nut'), 0, 0.432, 0));
    // spring between the seats: built hanging from the upper seat so it can shrink in y
    const spr = new THREE.Group(); spr.name = 'spring (compresses)'; spr.position.y = 0.326; S.add(spr);
    { const pts = [], turns = 7.5, Ls = 0.122, n = Math.round(turns * 24); for (let i = 0; i <= n; i++) { const a = (i / 24) * Math.PI * 2; pts.push(v3(0.026 * Math.cos(a), -Ls * (i / n), 0.026 * Math.sin(a))); } spr.add(mesh(sweep(pts, 0.0045, 8), 'spring', 'spring')); }
    S.add(put(cyl(0.034, 0.006, 'y', 'steel', 'upper spring seat', 32), 0, 0.329, 0));
    S.add(put(cyl(0.012, 0.07, 'y', 'steel', 'adjusting screw (sets the pressure)', 16), 0, 0.365, 0));
    S.add(put(mesh(hexGeo(0.032, 0.01), 'dark', 'lock nut'), 0, 0.365, 0));
    S.add(revCut([[0.014, 0.36], [0.026, 0.36], [0.026, 0.43], [0.02, 0.445], [0.012, 0.445], [0.012, 0.44]], M, 'cap', cut));
    const lv = new THREE.Group(); lv.name = 'lifting lever'; lv.position.set(0.02, 0.44, 0); S.add(lv);
    lv.add(put(box(0.11, 0.008, 0.01, 'steel', 'lever'), 0.055, 0.004, 0)); lv.add(put(cyl(0.003, 0.03, 'z', 'dark', 'lever pin', 10), 0, 0, 0));
    // discharge
    const dis = new THREE.Group(); dis.name = 'discharge'; dis.position.set(0, 0.106, 0); S.add(dis);
    anims.push(flowDots(dis, [v3(0.03, 0, -0.01), v3(0.06, -0.005, -0.01), v3(0.09, -0.011, -0.01), v3(0.2, -0.011, -0.01)], '#ffffff', '#cfe8ff', 1, 0.005, 0.013, 'steam', 2));
    const LIFT = 0.012, h = ramp([[0, 0], [0.14, 0], [0.26, 0.08], [0.3, 0.12], [0.34, 1], [0.58, 1], [0.72, 0.25], [0.76, 0], [1, 0]]);
    anims.push(keyAnim([{ node: lift, y: (u) => LIFT * h(u) }, { node: spr, sy: (u) => (0.122 - LIFT * h(u)) / 0.122 }, { node: dis, s: (u) => (h(u) < 0.01 ? 1e-3 : 0.3 + 0.7 * h(u)) }]));
    L(v3(0.0, 0.48, 0), 'adjusting screw + lock nut + cap'); L(v3(-0.06, 0.27, 0.04), 'spring holds the disc shut'); L(v3(-0.05, 0.11, 0.04), 'disc on the nozzle seat');
    L(v3(-0.06, 0.09, 0.03), 'adjusting ring: sets the pop and the blowdown'); L(v3(0.2, 0.12, 0), 'outlet (discharge)'); L(v3(0, -0.03, 0), 'inlet (protected pressure)');
    L(v3(0.12, 0.46, 0), 'lifting lever'); L(v3(-0.12, 0.2, 0), 'cycle: closed → simmer → pop (full lift) → blowdown → reseat');
    mports.in = { pos: v3(0, 0, 0), dir: v3(0, -1, 0) }; mports.out = { pos: v3(0.183 * k, 0.095 * k, 0), dir: v3(1, 0, 0) };
    return { g, subLabels: sub, anims, solid, mports };
  };

  // cooling-tower fill: canvas with wavy film-fill lines, hot (red, top) → cool (blue, bottom)
  const fillCache = {};
  const fillMat = (kind) => {
    if (fillCache[kind]) return fillCache[kind];
    let m;
    if (typeof document === 'undefined') m = new THREE.MeshStandardMaterial({ color: 0xc87a6a, roughness: 0.8 });
    else {
      const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d');
      const gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#d8473a'); gr.addColorStop(0.5, '#b58bb5'); gr.addColorStop(1, '#3f7fd6'); x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
      x.strokeStyle = 'rgba(255,255,255,0.55)'; x.lineWidth = 2;
      if (kind === 'cell') { for (let r = 0; r < 18; r++) for (let cc = 0; cc < 18; cc++) { const cx = cc * 15 + (r % 2 ? 7 : 0), cy = r * 14; x.beginPath(); for (let i = 0; i <= 6; i++) { const a = (i * Math.PI) / 3; x.lineTo(cx + 6 * Math.cos(a), cy + 6 * Math.sin(a)); } x.stroke(); } }
      else for (let i = 0; i < 26; i++) { x.beginPath(); for (let y = 0; y <= 256; y += 4) x.lineTo(i * 10 + 4 * Math.sin(y / 9 + i), y); x.stroke(); }
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(kind === 'cell' ? 3 : 2, 1);
      m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.75, side: THREE.DoubleSide });
    }
    m.name = kind === 'cell' ? 'cellular drift eliminator' : 'film fill (hot top → cool bottom)';
    return (fillCache[kind] = m);
  };
  const fillBox = (w, h, d, x, y, z, kind, name) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), fillMat(kind)); m.name = name; m.position.set(x, y, z); return m; };
  // blade (chevron) drift eliminator pack, blades run along x, rows across z; at height y
  function bladePack(w, d, y, x0, z0, name, cutQ) {
    const gs = [], pitch = 0.07, hh = 0.12;
    for (let z = -d / 2 + pitch / 2; z < d / 2; z += pitch) {
      [-1, 1].forEach((sg) => { const b = new THREE.BoxGeometry(cutQ && z > 0 ? w / 2 : w, hh * 0.55, 0.004); b.rotateX(sg * 0.6); b.translate(cutQ && z > 0 ? -w / 4 : 0, sg * hh * 0.22, z); gs.push(b); });
    }
    const m = mesh(merge(gs), 'plastic', name); m.position.set(x0, y, z0); return m;
  }
  // mechanical-draught cooling tower: counterflow (fill under the spray) or crossflow (fill beside the plenum), induced draught
  B.cooling_tower = (p, s, q) => {
    const W = num(s[0], 4), Dd = num(s[1], W), H = num(s[2], 5), kind = q.kind === 'crossflow' ? 'crossflow' : 'counterflow', elim = q.eliminator === 'cellular' ? 'cell' : 'blade', open = q.cutaway !== false;
    const g = new THREE.Group(), sub = [], anims = [], solid = [], mports = {}, L = (v, t) => lab(sub, v, t, null);
    const yb = 0.5, yDeck = 0.82 * H, yFan = yDeck + 0.25, Rf = Math.min(W, Dd) * 0.36, cw = 0.12;
    // basin + water
    g.add(put(box(W + 0.2, 0.15, Dd + 0.2, 'concrete', 'basin floor'), 0, 0.075, 0));
    g.add(put(box(W + 0.2, yb, 0.1, 'concrete', 'basin wall'), 0, yb / 2, -Dd / 2 - 0.05)); g.add(put(box(0.1, yb, Dd + 0.2, 'concrete', 'basin wall'), -W / 2 - 0.05, yb / 2, 0));
    if (!open) { g.add(put(box(W + 0.2, yb, 0.1, 'concrete', 'basin wall'), 0, yb / 2, Dd / 2 + 0.05)); g.add(put(box(0.1, yb, Dd + 0.2, 'concrete', 'basin wall'), W / 2 + 0.05, yb / 2, 0)); }
    else { g.add(put(box(W / 2 + 0.1, yb, 0.1, 'section', 'basin wall (cut)'), -W / 4, yb / 2, Dd / 2 + 0.05)); g.add(put(box(0.1, yb, Dd / 2 + 0.1, 'section', 'basin wall (cut)'), W / 2 + 0.05, yb / 2, -Dd / 4)); }
    { const wm = new THREE.Mesh(new THREE.BoxGeometry(W, 0.25, Dd), fluidMat('#2f7fd8', 0.55, 0.2, 'cold water')); wm.name = 'cold-water basin'; wm.position.y = 0.27; g.add(wm); }
    // casing: corner posts + panels on the back (−z) and left (−x); the front-right quarter is cut away
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => g.add(put(box(cw, yDeck - yb, cw, 'struct', 'corner post'), (a * (W - cw)) / 2, (yb + yDeck) / 2, (b * (Dd - cw)) / 2)));
    const panel = (w, h, x, y, z, rotY, name, k) => { const m = put(box(w, h, 0.03, k || 'frp', name), x, y, z); m.rotation.y = rotY; g.add(m); return m; };
    const louvres = (len, y0, y1, x, z, rotY) => { const gs = []; for (let y = y0 + 0.08; y < y1; y += 0.16) { const b = new THREE.BoxGeometry(len, 0.012, 0.16); b.rotateX(-0.6); b.translate(0, y, 0); gs.push(b); } const m = mesh(merge(gs), 'frp', 'air-inlet louvres'); m.rotation.y = rotY; m.position.set(x, 0, z); g.add(m); };
    // which zones are louvred (air inlet) vs solid
    const inlet0 = kind === 'counterflow' ? yb : yb + 0.1, inlet1 = kind === 'counterflow' ? 0.3 * H : 0.72 * H;
    const sideWall = (axis, sg, half) => { // axis 'x' → wall at x = sg*W/2 (normal x); half: true → only z<0 half
      const len = axis === 'x' ? Dd : W, wlen = half ? len / 2 : len, off = half ? -len / 4 : 0, rot = axis === 'x' ? Math.PI / 2 : 0;
      const pos = (y) => (axis === 'x' ? [(sg * W) / 2, y, off] : [off, y, (sg * Dd) / 2]);
      const louvred = kind === 'counterflow' || axis === 'x';
      if (louvred) { const [x, , z] = pos(0); louvres(wlen, inlet0, inlet1, x, z, rot); }
      const y0 = louvred ? inlet1 : yb, [x, , z] = pos(0); panel(wlen, yDeck - y0, x, (y0 + yDeck) / 2, z, rot, 'casing panel');
      if (half) { const e = put(box(0.05, yDeck - yb, 0.05, 'section', 'cut edge'), axis === 'x' ? x : 0, (yb + yDeck) / 2, axis === 'x' ? 0 : z); g.add(e); }
    };
    sideWall('x', -1, false); sideWall('z', -1, false);
    if (open) { sideWall('x', 1, true); sideWall('z', 1, true); }
    else { sideWall('x', 1, false); sideWall('z', 1, false); }
    // fan deck + stack + fan
    const deck = put(box(W, 0.08, Dd, 'grating', 'fan deck'), 0, yDeck, 0); g.add(deck);
    g.add(revCut(tube(Rf + 0.02, Rf + 0.06, yDeck, H), 'frp', 'fan stack (velocity recovery)', open ? 'quarter' : 'none', 48));
    const fan = new THREE.Group(); fan.name = 'fan (turning)'; fan.position.y = yFan + 0.15; g.add(fan); solid.push(fan);
    fan.add(cyl(0.12, 0.12, 'y', 'dark', 'fan hub', 20)); const nb = 6; for (let i = 0; i < nb; i++) { const b = put(box(Rf * 0.92, 0.012, 0.22, 'fanp', 'fan blade'), Math.cos((i * 2 * Math.PI) / nb) * Rf * 0.5, 0, -Math.sin((i * 2 * Math.PI) / nb) * Rf * 0.5); b.rotation.y = (i * 2 * Math.PI) / nb; b.rotateX(0.25); fan.add(b); }
    g.add(put(cyl(0.025, 0.25, 'y', 'steel', 'fan shaft'), 0, yFan + 0.0, 0)); g.add(put(box(0.36, 0.26, 0.3, 'motor', 'right-angle gearbox'), 0, yDeck + 0.17, 0));
    g.add(put(box(0.45, 0.28, 0.28, 'motor', 'fan motor'), -Rf - 0.5, yDeck + 0.18, 0)); g.add(put(cyl(0.03, Rf + 0.3, 'x', 'steel', 'drive shaft'), -(Rf + 0.3) / 2 - 0.15, yDeck + 0.18, 0));
    anims.push({ clip: 'run', make: (T) => [turnTrack(fan, v3(0, 1, 0), num(q.turns, 6), T)] });
    const hot = '#e8452f', cold = '#2f7fe8', air0 = '#bfe6ff', air1 = '#ffe3c4';
    const fillQ = (x0, x1, y0, y1, z0, z1, kd, name) => g.add(fillBox(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, kd, name));
    const inW = W - 2 * cw, inD = Dd - 2 * cw;
    if (kind === 'counterflow') {
      const yF0 = 0.34 * H, yF1 = 0.56 * H, ySp = 0.62 * H, yE = 0.7 * H;
      // fill pack, with the front-right quarter removed when cut away
      if (open) { fillQ(-inW / 2, 0, yF0, yF1, -inD / 2, inD / 2, 'fill', 'film fill pack'); fillQ(0, inW / 2, yF0, yF1, -inD / 2, 0, 'fill', 'film fill pack'); }
      else fillQ(-inW / 2, inW / 2, yF0, yF1, -inD / 2, inD / 2, 'fill', 'film fill pack');
      g.add(put(box(inW, 0.05, 0.05, 'struct', 'fill support beam'), 0, yF0 - 0.04, -inD / 4)); g.add(put(box(inW, 0.05, 0.05, 'struct', 'fill support beam'), 0, yF0 - 0.04, inD / 4));
      // distribution: header along x, laterals along z, nozzles
      g.add(put(cyl(0.09, inW, 'x', 'pipe', 'hot-water header', 24), 0, ySp + 0.12, -inD / 2 + 0.25));
      const noz = [];
      for (let x = -inW / 2 + 0.35; x < inW / 2; x += 0.6) {
        const zEnd = open && x > 0 ? 0 : inD / 2 - 0.1, len = zEnd - (-inD / 2 + 0.25);
        g.add(put(cyl(0.04, len, 'z', 'pipe', 'spray lateral', 14), x, ySp + 0.12, -inD / 2 + 0.25 + len / 2));
        for (let z = -inD / 2 + 0.45; z < zEnd; z += 0.5) { const n0 = new THREE.CylinderGeometry(0.02, 0.06, 0.1, 12); n0.translate(x, ySp + 0.04, z); noz.push(n0); }
      }
      g.add(mesh(merge(noz), 'dark', 'spray nozzles'));
      if (elim === 'cell') { if (open) { fillQ(-inW / 2, 0, yE, yE + 0.15, -inD / 2, inD / 2, 'cell', 'drift eliminators (cellular)'); fillQ(0, inW / 2, yE, yE + 0.15, -inD / 2, 0, 'cell', 'drift eliminators (cellular)'); } else fillQ(-inW / 2, inW / 2, yE, yE + 0.15, -inD / 2, inD / 2, 'cell', 'drift eliminators (cellular)'); }
      else g.add(bladePack(inW, inD, yE + 0.07, 0, 0, 'drift eliminators (blade type)', open));
      // riser + hot water in
      g.add(put(cyl(0.09, ySp + 0.12, 'y', 'pipe', 'hot-water riser', 20), -W / 2 - 0.25, (ySp + 0.12) / 2, -inD / 2 + 0.25)); g.add(put(cyl(0.09, 0.4, 'x', 'pipe', 'riser to header', 20), -W / 2 - 0.05, ySp + 0.12, -inD / 2 + 0.25));
      mports.hot_in = { pos: v3(-W / 2 - 0.25, 0, -inD / 2 + 0.25), dir: v3(0, -1, 0) };
      // water: hot spray, through the (cut) fill, rain zone, basin
      const wz = [inD * 0.2, inD * 0.36], wx = [inW * 0.12, inW * 0.3];
      if (open) wx.forEach((x) => wz.forEach((z) => { const dg = new THREE.Group(); dg.name = 'water falling'; g.add(dg); anims.push(flowDots(dg, [v3(x, ySp, z), v3(x, 0.4, z)], hot, cold, 5, 0.035, 0.22, 'water', 2)); }));
      // air: in through the louvres, up through rain zone, fill, eliminators, out of the stack
      [inD * 0.25, -inD * 0.25].forEach((z, i) => { const ag = new THREE.Group(); ag.name = 'air flow'; g.add(ag); anims.push(flowDots(ag, [v3(W / 2 + 0.6, 0.18 * H, i ? z : z), v3(W * 0.15, 0.2 * H, z), v3(W * 0.08, yF0, z * 0.8), v3(Rf * 0.4, yDeck, z * 0.4), v3(Rf * 0.3, H + 0.8, z * 0.3)], air0, air1, 4, 0.05, 0.3, 'air', 3)); });
      L(v3(W * 0.3, (yF0 + yF1) / 2, inD * 0.5), 'fill pack: water film gives up heat (hot → cool)'); L(v3(W * 0.3, ySp, inD * 0.5), 'spray nozzles (water distribution)');
      L(v3(W * 0.3, yE + 0.1, inD * 0.5), elim === 'cell' ? 'drift eliminators (cellular)' : 'drift eliminators (blade type)'); L(v3(W / 2 + 0.3, (inlet0 + inlet1) / 2, inD * 0.3), 'air in through louvres (rain zone)');
    } else {
      const fw = Math.max(0.5, W * 0.24), yF0 = yb + 0.1, yF1 = 0.72 * H, xin = W / 2 - cw - fw;
      [-1, 1].forEach((sg) => {
        const x0 = sg < 0 ? -inW / 2 : xin, x1 = x0 + fw;
        if (open && sg > 0) { fillQ(x0, x1, yF0, yF1, -inD / 2, 0, 'fill', 'film fill (crossflow)'); } else fillQ(x0, x1, yF0, yF1, -inD / 2, inD / 2, 'fill', 'film fill (crossflow)');
        const xe = sg < 0 ? x1 + 0.08 : x0 - 0.08, zl = open && sg > 0 ? inD / 2 : inD;
        const ep = []; for (let z = -inD / 2 + 0.04; z < -inD / 2 + zl; z += 0.06) [-1, 1].forEach((a) => { const b = new THREE.BoxGeometry(0.004, yF1 - yF0, 0.09); b.rotateY(a * 0.6); b.translate(xe + a * 0.025, (yF0 + yF1) / 2, z); ep.push(b); });
        g.add(mesh(merge(ep), 'plastic', 'drift eliminators (blade type)'));
        const bz = open && sg > 0 ? -inD / 4 : 0, bl = open && sg > 0 ? inD / 2 : inD;
        g.add(put(box(fw, 0.18, bl, 'frp', 'hot-water distribution basin'), (x0 + x1) / 2, yF1 + 0.1, bz));
        { const wm = new THREE.Mesh(new THREE.BoxGeometry(fw - 0.06, 0.1, bl - 0.06), fluidMat(hot, 0.6, 0.3, 'hot water')); wm.name = 'hot water in basin'; wm.position.set((x0 + x1) / 2, yF1 + 0.14, bz); g.add(wm); }
        if (open && sg > 0) [0.3, 0.7].forEach((f) => { const dg = new THREE.Group(); dg.name = 'water falling'; g.add(dg); const x = x0 + fw * f; anims.push(flowDots(dg, [v3(x, yF1, 0.05), v3(x, 0.4, 0.05)], hot, cold, 5, 0.035, 0.22, 'water', 2)); });
        const az = open ? (sg > 0 ? 0.08 : -inD * 0.25) : 0, ag = new THREE.Group(); ag.name = 'air flow'; g.add(ag);
        anims.push(flowDots(ag, [v3(sg * (W / 2 + 0.7), (yF0 + yF1) / 2, az), v3(sg * (W / 2 - cw - fw * 0.5), (yF0 + yF1) / 2, az), v3(sg * (xin - 0.2), (yF0 + yF1) / 2 + 0.3, az), v3(sg * Rf * 0.4, yDeck, az * 0.5), v3(sg * Rf * 0.3, H + 0.8, az * 0.3)], air0, air1, 4, 0.05, 0.3, 'air', 3));
      });
      g.add(put(cyl(0.09, W - 0.4, 'x', 'pipe', 'hot-water header', 24), 0, yF1 + 0.45, -inD / 2 + 0.2));
      [-1, 1].forEach((sg) => g.add(put(cyl(0.07, 0.25, 'y', 'pipe', 'drop to basin', 16), sg * (W / 2 - cw - fw / 2), yF1 + 0.32, -inD / 2 + 0.2)));
      g.add(put(cyl(0.09, yF1 + 0.45, 'y', 'pipe', 'hot-water riser', 20), -W / 2 - 0.25, (yF1 + 0.45) / 2, -inD / 2 + 0.2)); g.add(put(cyl(0.09, 0.3, 'x', 'pipe', 'riser to header', 20), -W / 2 - 0.1, yF1 + 0.45, -inD / 2 + 0.2));
      mports.hot_in = { pos: v3(-W / 2 - 0.25, 0, -inD / 2 + 0.2), dir: v3(0, -1, 0) };
      L(v3(W / 2 - cw - fw / 2, (yF0 + yF1) / 2, inD / 2), 'fill: air crosses the falling water film'); L(v3(0, (yF0 + yF1) / 2, 0), 'plenum'); L(v3(W / 2, yF1 + 0.3, inD / 2), 'hot-water basin (gravity distribution)');
    }
    // basin fittings
    g.add(put(cyl(0.1, 0.5, 'x', 'pipe', 'cold-water outlet', 20), -W / 2 - 0.3, 0.25, inD / 4)); mports.cold_out = { pos: v3(-W / 2 - 0.55, 0.25, inD / 4), dir: v3(-1, 0, 0) };
    g.add(put(cyl(0.03, 0.6, 'x', 'pipe', 'make-up water line', 12), -W / 2 + 0.2, 0.55, -inD / 3)); g.add(put(new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 10), mat('yellow')), -W / 2 + 0.55, 0.42, -inD / 3)); g.children[g.children.length - 1].name = 'make-up float valve';
    mports.makeup = { pos: v3(-W / 2 - 0.1, 0.55, -inD / 3), dir: v3(-1, 0, 0) };
    g.add(put(cyl(0.05, 0.3, 'y', 'pipe', 'basin drain', 12), W / 4, -0.1, -inD / 4)); mports.drain = { pos: v3(W / 4, -0.25, -inD / 4), dir: v3(0, -1, 0) };
    L(v3(0, H + 0.4, 0), 'induced-draught fan'); L(v3(-W / 2, 0.3, inD / 2), 'cold-water basin'); L(v3(-W / 2 - 0.3, 0.05, -inD / 3), 'make-up float valve');
    return { g, subLabels: sub, anims, solid, mports };
  };

  // distillation tray column: quarter cut-away; sieve / valve / fixed-valve / bubble-cap trays with downcomers, weirs, froth
  B.tray_column = (p, s, q) => {
    const Dm = Math.max(0.4, num(s[0], 1.2)), Hs = Math.max(Dm * 2, num(s[1], 6)), R = Dm / 2, t = Math.max(0.008, Dm * 0.01), cut = cutOf(q.cutaway, 'quarter');
    const kinds = ['valve', 'bubble_cap', 'sieve', 'fixed_valve'], kind = kinds.includes(q.tray) ? q.tray : 'valve', nT = Math.max(2, Math.min(16, Math.round(num(q.trays, 6))));
    const g = new THREE.Group(), sub = [], anims = [], solid = [], mports = {}, L = (v, tx) => lab(sub, v, tx, null);
    const ySk = Math.max(1, Dm), y0 = ySk + R / 2, y1 = y0 + Hs, hd = R / 2;
    // skirt, shell, 2:1 heads
    g.add(revCut(tube(R - t, R, 0, ySk), 'struct', 'skirt', cut, 48)); g.add(revCut(tube(R - t, R + 0.12, 0, 0.03), 'struct', 'base ring', cut, 48));
    g.add(revCut(tube(R - t, R, y0, y1), 'steel', 'shell', cut, 56));
    const head = (yb, sg, name) => { const o = [], i = []; for (let j = 0; j <= 12; j++) { const a = (j / 12) * Math.PI / 2; o.push([R * Math.cos(a), yb + sg * hd * Math.sin(a)]); i.push([(R - t) * Math.cos(a), yb + sg * (hd - t) * Math.sin(a)]); } const pr = o.concat(i.reverse()); g.add(revCut(sg > 0 ? pr : pr.reverse(), 'steel', name, cut, 56)); };
    head(y1, 1, 'top head (2:1)'); head(y0, -1, 'bottom head (2:1)');
    // geometry helpers in plan (x, z); kept region = outside the cut quarter (x>0 & z>0) when cut
    const A0 = (CUTS[cut] || CUTS.none)[0], AL = (CUTS[cut] || CUTS.none)[1];
    const plan = (r) => { const pts = []; const n = 64; if (AL < 2 * Math.PI - 1e-6) pts.push([0, 0]); for (let i = 0; i <= n; i++) { const a = A0 + (i / n) * AL; pts.push([r * Math.sin(a), r * Math.cos(a)]); } return pts; };
    const clip = (poly, f) => { const out = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b); if (fa >= 0) out.push(a); if (fa * fb < 0) { const u = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); } } return out; };
    const slab = (poly, y, h) => { const sh = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, z))); const geo = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 4 }); geo.rotateX(Math.PI / 2); geo.translate(0, y, 0); return geo; };
    const inKept = (x, z) => !(cut !== 'none' && ((cut === 'quarter' && x > 0 && z > 0) || (cut === 'half' && z > 0)));
    const c = R * 0.62, sp = Hs / (nT + 1), hw = Math.min(0.06, sp * 0.12), devR = Math.max(0.018, Dm * 0.02), pitch = devR * 3.6;
    const cap = []; const froths = [];
    for (let i = 0; i < nT; i++) {
      const y = y1 - sp * (i + 1), sg = i % 2 ? -1 : 1, T0 = new THREE.Group(); T0.name = 'tray ' + (i + 1); g.add(T0);
      const deckP = clip(plan(R - t), (pt) => c - sg * pt[0]);
      T0.add(mesh(slab(deckP, y, 0.006), 'steel', 'tray deck'));
      // downcomer wall + outlet weir along the chord x = sg*c
      const zc = Math.sqrt(R * R - c * c), zA = -zc, zB = cut === 'none' || (cut === 'quarter' && sg < 0) ? zc : 0, zl = zB - zA;
      T0.add(put(box(0.006, sp * 0.75, zl, 'steel', 'downcomer'), sg * c, y - sp * 0.375 + 0.003, (zA + zB) / 2));
      T0.add(put(box(0.006, hw, zl, 'steel', 'outlet weir'), sg * (c - 0.004), y + hw / 2, (zA + zB) / 2));
      // tray devices on the active area
      const gs = [], mv = [];
      for (let x = -c + pitch; x <= c - pitch * 0.8; x += pitch) for (let z = -R + pitch; z <= R - pitch; z += pitch * 0.87) {
        const zz = z + (Math.round((x + c) / pitch) % 2 ? pitch * 0.43 : 0); if (x * x + zz * zz > (R - pitch) * (R - pitch) || !inKept(x, zz)) continue;
        if (kind === 'sieve') { const h0 = new THREE.CylinderGeometry(devR * 0.45, devR * 0.45, 0.002, 10); h0.translate(x, y + 0.002, zz); gs.push(h0); }
        else if (kind === 'bubble_cap') { const r0 = new THREE.CylinderGeometry(devR * 0.6, devR * 0.6, hw * 0.9, 12); r0.translate(x, y + hw * 0.45, zz); gs.push(r0); const c0 = new THREE.CylinderGeometry(devR, devR, hw * 0.8, 16); c0.translate(x, y + hw * 0.55, zz); mv.push(c0); const tp = new THREE.CylinderGeometry(devR * 1.05, devR * 1.05, 0.006, 16); tp.translate(x, y + hw * 0.95, zz); mv.push(tp); }
        else if (kind === 'fixed_valve') { const b0 = new THREE.BoxGeometry(devR * 1.6, devR * 0.35, devR * 1.0); b0.translate(x, y + devR * 0.3, zz); gs.push(b0); }
        else { const c0 = new THREE.CylinderGeometry(devR, devR, 0.004, 18); c0.translate(x, y + 0.008, zz); mv.push(c0); [-1, 1].forEach((a) => { const l0 = new THREE.BoxGeometry(0.003, 0.016, 0.006); l0.translate(x + a * devR * 0.7, y + 0.004, zz); gs.push(l0); }); }
      }
      if (gs.length) T0.add(mesh(merge(gs), kind === 'sieve' ? 'dark' : 'ss', kind === 'sieve' ? 'sieve holes' : kind === 'bubble_cap' ? 'risers' : kind === 'fixed_valve' ? 'fixed valves' : 'valve legs'));
      if (mv.length) { const vg = new THREE.Group(); vg.name = kind === 'valve' ? 'moving valves (lift with vapour)' : 'bubble caps'; T0.add(vg); vg.add(mesh(merge(mv), 'ss', kind === 'valve' ? 'valve discs' : 'bubble caps')); if (kind === 'valve') { solid.push(vg); cap.push(vg); } }
      // froth on the tray and clear liquid in the downcomer
      const fr = new THREE.Group(); fr.name = 'froth on tray'; fr.position.y = y + 0.006; T0.add(fr); froths.push(fr);
      { const fm = new THREE.Mesh(slab(deckP, hw * 1.5, hw * 1.5), fluidMat('#6fb8ff', 0.35, 0.2, 'froth')); fm.name = 'froth'; fr.add(fm); }
      const dcP = clip(plan(R - t), (pt) => sg * pt[0] - c - 0.004); if (dcP.length > 2) { const dm = new THREE.Mesh(slab(dcP, y - sp * 0.4, sp * 0.33), fluidMat('#2f7fe8', 0.45, 0.2, 'liquid')); dm.name = 'liquid in downcomer'; T0.add(dm); }
      if (i === 0) L(v3(-sg * R * 0.2, y + 0.15, -R * 0.2), kind === 'valve' ? 'valve tray: valves lift with the vapour' : kind === 'bubble_cap' ? 'bubble-cap tray: riser + cap' : kind === 'sieve' ? 'sieve tray: vapour up through holes' : 'fixed-valve tray');
      if (i === 1) { L(v3(sg * (c + 0.05), y - sp * 0.4, -R * 0.4), 'downcomer'); L(v3(sg * c, y + hw + 0.04, -R * 0.3), 'outlet weir'); }
    }
    anims.push(keyAnim(cap.map((vg, i) => ({ node: vg, y: (u) => 0.006 + 0.004 * Math.sin(u * Math.PI * 2 * 6 + i) })).concat(froths.map((fr, i) => ({ node: fr, sy: (u) => 1 + 0.25 * Math.sin(u * Math.PI * 2 * 4 + i * 1.3) })))));
    // vapour rising, liquid zig-zagging down
    const zv = cut === 'none' ? R * 0.3 : -R * 0.12;
    [-0.25, 0.2].forEach((fx) => { const vg = new THREE.Group(); vg.name = 'vapour rising'; g.add(vg); anims.push(flowDots(vg, [v3(fx * R, y0 + 0.1, zv), v3(fx * R, y1 - 0.05, zv)], '#ff9a4a', '#ffe2b0', 4, Math.max(0.012, Dm * 0.012), sp * 0.25, 'vapour', 2)); });
    { const pts = [v3(0, y1 - sp * 0.4, zv - 0.05)]; for (let i = 0; i < nT; i++) { const y = y1 - sp * (i + 1), sg = i % 2 ? -1 : 1; pts.push(v3(-sg * c * 0.9, y + 0.03, zv - 0.05), v3(sg * (c - 0.02), y + 0.03, zv - 0.05), v3(sg * (c + 0.06), y - sp * 0.35, zv - 0.05)); } pts.push(v3(0, y0 - hd * 0.5, zv - 0.05)); const lg = new THREE.Group(); lg.name = 'liquid flowing down'; g.add(lg); anims.push(flowDots(lg, pts, '#8fd0ff', '#1e6fd8', 3, Math.max(0.01, Dm * 0.01), sp * 0.18, 'liquid', 2)); }
    // nozzles
    const rn = Math.max(0.04, Dm * 0.08);
    mports.vapour_out = nozzle(g, v3(0, y1 + hd + 0.25, 0), v3(0, 1, 0), rn, 0.3, 'steel', 'vapour outlet (to condenser)');
    mports.reflux = nozzle(g, v3(-R - 0.25, y1 - sp * 0.45, 0), v3(-1, 0, 0), rn * 0.6, 0.3, 'steel', 'reflux inlet');
    mports.feed = nozzle(g, v3(0, y1 - sp * (Math.floor(nT / 2) + 0.45), -R - 0.25), v3(0, 0, -1), rn * 0.8, 0.3, 'steel', 'feed inlet');
    mports.reboiler_return = nozzle(g, v3(-R - 0.25, y0 + sp * 0.35, 0), v3(-1, 0, 0), rn, 0.3, 'steel', 'reboiler vapour return');
    g.add(put(cyl(rn * 0.7, hd + ySk * 0.5, 'y', 'steel', 'bottoms pipe', 16), 0, y0 - (hd + ySk * 0.5) / 2, 0));
    mports.bottoms = nozzle(g, v3(-R - 0.25, y0 - hd - ySk * 0.5 + rn, 0), v3(-1, 0, 0), rn * 0.7, R + 0.25, 'steel', 'bottoms outlet');
    { const sm = new THREE.Mesh(slab(clip(plan(R - t), () => 1), y0 + sp * 0.2, sp * 0.2 + hd * 0.6), fluidMat('#2f7fe8', 0.5, 0.2, 'bottoms liquid')); sm.name = 'bottoms liquid (sump)'; g.add(sm); }
    L(v3(0, y1 + hd + 0.6, 0), 'vapour out (to condenser)'); L(v3(-R - 0.6, y1 - sp * 0.45, 0), 'reflux in'); L(v3(0, y1 - sp * (Math.floor(nT / 2) + 0.45), -R - 0.6), 'feed');
    L(v3(-R - 0.6, y0 + sp * 0.35, 0), 'reboiler return'); L(v3(-R - 0.6, 0.4, 0), 'bottoms out'); L(v3(R * 0.7, y0 + Hs * 0.5, R * 0.7), 'vapour rises through the trays, liquid crosses each tray and drops down the downcomer');
    return { g, subLabels: sub, anims, solid, mports };
  };

  B.crane = (p, s, q) => {
    const S = num(s[0], 16), Hr = num(s[1], 10), Lr = num(s[2], 30), cap = num(q.capacity, 50), g = new THREE.Group(), sub = [], pieces = [], anims = [], mports = {};
    const hb = Math.max(0.6, S / 18), M = q.material || 'yellow';
    // runway beams on columns (y = rail top Hr above the floor at y = 0 local)
    [-1, 1].forEach((sx) => { const rb = iBeam(Lr, 0.9, 0.4, 'struct', 'runway beam'); rb.rotation.y = Math.PI / 2; rb.position.set(sx * S / 2, Hr - 0.45, 0); g.add(rb); g.add(put(box(0.08, 0.08, Lr, 'steel', 'crane rail'), sx * S / 2, Hr + 0.04, 0));
      if (q.columns !== false) for (let k = 0; k <= Math.round(Lr / 6); k++) { const z = -Lr / 2 + (k * Lr) / Math.round(Lr / 6); g.add(put(box(0.5, Hr - 0.9, 0.4, 'struct', 'column'), sx * (S / 2 + 0.1), (Hr - 0.9) / 2, z)); g.add(put(box(0.7, 0.03, 0.6, 'dark', 'column base plate'), sx * (S / 2 + 0.1), 0.015, z)); g.add(boltHeads([[-0.25, -0.2], [0.25, -0.2], [-0.25, 0.2], [0.25, 0.2]].map(([dx, dz]) => v3(sx * (S / 2 + 0.1) + dx, 0.03, z + dz)), v3(0, 1, 0), 0.03)); } });
    // bridge (moves along z)
    const br = new THREE.Group(); br.name = 'bridge (travels along the runway)'; br.position.y = Hr + 0.1; g.add(br);
    [-1, 1].forEach((sz) => { br.add(put(box(S + 0.6, hb, 0.5, M, 'box girder'), 0, hb / 2 + 0.25, sz * 1.1)); br.add(put(box(S * 0.98, 0.06, 0.06, 'steel', 'trolley rail'), 0, hb + 0.28, sz * 1.1));
      for (let k = 1; k < 4; k++) { const x = -S / 2 + (k * S) / 4; br.add(put(box(0.3, hb * 0.7, 0.012, M, 'splice plate'), x, hb / 2 + 0.25, sz * 1.1 + sz * 0.26)); br.add(boltHeads([0, 1, 2, 3].flatMap((i) => [v3(x - 0.08, 0.35 + i * hb * 0.18, sz * 1.1 + sz * 0.268), v3(x + 0.08, 0.35 + i * hb * 0.18, sz * 1.1 + sz * 0.268)]), v3(0, 0, sz), 0.02)); } });
    [-1, 1].forEach((sx) => { br.add(put(box(0.6, 0.6, 3.4, M, 'end carriage'), sx * S / 2, 0.3, 0)); [-1, 1].forEach((sz) => { const w = put(cylX(0.3, 0.15, 0, 'dark', 'travel wheel'), sx * S / 2, 0.05, sz * 1.3); br.add(w); br.add(put(box(0.2, 0.2, 0.2, 'red', 'buffer'), sx * S / 2, 0.3, sz * 1.8)); }); });
    br.add(put(box(0.5, 0.4, 0.6, 'pump', 'long-travel motor + gearbox'), -S / 2 + 0.6, 0.8, 1.6));
    // trolley (moves along x) with hoist drum, motor, rope, hook block
    const tr = new THREE.Group(); tr.name = 'trolley (traverses the bridge)'; tr.position.y = hb + 0.32; br.add(tr);
    tr.add(put(box(2.2, 0.3, 2.8, M, 'trolley frame'), 0, 0.15, 0)); tr.add(put(cylX(0.45, 1.5, 0, 'steel', 'hoist rope drum', 28), 0, 0.85, 0)); tr.add(put(box(0.6, 0.55, 0.55, 'pump', 'hoist gearbox'), 1.05, 0.7, 0)); tr.add(put(cylX(0.25, 0.7, 0, 'motor', 'hoist motor'), 0.55, 0.7, -0.75)); tr.add(put(box(0.4, 0.3, 0.3, 'red', 'hoist brake'), -1.0, 0.7, 0));
    const grooves = []; for (let i = 0; i < 18; i++) { const t = new THREE.TorusGeometry(0.455, 0.012, 4, 24); t.rotateY(Math.PI / 2); t.translate(-0.7 + i * 0.082, 0.85, 0); grooves.push(t); } tr.add(mesh(merge(grooves), 'dark', 'rope grooves'));
    const drop0 = Math.max(2, Hr * 0.45), ropeG = new THREE.Group(); ropeG.name = 'hoist ropes'; ropeG.position.y = 0.4; tr.add(ropeG);
    [-0.3, -0.1, 0.1, 0.3].forEach((x) => { const rg = new THREE.CylinderGeometry(0.018, 0.018, 1, 6); rg.translate(0, -0.5, 0); const r = new THREE.Mesh(rg, mat('rope')); r.name = 'wire rope'; r.position.x = x; ropeG.add(r); }); ropeG.scale.y = drop0;
    const hook = new THREE.Group(); hook.name = 'hook block'; hook.position.y = 0.4 - drop0; tr.add(hook);
    hook.add(put(box(0.8, 0.5, 0.3, M, 'hook block (sheaves)'), 0, -0.25, 0)); [-0.2, 0.2].forEach((x) => hook.add(put(cyl(0.18, 0.08, 'z', 'dark', 'sheave'), x, -0.2, 0.19)));
    hook.add(put(cyl(0.05, 0.3, 'y', 'steel', 'hook shank'), 0, -0.65, 0)); const hk = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.06, 10, 24, Math.PI * 1.5), mat('hook')); hk.rotation.z = Math.PI * 0.75; hk.position.y = -0.95; hk.name = 'hook'; hook.add(hk);
    hook.add(put(box(0.08, 0.04, 0.02, 'white', 'capacity plate ' + cap + ' t'), 0, -0.25, 0.16));
    br.add(put(box(0.25, 0.35, 0.12, 'yellow', 'pendant control'), S * 0.15, -2.2, 0)); br.add(put(cyl(0.012, 2.3, 'y', 'dark', 'pendant cable'), S * 0.15, -1.0, 0));
    // one lift cycle in the moving-parts animation: bridge travels, trolley traverses, hook lowers and lifts
    const zT = Math.min(Lr * 0.3, 6), xT = S * 0.25, dz = Math.min(drop0 * 0.8, Hr * 0.5);
    anims.push({ clip: 'moving', make: (T) => { const n = 64, ts = [], bp = [], tp = [], hp = [], rs = []; for (let k = 0; k <= n; k++) { const t = (k / n) * T, u = t / T; ts.push(t);
      const a = u < 0.15 ? ez(u / 0.15) : u < 0.85 ? 1 : ez(1 - (u - 0.85) / 0.15), b = u < 0.15 ? 0 : u < 0.3 ? ez((u - 0.15) / 0.15) : u < 0.7 ? 1 : u < 0.85 ? ez(1 - (u - 0.7) / 0.15) : 0, c = u < 0.3 ? 0 : u < 0.45 ? ez((u - 0.3) / 0.15) : u < 0.55 ? 1 : u < 0.7 ? ez(1 - (u - 0.55) / 0.15) : 0;
      bp.push(0, Hr + 0.1, zT * a); tp.push(xT * b, hb + 0.32, 0); hp.push(0, 0.4 - drop0 - dz * c, 0); rs.push(1, drop0 + dz * c, 1); }
      return [new THREE.VectorKeyframeTrack(br.uuid + '.position', ts, bp), new THREE.VectorKeyframeTrack(tr.uuid + '.position', ts, tp), new THREE.VectorKeyframeTrack(hook.uuid + '.position', ts, hp), new THREE.VectorKeyframeTrack(ropeG.uuid + '.scale', ts, rs)]; } });
    pieces.push({ node: tr, off: v3(0, 2.5, 0) });
    lab(sub, v3(0, Hr + hb + 0.6, 1.4), 'bridge: two box girders, bolted splices', null); lab(sub, v3(0, Hr + hb + 1.6, 0), 'trolley: hoist drum, motor, brake', null); lab(sub, v3(0.6, Hr - drop0, 0), 'hook block ' + cap + ' t', null); lab(sub, v3(S / 2, Hr + 0.4, Lr * 0.3), 'runway beam + rail', null);
    mports.hook = { pos: v3(0, Hr + hb + 0.42 - drop0 - 1.1, 0), dir: v3(0, -1, 0) };
    return { g, subLabels: sub, pieces, anims, mports };
  };

  // ---------- steam trap: float (default) or thermodynamic disc; flow along x ----------
  B.steam_trap = (p, s, q) => {
    if (/bucket/.test(q.kind || '')) return B.bucket_trap(p, s, q);
    const D = Math.max(0.015, num(s[0], 0.025)), kind = q.kind === 'thermodynamic' || q.kind === 'disc' ? 'td' : 'float', g = new THREE.Group(), sub = [], anims = [], solid = [], mports = {};
    const k = D / 0.025, F = 0.16 * k + 0.02;
    if (kind === 'float') {
      const bw = 0.13 * k, bh = 0.13 * k, bd = 0.1 * k, body = new THREE.Group(); body.name = 'trap body (see-through)'; g.add(body);
      body.add(put(box(bw, bh, bd, 'ghostcase', 'body'), 0, -0.02 * k, 0)); body.add(put(box(bw * 1.1, 0.012 * k, bd * 1.1, 'dark', 'cover flange'), 0, bh / 2 - 0.02 * k, 0));
      body.add(boltHeads([[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1]].map(([a, b]) => v3(a * bw * 0.46, bh / 2 - 0.014 * k, b * bd * 0.46)), v3(0, 1, 0), 0.006 * k));
      [-1, 1].forEach((sg) => { body.add(put(cylX(D * 0.55, F / 2 - bw / 2 + 0.01, 0, 'dark', sg < 0 ? 'inlet' : 'outlet'), sg * (F / 4 + bw / 4), sg < 0 ? 0.03 * k : -0.05 * k, 0)); body.add(put(cylX(D * 1.4, 0.01 * k, 0, 'dark', 'end flange'), sg * (F / 2 - 0.005 * k), sg < 0 ? 0.03 * k : -0.05 * k, 0)); });
      const water = new THREE.Group(); water.name = 'condensate level'; water.position.y = -0.02 * k - bh / 2 + 0.005; g.add(water); const wg = new THREE.BoxGeometry(bw * 0.92, 1, bd * 0.9); wg.translate(0, 0.5, 0); { const wm = new THREE.Mesh(wg, fluidMat('#1e8bff', 0.45, 0.3, 'condensate')); wm.name = 'condensate'; water.add(wm); } water.scale.y = bh * 0.3;
      const fl = new THREE.Group(); fl.name = 'float + lever (rises with the condensate)'; fl.position.set(bw * 0.25, -0.05 * k, 0); g.add(fl); solid.push(fl);
      fl.add(put(new THREE.Mesh(new THREE.SphereGeometry(0.03 * k, 20, 14), mat('steel')), -bw * 0.32, 0, 0)); fl.add(put(box(bw * 0.32, 0.004 * k, 0.006 * k, 'steel', 'lever'), -bw * 0.16, 0, 0)); fl.add(put(cyl(0.006 * k, 0.012 * k, 'y', 'dark', 'valve head'), 0, -0.008 * k, 0));
      g.add(put(cyl(0.01 * k, 0.006 * k, 'y', 'steel', 'valve seat'), bw * 0.25, -0.064 * k, 0)); g.add(put(box(0.012 * k, 0.03 * k, 0.012 * k, 'copper', 'thermostatic air vent'), -bw * 0.3, bh * 0.3, 0));
      anims.push({ clip: 'run', make: (T) => { const n = 48, ts = [], ws = [], fq = [], qq = new THREE.Quaternion(); for (let i = 0; i <= n; i++) { const t = (i / n) * T, u = t / T, lv = 0.25 + 0.35 * upDown(u); ts.push(t); ws.push(1, bh * lv, 1); qq.setFromAxisAngle(v3(0, 0, 1), -0.45 * upDown(u)); fq.push(qq.x, qq.y, qq.z, qq.w); } return [new THREE.VectorKeyframeTrack(water.uuid + '.scale', ts, ws), new THREE.QuaternionKeyframeTrack(fl.uuid + '.quaternion', ts, fq)]; } });
      const drip = new THREE.Group(); drip.name = 'condensate out'; g.add(drip); anims.push(flowDots(drip, [v3(bw * 0.25, -0.07 * k, 0), v3(bw * 0.5, -0.05 * k, 0), v3(F / 2, -0.05 * k, 0)], '#1e8bff', '#5fd3ff', 1, 0.004 * k, 0.012 * k, 'condensate', 2));
      lab(sub, v3(-bw * 0.1, 0.02 * k, bd * 0.6), 'float rises with condensate → opens the valve', null); lab(sub, v3(0, bh / 2 + 0.01, 0), 'bolted cover', null); lab(sub, v3(-bw * 0.3, bh * 0.45, bd * 0.5), 'thermostatic air vent', null);
      mports.in = { pos: v3(-F / 2, 0.03 * k, 0), dir: v3(-1, 0, 0) }; mports.out = { pos: v3(F / 2, -0.05 * k, 0), dir: v3(1, 0, 0) };
    } else {
      g.add(cylX(D * 0.55, F * 0.9, 0, 'steel', 'body run')); g.add(put(cyl(D * 1.3, D * 1.1, 'y', 'steel', 'body'), 0, 0, 0)); g.add(put(mesh(hexGeo(D * 2.4, D * 0.7), 'steel', 'cap (hex)'), 0, D * 0.9, 0));
      const disc = new THREE.Group(); disc.name = 'disc (lifts)'; disc.position.y = D * 0.56; g.add(disc); disc.add(cyl(D * 0.9, D * 0.08, 'y', 'dark', 'disc')); solid.push(disc);
      [-1, 1].forEach((sg) => g.add(mesh(threadGeo(D * 0.55, 0, F * 0.2, D * 0.12, D * 0.04).rotateZ(sg * Math.PI / 2).translate(sg * F * 0.45, 0, 0), 'steel', 'pipe thread')));
      anims.push(cycleAnim([{ node: disc, move: [v3(0, 1, 0), D * 0.12], shape: (u) => (u % 0.5 < 0.06 ? (u % 0.5) / 0.06 : u % 0.5 < 0.12 ? 1 - ((u % 0.5) - 0.06) / 0.06 : 0) }]));
      lab(sub, v3(0, D * 1.6, 0), 'thermodynamic disc trap', null);
      mports.in = { pos: v3(-F / 2, 0, 0), dir: v3(-1, 0, 0) }; mports.out = { pos: v3(F / 2, 0, 0), dir: v3(1, 0, 0) };
    }
    return { g, subLabels: sub, anims, solid, mports, path: [mports.in.pos.clone(), v3(0, 0, 0), mports.out.pos.clone()] };
  };

  // ---------- radiator (engine / vehicle / generator set): finned core between two tanks; air passes through along z ----------
  // size [width, height, core thickness]; tanks on top and bottom (q.tanks:"side" puts them left and right); hose necks on the back (-z)
  B.radiator = (p, s, q) => {
    const W = num(s[0], 0.7), H = num(s[1], 0.6), T = num(s[2], Math.max(0.03, W * 0.06)), side = q.tanks === 'side', g = new THREE.Group(), sub = [], mports = {}, anims = [];
    const tk = side ? Math.max(0.05, W * 0.1) : Math.max(0.05, H * 0.12), cw = side ? W - 2 * tk : W, ch = side ? H : H - 2 * tk, rN = Math.max(0.012, Math.min(0.05, Math.min(W, H) * 0.045));
    // core: flat tubes (one way) and fins (the other way), merged so the face shows the real grid
    const tubes = [], fins = [], nT = Math.max(8, Math.min(70, Math.round((side ? ch : cw) / 0.011))), nF = Math.max(10, Math.min(90, Math.round((side ? cw : ch) / 0.008)));
    for (let i = 0; i < nT; i++) { const u = -0.5 + (i + 0.5) / nT; const b = side ? new THREE.BoxGeometry(cw, ch / nT * 0.35, T) : new THREE.BoxGeometry(cw / nT * 0.35, ch, T); b.translate(side ? 0 : u * cw, side ? u * ch : 0, 0); tubes.push(b); }
    for (let i = 0; i < nF; i++) { const u = -0.5 + (i + 0.5) / nF; const b = side ? new THREE.BoxGeometry(cw / nF * 0.25, ch, T * 0.96) : new THREE.BoxGeometry(cw, ch / nF * 0.25, T * 0.96); b.translate(side ? u * cw : 0, side ? 0 : u * ch, 0); fins.push(b); }
    g.add(mesh(merge(tubes), 'steel', 'core tubes')); g.add(mesh(merge(fins), 'pump', 'core fins'));
    g.add(put(box(cw, ch, T * 0.5, 'dark', 'core (behind the fins)'), 0, 0, -T * 0.1));
    const tankA = side ? put(box(tk, H, T * 1.8, 'dark', 'inlet tank'), -W / 2 + tk / 2, 0, -T * 0.2) : put(box(W, tk, T * 1.8, 'dark', 'top tank'), 0, H / 2 - tk / 2, -T * 0.2);
    const tankB = side ? put(box(tk, H, T * 1.8, 'dark', 'outlet tank'), W / 2 - tk / 2, 0, -T * 0.2) : put(box(W, tk, T * 1.8, 'dark', 'bottom tank'), 0, -H / 2 + tk / 2, -T * 0.2);
    g.add(tankA, tankB);
    [-1, 1].forEach((k) => g.add(put(box(side ? cw : 0.012, side ? 0.012 : ch, T * 1.2, 'steel', 'side frame'), side ? 0 : k * (W / 2 - 0.006), side ? k * (H / 2 - 0.006) : 0, 0)));
    const neck = (name, pos, dir, r, len) => { const n = cyl(r, len, 'y', 'steel', name); alignY(n, dir); n.position.copy(pos).addScaledVector(dir, len / 2); g.add(n); const bead = cyl(r * 1.15, r * 0.35, 'y', 'steel', name + ' bead'); alignY(bead, dir); bead.position.copy(pos).addScaledVector(dir, len * 0.75); g.add(bead); return { pos: pos.clone().addScaledVector(dir, len), dir: dir.clone() }; };
    const back = v3(0, 0, -1), zB = -T * 0.2 - T * 0.9;
    const pIn = side ? v3(-W / 2 + tk / 2, H * 0.35, zB) : v3(W * 0.35, H / 2 - tk / 2, zB), pOut = side ? v3(W / 2 - tk / 2, -H * 0.35, zB) : v3(-W * 0.35, -H / 2 + tk / 2, zB);
    mports.in = neck('inlet neck (hot coolant in)', pIn, back, rN, rN * 2.5);
    mports.out = neck('outlet neck (cooled coolant out)', pOut, back, rN, rN * 2.5);
    if (q.cap !== false) { const pc = side ? v3(-W / 2 + tk / 2, H / 2, -T * 0.2) : v3(-W * 0.3, H / 2, -T * 0.2); mports.cap = neck('filler neck', pc, v3(0, 1, 0), rN * 0.8, rN * 1.2); g.add(put(cyl(rN * 1.25, rN * 0.5, 'y', 'dark', 'pressure cap'), mports.cap.pos.x, mports.cap.pos.y + rN * 0.2, mports.cap.pos.z)); }
    if (q.drain !== false) { const pd = side ? v3(W / 2 - tk / 2, -H / 2, -T * 0.2) : v3(W * 0.4, -H / 2, -T * 0.2); mports.drain = neck('drain tap', pd, v3(0, -1, 0), rN * 0.35, rN * 1.5); g.add(put(box(rN * 1.6, rN * 0.3, rN * 0.3, 'valve', 'drain tap handle'), mports.drain.pos.x, mports.drain.pos.y + rN * 0.4, mports.drain.pos.z)); }
    // coolant path: in → inlet tank → across the core → outlet tank → out
    const path = side ? [mports.in.pos.clone(), v3(-W / 2 + tk / 2, H * 0.35, -T * 0.2), v3(-cw / 4, H * 0.2, 0), v3(cw / 4, -H * 0.2, 0), v3(W / 2 - tk / 2, -H * 0.35, -T * 0.2), mports.out.pos.clone()]
      : [mports.in.pos.clone(), v3(W * 0.35, H / 2 - tk / 2, -T * 0.2), v3(W * 0.2, ch * 0.3, 0), v3(-W * 0.2, -ch * 0.3, 0), v3(-W * 0.35, -H / 2 + tk / 2, -T * 0.2), mports.out.pos.clone()];
    lab(sub, v3(0, H / 2 + 0.02, 0), side ? 'inlet tank' : 'top tank (hot coolant in)', null); lab(sub, v3(0, 0, T), 'core: tubes + fins (air passes through)', null); lab(sub, v3(0, -H / 2 - 0.02, 0), side ? 'outlet tank' : 'bottom tank (cooled coolant out)', null);
    return { g, subLabels: sub, anims, mports, path };
  };
  B.sensor = (p, s, q) => {
    const L = num(s[0], 1), ax = dirVec(q.axis || 'x'), g = new THREE.Group();
    const rod = cyl(num(s[1], 0.02) / 2, L, 'y', 'yellow', 'averaging thermocouple element'); alignY(rod, ax); g.add(rod);
    if (q.head !== false) { const head = box(0.1, 0.1, 0.1, 'dark', 'terminal head'); head.position.copy(ax.clone().multiplyScalar(L / 2 + 0.05)); g.add(head); }
    return { g };
  };
  B.tank = (p, s) => {
    const D = num(s[0], 0.6), h = num(s[1], 0.8), g = new THREE.Group();
    g.add(cyl(D / 2, h, 'y', 'tank', 'tank shell', 28));
    [-1, 1].forEach((k) => { const c = new THREE.Mesh(new THREE.SphereGeometry(D / 2, 28, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('tank')); c.scale.y = 0.35; if (k < 0) c.rotation.x = Math.PI; c.position.y = (k * h) / 2; c.name = 'head'; g.add(c); });
    return { g };
  };
  B.boiler = (p, s, q) => {
    const D = num(s[0], 1.2), L = num(s[1], 2), ax = dirVec(q.axis || 'x'), g = new THREE.Group(), o = new THREE.Group(); alignY(o, ax); g.add(o);
    o.add(cyl(D / 2, L, 'y', 'boiler', 'shell', 36));
    [-1, 1].forEach((k) => { const r = new THREE.Mesh(new THREE.TorusGeometry(D / 2, 0.04, 8, 36), mat('dark')); r.rotation.x = Math.PI / 2; r.position.y = (k * L) / 2; r.name = 'head ring'; o.add(r); });
    const door = cyl(D * 0.2, 0.06, 'y', 'dark', 'burner door'); door.position.y = -L / 2 - 0.03; o.add(door);
    return { g };
  };
  B.arrow = (p, s, q) => {
    const L = num(s[0], 0.6), dir = dirVec(q.dir || '+y'), g = new THREE.Group(), o = new THREE.Group();
    const F = P2G.fluid(q.kind, q.kind === 'air' ? 'air' : q.kind === 'water' ? 'water' : 'flue_gas'), am = fluidMat(q.color || F.color, 1, 0.25, 'arrow ' + (q.kind || 'flow'));
    alignY(o, dir); g.add(o);
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(L * 0.06, L * 0.06, L * 0.7, 12), am); sh.name = 'shaft'; sh.position.y = -L * 0.15; o.add(sh);
    const hd = new THREE.Mesh(new THREE.ConeGeometry(L * 0.15, L * 0.3, 16), am); hd.name = 'head'; hd.position.y = L * 0.35; o.add(hd);
    return { g };
  };

  // ---------- assemble ----------
  const root = new THREE.Group(); root.name = (data.meta && data.meta.title) || 'Patent2GLB model';
  root.userData = { generator: 'Patent2GLB', source: (data.meta && data.meta.source) || '' };
  const parts = (data.parts || []).filter((p) => p && P2G.TYPES.includes(p.type));
  const info = {}, labels = [], warnings = [];
  const warnSeen = new Set();
  const warn = (id, msg, fixed) => { const k = (id || '') + '|' + msg; if (warnSeen.has(k)) return; warnSeen.add(k); warnings.push({ id: id || '', msg, fixed: !!fixed }); };
  const pid = (p, i) => p.id || 'p' + i;
  // assemblies (components placed by the assembly editor): every part with p.asm gets that component's move / turn / scale
  const ASM = {};
  (data.assemblies || []).forEach((a) => {
    if (!a || !a.id) return; const m = new THREE.Matrix4(), sc = num(a.scale, 1);
    m.compose(V(a.pos || [0, 0, 0]), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(a.rot || [0, 0, 0]).map((d) => (num(d, 0) * Math.PI) / 180))), new THREE.Vector3(sc, sc, sc));
    ASM[a.id] = { m, a };
  });
  const asmOf = (p) => (p && p.asm && ASM[p.asm]) || null;
  // glb part: an imported model (P2G.assetCache[THREE.REVISION][key] = {scene, animations}, filled by the page)
  B.glb = (p, s, q) => {
    const cache = (opts && opts.assets) || (P2G.assetCache && P2G.assetCache[THREE.REVISION]) || {}, a = cache[q.asset], g = new THREE.Group();
    if (!a) { warn(p.id, 'imported model "' + (q.asset || '') + '" is not loaded'); g.add(box(0.3, 0.3, 0.3, 'dark', 'missing model')); return { g }; }
    const src = a.scene, cl = src.clone(true), map = new Map(), A = [], Bn = [];
    src.traverse((o) => A.push(o)); cl.traverse((o) => Bn.push(o)); A.forEach((o, i) => map.set(o, Bn[i]));
    cl.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const sc = num(q.scale, 1); cl.scale.multiplyScalar(sc); g.add(cl);
    const glbClips = [];
    (a.animations || []).forEach((c) => {
      const tr = [];
      c.tracks.forEach((t) => {
        const pn = THREE.PropertyBinding.parseTrackName(t.name), o0 = src.getObjectByName(pn.nodeName) || src.getObjectByProperty('uuid', pn.nodeName), o = o0 && map.get(o0);
        if (!o || !/^(position|quaternion|scale)$/.test(pn.propertyName)) return;
        const nt = t.clone(); nt.name = o.uuid + '.' + pn.propertyName; tr.push(nt);
      });
      if (tr.length) glbClips.push({ name: c.name || 'Animation', duration: c.duration || 1, tracks: tr });
    });
    return { g, glbClips, glbModes: q.clips || {} };
  };
  function buildPart(p, i, qOverride) {
    const id = pid(p, i), q = qOverride || p.params || {}, s = Array.isArray(p.size) ? p.size : [];
    if (info[id]) { root.remove(info[id].g); }
    let r;
    try { r = B[p.type](p, s, q); } catch (e) { r = { g: new THREE.Group(), err: e.message }; warn(id, 'could not be built: ' + e.message); }
    const g = r.g;
    g.name = ((p.ref ? p.ref + ' ' : '') + (p.label || p.type)).trim();
    g.userData = { id, type: p.type, ref: p.ref || '', label: p.label || '' };
    if (p.type === 'pipe' || (p.type === 'structure' && r.origin)) g.position.copy(r.origin || new THREE.Vector3()); else g.position.copy(V(p.pos || [0, 0, 0]));
    if (p.rot) g.rotation.set(...p.rot.map((d) => (num(d, 0) * Math.PI) / 180));
    const am = asmOf(p); if (am && !(p.type === 'pipe' && p.params && (p.params.from || p.params.to))) g.applyMatrix4(am.m);
    root.add(g); g.updateMatrixWorld(true);
    info[id] = Object.assign({ p, g, q }, r);
  }
  const routed = (p) => p.type === 'pipe' && p.params && (p.params.from || p.params.to);
  // phase 1: everything except pipes that are routed from their connections
  parts.forEach((p, i) => { if (!routed(p)) buildPart(p, i); });
  root.updateMatrixWorld(true);
  // assemblies: params.parent puts a part inside another (it then explodes and moves with it); world position is kept
  parts.forEach((p, i) => {
    const par = p.params && p.params.parent, id = pid(p, i); if (!par || !info[id]) return;   // routed pipes are built later, in world space
    if (!info[par]) { warn(id, `parent "${par}" is not a part`); return; }
    let a = par, guard = 0; while (a && guard++ < 50) { if (a === id) { warn(id, 'parent chain loops back to itself'); return; } a = info[a] && info[a].p.params && info[a].p.params.parent; }
    info[par].g.attach(info[id].g); info[id].parentId = par;
  });
  root.updateMatrixWorld(true);
  const toW = (id, pts) => pts.map((v) => v.clone().applyMatrix4(info[id].g.matrixWorld));

  // ---------- ports: named connection points on every part ----------
  const axisName = (d) => (!d ? 'y' : Math.abs(d.x) >= Math.abs(d.y) && Math.abs(d.x) >= Math.abs(d.z) ? 'x' : Math.abs(d.y) >= Math.abs(d.z) ? 'y' : 'z');
  function facePorts(it) {
    const bb = new THREE.Box3().setFromObject(it.g); if (bb.isEmpty()) return [];
    const c = bb.getCenter(new THREE.Vector3()), mn = bb.min, mx = bb.max;
    return [['top', [c.x, mx.y, c.z], [0, 1, 0]], ['bottom', [c.x, mn.y, c.z], [0, -1, 0]], ['left', [mn.x, c.y, c.z], [-1, 0, 0]], ['right', [mx.x, c.y, c.z], [1, 0, 0]], ['front', [c.x, c.y, mx.z], [0, 0, 1]], ['back', [c.x, c.y, mn.z], [0, 0, -1]]]
      .map(([name, pp, d]) => ({ name, pos: V(pp), dir: V(d) }));
  }
  function portsOf(id) {
    const it = info[id]; if (!it) return [];
    const out = [], t = it.p.type;
    if (t === 'header' && it.axis) { const c = it.g.getWorldPosition(new THREE.Vector3()), ax = it.axis.clone().transformDirection(it.g.matrixWorld); out.push({ name: 'end+', pos: c.clone().addScaledVector(ax, it.len / 2), dir: ax.clone() }, { name: 'end-', pos: c.clone().addScaledVector(ax, -it.len / 2), dir: ax.clone().negate() }); }
    if (t === 'revolve') { const bb = new THREE.Box3().setFromObject(it.g), c = bb.getCenter(new THREE.Vector3()), ax = it.revAxis || 'x', d = new THREE.Vector3(); d[ax] = 1; const lo = c.clone(), hi = c.clone(); lo[ax] = bb.min[ax]; hi[ax] = bb.max[ax]; out.push({ name: 'end+', pos: hi, dir: d.clone() }, { name: 'end-', pos: lo, dir: d.clone().negate() }); }
    if (it.mports) Object.keys(it.mports).forEach((k) => { const mp = it.mports[k]; out.push({ name: k, pos: mp.pos.clone().applyMatrix4(it.g.matrixWorld), dir: mp.dir.clone().transformDirection(it.g.matrixWorld) }); });
    if (t === 'valve3' && it.ports) Object.keys(it.ports).forEach((k) => { const lp = it.ports[k]; out.push({ name: k, pos: lp.clone().applyMatrix4(it.g.matrixWorld), dir: lp.clone().normalize().transformDirection(it.g.matrixWorld) }); });
    if ((t === 'pipe' || t === 'finned_coil') && it.path && it.path.length > 1) {
      const w = toW(id, it.path), n = w.length, a = t === 'pipe' ? ['start', 'end'] : ['in', 'out'];
      out.push({ name: a[0], pos: w[0], dir: w[0].clone().sub(w[1]).normalize() }, { name: a[1], pos: w[n - 1], dir: w[n - 1].clone().sub(w[n - 2]).normalize() });
      if (t === 'pipe') { out.push({ name: 'mid', pos: w[Math.floor(n / 2)].clone(), dir: null }); return out; }
    }
    return out.concat(facePorts(it));
  }
  const centreOf = (spec) => { if (Array.isArray(spec)) return V(spec); const it = info[String(spec).split('.')[0]]; return it ? new THREE.Box3().setFromObject(it.g).getCenter(new THREE.Vector3()) : null; };
  function resolveEnd(spec, towards, pipeId, which) {
    if (Array.isArray(spec)) { const v = V(spec), am = info[pipeId] ? asmOf(info[pipeId].p) : asmOf((data.parts || []).find((x) => x && x.id === pipeId)); if (am) v.applyMatrix4(am.m); return { pos: v, dir: null }; }
    const [part, port] = String(spec).split('.');
    if (!info[part]) { warn(pipeId, `${which} "${spec}": there is no part with id "${part}"`); return null; }
    const ps = portsOf(part); if (!ps.length) { warn(pipeId, `${which} "${spec}": part has no connection points`); return null; }
    let cand = port ? ps.filter((x) => x.name === port) : ps.filter((x) => x.name !== 'mid');
    if (port && !cand.length) { warn(pipeId, `${which} "${spec}": "${part}" has no port "${port}" — it has ${[...new Set(ps.map((x) => x.name))].join(', ')}; used the nearest one`, true); cand = ps.filter((x) => x.name !== 'mid'); }
    if (towards) cand = cand.slice().sort((a, b) => a.pos.distanceTo(towards) - b.pos.distanceTo(towards));
    return cand[0];
  }
  function route(A, B, r, via) {
    const lead = Math.max(0.12, r * 6), pts = [A.pos.clone()];
    const a1 = A.dir ? A.pos.clone().addScaledVector(A.dir, lead) : A.pos.clone(), b1 = B.dir ? B.pos.clone().addScaledVector(B.dir, lead) : B.pos.clone();
    pts.push(a1);
    const go = (target, lastAx) => { const order = ['y', 'x', 'z'].filter((k) => k !== lastAx); if (lastAx) order.unshift(lastAx); let p = pts[pts.length - 1].clone(); order.forEach((k) => { if (Math.abs(p[k] - target[k]) > 1e-4) { p = p.clone(); p[k] = target[k]; pts.push(p); } }); };
    (via || []).forEach((v) => go(V(v), null));
    go(b1, B.dir ? axisName(B.dir) : null);
    pts.push(B.pos.clone());
    const clean = [];
    pts.forEach((p) => { if (!clean.length || clean[clean.length - 1].distanceTo(p) > 1e-4) clean.push(p); });
    for (let k = clean.length - 2; k > 0; k--) { const a = clean[k].clone().sub(clean[k - 1]).normalize(), b = clean[k + 1].clone().sub(clean[k]).normalize(); if (a.dot(b) > 0.9999) clean.splice(k, 1); }
    return clean.map((v) => [+v.x.toFixed(4), +v.y.toFixed(4), +v.z.toFixed(4)]);
  }
  // phase 2: route pipes from their connections (pipes that start on other pipes wait for them)
  {
    let todo = parts.map((p, i) => [p, i]).filter(([p]) => routed(p));
    const isWaiting = (d) => parts.some((pp, j) => pid(pp, j) === d && routed(pp) && !info[d]);
    const depsOf = (q) => [q.from, q.to].filter((x) => typeof x === 'string').map((x) => x.split('.')[0]);
    for (let pass = 0; pass < 8 && todo.length; pass++) {
      const left = [];
      todo.forEach(([p, i]) => {
        const q = p.params, deps = depsOf(q);
        if (pass < 7 && deps.some(isWaiting)) { left.push([p, i]); return; }
        const id = pid(p, i), r = num((p.size || [])[0], 0.06) / 2;
        if (!q.from || !q.to) { warn(id, 'routed pipe needs both "from" and "to"'); buildPart(p, i, Object.assign({}, q, { points: q.points || [] })); return; }
        const A = resolveEnd(q.from, centreOf(q.to), id, 'from'), Bq = A && resolveEnd(q.to, A.pos, id, 'to');
        if (!A || !Bq) { buildPart(p, i, Object.assign({}, q, { points: [] })); return; }
        const points = route(A, Bq, r, q.via);
        buildPart(p, i, Object.assign({}, q, { points }));
        info[id].routedPoints = points;
      });
      if (left.length && left.length === todo.length) {
        // no progress: pairs of pipes that point at each other form one run — route it once and split at the first bend
        left.slice().forEach(([p, i]) => {
          const id = pid(p, i); if (info[id]) return;
          const q = p.params, keyP = ['from', 'to'].find((k) => typeof q[k] === 'string' && isWaiting(q[k].split('.')[0]));
          if (!keyP) return;
          const qid = q[keyP].split('.')[0], qe = left.find(([pp, j]) => pid(pp, j) === qid); if (!qe) return;
          const [Q, qi] = qe, qq = Q.params, keyQ = ['from', 'to'].find((k) => typeof qq[k] === 'string' && qq[k].split('.')[0] === id);
          if (!keyQ) return;
          const xSpec = q[keyP === 'from' ? 'to' : 'from'], ySpec = qq[keyQ === 'from' ? 'to' : 'from'];
          if (!xSpec || !ySpec || [xSpec, ySpec].some((sp) => typeof sp === 'string' && isWaiting(sp.split('.')[0]))) return;
          const r = num((p.size || [])[0], 0.06) / 2, X = resolveEnd(xSpec, centreOf(ySpec), id, keyP === 'from' ? 'to' : 'from'), Y = X && resolveEnd(ySpec, X.pos, qid, keyQ === 'from' ? 'to' : 'from');
          if (!X || !Y) return;
          const path = route(X, Y, r, q.via), k = Math.min(1, path.length - 2) || 1;
          const mine = path.slice(0, k + 1), theirs = path.slice(k);
          buildPart(p, i, Object.assign({}, q, { points: keyP === 'to' ? mine : mine.slice().reverse() })); info[id].routedPoints = info[id].q.points;
          buildPart(Q, qi, Object.assign({}, qq, { points: keyQ === 'from' ? theirs : theirs.slice().reverse() })); info[qid].routedPoints = info[qid].q.points;
        });
        todo = left.filter(([p, i]) => !info[pid(p, i)]);
        if (todo.length === left.length) {
          // still stuck: build each remaining pipe as a short stub from whichever end can be found, so pipes attached to it can connect
          todo.forEach(([p, i]) => {
            const id = pid(p, i), q = p.params, r = num((p.size || [])[0], 0.06) / 2;
            const ok = (sp) => sp && !(typeof sp === 'string' && isWaiting(sp.split('.')[0])) && (Array.isArray(sp) || info[String(sp).split('.')[0]]);
            if (ok(q.from) && ok(q.to)) {
              const A2 = resolveEnd(q.from, centreOf(q.to), id, 'from'), B2 = A2 && resolveEnd(q.to, A2.pos, id, 'to');
              if (A2 && B2) { buildPart(p, i, Object.assign({}, q, { points: route(A2, B2, r, q.via) })); return; }
            }
            const key = ok(q.from) ? 'from' : ok(q.to) ? 'to' : null;
            if (!key) { buildPart(p, i, Object.assign({}, q, { points: [] })); warn(id, 'could not be placed — neither end connects to a known part'); return; }
            const other = key === 'from' ? q.to : q.from, A = resolveEnd(q[key], centreOf(other), id, key);
            if (!A) { buildPart(p, i, Object.assign({}, q, { points: [] })); return; }
            const d = A.dir || new THREE.Vector3(0, 1, 0), E = A.pos.clone().addScaledVector(d, Math.max(0.4, r * 10));
            const pts = [[A.pos.x, A.pos.y, A.pos.z], [E.x, E.y, E.z]];
            buildPart(p, i, Object.assign({}, q, { points: key === 'from' ? pts : pts.reverse() }));
            warn(id, `drawn as a short stub from its ${key === 'from' ? '"from"' : '"to"'} end because the other end could not be found`);
          });
          todo = [];
        }
        continue;
      }
      todo = left;
    }
    root.updateMatrixWorld(true);
  }
  // phase 3: checks — pipe ends that float, snapped when a port is close
  {
    const solid = Object.keys(info).filter((id) => info[id].p.type !== 'arrow' || true);
    const boxes = {}; solid.forEach((id) => { boxes[id] = new THREE.Box3().setFromObject(info[id].g); });
    parts.forEach((p, i) => {
      const id = pid(p, i), it = info[id];
      if (p.type !== 'pipe' || !it || !it.path || routed(p)) return;
      const w = toW(id, it.path); let ends = [w[0], w[w.length - 1]], moved = false;
      const pts = ((it.q && it.q.points) || []).map((a) => a.slice());
      if (pts.length < 2) return;
      const open = it.q.open === true ? ['start', 'end'] : Array.isArray(it.q.open) ? it.q.open : typeof it.q.open === 'string' ? [it.q.open] : [];
      [0, 1].forEach((k) => {
        const e = ends[k];
        if (open.includes(k ? 'end' : 'start')) return;
        let near = Infinity, nearId = '';
        Object.keys(boxes).forEach((o) => { if (o === id || boxes[o].isEmpty()) return; const d = boxes[o].distanceToPoint(e); if (d < near) { near = d; nearId = o; } });
        if (near <= 0.02) return;
        let best = null;
        if (info[nearId] && info[nearId].p.type === 'arrow' && near <= 0.3) return;
        Object.keys(info).forEach((o) => { if (o === id || info[o].p.type === 'arrow') return; portsOf(o).forEach((pt) => { if (pt.name === 'mid') return; const d = pt.pos.distanceTo(e); if (d <= 0.3 && (!best || d < best.d)) best = { d, o, pt }; }); });
        if (best) { pts[k ? pts.length - 1 : 0] = [best.pt.pos.x, best.pt.pos.y, best.pt.pos.z]; moved = true; warn(id, `${k ? 'end' : 'start'} was ${best.d.toFixed(2)} m from ${best.o}.${best.pt.name} — snapped onto it`, true); }
        else warn(id, `${k ? 'end' : 'start'} floats ${near.toFixed(2)} m from the nearest part${nearId ? ' (' + nearId + ')' : ''}`);
      });
      if (moved) buildPart(p, i, Object.assign({}, it.q, { points: pts }));
    });
    // the same reference number on different kinds of part
    const byRef = {};
    parts.forEach((p, i) => { if (!p.ref) return; const k = (p.asm ? String(p.asm).split('_')[0] + '|' : '') + p.ref; (byRef[k] = byRef[k] || []).push(p); });   // per assembled component
    Object.keys(byRef).forEach((k) => { const r = k.split('|').pop(), ts = [...new Set(byRef[k].map((p) => p.type))]; if (ts.length > 1) warn(byRef[k][0].id, `ref ${r} is used for different kinds of part: ${byRef[k].map((p) => p.id + ' (' + p.type + ')').join(', ')}`); });
    parts.forEach((p, i) => (p.connections || []).forEach((c) => { if (!info[c] && !parts.some((pp, j) => pid(pp, j) === c)) warn(pid(p, i), `connections mention unknown part "${c}"`); }));
    root.updateMatrixWorld(true);
  }

  // ---------- looks: finish, colour, opacity, x-ray ----------
  const style = data.style || {};
  {
    const ACCENT = new Set(['yellow', 'panel', 'signal']), XRAY = new Set(['casing', 'duct', 'box', 'tank', 'boiler', 'blower', 'header', 'valve3', 'fan', 'louver', 'pipe', 'pump', 'turbine', 'motor', 'valve', 'switch', 'contactor', 'switchgear', 'heat_exchanger', 'steam_trap', 'transformer', 'capacitor_bank', 'screw_compressor']), MACH = new Set(['pump', 'turbine', 'motor', 'blower', 'fan']);
    const cache = {}, setOp = (m, v) => { m.transparent = true; m.opacity = v; m.depthWrite = false; m.side = THREE.DoubleSide; };
    Object.values(info).forEach((it) => {
      const p = it.p, fin = p.finish || (style.finishes && style.finishes[p.type]) || '', col = p.color || '';
      const op = p.opacity !== undefined && p.opacity !== null && p.opacity !== '' ? Math.max(0.05, Math.min(1, num(p.opacity, 1))) : null;
      const xrMark = !!(opts && opts.xrayMark) && !style.xray;   // AR files: mark the x-ray shells by name so the phone page can fade them
      const xr0 = (!!style.xray || xrMark) && XRAY.has(p.type) && op === null;
      if (!fin && !col && op === null && !xr0) return;
      const F = P2G.FINISHES[fin];
      // X-ray on a machine: the casing turns see-through, the rotor (impeller, blades, shaft) stays solid so its turning shows
      const rots = (MACH.has(p.type) ? [it.rotor].concat(it.rotors || []) : []).concat(it.solid || []).filter(Boolean);
      const inRotor = (o) => { for (let a = o; a && a !== it.g; a = a.parent) if (rots.includes(a)) return true; return false; };
      it.g.traverse((o) => {
        if (!o.isMesh || !o.material || ACCENT.has(o.material.name) || /^(label|fluid|arrow)/.test(o.material.name)) return;
        const xr = xr0 && !(rots.length && inRotor(o));
        const key = o.material.uuid + '|' + fin + '|' + col + '|' + op + '|' + xr;
        let m = cache[key];
        if (!m) {
          m = o.material.clone(); m.name = o.material.name + (fin ? ' ' + fin : '') + (col ? ' ' + col : '');
          if (F) { m.color.set(F.color); m.metalness = F.metal; m.roughness = F.rough; if (F.opacity != null) setOp(m, F.opacity); if (F.glow && m.emissive) { m.emissive.set(F.color); m.emissiveIntensity = F.glow; } }
          if (col) m.color.set(col);
          if (op !== null) { if (op < 1) setOp(m, op); else { m.transparent = false; m.opacity = 1; m.depthWrite = true; } }
          if (xr && xrMark) { m.name += ' ~xr'; m.roughness = Math.min(1, m.roughness + 0.0013); } else if (xr) setOp(m, Math.min(m.transparent ? m.opacity : 1, 0.2));
          cache[key] = m;
        }
        o.material = m;
      });
    });
  }

  // ---------- topic view (P2G.topic): ghost parts outside the topic, see-through parts inside it ----------
  {
    const own = (g, fn) => { const st = [g]; while (st.length) { const o = st.pop(); if (o !== g && o.userData && o.userData.id) continue; fn(o); o.children.forEach((c) => st.push(c)); } };
    const gc = {};
    Object.values(info).forEach((it) => {
      const p = it.p; if (!p.ghost && !p.see) return;
      own(it.g, (o) => {
        if (!o.isMesh || !o.material || /^(label|fluid|arrow)/.test(o.material.name)) return;
        if (p.ghost && p.type === 'flame') { o.visible = false; return; }
        const k = o.material.uuid + (p.ghost ? '|g' : '|s');
        let m = gc[k];
        if (!m) {
          m = o.material.clone(); m.transparent = true; m.depthWrite = false; m.side = THREE.DoubleSide;
          if (p.ghost) { if (m.color) m.color.set('#a9b3be'); m.opacity = 0.07; if (m.emissive) m.emissive.set(0x000000); if ('metalness' in m) m.metalness = 0; m.name += ' ghost'; }
          else { m.opacity = Math.min(m.opacity, 0.35); m.name += ' see-through'; }
          gc[k] = m;
        }
        o.material = m;
      });
    });
  }

  // ---------- timed sequences (params.motion {type:"keys"}): the part rests in its pose at t = 0 ----------
  // {type:"keys", move:"+y", keys:[[s, metres], ...]} · {type:"keys", turn:"y", pivot:[x,y,z], keys:[[s, deg], ...]} · {type:"keys", scale:"xyz"|"y", keys:[[s, factor], ...]} (0 = hidden)
  // times in seconds; smooth between keys (ease:"linear" for constant speed); all play in the "Operation" animation (length = last key, or style.cycle)
  const keyList = (p) => { const m = p.params && p.params.motion; return (Array.isArray(m) ? m : m && m.type ? [m] : []).filter((x) => x && x.type === 'keys' && Array.isArray(x.keys) && x.keys.length); };
  const smooth = (t) => t * t * (3 - 2 * t);
  const keyVal = (m, t) => {
    const k = m.keys.map((x) => [num(x[0], 0), num(x[1], 0)]).sort((a, b) => a[0] - b[0]);
    if (t <= k[0][0]) return k[0][1]; if (t >= k[k.length - 1][0]) return k[k.length - 1][1];
    for (let i = 0; i < k.length - 1; i++) if (t <= k[i + 1][0]) { const d = k[i + 1][0] - k[i][0], f = d > 1e-9 ? (t - k[i][0]) / d : 1; return k[i][1] + (k[i + 1][1] - k[i][1]) * (m.ease === 'linear' ? f : smooth(f)); }
    return k[k.length - 1][1];
  };
  const keyPose = (it, t) => {
    const b = it.kBase, pos = b.pos.clone(), quat = b.quat.clone(), sc = b.scale.clone();
    it.keys.forEach((m) => {
      const v = keyVal(m, t);
      if (m.turn) { const R = new THREE.Quaternion().setFromAxisAngle(dirVec(m.turn), v * Math.PI / 180), c = Array.isArray(m.pivot) ? V(m.pivot) : new THREE.Vector3(); pos.add(c.clone().sub(c.clone().applyQuaternion(R)).applyQuaternion(quat)); quat.multiply(R); }
      else if (m.scale) { const f = Math.max(1e-4, v), ax = typeof m.scale === 'string' ? m.scale : 'xyz'; ['x', 'y', 'z'].forEach((a) => { if (ax.includes(a)) sc[a] *= f; }); }
      else pos.addScaledVector(dirVec(m.move || m.dir || '+y'), v);
    });
    return { pos, quat, sc };
  };
  Object.values(info).forEach((it) => {
    const ks = keyList(it.p); if (!ks.length) return;
    it.keys = ks; it.kBase = { pos: it.g.position.clone(), quat: it.g.quaternion.clone(), scale: it.g.scale.clone() };
    const r = keyPose(it, 0); it.g.position.copy(r.pos); it.g.quaternion.copy(r.quat); it.g.scale.copy(r.sc);
  });
  root.updateMatrixWorld(true);
  // labels + explode vectors
  const all = new THREE.Box3().setFromObject(root), center = all.getCenter(new THREE.Vector3()), diag = all.getSize(new THREE.Vector3()).length();
  parts.forEach((p, i) => {
    const id = p.id || 'p' + i, it = info[id], bb = new THREE.Box3().setFromObject(it.g);
    if (bb.isEmpty()) return;
    let anchor;
    if (p.type === 'pipe' && it.path) { const w = toW(id, it.path); anchor = w[Math.floor(w.length / 2)].clone(); anchor.y += 0.08; }
    else anchor = new THREE.Vector3((bb.min.x + bb.max.x) / 2, bb.max.y + 0.06, (bb.min.z + bb.max.z) / 2);
    labels.push({ obj: it.g, local: it.g.worldToLocal(anchor.clone()), text: (p.ref ? p.ref + ' \u00b7 ' : '') + (p.label || p.type), id });
    (it.subLabels || []).forEach((sl) => labels.push({ obj: sl.obj || it.g, local: sl.local, text: sl.text, id, sub: true }));
    if (Array.isArray(p.explode)) it.explode = V(p.explode);
    else { const c = bb.getCenter(new THREE.Vector3()).sub(center); it.explode = c.lengthSq() < 1e-4 ? new THREE.Vector3() : c.normalize().multiplyScalar(diag * (p.type === 'pipe' ? 0.06 : 0.12)); }
    it.explode.multiplyScalar(num(style.explode, 1));
    if (it.g.parent && it.g.parent !== root && it.explode.lengthSq() > 1e-12) {   // the vector is a world direction; the part moves in its parent's frame
      const inv = it.g.parent.matrixWorld.clone().invert(), w = it.g.getWorldPosition(new THREE.Vector3());
      it.explode = w.clone().add(it.explode).applyMatrix4(inv).sub(w.applyMatrix4(inv));
    }
  });

  // ---------- animation clips ----------
  const clips = [], ease = (t) => t * t * (3 - 2 * t);
  // imported-model animations: mode per clip run | moving | explode (stretched to that animation's length) | own (kept as its own animation) | off
  function glbInto(mode, T, tracks) {
    Object.values(info).forEach((it) => (it.glbClips || []).forEach((c) => {
      if ((it.glbModes[c.name] || 'own') !== mode) return; const k = T / c.duration;
      c.tracks.forEach((t) => { const n = t.clone(); n.times = Float32Array.from(t.times, (x) => Math.min(T, x * k)); tracks.push(n); });
    }));
  }
  const tiny = 1e-4;
  // 1 Exploded view
  {
    const T = 6, times = [], tracks = [];
    for (let k = 0; k <= 60; k++) times.push((k / 60) * T);
    const f = (t) => { const u = t / T; return u < 0.35 ? ease(u / 0.35) : u < 0.65 ? 1 : ease(1 - (u - 0.65) / 0.35); };
    Object.values(info).forEach((it) => {
      if (!it.explode || it.explode.lengthSq() < 1e-8) return;
      const v = []; times.forEach((t) => { const a = f(t); v.push(it.g.position.x + it.explode.x * a, it.g.position.y + it.explode.y * a, it.g.position.z + it.explode.z * a); });
      tracks.push(new THREE.VectorKeyframeTrack(it.g.uuid + '.position', times, v));
    });
    Object.values(info).forEach((it) => (it.pieces || []).forEach((pc) => {
      const o = pc.off.clone().multiplyScalar(num(style.explode, 1)), b = pc.node.position, v = []; times.forEach((t) => { const a = f(t); v.push(b.x + o.x * a, b.y + o.y * a, b.z + o.z * a); });
      tracks.push(new THREE.VectorKeyframeTrack(pc.node.uuid + '.position', times, v));
    }));
    glbInto('explode', T, tracks);
    if (tracks.length) clips.push(new THREE.AnimationClip('Exploded', T, tracks));
  }
  const flows = new THREE.Group(); flows.name = 'Flow particles'; root.add(flows);
  const speed = Math.max(0.25, Math.min(4, num(style.speed, 1)));
  const UP = new THREE.Vector3(0, 1, 0);
  const lerpHex = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
  // geometry per fluid shape and size
  const geoCache = {};
  function fluidGeo(shape, r) {
    const key = shape + '|' + r.toFixed(4); if (geoCache[key]) return geoCache[key];
    let g;
    if (shape === 'streak') { g = new THREE.SphereGeometry(r * 0.55, 8, 6); g.scale(1, 4.2, 1); }
    else if (shape === 'bubble') g = new THREE.SphereGeometry(r, 8, 6);
    else g = new THREE.SphereGeometry(r, 10, 8);
    return (geoCache[key] = g);
  }
  // Particles that loop along a polyline. Each particle is a moving holder; its children are one mesh per colour band,
  // shown only while the particle is inside that band (colour cannot be animated in glTF/USDZ, visibility via scale can).
  // o: { geo, bands:[{u0,u1,mat}], loops, phase, scaleFn(u), wobble:{amp,freq}, orient }
  function along(pts, count, T, name, o) {
    const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
    const L = cum[cum.length - 1];
    if (!(L > 0) || count < 1) return [];
    const at = (u) => { const d = Math.min(Math.max(u, 0), 1) * L; let i = 1; while (i < cum.length - 1 && cum[i] < d) i++; const a = (d - cum[i - 1]) / Math.max(cum[i] - cum[i - 1], 1e-9); return pts[i - 1].clone().lerp(pts[i], a); };
    const tan = (u) => { const e = Math.min(0.004, 0.5 / L); const d = at(Math.min(1, u + e)).sub(at(Math.max(0, u - e))); return d.lengthSq() > 1e-12 ? d.normalize() : UP.clone(); };
    const loops = Math.max(1, Math.round(o.loops || 1)), bands = o.bands, straight = pts.length === 2;
    const NK = Math.min(420, (straight && !o.wobble ? 24 : Math.max(40, Math.round(L / ((o.rad || 0.03) * 1.5)))) * loops);
    const tracks = [], ph0 = o.phase || 0;
    for (let b = 0; b < count; b++) {
      const grp = new THREE.Group(); grp.name = name + ' ' + (b + 1); grp.scale.setScalar(tiny); grp.position.copy(pts[0]); (o.parent || flows).add(grp);
      const kids = bands.map((bd, k) => { const m = new THREE.Mesh(o.geo, bd.mat); m.name = 'band ' + (k + 1); grp.add(m); return m; });
      const off = (b / count + ph0) % 1, cyc = (t) => (t / T) * loops + off;
      const uAt = (t) => { const c = cyc(t); if (loops === 1 && off < 1e-6) return Math.min(c, 1); return c - Math.floor(c); };
      // event times: wraps (u jumps 1 -> 0) and band edges
      const ev = [];
      for (let w = 1; w <= loops + 1; w++) { const t = ((w - off) / loops) * T; if (t > 1e-3 && t < T - 1e-3 && !(loops === 1 && off < 1e-6)) ev.push(t); }
      const wraps = ev.slice();
      bands.forEach((bd) => { if (bd.u0 <= 1e-6) return; for (let w = 0; w <= loops + 1; w++) { const t = ((w + bd.u0 - off) / loops) * T; if (t > 1e-3 && t < T - 1e-3) ev.push(t); } });
      let ts = []; for (let j = 0; j <= NK; j++) ts.push((j / NK) * T);
      ts = ts.filter((t) => wraps.every((w) => Math.abs(t - w) > 1e-3));
      wraps.forEach((w) => ts.push(w - 5e-4, w + 5e-4));
      ts = [...new Set(ts.map((t) => +t.toFixed(6)))].filter((t) => t >= 0 && t <= T).sort((x, y) => x - y);
      const times = [], vals = [], st = [], sv = [], qt = [], qv = [], q = new THREE.Quaternion();
      ts.forEach((t) => {
        const u = uAt(t); let pt = at(u);
        if (o.wobble) {
          const tg = tan(u), p1 = new THREE.Vector3().crossVectors(tg, Math.abs(tg.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : UP).normalize(), p2 = new THREE.Vector3().crossVectors(tg, p1);
          const a = 2 * Math.PI * (u * o.wobble.freq * L + b * 0.37);
          pt = pt.addScaledVector(p1, o.wobble.amp * Math.sin(a)).addScaledVector(p2, o.wobble.amp * Math.cos(a * 0.73));
        }
        times.push(t); vals.push(pt.x, pt.y, pt.z);
        if (o.scaleFn) { const sc = o.scaleFn(u) + tiny; st.push(t); sv.push(sc, sc, sc); }
        if (o.orient && !straight) { q.setFromUnitVectors(UP, tan(u)); qt.push(t); qv.push(q.x, q.y, q.z, q.w); }
      });
      if (!o.scaleFn) { st.push(0, T); sv.push(1, 1, 1, 1, 1, 1); }
      tracks.push(new THREE.VectorKeyframeTrack(grp.uuid + '.position', times, vals), new THREE.VectorKeyframeTrack(grp.uuid + '.scale', st, sv));
      if (o.orient && straight) grp.quaternion.setFromUnitVectors(UP, tan(0.5));
      if (qt.length) tracks.push(new THREE.QuaternionKeyframeTrack(grp.uuid + '.quaternion', qt, qv));
      if (bands.length > 1) {
        const kt = [...new Set([0, T].concat(...ev.map((t) => [t - 5e-4, t + 5e-4])).map((t) => +t.toFixed(6)))].filter((t) => t >= 0 && t <= T).sort((x, y) => x - y);
        kids.forEach((m, k) => {
          const bd = bands[k], v = [];
          kt.forEach((t) => { const u = uAt(t), inside = u >= bd.u0 - 1e-9 && (u < bd.u1 || (k === bands.length - 1 && u <= 1)); const sc = inside ? 1 : tiny; v.push(sc, sc, sc); });
          tracks.push(new THREE.VectorKeyframeTrack(m.uuid + '.scale', kt, v));
          m.scale.setScalar(k === 0 ? 1 : tiny);
        });
      }
    }
    return tracks;
  }
  // colour bands along a route: before u0 colour in, from u0 to u1 a gradient in nb steps, after u1 colour out
  function makeBands(F, cin, cout, u0, u1, nb, op) {
    const mk = (hex) => fluidMat(hex, op, F.glow || 0, 'fluid ' + hex);
    if (!cout || cout.toLowerCase() === cin.toLowerCase()) return [{ u0: 0, u1: 1, mat: mk(cin) }];
    const out = []; if (u0 > 0.01) out.push({ u0: 0, u1: u0, mat: mk(cin) });
    for (let k = 0; k < nb; k++) out.push({ u0: u0 + ((u1 - u0) * k) / nb, u1: u0 + ((u1 - u0) * (k + 1)) / nb, mat: mk(lerpHex(cin, cout, (k + 0.5) / nb)) });
    if (u1 < 0.99) out.push({ u0: u1, u1: 1, mat: mk(cout) });
    return out;
  }
  // ---------- motion engine: params.motion = one motion or a list ----------
  // rotate (turns, pivot) · pendulum (angle ±, pivot, cycles) · reciprocate (dir, distance = stroke, cycles) · travel (dir, distance, cycles: moves then repeats)
  // orbit (axis, radius, cycles) · swing (axis, angle, pivot: open-close) · slide (dir, distance: out-back); all take phase 0–1 and clip 'running' | 'moving'
  const motionTracks = { running: [], moving: [] };
  function motionList(p) {
    let m = p.params && p.params.motion; if (!m) return [];
    if (!Array.isArray(m)) {
      if (m.type) m = [m];
      else { const a = []; if (m.spin) a.push({ type: 'rotate', axis: m.spin.axis, turns: m.spin.turns }); if (m.swing) a.push({ type: 'swing', axis: m.swing.axis, angle: m.swing.angle }); if (m.slide) a.push({ type: 'slide', dir: m.slide.dir, distance: m.slide.distance }); m = a; }
    }
    return m.filter((x) => x && P2G.MOTIONS.includes(x.type));
  }
  function buildMotion(it, Trun, Tmov) {
    if (it.keys) { if (motionList(it.p).some((m) => m.type !== 'keys')) warn(it.p.id, 'a part with a timed sequence (keys) plays only that sequence'); return; }
    const ms = motionList(it.p).filter((m) => m.type !== 'keys'); if (!ms.length) return;
    const first = ms[0], clipName = first.clip === 'moving' || (first.clip === undefined && /^(swing|slide)$/.test(first.type)) ? 'moving' : 'running', T = clipName === 'moving' ? Tmov : Trun;
    if (ms.some((m) => m.clip && m.clip !== first.clip)) warn(it.p.id, 'motions of one part all play in the "' + clipName + '" animation');
    it.g.updateMatrixWorld(true);
    const wb = new THREE.Box3().setFromObject(it.g), lb = new THREE.Box3();
    if (!wb.isEmpty()) { const inv = it.g.matrixWorld.clone().invert(); for (let k = 0; k < 8; k++) lb.expandByPoint(new THREE.Vector3(k & 1 ? wb.max.x : wb.min.x, k & 2 ? wb.max.y : wb.min.y, k & 4 ? wb.max.z : wb.min.z).applyMatrix4(inv)); }
    const piv = (m, def) => {
      const pv = m.pivot !== undefined && m.pivot !== '' ? m.pivot : def; if (Array.isArray(pv)) return V(pv); if (lb.isEmpty()) return new THREE.Vector3();
      const c = lb.getCenter(new THREE.Vector3());
      if (pv === 'top') c.y = lb.max.y; else if (pv === 'bottom' || pv === 'base') c.y = lb.min.y; else if (pv === 'left') c.x = lb.min.x; else if (pv === 'right') c.x = lb.max.x; else if (pv === 'front') c.z = lb.max.z; else if (pv === 'back') c.z = lb.min.z;
      return c;
    };
    const turnsOf = (m) => { const t = Math.round(num(m.turns, 1)); return t === 0 ? 1 : t; };
    const steps = Math.max(48, Math.min(600, Math.round(12 * Math.max(...ms.map((m) => (m.type === 'rotate' ? Math.abs(turnsOf(m)) * 1.2 : Math.max(1, Math.round(num(m.cycles, 1)))))) * 4)));
    let ts = []; for (let k = 0; k <= steps; k++) ts.push((k / steps) * T);
    const wraps = [];
    ms.forEach((m) => { if (m.type !== 'travel') return; const cyc = Math.max(1, Math.round(num(m.cycles, 1))), ph = num(m.phase, 0); for (let w = 0; w <= cyc + 1; w++) { const t = ((w - ph) / cyc) * T; if (t > 1e-3 && t < T - 1e-3) wraps.push(t); } });
    ts = ts.filter((t) => wraps.every((w) => Math.abs(t - w) > 1e-3)); wraps.forEach((w) => ts.push(w - 5e-4, w + 5e-4)); ts.sort((a, b) => a - b);
    const basePos = it.g.position.clone(), baseQ = it.g.quaternion.clone(), qv = [], pv = [];
    let usesRot = false, usesPos = false;
    ts.forEach((t) => {
      const u = t / T, pos = basePos.clone(), quat = baseQ.clone();
      const rotAbout = (axis, ang, c) => { const R = new THREE.Quaternion().setFromAxisAngle(axis, ang), d = c.clone().sub(c.clone().applyQuaternion(R)).applyQuaternion(quat); pos.add(d); quat.multiply(R); usesRot = true; if (d.lengthSq() > 1e-14) usesPos = true; };
      const ez = (x) => (x < 0.5 ? ease(x / 0.5) : ease(1 - (x - 0.5) / 0.5));
      ms.forEach((m) => {
        const cyc = Math.max(1, Math.round(num(m.cycles, 1))), ph = num(m.phase, 0), w = 2 * Math.PI * (cyc * u + ph), ax = dirVec(m.axis || (m.type === 'pendulum' ? 'z' : 'y')), dir = dirVec(m.dir || '+y');
        if (m.type === 'rotate') rotAbout(ax, 2 * Math.PI * (turnsOf(m) * u + ph), piv(m, 'center'));
        else if (m.type === 'pendulum') rotAbout(ax, num(m.angle, 20) * deg * Math.sin(w), piv(m, 'top'));
        else if (m.type === 'swing') rotAbout(ax, num(m.angle, 60) * deg * ez((cyc * u + ph) % 1), piv(m, 'center'));
        else if (m.type === 'reciprocate') { pos.addScaledVector(dir, (num(m.distance, 0.3) / 2) * Math.sin(w)); usesPos = true; }
        else if (m.type === 'slide') { pos.addScaledVector(dir, num(m.distance, 0.2) * ez((cyc * u + ph) % 1)); usesPos = true; }
        else if (m.type === 'travel') { const f = cyc * u + ph; pos.addScaledVector(dir, num(m.distance, 1) * (f - Math.floor(f))); usesPos = true; }
        else if (m.type === 'orbit') { const e1 = new THREE.Vector3().crossVectors(ax, Math.abs(ax.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize(), e2 = new THREE.Vector3().crossVectors(ax, e1), r = num(m.radius, 0.1); pos.addScaledVector(e1, r * Math.cos(w)).addScaledVector(e2, r * Math.sin(w)); usesPos = true; }
      });
      qv.push(quat.x, quat.y, quat.z, quat.w); pv.push(pos.x, pos.y, pos.z);
    });
    const out = motionTracks[clipName];
    if (usesRot) out.push(new THREE.QuaternionKeyframeTrack(it.g.uuid + '.quaternion', ts, qv));
    if (usesPos) out.push(new THREE.VectorKeyframeTrack(it.g.uuid + '.position', ts, pv));
  }
  // 2 Flue gas and other air / gas streams
  {
    const T = Math.max(1.5, Math.min(16, 4 / speed)), tracks = [];
    let streams = data.flows && data.flows.gas;
    if (!streams) streams = { parts: parts.filter((p) => p.type === 'duct' || p.type === 'casing').map((p) => p.id) };
    if (!Array.isArray(streams)) streams = [streams];
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    streams.forEach((stm) => {
      if (!stm) return;
      const bb = new THREE.Box3();
      if (Array.isArray(stm.box) && stm.box.length === 2) { bb.expandByPoint(V(stm.box[0])); bb.expandByPoint(V(stm.box[1])); }
      (stm.parts || []).forEach((id) => { if (!info[id]) warn('', `gas stream "${stm.name || ''}" mentions unknown part "${id}"`); if (info[id]) { const it = info[id]; const sz0 = (it.p.size || []).map((x) => num(x, 1)); const c = it.g.position; if (sz0.length >= 3) { bb.expandByPoint(new THREE.Vector3(c.x - sz0[0] / 2, c.y - sz0[1] / 2, c.z - sz0[2] / 2)); bb.expandByPoint(new THREE.Vector3(c.x + sz0[0] / 2, c.y + sz0[1] / 2, c.z + sz0[2] / 2)); } else bb.expandByObject(it.g); } });
      if (bb.isEmpty()) return;
      const F = P2G.fluid(stm.kind, stm.kind === 'air' ? 'air' : 'flue_gas'), cin = stm.color || F.color, cout = stm.colorOut || F.colorOut || '';
      const dir = dirVec(stm.dir || '+y'), n = Math.max(1, Math.min(240, Math.round(num(stm.count, 42) * num(stm.density, 1))));
      const sz = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3());
      const ax = Math.abs(dir.x) >= Math.abs(dir.y) && Math.abs(dir.x) >= Math.abs(dir.z) ? 'x' : Math.abs(dir.z) >= Math.abs(dir.y) ? 'z' : 'y', sg = dir[ax] < 0 ? -1 : 1;
      const r = Math.max(0.012, Math.min(sz.x, sz.z, sz.y) * (F.shape === 'puff' ? 0.055 : 0.045)) * num(stm.size, 1), op = num(stm.opacity, F.opacity);
      const bands = makeBands(F, cin, cout, 0, 1, 5, op), grow = F.grow || 1;
      const scaleFn = F.shape === 'puff' ? (u) => (u < 0.1 ? u / 0.1 : u > 0.85 ? Math.max((1 - u) / 0.15, 0) : 1) * (1 + (grow - 1) * u) * 0.8
        : (u) => (u < 0.06 ? u / 0.06 : u > 0.94 ? Math.max((1 - u) / 0.06, 0) : 1);
      const geo = fluidGeo(F.shape === 'streak' ? 'streak' : 'drop', r), loops = Math.max(1, Math.round(num(stm.speed, 1)));
      for (let i = 0; i < n; i++) {
        const a = c.clone(), b = c.clone();
        ['x', 'y', 'z'].forEach((k) => { if (k !== ax) { const v = c[k] + (rnd() - 0.5) * sz[k] * 0.8; a[k] = v; b[k] = v + (rnd() - 0.5) * sz[k] * 0.1; } });
        a[ax] = c[ax] - (sg * sz[ax]) / 2; b[ax] = c[ax] + (sg * sz[ax]) / 2;
        tracks.push(...along([a, b], 1, T, (F.label || 'flow') + (stm.name ? ' ' + stm.name : ''), { geo, bands, loops, phase: i / n, scaleFn, orient: F.shape === 'streak', rad: r }));
      }
    });
    const spin = (node, axis, turns, base) => {
      const steps = Math.max(12, Math.ceil(Math.abs(turns) * 6)), times = [], vals = [], q = new THREE.Quaternion(), b = base || new THREE.Quaternion();
      for (let k = 0; k <= steps; k++) { times.push((k / steps) * T); q.setFromAxisAngle(axis, (k / steps) * Math.PI * 2 * turns); const r = b.clone().multiply(q); vals.push(r.x, r.y, r.z, r.w); }
      tracks.push(new THREE.QuaternionKeyframeTrack(node.uuid + '.quaternion', times, vals));
    };
    Object.values(info).forEach((it) => buildMotion(it, T, 4));
    tracks.push(...motionTracks.running);
    let fseed = 3; const frnd = () => ((fseed = (fseed * 16807) % 2147483647) / 2147483647);
    Object.values(info).forEach((it) => (it.flameSets || []).forEach((fs) => {
      fs.layers.forEach((lg, i) => {
        const N = 72, times = [], sv = [], qv = [], q = new THREE.Quaternion(), ph = frnd() * 6.28, cy = (f) => Math.max(1, Math.round(f * T));
        const a = cy(3.1 + i * 0.4), b = cy(5.3 - i * 0.3), c = cy(2.3 + i * 0.2), d = cy(1.7);
        for (let k = 0; k <= N; k++) {
          const t = (k / N) * T, u = t / T, sy = 1 + 0.13 * Math.sin(2 * Math.PI * a * u + ph) + 0.06 * Math.sin(2 * Math.PI * b * u + ph * 1.7), sx = 1 + 0.07 * Math.sin(2 * Math.PI * c * u + ph * 0.6);
          times.push(t); sv.push(sx, sy, sx);
          q.setFromEuler(new THREE.Euler(0.06 * Math.sin(2 * Math.PI * d * u + ph), 0, 0.06 * Math.cos(2 * Math.PI * d * u + ph * 1.3))); qv.push(q.x, q.y, q.z, q.w);
        }
        tracks.push(new THREE.VectorKeyframeTrack(lg.uuid + '.scale', times, sv), new THREE.QuaternionKeyframeTrack(lg.uuid + '.quaternion', times, qv));
      });
      if (fs.sparks > 0) {
        fs.node.updateMatrixWorld(true);
        const tip = fs.node.localToWorld(new THREE.Vector3(0, fs.L * 0.85, 0)), end = fs.node.localToWorld(new THREE.Vector3(0, fs.L * 1.9, 0)), r = fs.L * 0.02;
        const sm = fluidMat(fs.oil ? '#ff9a2a' : '#ffd060', 0.95, 1.6, 'spark');
        tracks.push(...along([tip, end], fs.sparks, T, 'spark', { geo: fluidGeo('drop', r), bands: [{ u0: 0, u1: 1, mat: sm }], loops: 2, phase: frnd(), scaleFn: (u) => Math.max(0, 1 - u) * 1.2, wobble: { amp: fs.L * 0.08, freq: 1.2 / fs.L }, rad: r }));
      }
    }));
    Object.values(info).forEach((it) => {
      const turns = num(it.turns, 2);
      [it.rotor].concat(it.rotors || []).filter(Boolean).forEach((r) => spin(r, new THREE.Vector3(0, 1, 0), turns));
      (it.anims || []).forEach((a) => { if (a.clip !== 'moving') tracks.push(...a.make(T)); });   // builders' own running animations (pistons, belts, sparks)
    });
    glbInto('run', T, tracks);
    if (tracks.length) clips.push(new THREE.AnimationClip('FlueGas', T, tracks));
  }
  // 3 Water flow — ordered chain of parts
  {
    let routes = (data.flows && data.flows.water) || [];
    if (!(data.flows && 'water' in data.flows) && !routes.length) { const ch = parts.filter((p) => ['pipe', 'header', 'finned_coil', 'valve3', 'valve'].includes(p.type)).map((p) => p.id); if (ch.length) routes = [{ name: 'main', parts: ch }]; }
    const tracks = []; const built = [];
    // routes are drawn in the modelled pose: put every keyed part back to its drawn pose while the routes are measured
    const kSaved = Object.values(info).filter((it) => it.kBase).map((it) => { const o = [it, it.g.position.clone(), it.g.quaternion.clone(), it.g.scale.clone()]; it.g.position.copy(it.kBase.pos); it.g.quaternion.copy(it.kBase.quat); it.g.scale.copy(it.kBase.scale); return o; });
    root.updateMatrixWorld(true);
    routes.forEach((rt) => {
      (rt.parts || []).forEach((id) => { if (!info[id]) warn('', `water route "${rt.name || ''}" mentions unknown part "${id}"`); });
      const ids = (rt.parts || []).filter((id) => info[id]), pts = [], spans = {};
      let Lrun = 0;
      if (Array.isArray(rt.points) && rt.points.length >= 2) { rt.points.forEach((x, k) => { const v = V(x); if (k) Lrun += v.distanceTo(pts[pts.length - 1]); pts.push(v); }); }
      ids.forEach((id, i) => {
        const it = info[id], prev = pts.length ? pts[pts.length - 1] : null;
        let seg = null;
        if (it.p.type === 'header') {
          const c = it.g.getWorldPosition(new THREE.Vector3()), ax = it.axis.clone().transformDirection(it.g.matrixWorld), proj = (v) => c.clone().addScaledVector(ax, Math.max(-it.len / 2, Math.min(it.len / 2, v.clone().sub(c).dot(ax))));
          const nx = ids[i + 1] && info[ids[i + 1]].path ? toW(ids[i + 1], info[ids[i + 1]].path) : null;
          const target = nx ? [nx[0], nx[nx.length - 1]].sort((a, b) => proj(a).distanceTo(a) - proj(b).distanceTo(b))[0] : c.clone().addScaledVector(ax, it.len / 2);
          seg = [prev ? proj(prev) : c.clone().addScaledVector(ax, -it.len / 2), proj(target)];
        } else if (it.p.type === 'valve3') {
          const ks = Object.keys(it.ports), w = (v) => v.clone().applyMatrix4(it.g.matrixWorld);
          let inn = ks.filter((k) => k !== 'out').map((k) => w(it.ports[k]));
          if (prev) inn.sort((a, b) => a.distanceTo(prev) - b.distanceTo(prev));
          seg = [inn[0] || w(new THREE.Vector3()), it.g.getWorldPosition(new THREE.Vector3()), w(it.out)];
        } else if (it.path) {
          seg = toW(id, (rt.side && it.paths && it.paths[rt.side]) || it.path);   // heat exchangers: side "tube" | "shell" (plate: "hot" | "cold")
          if (prev && seg[seg.length - 1].distanceTo(prev) < seg[0].distanceTo(prev)) seg.reverse();
        }
        if (seg && prev && seg[0].distanceTo(prev) > 0.3) warn(id, `water route "${rt.name || ''}" jumps ${seg[0].distanceTo(prev).toFixed(2)} m from ${ids[i - 1]} to ${id} — they do not touch`);
        if (seg) {
          if (prev) Lrun += prev.distanceTo(seg[0]);
          const s0 = Lrun; for (let k = 1; k < seg.length; k++) Lrun += seg[k].distanceTo(seg[k - 1]);
          spans[id] = [s0, Lrun]; pts.push(...seg);
        }
      });
      let parent = null;
      if (rt.follow) {
        const fi = info[rt.follow];
        if (!fi) warn('', `route "${rt.name || ''}" follows unknown part "${rt.follow}"`);
        else {
          const sc = fi.g.scale.clone(); if (fi.kBase) fi.g.scale.copy(fi.kBase.scale); fi.g.updateMatrixWorld(true);
          const inv = fi.g.matrixWorld.clone().invert(); pts.forEach((v) => v.applyMatrix4(inv)); fi.g.scale.copy(sc); fi.g.updateMatrixWorld(true); parent = fi.g;
        }
      }
      if (pts.length > 1) built.push({ rt, pts, L: Lrun, spans, parent });
    });
    kSaved.forEach(([it, p, q, sc]) => { it.g.position.copy(p); it.g.quaternion.copy(q); it.g.scale.copy(sc); }); root.updateMatrixWorld(true);
    const Lmax = Math.max(0, ...built.map((b) => b.L));
    const T = Math.max(3, Math.min(30, Math.max(6, Math.min(20, Lmax / 1.8)) / speed));
    built.forEach((b) => {
      const rt = b.rt, F = P2G.fluid(rt.kind, 'water'), cin = rt.color || F.color, cout = rt.colorOut || F.colorOut || '';
      let u0 = 0, u1 = 1;
      if (cout && rt.changeAt) { if (b.spans[rt.changeAt]) { u0 = b.spans[rt.changeAt][0] / b.L; u1 = b.spans[rt.changeAt][1] / b.L; } else warn('', `water route "${rt.name || ''}": changeAt part "${rt.changeAt}" is not on the route`); }
      const op = num(rt.opacity, F.opacity), bands = makeBands(F, cin, cout, u0, u1, Math.max(2, Math.min(8, Math.round(num(rt.bands, 6)))), op), size = num(rt.size, 1);
      const pr = (rt.parts || []).map((id) => info[id] && info[id].p.type === 'pipe' && info[id].p.params && info[id].p.params.material !== 'signal' ? num((info[id].p.size || [])[0], 0) / 2 : 0).filter((x) => x > 0);
      const pipeR = pr.length ? pr.reduce((a, c) => a + c, 0) / pr.length : 0.03;
      const r = num(rt.radius, pipeR * (style.xray ? 0.8 : 1.35)) * size, dens = num(rt.density, 1), spacing = num(rt.spacing, 0.45) / dens / (style.xray ? 1.8 : 1), loops = Math.max(1, Math.round(num(rt.speed, 1)));
      const n = Math.max(3, Math.min(160, Math.round(b.L / spacing))), name = (F.label || 'flow') + ' ' + (rt.name || '');
      const shape = F.shape === 'streak' ? 'streak' : 'drop';
      tracks.push(...along(b.pts, n, T, name, { parent: b.parent, geo: fluidGeo(shape, r), bands, loops, phase: 0, orient: shape === 'streak', rad: r, scaleFn: F.shape === 'puff' ? (u) => 0.8 + 0.6 * Math.sin(u * Math.PI * 6) ** 2 : null }));
      const wantBubbles = rt.bubbles !== undefined ? !!rt.bubbles : !!F.bubbles;
      if (wantBubbles) {
        const bm = fluidMat('#ffffff', 0.75, 0.3, 'fluid bubble'), nb = Math.max(2, Math.min(120, Math.round(n * 0.7)));
        tracks.push(...along(b.pts, nb, T, 'bubble ' + (rt.name || ''), { parent: b.parent, geo: fluidGeo('bubble', r * 0.38), bands: [{ u0: 0, u1: 1, mat: bm }], loops, phase: 0.5 / nb, rad: r, wobble: { amp: r * 0.9, freq: 1.6 } }));
      }
    });
    if (tracks.length) clips.push(new THREE.AnimationClip('WaterFlow', T, tracks));
    P2G.lastWaterRoutes = built.map((b) => ({ name: b.rt.name, length: +b.L.toFixed(2) }));
  }
  // 4 Valve turning
  {
    const tracks = [], T = 4;
    Object.values(info).forEach((it) => {
      (it.louvers || []).forEach((bl) => {
        const times = [], vals = [], q = new THREE.Quaternion(), open = Math.PI * 0.45;
        for (let k = 0; k <= 32; k++) { const t = (k / 32) * T, u = t / T, a = u < 0.5 ? ease(u / 0.5) : ease(1 - (u - 0.5) / 0.5); times.push(t); q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), it.angle0 + (open - it.angle0) * a); vals.push(q.x, q.y, q.z, q.w); }
        tracks.push(new THREE.QuaternionKeyframeTrack(bl.uuid + '.quaternion', times, vals));
      });
      if (!it.rotNode) return;
      const times = [], vals = [], q = new THREE.Quaternion();
      for (let k = 0; k <= 32; k++) { const t = (k / 32) * T, u = t / T, a = u < 0.5 ? ease(u / 0.5) : ease(1 - (u - 0.5) / 0.5); times.push(t); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), a * Math.PI / 2); vals.push(q.x, q.y, q.z, q.w); }
      tracks.push(new THREE.QuaternionKeyframeTrack(it.rotNode.uuid + '.quaternion', times, vals));
    });
    Object.values(info).forEach((it) => (it.anims || []).forEach((a) => { if (a.clip === 'moving') tracks.push(...a.make(T)); }));   // valves, switches, doors, nuts
    tracks.push(...motionTracks.moving); glbInto('moving', T, tracks);
    if (tracks.length) clips.push(new THREE.AnimationClip('ValveTurn', T, tracks));
  }
  // 5 Operation: timed sequences (keys) — one long story such as charge, melt, tap
  {
    const kit = Object.values(info).filter((it) => it.keys);
    if (kit.length) {
      const last = Math.max(...kit.map((it) => Math.max(...it.keys.map((m) => Math.max(...m.keys.map((x) => num(x[0], 0)))))));
      const Ts = Math.max(1, num(style.cycle, last)), T = Ts / speed, tracks = [];
      kit.forEach((it) => {
        let ts = []; const n = Math.max(20, Math.min(1200, Math.round(Ts * 8))); for (let k = 0; k <= n; k++) ts.push((k / n) * Ts);
        it.keys.forEach((m) => m.keys.forEach((x) => { const t = num(x[0], 0); if (t >= 0 && t <= Ts) ts.push(t); }));
        ts = [...new Set(ts.map((t) => +t.toFixed(4)))].sort((a, b) => a - b);
        const pv = [], qv = [], sv = []; let uP = false, uQ = false, uS = false;
        ts.forEach((t) => { const r = keyPose(it, t); pv.push(r.pos.x, r.pos.y, r.pos.z); qv.push(r.quat.x, r.quat.y, r.quat.z, r.quat.w); sv.push(r.sc.x, r.sc.y, r.sc.z); });
        it.keys.forEach((m) => { if (m.turn) uQ = true; else if (m.scale) uS = true; else uP = true; });
        if (it.keys.some((m) => m.turn && Array.isArray(m.pivot))) uP = true;
        const tt = ts.map((t) => t / speed);
        if (uP) tracks.push(new THREE.VectorKeyframeTrack(it.g.uuid + '.position', tt, pv));
        if (uQ) tracks.push(new THREE.QuaternionKeyframeTrack(it.g.uuid + '.quaternion', tt, qv));
        if (uS) tracks.push(new THREE.VectorKeyframeTrack(it.g.uuid + '.scale', tt, sv));
      });
      if (tracks.length) clips.push(new THREE.AnimationClip('Operation', T, tracks));
    }
  }
  Object.values(info).forEach((it) => (it.glbClips || []).forEach((c) => { if ((it.glbModes[c.name] || 'own') === 'own') clips.push(new THREE.AnimationClip(((it.p.label || it.p.id) + ' · ' + c.name).slice(0, 60), c.duration, c.tracks)); }));
  // per-component animation switches: assemblies[].anim {explode, run, moving} = false drops that component's tracks
  const CLIPKEY = { Exploded: 'explode', FlueGas: 'run', ValveTurn: 'moving', Operation: 'cycle' };
  Object.values(ASM).forEach(({ a }) => {
    const an = a.anim || {}; if (!Object.keys(CLIPKEY).some((k) => an[CLIPKEY[k]] === false)) return;
    const ids = new Set(); Object.values(info).forEach((it) => { if (it.p.asm === a.id) it.g.traverse((o) => ids.add(o.uuid)); });
    clips.forEach((c, i) => { const key = CLIPKEY[c.name]; if (!key || an[key] !== false) return; clips[i] = new THREE.AnimationClip(c.name, c.duration, c.tracks.filter((t) => !ids.has(t.name.split('.')[0]))); });
  });
  for (let i = clips.length - 1; i >= 0; i--) if (!clips[i].tracks.length) clips.splice(i, 1);
  return { root, clips, labels, info, warnings, portList: (id) => portsOf(id), explodeScale: num(style.explode, 1), ports: (id) => portsOf(id).map((x) => x.name) };
};
// One animation for Apple AR Quick Look (it plays only the first clip).
// 'explode': assembled -> exploded over 12 s (>= 10 s so Quick Look shows a scrubber you can drag).
// 'run': flows, fans and valves merged into one 12 s loop.
P2G.arClip = function (THREE, built, mode) {
  const D = 12, tracks = [];
  if (mode === 'explode') {
    const times = []; for (let k = 0; k <= 48; k++) times.push((k / 48) * D);
    const a = (t) => (t <= 1 ? 0 : t >= 9 ? 1 : ((u) => u * u * (3 - 2 * u))((t - 1) / 8));
    Object.values(built.info).forEach((it) => {
      if (!it.explode || it.explode.lengthSq() < 1e-8) return;
      const v = []; times.forEach((t) => { const k = a(t); v.push(it.g.position.x + it.explode.x * k, it.g.position.y + it.explode.y * k, it.g.position.z + it.explode.z * k); });
      tracks.push(new THREE.VectorKeyframeTrack(it.g.uuid + '.position', times, v));
    });
    Object.values(built.info).forEach((it) => (it.pieces || []).forEach((pc) => {
      const o = pc.off.clone().multiplyScalar(built.explodeScale || 1), b = pc.node.position, v = []; times.forEach((t) => { const k = a(t); v.push(b.x + o.x * k, b.y + o.y * k, b.z + o.z * k); });
      tracks.push(new THREE.VectorKeyframeTrack(pc.node.uuid + '.position', times, v));
    }));
    const ce = new THREE.AnimationClip('ARExplode', D, tracks); ce.tracks.push(...P2G.tagTracks(THREE, built, ce)); return ce;
  }
  const opc = built.clips.find((c) => c.name === 'Operation'), DR = opc ? Math.max(D, opc.duration) : D;
  const tagIds = new Set((built.tagAnchors || []).map((a) => a.holder.uuid));
  built.clips.filter((c) => c.name !== 'Exploded').forEach((c) => {
    c = new THREE.AnimationClip(c.name, c.duration, c.tracks.filter((t) => !tagIds.has(t.name.split('.')[0])));
    const D = DR, k = Math.max(1, Math.round(D / c.duration)), seg = D / k, sc = seg / c.duration;
    c.tracks.forEach((tr) => {
      const n = tr.getValueSize(), times = [], vals = [];
      for (let r = 0; r < k; r++) for (let i = 0; i < tr.times.length; i++) {
        const t = r * seg + tr.times[i] * sc;
        if (times.length && t <= times[times.length - 1] + 1e-5) continue;
        times.push(t); for (let j = 0; j < n; j++) vals.push(tr.values[i * n + j]);
      }
      tracks.push(new tr.constructor(tr.name, times, vals));
    });
  });
  const seen = new Set(), cr = new THREE.AnimationClip('ARRun', DR, tracks.filter((t) => !seen.has(t.name) && seen.add(t.name)));
  cr.tracks.push(...P2G.tagTracks(THREE, built, cr)); return cr;
};
// Baked 3D labels: two-sided text tags on leader lines, parented to their parts (so they follow the exploded view),
// turned to face outward from the model. mode 'full' = "21 · Inlet header", 'num' = "21" plus a legend board beside the model.
P2G.addTags = function (THREE, built, o) {
  o = o || {}; const mode = o.mode || 'full'; if (mode === 'none') return 0;
  const mk = o.makeCanvas || (() => document.createElement('canvas'));
  built.root.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(built.root), size = bb.getSize(new THREE.Vector3()), ctr = bb.getCenter(new THREE.Vector3());
  const L = Math.max(size.x, size.y, size.z), H = L * (mode === 'num' ? 0.028 : 0.024);
  const srgb = (t) => { if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace; else t.encoding = THREE.sRGBEncoding; t.needsUpdate = true; return t; };
  const lineMat = new THREE.MeshStandardMaterial({ color: 0x20252b, roughness: 0.8 }); lineMat.name = 'label leader';
  function texCanvas(text, badge) {
    const c = mk(), x = c.getContext('2d'), fs = 64, pad = badge ? 22 : 30;
    x.font = `600 ${fs}px Arial, Helvetica, sans-serif`;
    const w = Math.max(badge ? 112 : 160, Math.ceil(x.measureText(text).width) + pad * 2), h = 104;
    c.width = w; c.height = h;
    x.font = `600 ${fs}px Arial, Helvetica, sans-serif`;
    const r = badge ? h / 2 : 22;
    x.beginPath(); x.moveTo(r, 4); x.lineTo(w - r, 4); x.arcTo(w - 4, 4, w - 4, r, r - 4); x.lineTo(w - 4, h - r); x.arcTo(w - 4, h - 4, w - r, h - 4, r - 4); x.lineTo(r, h - 4); x.arcTo(4, h - 4, 4, h - r, r - 4); x.lineTo(4, r); x.arcTo(4, 4, r, 4, r - 4); x.closePath();
    x.fillStyle = badge ? '#ffb000' : '#14181c'; x.fill(); x.lineWidth = 6; x.strokeStyle = badge ? '#14181c' : '#ffb000'; x.stroke();
    x.fillStyle = badge ? '#14181c' : '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, h / 2 + 3);
    return c;
  }
  function plate(canvas, height, name) {
    const tex = srgb(new THREE.CanvasTexture(canvas));
    const m = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.85, roughness: 1, metalness: 0, alphaTest: 0.5 }); m.name = 'label ' + name;
    const w = height * canvas.width / canvas.height, g = new THREE.Group(); g.name = 'label: ' + name;
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w, height), m); f.name = 'label front';
    const b = new THREE.Mesh(new THREE.PlaneGeometry(w, height), m); b.name = 'label back'; b.rotation.y = Math.PI;
    g.add(f, b); g.userData.w = w; return g;
  }
  const placed = [], items = [];
  built.labels.forEach((l) => {
    const it = built.info[l.id]; if (!it) return; const p = it.p;
    if (!l.sub && !p.ref && p.type !== 'arrow') return;
    if (mode === 'num' && !l.sub && !p.ref) return;                    // arrows have no number
    if (o.onlyRefs && l.sub) return;                                  // phone number set: numbered parts only (they match the side list)
    const text = l.sub || mode === 'num' ? String(l.sub ? l.text : p.ref) : (p.ref ? p.ref + ' \u00b7 ' : '') + String(p.label || p.type).slice(0, 30);
    items.push({ l, it, text, small: !!l.sub, world: l.obj.localToWorld(l.local.clone()), cv: texCanvas(text, mode === 'num' || !!l.sub) });
  });
  if (!items.length) return 0;
  // pack every tag into one texture sheet (one image in the file instead of one per tag)
  // the sheet stays within 2048 x 2048 (phones cannot load taller images): tags shrink until they fit
  const W = 2048, HMAX = 2048, gap = 6; let sc = 1, y = 0, rowH = 0;
  for (let tries = 0; tries < 30; tries++) {
    let x = 0; y = 0; rowH = 0;
    items.forEach((t) => { t.dw = Math.min(Math.round(t.cv.width * sc), W - gap); t.dh = Math.round(t.cv.height * sc); if (x + t.dw + gap > W) { x = 0; y += rowH + gap; rowH = 0; } t.ax = x; t.ay = y; x += t.dw + gap; rowH = Math.max(rowH, t.dh); });
    if (y + rowH + gap <= HMAX) break; sc *= 0.9;
  }
  const atlas = mk(); atlas.width = W; atlas.height = Math.min(HMAX, Math.max(8, Math.pow(2, Math.ceil(Math.log2(y + rowH + gap)))));
  const ax = atlas.getContext('2d'); ax.imageSmoothingQuality = 'high'; items.forEach((t) => ax.drawImage(t.cv, t.ax, t.ay, t.dw, t.dh));
  const tex = srgb(new THREE.CanvasTexture(atlas)); tex.generateMipmaps = true;
  const tagMat = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.85, roughness: 1, metalness: 0, alphaTest: 0.5 }); tagMat.name = 'labels';
  const AH = atlas.height;
  function tagMesh(t, h) {
    const w = h * t.cv.width / t.cv.height, g = new THREE.Group(); g.name = 'label: ' + t.text; g.userData.w = w;
    [0, Math.PI].forEach((ry, k) => {
      const geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (t.ax + uv.getX(i) * t.dw) / W, 1 - (t.ay + t.dh) / AH + uv.getY(i) * (t.dh / AH));
      const m = new THREE.Mesh(geo, tagMat); m.name = k ? 'label back' : 'label front'; m.rotation.y = ry; g.add(m);
    });
    return g;
  }
  items.sort((a, b) => a.world.y - b.world.y || a.world.x - b.world.x);
  items.forEach((t) => {
    const { l, small, world, text } = t, h = small ? H * 0.75 : H, tag = tagMesh(t, h), w = tag.userData.w;
    let lift = small ? 0 : h * 0.9;
    const boxAt = (yy) => new THREE.Box3(new THREE.Vector3(world.x - w / 2, world.y + yy - h / 2, world.z - w / 2), new THREE.Vector3(world.x + w / 2, world.y + yy + h / 2, world.z + w / 2));
    for (let k = 0; k < 8 && placed.some((bx) => bx.intersectsBox(boxAt(lift))); k++) lift += h * 1.15;
    placed.push(boxAt(lift));
    const holder = new THREE.Group(); holder.name = 'label ' + text;   // on the root, not the part: the tag travels with its part but never turns or tilts
    holder.position.copy(built.root.worldToLocal(world.clone())); built.root.add(holder);
    const sw = l.obj.getWorldScale(new THREE.Vector3()), s0 = Math.min(1, Math.max(1e-4, Math.min(sw.x, sw.y, sw.z))); holder.scale.setScalar(s0);
    (built.tagAnchors = built.tagAnchors || []).push({ holder, obj: l.obj, local: l.local.clone() });
    tag.position.y = lift; const d = new THREE.Vector3(world.x - ctr.x, 0, world.z - ctr.z);
    tag.rotation.y = d.lengthSq() > 1e-6 ? Math.max(-0.52, Math.min(0.52, Math.atan2(d.x, d.z))) : 0; holder.add(tag);
    if (lift > h * 0.55) { const len = lift - h / 2, stem = new THREE.Mesh(new THREE.CylinderGeometry(H * 0.035, H * 0.035, len, 6), lineMat); stem.name = 'label leader'; stem.position.y = len / 2; holder.add(stem); }
  });
  if (mode === 'num' && !o.noBoard) {   // legend board beside the model
    const rows = []; const seen = new Set();
    built.labels.forEach((l) => { const it = built.info[l.id]; if (!it) return; const ref = l.sub ? l.text : it.p.ref; if (!ref || seen.has(ref)) return; seen.add(ref); rows.push([String(ref), l.sub ? (it.p.label || it.p.type) + ' — port' : String(it.p.label || it.p.type)]); });
    rows.sort((a, b) => (parseFloat(a[0]) || 1e9) - (parseFloat(b[0]) || 1e9) || a[0].localeCompare(b[0]));
    if (rows.length) {
      const cols = rows.length > 14 ? 2 : 1, per = Math.ceil(rows.length / cols), lh = 64, colW = 820, c = mk();
      c.width = cols * colW + 48; c.height = 120 + per * lh + 36; const x = c.getContext('2d');
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height); x.strokeStyle = '#14181c'; x.lineWidth = 10; x.strokeRect(5, 5, c.width - 10, c.height - 10);
      x.fillStyle = '#14181c'; x.textBaseline = 'middle';
      x.font = '700 52px Arial, Helvetica, sans-serif'; x.fillText(String((o.title || built.root.name || 'Legend')).slice(0, 44), 30, 64);
      rows.forEach(([r, t], i) => {
        const cx = 30 + Math.floor(i / per) * colW, cy = 128 + (i % per) * lh + lh / 2;
        x.fillStyle = '#ffb000'; x.beginPath(); x.arc(cx + 34, cy, 28, 0, Math.PI * 2); x.fill(); x.fillStyle = '#14181c';
        x.font = '700 ' + (r.length > 2 ? 26 : 34) + 'px Arial, Helvetica, sans-serif'; x.textAlign = 'center'; x.fillText(r, cx + 34, cy + 2); x.textAlign = 'left';
        x.font = '600 40px Arial, Helvetica, sans-serif'; x.fillText(t.slice(0, 30), cx + 82, cy + 2);
      });
      const bh = Math.max(size.y * 0.55, H * 7), board = plate(c, bh, 'legend board'), bw = board.userData.w;
      board.name = 'legend board'; board.position.set(bb.max.x + bw / 2 + L * 0.03, bb.min.y + bh / 2 + L * 0.01, ctr.z + size.z * 0.3); board.rotation.y = -0.3;
      built.root.add(board);
    }
  }
  built.root.updateMatrixWorld(true);
  built.clips.forEach((c) => c.tracks.push(...P2G.tagTracks(THREE, built, c)));
  return items.length;
};
// Position (and show/hide) tracks that carry each baked tag along with its part in `clip`, sampled from the clip itself.
P2G.tagTracks = function (THREE, built, clip) {
  const A = built.tagAnchors || []; if (!A.length || !clip) return [];
  const ids = new Set(A.map((a) => a.holder.uuid));
  if (!clip.tracks.some((t) => !ids.has(t.name.split('.')[0]))) return [];
  const root = built.root, mixer = new THREE.AnimationMixer(root), act = mixer.clipAction(clip); act.play();
  const n = Math.max(30, Math.min(600, Math.round(clip.duration * 10))), times = [], P = A.map(() => []), S = A.map(() => []);
  const inv = new THREE.Matrix4(), w = new THREE.Vector3(), sc = new THREE.Vector3();
  for (let k = 0; k <= n; k++) {
    const t = (k / n) * clip.duration; times.push(t); mixer.setTime(t); root.updateMatrixWorld(true); inv.copy(root.matrixWorld).invert();
    A.forEach((a, i) => { w.copy(a.local); a.obj.localToWorld(w).applyMatrix4(inv); P[i].push(w.x, w.y, w.z); a.obj.getWorldScale(sc); const s = Math.min(1, Math.max(1e-4, Math.min(sc.x, sc.y, sc.z))); S[i].push(s, s, s); });
  }
  act.stop(); mixer.uncacheRoot(root); root.updateMatrixWorld(true);
  const out = [], span = (v, st) => { let m = 0; for (let j = st; j < v.length; j += 3) m = Math.max(m, Math.abs(v[j] - v[st % 3])); return m; };
  A.forEach((a, i) => {
    if (span(P[i], 0) + span(P[i], 1) + span(P[i], 2) > 1e-3) out.push(new THREE.VectorKeyframeTrack(a.holder.uuid + '.position', times.slice(), P[i]));
    if (span(S[i], 0) > 1e-3) out.push(new THREE.VectorKeyframeTrack(a.holder.uuid + '.scale', times.slice(), S[i]));
  });
  return out;
};
// Wrap the model for AR: sitting on the floor (y = 0), centred, scaled so its longest side is `size` metres (0 = real size).
P2G.arWrap = function (THREE, built, size) {
  const bb = new THREE.Box3().setFromObject(built.root), c = bb.getCenter(new THREE.Vector3()), dim = bb.getSize(new THREE.Vector3());
  const k = size > 0 ? size / Math.max(dim.x, dim.y, dim.z) : 1, w = new THREE.Group();
  w.name = built.root.name; w.add(built.root);
  const twin = new Map();
  built.root.traverse((o) => {
    if (!o.isMesh || !o.material || o.material.side !== THREE.DoubleSide) return;
    const g = o.geometry, idx = g.index ? Array.from(g.index.array) : Array.from({ length: g.attributes.position.count }, (_, i) => i), n = g.attributes.position.count;
    const pos = g.attributes.position.array, nor = g.attributes.normal ? g.attributes.normal.array : null;
    const P = new Float32Array(n * 6), N = new Float32Array(n * 6); P.set(pos); P.set(pos, n * 3);
    if (nor) { N.set(nor); for (let i = 0; i < n * 3; i++) N[n * 3 + i] = -nor[i]; }
    const I = idx.slice(); for (let i = 0; i < idx.length; i += 3) I.push(idx[i] + n, idx[i + 2] + n, idx[i + 1] + n);
    const ng = new THREE.BufferGeometry(); ng.setAttribute('position', new THREE.BufferAttribute(P, 3)); if (nor) ng.setAttribute('normal', new THREE.BufferAttribute(N, 3)); ng.setIndex(I);
    if (!twin.has(o.material)) { const m = o.material.clone(); m.side = THREE.FrontSide; twin.set(o.material, m); }
    o.geometry = ng; o.material = twin.get(o.material);
  });
  built.root.position.set(-c.x * k, -bb.min.y * k, -c.z * k); built.root.scale.setScalar(k);
  w.updateMatrixWorld(true);
  return w;
};

/* ---------- equipment templates: one part {type:"reformer", params:{…}} expands into many detailed parts and its own flows.
   The AI (or a person) only chooses the template and a few numbers; the code draws it the way a hand-built model would. ---------- */
P2G.TEMPLATES = {
  shaft_furnace: 'gas-based direct reduction shaft furnace (MIDREX/ENERGIRON type). pos = centre of the bottom (DRI discharge). params {diameter: inside diameter m (5.5), height: upper cylinder m (17), cone: lower cone height m (12), bustle: bustle height as fraction of the cylinder (0.27), product: "cold"|"hot", top: true (dome, feed pipe, hopper), cutaway: 100}. Sub-parts for pipes: <id>_bustle (reducing gas in), <id>_offtake (top gas out), <id>_feeder (DRI out), <id>_hopper (pellets in).',
  reformer: 'box-type gas reformer or fired heater with vertical catalyst tubes and floor burners. pos = centre of the floor. params {length (24), width (6), height (9), rows of tubes (3), tubes per row (16), burner rows (2), burners per row (8)}. The length runs along x before "rot". Sub-parts: <id>_feed (feed gas header, bottom), <id>_out (reformed gas header, top), <id>_flue (flue gas outlet, top at +x end).',
  vessel: 'vertical vessel: scrubber, column, tank, drum, silo, cyclone. pos = centre of the bottom. params {diameter (3), height (12), head: "dome"|"cone"|"flat", bottom: "flat"|"cone", packing: true for a packed bed or trays (scrubber, column), legs: true, cutaway: 0 or 100, content: fluid kind shown rising inside (e.g. "top_gas")}. Sub-parts: <id>_in (inlet nozzle, low side), <id>_out (outlet nozzle, top).',
  stack: 'chimney / stack. pos = centre of the bottom. params {height (45), diameter at the base (2.3), top diameter (1.6), plume: fluid kind leaving the top ("exhaust")}.',
  compressor_group: 'a row of centrifugal compressors or blowers with their motors and headers. pos = centre of the group at floor level. params {count (3), wheel diameter (2.6), spacing (3.6)}. The row runs along x before "rot". Sub-parts: <id>_suction, <id>_discharge (headers).',
  heat_recovery: 'flue-gas heat recovery box (recuperator, economiser, waste-heat boiler) with finned coil banks inside. pos = centre of the floor. params {length (10), height (10), depth (8), coils (2)}. Sub-parts: <id>_coil1, <id>_coil2 … (top first).',
  conveyor: 'plant-scale belt conveyor in a covered gallery between two points, given as params from and to (pos is ignored; without from/to the detailed "conveyor" machine is drawn instead). params {from: [x,y,z], to: [x,y,z], width (1.8), supports: spacing of support legs m (12), carry: fluid kind of the solids carried ("burden"), color: hex colour of the solids}.'
};
P2G.TYPES.push(...Object.keys(P2G.TEMPLATES));
// a conveyor with params.from / params.to is the plant-scale gallery template; without them it is the detailed belt conveyor (B.conveyor)
P2G.isTemplate = (p) => !!(p && P2G.TEMPLATES[p.type] && (p.type !== 'conveyor' || (p.params && Array.isArray(p.params.from) && Array.isArray(p.params.to))));
P2G.expand = function (data) {
  const parts = (data && data.parts) || [];
  if (!parts.some(P2G.isTemplate)) return data;
  const num = (x, d) => (Number.isFinite(+x) && x !== '' && x !== null ? +x : d);
  const out = [], routes = [];
  parts.forEach((p) => {
    if (!P2G.isTemplate(p)) { out.push(p); return; }
    const q = p.params || {}, id = p.id, P0 = (p.pos || [0, 0, 0]).map((v) => num(v, 0)), a = (num(p.rot && p.rot[1], 0) * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
    const W = (v) => [P0[0] + v[0] * ca + v[2] * sa, P0[1] + v[1], P0[2] - v[0] * sa + v[2] * ca];   // local -> world (turn about +y, then move)
    const D = (v) => [v[0] * ca + v[2] * sa, v[1], -v[0] * sa + v[2] * ca];                          // directions
    const deg = num(p.rot && p.rot[1], 0), ax = (axis) => (axis === 'y' || Math.round(deg / 90) % 2 === 0 ? axis : axis === 'x' ? 'z' : 'x');
    const ex = p.explode || [0, 0, 0], lab = p.label || p.type.replace('_', ' ');
    const sub = (sid, type, label, size, pos, params, extra) => {
      const o = Object.assign({ id: sid === '' ? id : id + '_' + sid, type, label, ref: sid === '' ? p.ref || '' : '', size: size || [], pos: W(pos || [0, 0, 0]), connections: [], params: params || {} }, extra || {});
      if (sid !== '') o.params.parent = id; else { o.explode = ex.slice(); if (p.confidence) o.confidence = p.confidence; if (p.detail) o.detail = p.detail; if (p.layer) o.layer = p.layer; if (q.parent) o.params.parent = q.parent; }
      if (p.layer && sid !== '') o.layer = p.layer;
      if (deg && (type === 'box' || type === 'casing' || type === 'finned_coil')) o.rot = [0, deg, 0];
      if (o.params.points) o.params.points = o.params.points.map(W);
      if (o.params.step) o.params.step = D(o.params.step);
      if (o.params.axis && type !== 'revolve') o.params.axis = ax(o.params.axis);
      if (o.params.of && o.params.of.params && o.params.of.params.axis) o.params.of.params.axis = ax(o.params.of.params.axis);
      out.push(o); return o;
    };
    const route = (name, kind, pts, extra) => routes.push(Object.assign({ name: lab + ': ' + name, kind, points: pts.map(W), bands: 3 }, extra || {}));
    const T = p.type;
    if (T === 'shaft_furnace') {
      const RI = num(q.diameter, 5.5) / 2, RO = RI + 0.4, H = num(q.height, 17), C = num(q.cone, 12), cut = num(q.cutaway, 100), y1 = 2.2 + C, y2 = y1 + H, yb = y1 + H * num(q.bustle, 0.27), ri = RI - 0.24;
      sub('', 'revolve', lab, [], [0, 0, 0], { axis: 'y', cutaway: cut, segments: 64, stations: [[0, 0.85, 0.55], [2.0, 0.85, 0.55], [2.2, 1.2, 0.85], [y1, RO, RI], [y2, RO, RI], [y2 + 2.5, 1.4, 1.1], [y2 + 3.5, 1.4, 1.1]] }, { finish: p.finish || 'carbon_steel' });
      sub('lining', 'revolve', 'Refractory lining', [], [0, y1, 0], { axis: 'y', cutaway: cut, segments: 64, stations: [[0, RI + 0.02, RI - 0.22], [H, RI + 0.02, RI - 0.22]] }, { finish: 'refractory' });
      const yr = y1 + H * 0.76;
      sub('pellets', 'revolve', 'Iron oxide pellets (charged at the top)', [], [0, 0, 0], { axis: 'y', cutaway: cut + 6, closed: true, segments: 48, profile: [[0, yr], [ri, yr], [ri, y2 - 0.4], [ri * 0.65, y2 + 0.4], [0, y2 + 0.7]] }, { finish: 'iron_oxide', explode: [0, 3, 0] });
      sub('reducing', 'revolve', 'Pellets being reduced (H2 and CO take the oxygen out)', [], [0, 0, 0], { axis: 'y', cutaway: cut + 6, closed: true, segments: 48, profile: [[0, yb], [ri, yb], [ri, yr], [0, yr]] }, { color: '#5b5049', explode: [0, 1.5, 0] });
      sub('dri', 'revolve', 'Direct reduced iron (DRI) moving down', [], [0, 0, 0], { axis: 'y', cutaway: cut + 6, closed: true, segments: 48, profile: [[0, 1.0], [0.5, 1.0], [0.5, 2.0], [0.8, 2.2], [RI - 0.05, y1], [ri, y1], [ri, yb], [0, yb]] }, { finish: 'dri' });
      [['pre', 'Pre-heat zone: cold pellets meet the hot gas', y2 - 2, '#c9653a'], ['red', 'Reduction zone: H2 and CO take the oxygen out', (yb + y2) / 2, '#d23a2c'], ['tr', 'Transition zone (below the bustle)', yb - 2.5, '#a08a6a'],
        ['cool', q.product === 'hot' ? 'Hot discharge cone (hot DRI)' : 'Cooling zone: cooling gas cools the DRI', 2.2 + C * 0.45, q.product === 'hot' ? '#ff8a3a' : '#3fb6e6']].forEach(([zid, zl, y, col]) => {
        const rr = y >= y1 ? RO + 0.06 : 0.85 + 0.4 + (RO - 1.2) * ((y - 2.2) / C) + 0.06;
        sub('zone_' + zid, 'revolve', zl, [], [0, y, 0], { axis: 'y', cutaway: cut, segments: 64, stations: [[0, rr + 0.12, rr - 0.02], [0.5, rr + 0.12, rr - 0.02]] }, { color: col });
      });
      sub('bustle', 'revolve', 'Bustle pipe (reducing gas enters here)', [], [0, yb - 0.7, 0], { axis: 'y', cutaway: cut, segments: 64, stations: [[0, RO + 1.45, RO], [1.4, RO + 1.45, RO]] }, { finish: 'refractory', explode: [3, 0, 0] });
      sub('feeder', 'box', 'Burden feeder (DRI discharge)', [1.8, 1.3, 1.8], [0, -1.0, 0], { plain: true }, { finish: 'painted_grey', explode: [0, -1.5, 0] });
      sub('offtake', 'pipe', 'Top gas offtake', [1.6], [0, 0, 0], { points: [[-0.9, y2 + 2.2, 0], [-RO - 2.5, y2 + 2.2, 0]], material: 'steel' }, { finish: 'carbon_steel', explode: [-2, 2, 0] });
      if (q.top !== false) {
        sub('feedpipe', 'revolve', 'Feed pipe with gas seal', [], [0, y2 + 3.5, 0], { axis: 'y', stations: [[0, 0.55, 0.4], [3, 0.55, 0.4]] }, { finish: 'carbon_steel', explode: [0, 4, 0] });
        sub('hopper', 'revolve', 'Proportioning hopper (pellets in)', [], [0, y2 + 6.5, 0], { axis: 'y', stations: [[0, 0.6, 0.45], [1.2, 2.2, 2.0], [3.6, 2.2, 2.0]] }, { finish: 'painted_grey', explode: [0, 5, 0] });
      }
      [-0.9, 0.9].forEach((xo, k) => route('pellets moving down ' + (k + 1), 'burden', [[xo * 0.3, y2 + 9.5, 0], [xo * 0.3, y2 + 3.8, 0.2], [xo, y2 + 0.2, 1.9], [xo, yb, 2.2], [xo * 0.8, y1, 2.0], [xo * 0.3, 3, 0.5], [0, 1, 0], [0, -0.8, 0]], { color: '#9a4322', colorOut: '#3e4146', radius: 0.14, spacing: 1.1 }));
      [[2.3, 3.2], [0, 3.0], [-2.3, 3.2]].forEach(([x0, z0], k) => { const f = RI / 2.75; route('gas rising through the pellets ' + (k + 1), 'reducing_gas', [[x0 * f, yb, z0 * f], [x0 * 0.75 * f, yb + 0.8, z0 * 0.85 * f], [x0 * 0.55 * f, (yb + y2) / 2, z0 * 0.7 * f], [x0 * 0.35 * f, y2, z0 * 0.55 * f], [-0.6, y2 + 2.2, 0.3], [-RO - 2.4, y2 + 2.2, 0]], { color: '#e2332b', colorOut: '#c27b2e', radius: 0.15, spacing: 1.4 }); });
      if (q.product !== 'hot') route('cooling gas in the cone', 'cooling_gas', [[-0.8, 2.6, -0.5], [-0.5, 2.2 + C * 0.3, 1.0], [-1.0, 2.2 + C * 0.7, 1.4], [-RO, 2.2 + C * 0.75, 0]], { color: '#4fd1ff', colorOut: '#ffa860', radius: 0.18, spacing: 1.2 });
    } else if (T === 'reformer') {
      const L = num(q.length, 24), Wd = num(q.width, 6), Hh = num(q.height, 9), R = Math.max(1, Math.round(num(q.rows, 3))), N = Math.max(2, Math.round(num(q.tubes, 16))), BR = Math.max(1, Math.round(num(q.burnerRows, Math.max(1, R - 1)))), BN = Math.max(1, Math.round(num(q.burners, Math.ceil(N / 2))));
      sub('', 'casing', lab, [L, Hh, Wd], [0, Hh / 2, 0], { wall: 0.25 }, { finish: p.finish });
      const dz = R > 1 ? (Wd - 2) / (R - 1) : 0, stepx = (L - 2) / (N - 1);
      for (let r = 0; r < R; r++) sub('tubes' + (r + 1), 'array', r ? 'Catalyst tubes (row ' + (r + 1) + ')' : 'Catalyst tubes (nickel catalyst inside)', [], [-L / 2 + 1, 0.2, R > 1 ? -Wd / 2 + 1 + r * dz : 0], { of: { type: 'pipe', size: [Math.min(0.3, stepx * 0.3)], params: { points: [[0, 0, 0], [0, Hh, 0]], material: 'steel', flanges: false } }, count: N, step: [stepx, 0, 0] }, { finish: 'stainless' });
      const dzb = R > 1 ? dz : 1.2, bstep = (L - 3) / Math.max(1, BN - 1);
      for (let r = 0; r < BR; r++) sub('burners' + (r + 1), 'array', r ? 'Floor burners (row ' + (r + 1) + ')' : 'Floor burners (fuel gas + preheated air)', [], [-L / 2 + 1.5, 0.15, (R > 1 ? -Wd / 2 + 1 + dz / 2 + r * dzb : (r - (BR - 1) / 2) * dzb)], { of: { type: 'flame', size: [Math.min(2.6, Hh * 0.3), 0.55], params: { dir: '+y', fuel: 'gas', sparks: 0 } }, count: BN, step: [BN > 1 ? bstep : 0, 0, 0] });
      sub('feed', 'pipe', 'Feed gas header (into the tubes)', [0.9], [0, 0, 0], { points: [[-L / 2 + 0.6, -0.4, 0], [L / 2 + 2, -0.4, 0]], material: 'steel', open: 'end' }, { finish: 'insulation', explode: [0, -1, 0] });
      sub('out', 'pipe', 'Reformed gas header (hot reducing gas out)', [1.1], [0, 0, 0], { points: [[L / 2 - 0.4, Hh + 0.7, 0], [-L / 2 - 0.5, Hh + 0.7, 0]], material: 'steel' }, { finish: 'insulation', explode: [0, 1, 0] });
      sub('flue', 'box', 'Flue gas outlet', [3.2, 2.2, Math.min(4, Wd * 0.7)], [L / 2 - 1.6, Hh + 1.1, 0], { plain: true }, { finish: 'refractory', explode: [1, 1, 0] });
      [0.15, 0.5, 0.85].forEach((f, k) => { const x = -L / 2 + 1 + stepx * Math.round((N - 1) * f); route('reforming in a catalyst tube ' + (k + 1), 'process_gas', [[x, 0.2, R > 1 ? Wd / 2 - 1 : 0], [x, Hh - 0.2, R > 1 ? Wd / 2 - 1 : 0], [x, Hh + 0.7, 0]], { color: '#3d7be0', colorOut: '#e2332b', radius: 0.16, spacing: 0.9 }); });
      route('flue gas', 'exhaust', [[-L / 2 + 2, Hh * 0.4, Wd / 4], [0, Hh * 0.8, Wd / 4], [L / 2 - 1.6, Hh * 0.95, 0], [L / 2 - 1.6, Hh + 2.2, 0]], { color: '#ff4d00', radius: 0.4, spacing: 1.6 });
    } else if (T === 'vessel') {
      const R = num(q.diameter, 3) / 2, H = num(q.height, 12), cut = num(q.cutaway, 0), head = q.head || 'dome', bot = q.bottom || 'flat', y0 = q.legs ? 1.2 : 0, hb = bot === 'cone' ? R * 1.2 : 0;
      const st = [[0, bot === 'cone' ? 0.3 : R, bot === 'cone' ? 0.2 : R - 0.08], [hb, R, R - 0.08], [H - (head === 'flat' ? 0 : R * 0.6), R, R - 0.08]];
      if (head === 'cone') st.push([H - 0.3, R * 0.35, R * 0.35 - 0.08], [H, R * 0.35, R * 0.35 - 0.08]); else if (head === 'dome') st.push([H - R * 0.3, R * 0.8, R * 0.8 - 0.08], [H - 0.1, R * 0.35, R * 0.35 - 0.08], [H, R * 0.35, R * 0.35 - 0.08]);
      sub('', 'revolve', lab, [], [0, y0, 0], { axis: 'y', cutaway: cut, segments: 48, stations: st }, { finish: p.finish || 'stainless' });
      if (q.packing) sub('packing', 'revolve', 'Packed bed / trays (water washes the gas)', [], [0, y0 + H * 0.35, 0], { axis: 'y', cutaway: cut ? cut + 6 : 0, closed: true, segments: 40, profile: [[0, 0], [R - 0.1, 0], [R - 0.1, H * 0.3], [0, H * 0.3]] }, { color: '#b9a37a', explode: [0, 1, 0] });
      if (q.legs) sub('legs', 'array', 'Legs', [], [0, 0, 0], { of: { type: 'box', size: [0.3, y0 + hb * 0.5, 0.3], params: { plain: true }, pos: [R * 0.75, (y0 + hb * 0.5) / 2, 0] }, count: 4, radius: 0, axis: 'y' }, { finish: 'painted_grey' });
      sub('in', 'pipe', 'Inlet nozzle', [Math.max(0.3, R * 0.45)], [0, 0, 0], { points: [[-R + 0.05, y0 + hb + Math.max(1, H * 0.12), 0], [-R - 1.2, y0 + hb + Math.max(1, H * 0.12), 0]], material: 'steel' }, { finish: p.finish || 'stainless' });
      sub('out', 'pipe', 'Outlet nozzle', [Math.max(0.3, R * 0.45)], [0, 0, 0], { points: [[0, y0 + H - 0.05, 0], [0, y0 + H + 1.2, 0]], material: 'steel' }, { finish: p.finish || 'stainless' });
      if (q.content) route('inside', q.content, [[-R + 0.4, y0 + hb + Math.max(1, H * 0.12), 0], [-R * 0.3, y0 + H * 0.4, R * 0.4], [0, y0 + H * 0.8, R * 0.3], [0, y0 + H + 1.2, 0]], { radius: Math.min(0.35, R * 0.15), spacing: 1.2 });
    } else if (T === 'stack') {
      const H = num(q.height, 45), Rb = num(q.diameter, 2.3) / 2, Rt = num(q.top, 1.6) / 2;
      sub('', 'revolve', lab, [], [0, 0, 0], { axis: 'y', segments: 40, stations: [[0, Rb, Rb - 0.3], [H, Rt, Rt - 0.25]] }, { finish: p.finish || 'galvanized' });
      sub('base', 'box', 'Stack foundation', [Rb * 3, 0.6, Rb * 3], [0, 0.3, 0], { plain: true }, { finish: 'concrete' });
      sub('platform', 'revolve', 'Sampling platform', [], [0, H * 0.6, 0], { axis: 'y', segments: 40, stations: [[0, Rb + 1.0, Rb * 0.9], [0.15, Rb + 1.0, Rb * 0.9]] }, { finish: 'painted_grey' });
      if (q.plume !== false) route('plume', q.plume || 'exhaust', [[0, H - 2, 0], [0, H + 2, 0], [0.8, H + 8, 0.4]], { radius: Rt * 0.5, spacing: 1.4 });
    } else if (T === 'compressor_group') {
      const n = Math.max(1, Math.round(num(q.count, 3))), w = num(q.wheel, 2.6), sp = num(q.spacing, w + 1.0), x0 = -((n - 1) * sp) / 2;
      sub('', 'box', lab, [n * sp + 1, 0.4, w + 3.2], [0, 0.2, 0], { plain: true }, { finish: 'concrete' });
      sub('units', 'array', 'Compressors', [], [x0, w / 2 + 0.4, -0.4], { of: { type: 'blower', size: [w, w * 0.45], params: { axis: 'z' } }, count: n, step: [sp, 0, 0] }, { finish: 'painted_grey' });
      sub('motors', 'array', 'Drive motors', [], [x0, w * 0.35 + 0.4, w * 0.45 + 1.0], { of: { type: 'revolve', params: { axis: 'z', stations: [[0, w * 0.32, 0], [w * 0.7, w * 0.32, 0]] } }, count: n, step: [sp, 0, 0] }, { finish: 'painted_blue' });
      sub('suction', 'pipe', 'Suction header', [Math.max(0.5, w * 0.35)], [0, 0, 0], { points: [[x0 - sp * 0.6, w + 1.0, -w * 0.9], [x0 + (n - 1) * sp + sp * 0.6, w + 1.0, -w * 0.9]], material: 'steel' }, { finish: 'carbon_steel' });
      sub('discharge', 'pipe', 'Discharge header', [Math.max(0.5, w * 0.3)], [0, 0, 0], { points: [[x0 - sp * 0.6, w * 0.4 + 0.4, -w * 1.3], [x0 + (n - 1) * sp + sp * 0.6, w * 0.4 + 0.4, -w * 1.3]], material: 'steel' }, { finish: 'carbon_steel' });
    } else if (T === 'heat_recovery') {
      const L = num(q.length, 10), Hh = num(q.height, 10), Dd = num(q.depth, 8), n = Math.max(1, Math.round(num(q.coils, 2)));
      sub('', 'casing', lab, [L, Hh, Dd], [0, Hh / 2, 0], { wall: 0.2 }, { finish: p.finish });
      for (let k = 0; k < n; k++) sub('coil' + (k + 1), 'finned_coil', k ? 'Coil bank ' + (k + 1) : 'Coil bank 1 (hottest gas)', [L * 0.86, (Hh * 0.8) / n * 0.7, Dd * 0.62], [0, Hh - (Hh * 0.8 * (k + 0.5)) / n - Hh * 0.1, 0], { passes: 6, circuits: 3, tubeOD: 0.16, finOD: 0.3, finPitch: 0.35 });
      route('flue gas through the coils', 'exhaust', [[-L / 2 + 0.5, Hh * 0.95, 1.0], [0, Hh * 0.9, 1.2], [L * 0.2, Hh * 0.5, 1.2], [L / 2 - 0.6, Hh * 0.1, 0.6]], { color: '#ff7a1a', colorOut: '#8a8a8a', radius: 0.4, spacing: 1.3 });
    } else if (T === 'conveyor') {
      const A = (q.from || [0, 0, 0]).map((v) => num(v, 0)), Bp = (q.to || [10, 0, 0]).map((v) => num(v, 0)), wd = num(q.width, 1.8), hh = num(q.height, 1.4);
      const d = [Bp[0] - A[0], Bp[1] - A[1], Bp[2] - A[2]], Lh = Math.hypot(d[0], d[2]), Lf = Math.hypot(Lh, d[1]), yaw = (Math.atan2(-d[2], d[0]) * 180) / Math.PI, pitch = (Math.atan2(d[1], Lh) * 180) / Math.PI;
      const mid = [(A[0] + Bp[0]) / 2, (A[1] + Bp[1]) / 2, (A[2] + Bp[2]) / 2], o = { id, type: 'box', label: lab, ref: p.ref || '', size: [Lf, hh, wd], pos: mid, connections: [], params: { plain: true }, rot: [0, Math.round(yaw * 100) / 100, Math.round(pitch * 100) / 100], finish: p.finish || 'painted_blue', explode: ex.slice() };
      if (p.layer) o.layer = p.layer; if (q.parent) o.params.parent = q.parent; out.push(o);
      const spc = num(q.supports, 12), nS = Math.max(0, Math.floor(Lf / spc) - 0);
      for (let k = 1; k <= nS; k++) { const f = k / (nS + 1), x = A[0] + d[0] * f, y = A[1] + d[1] * f, z = A[2] + d[2] * f; if (y - hh / 2 > 1) out.push({ id: id + '_leg' + k, type: 'box', label: k === 1 ? 'Gallery supports' : '', ref: '', size: [0.5, y - hh / 2, 0.5], pos: [x, (y - hh / 2) / 2, z], connections: [], params: { plain: true, parent: id }, finish: 'painted_grey', layer: p.layer }); }
      if (q.carry !== false) routes.push({ name: lab + ': solids carried', kind: q.carry || 'burden', points: [[A[0], A[1] + hh / 2 + 0.2, A[2]], [Bp[0], Bp[1] + hh / 2 + 0.2, Bp[2]]], color: q.color || undefined, radius: 0.2, spacing: 1.4 });
    }
  });
  const flows = Object.assign({ gas: [] }, data.flows || {});
  flows.water = ((data.flows && data.flows.water) || []).concat(routes);
  return Object.assign({}, data, { parts: out, flows });
};
G.P2G = P2G;
})(typeof globalThis !== 'undefined' ? globalThis : this);
