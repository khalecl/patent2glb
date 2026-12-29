/* Patent2GLB parametric builder. Pure: P2G.build(THREE, data) -> {root, clips, labels}
   Units metres, Y up. Works in the browser and in Node (vm) for validation. */
(function (G) {
'use strict';
const P2G = {};
P2G.TYPES = ['worker', 'prop', 'effect', 'baghouse', 'surface_condenser', 'deaerator', 'feedwater_heater', 'hrsg', 'air_dryer', 'heat_pump', 'solar_thermal', 'bearing', 'gearbox', 'gear_pair', 'cylinder', 'directional_valve', 'spring', 'sprocket', 'packed_column', 'stirred_reactor', 'separator', 'cyclone', 'filter_vessel', 'fin_fan_cooler', 'kettle_reboiler', 'storage_tank', 'pd_pump', 'steam_ejector', 'decanter', 'spray_dryer', 'surge_arrester', 'wiring_device', 'sf6_breaker', 'gis_bay', 'synchronous_generator', 'wind_turbine', 'acb', 'mccb', 'current_transformer', 'voltage_transformer', 'surge_protector', 'genset', 'distribution_board', 'vsd', 'ups', 'battery', 'plc_panel', 'energy_meter', 'post_insulator', 'disconnector', 'busbar', 'earthing_grid', 'cable_tray', 'cable_gland', 'junction_box', 'power_cable', 'cable_drum', 'pv_array', 'pv_inverter', 'light_fitting', 'ahu', 'chiller', 'fcu', 'vav_box', 'air_terminal', 'air_duct', 'duct_fitting', 'damper', 'refrigerant_compressor', 'expansion_valve', 'receiver', 'filter_drier', 'sight_glass', 'fire_tube_boiler', 'expansion_tank', 'air_separator', 'bucket_trap', 'safety_valve', 'cooling_tower', 'tray_column', 'elbow', 'tee', 'reducer', 'cap', 'flange', 'bellows', 'strainer', 'support', 'gauge', 'thermowell', 'orifice', 'flowmeter', 'transmitter', 'level_gauge', 'gear', 'shaft', 'radiator', 'duct', 'casing', 'finned_coil', 'header', 'pipe', 'valve3', 'box', 'fan', 'blower', 'louver', 'sensor', 'tank', 'boiler', 'arrow', 'revolve', 'extrude', 'blade_row', 'array', 'structure', 'flame', 'pump', 'motor', 'turbine', 'glb', 'bolt', 'nut', 'washer', 'conveyor', 'belt', 'valve', 'spark_plug', 'piston', 'switch', 'contactor', 'switchgear', 'heat_exchanger', 'plate_hx', 'screw_compressor', 'transformer', 'capacitor_bank', 'crane', 'steam_trap'];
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
    const D = num(s[0], 0.8), R = D / 2, ax = dirVec(q.axis || 'y'), g = new THREE.Group(), o = new THREE.Group(); alignY(o, ax); g.add(o);
    const dp = D * 0.07;   // half depth of the ring; air moves along +axis
    o.add(revCut([[R, -dp], [R + D * 0.012, -dp], [R + D * 0.012, dp], [R, dp]], 'steel', 'fan ring', 'none', 56), revCut([[R, -dp], [R + D * 0.05, -dp - D * 0.035], [R + D * 0.06, -dp - D * 0.03], [R + D * 0.012, -dp + D * 0.012]], 'steel', 'bell-mouth inlet', 'none', 56));
    const st = []; [0, 1, 2, 3].forEach((i) => { const b = new THREE.BoxGeometry(R - D * 0.07, D * 0.02, D * 0.022); b.translate((R + D * 0.07) / 2, dp + D * 0.02, 0); b.rotateY((i / 4) * TAU + 0.4); st.push(b); }); o.add(MG(st, 'steel', 'motor support arms'));
    o.add(put(cyl(D * 0.085, D * 0.13, 'y', 'dark', 'motor', 28), 0, dp + D * 0.06, 0));
    if (q.guard !== false) { const gs = []; for (let i = 1; i <= 7; i++) { const tt = new THREE.TorusGeometry(R * (0.2 + 0.8 * i / 7), Math.max(0.0015, D * 0.0028), 5, 48); tt.rotateX(Math.PI / 2); tt.translate(0, -dp - D * 0.035, 0); gs.push(tt); } for (let i = 0; i < 4; i++) { const c = new THREE.CylinderGeometry(D * 0.004, D * 0.004, D, 6); c.rotateX(Math.PI / 2); c.rotateY((i / 4) * Math.PI); c.translate(0, -dp - D * 0.037, 0); gs.push(c); } o.add(MG(gs, 'steel', 'wire guard')); }
    const rotor = new THREE.Group(); rotor.name = 'fan rotor (animated)'; o.add(rotor);
    const rh = D * 0.1; rotor.add(revCut([[0, -D * 0.065], [rh * 0.55, -D * 0.058], [rh * 0.9, -D * 0.035], [rh, -D * 0.005], [rh, D * 0.04], [0, D * 0.04]], 'dark', 'hub', 'none', 32));
    const nb = clampN(Math.round(num(q.blades, 6)), 2, 16), pos = [], ns = 8, nc = 8, rt = R * 0.975;
    // aerofoil blades: chord and pitch fall from the hub to the tip, so every radius meets the air at a good angle
    for (let b = 0; b < nb; b++) { const a0 = (b / nb) * TAU, pt = (i, j, sg) => { const f = i / ns, r = rh * 0.9 + (rt - rh * 0.9) * f, ch = Math.min(D * (0.17 - 0.05 * f), TAU * r / nb * 0.92), pi = (48 - 30 * f) * Math.PI / 180, u = j / nc, th = ch * 0.1 * (2.6 * Math.sqrt(u) * (1 - u)) * (1 - 0.4 * f), cb = -ch * 0.06 * Math.sin(Math.PI * u), c = (u - 0.5) * ch, n = cb + sg * th * 0.5, w = c * Math.cos(pi) - n * Math.sin(pi), y = c * Math.sin(pi) + n * Math.cos(pi), a = a0 + w / r; return [r * Math.cos(a), y * 0.8, r * Math.sin(a)]; };
      for (const sg of [1, -1]) for (let i = 0; i < ns; i++) for (let j = 0; j < nc; j++) { const A = pt(i, j, sg), B2 = pt(i + 1, j, sg), C = pt(i + 1, j + 1, sg), E = pt(i, j + 1, sg); (sg > 0 ? [A, B2, C, A, C, E] : [A, C, B2, A, E, C]).forEach((v) => pos.push(...v)); } for (let j = 0; j < nc; j++) { const A = pt(ns, j, 1), B2 = pt(ns, j + 1, 1), C = pt(ns, j + 1, -1), E = pt(ns, j, -1); [A, B2, C, A, C, E].forEach((v) => pos.push(...v)); } }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.computeVertexNormals(); const bl = new THREE.Mesh(ge, matD('dark')); bl.name = 'aerofoil blades'; rotor.add(bl);
    return { g, rotor, axis: ax };
  };
  // centrifugal fan: spiral casing, inlet cone, wheel with backward-curved blades, direct motor. The outlet looks along +x of the part (for shaft z)
  B.blower = (p, s, q) => {
    const D = num(s[0], 0.6), W = num(s[1], D * 0.6), ax = dirVec(q.axis || 'z'), g = new THREE.Group(), o = new THREE.Group(); alignY(o, ax); g.add(o); if (num(q.turn, 0)) o.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(ax, num(q.turn, 0) * Math.PI / 180));   // turn: casing turned about the shaft, 90 = outlet up
    const M = 'steel', tp = Math.max(0.004, D * 0.008), re = D * 0.2, Rw = D * 0.315, w2 = W / 2, sp = [], n = 48, a0 = 14 * Math.PI / 180;
    // spiral: the gap to the wheel grows steadily from the cut-off to the outlet; (u, v) = (x, -z)
    for (let i = 0; i <= n; i++) { const f = i / n, a = a0 - f * (a0 + 1.5 * Math.PI), r = D * (0.355 + 0.145 * f); sp.push([r * Math.cos(a), r * Math.sin(a)]); }
    const xo = D * 0.72, vb = D * 0.08, loop = sp.concat([[xo, D * 0.5], [xo, vb], [D * 0.36, vb]]), V2 = ([u, v]) => new THREE.Vector2(u, v);
    const side = (y, hole, nm) => { const sh = new THREE.Shape(loop.map(V2)); if (hole) { const c = new THREE.Path(); c.absarc(0, 0, hole, 0, TAU, true); sh.holes.push(c); } const e = new THREE.ExtrudeGeometry(sh, { depth: tp, bevelEnabled: false, curveSegments: 40 }); e.rotateX(-Math.PI / 2); e.translate(0, y, 0); return mesh(e, M, nm); };
    const open = q.cutaway === true || q.cutaway === 'front';
    o.add(side(w2 - tp, D * 0.045, 'casing back plate')); if (!open) o.add(side(-w2, re * 1.12, 'casing front plate'));
    const wall = (pts) => { const pos = []; for (let i = 0; i < pts.length - 1; i++) { const A = pts[i], B2 = pts[i + 1]; [[A, -w2], [B2, -w2], [B2, w2], [A, -w2], [B2, w2], [A, w2]].forEach(([c, y]) => pos.push(c[0], y, -c[1])); } const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.computeVertexNormals(); const m = new THREE.Mesh(ge, matD(M)); m.name = 'spiral casing'; return m; };
    o.add(wall(sp.concat([[xo, D * 0.5]]))); o.add(wall([[xo, vb], [D * 0.36, vb], sp[0]]));
    // edge angles round both side plates, stiffeners, outlet flange with bolts
    [-w2, w2].forEach((y) => { const pts = loop.concat([loop[0]]).map(([u, v]) => v3(u, y, -v)); if (!(open && y < 0)) o.add(mesh(sweep(pts, D * 0.011, 6), M, 'flanged seam')); });
    const vm = D * 0.29, fw = D * 0.035, hz = D * 0.42; [[0, 1], [0, -1]].forEach(([, sg]) => { o.add(put(box(tp * 2, W + 2 * fw, fw, M, 'outlet flange'), xo, 0, -vm + sg * (hz / 2 + fw / 2))); o.add(put(box(tp * 2, fw, hz, M, 'outlet flange'), xo, sg * (w2 + fw / 2), -vm)); });
    const bp = []; for (let i = 0; i <= 4; i++) { const f = -0.5 + i / 4; [-1, 1].forEach((sg) => { bp.push(v3(xo + tp, f * (W + fw), -vm + sg * (hz / 2 + fw / 2)), v3(xo + tp, sg * (w2 + fw / 2), -vm + f * (hz + fw))); }); } o.add(boltHeads(bp, v3(1, 0, 0), Math.max(0.004, D * 0.008)));
    if (!open) { o.add(revCut([[re * 1.12, -w2], [re * 1.3, -w2 - D * 0.06], [re * 1.36, -w2 - D * 0.06], [re * 1.18, -w2 + tp]], M, 'inlet mouth', 'none', 40), revCut([[re * 1.36, -w2 - D * 0.06], [re * 1.62, -w2 - D * 0.06], [re * 1.62, -w2 - D * 0.05], [re * 1.36, -w2 - D * 0.05]], M, 'inlet flange', 'none', 40)); const st = []; for (let i = 0; i < 5; i++) { const a = -0.6 - i * 0.75, r1 = re * 1.45, r2 = D * (0.355 + 0.145 * ((a0 - a) / (a0 + 1.5 * Math.PI))) - D * 0.01, b = new THREE.BoxGeometry(r2 - r1, D * 0.02, D * 0.012); b.translate((r1 + r2) / 2, -w2 - D * 0.01, 0); b.rotateY(a); st.push(b); } o.add(MG(st, M, 'stiffeners')); }
    // wheel
    const rotor = new THREE.Group(); rotor.name = 'blower wheel (animated)'; o.add(rotor); const bw = W * 0.36, yb = W * 0.24, yf = yb - bw - W * 0.1;
    rotor.add(put(cyl(Rw, tp * 1.5, 'y', 'dark', 'wheel back plate', 48), 0, yb, 0), revCut([[re, yf], [re * 1.04, yf], [Rw, yb - bw], [Rw, yb - bw + tp], [re, yf + tp * 2]], 'dark', 'wheel cover ring', 'none', 48), put(cyl(D * 0.055, W * 0.3, 'y', 'dark', 'hub', 28), 0, yb - W * 0.08, 0), put(cyl(D * 0.03, w2 + D * 0.12, 'y', 'steel', 'shaft', 20), 0, yb - W * 0.2 + (w2 + D * 0.12) / 2, 0));
    const nb = clampN(Math.round(num(q.blades, 11)), 5, 24), pos = []; for (let b = 0; b < nb; b++) { const m = 7, P = []; for (let j = 0; j <= m; j++) { const f = j / m, r = re * 0.92 + (Rw - re * 0.92) * f, a = (b / nb) * TAU - 0.95 * Math.pow(f, 0.85), yl = yf + (yb - bw - yf) * clampN((r - re) / (Rw - re), 0, 1); P.push([r * Math.cos(a), r * Math.sin(a), yl]); } for (let j = 0; j < m; j++) { const A = P[j], C = P[j + 1]; [[A[0], A[2], A[1]], [C[0], C[2], C[1]], [C[0], yb, C[1]], [A[0], A[2], A[1]], [C[0], yb, C[1]], [A[0], yb, A[1]]].forEach((v) => pos.push(...v)); } }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.computeVertexNormals(); const bl = new THREE.Mesh(ge, matD('blade')); bl.name = 'backward-curved blades'; rotor.add(bl);
    if (q.motor !== false) { const L = D * 0.42, m = motorX(D * 0.145, L, 'motor'); m.rotation.z = Math.PI / 2; o.add(put(m, 0, w2 + D * 0.1 + L / 2, 0)); o.add(put(cyl(D * 0.05, D * 0.08, 'y', 'yellow', 'coupling', 24), 0, w2 + D * 0.05, 0)); }
    // steel frame down to the floor: params.base = height of the shaft above the floor
    const hb = num(q.base, 0); if (hb > D * 0.4 && Math.abs(ax.y) < 0.5) { const F = new THREE.Group(); F.name = 'base frame'; F.rotation.y = Math.atan2(ax.x, ax.z); g.add(F); const z1 = w2 + D * 0.55, tb = D * 0.06, hl = hb - tb; [-1, 1].forEach((sg) => F.add(put(box(D * 0.07, tb, W + D * 0.65, 'struct', 'base beam'), sg * D * 0.27, -hb + tb / 2, (z1 - w2) / 2))); [[-w2 * 0.8], [w2 * 0.8]].forEach(([z]) => [-1, 1].forEach((sg) => F.add(put(box(D * 0.05, hl - D * 0.26, D * 0.05, 'struct', 'casing leg'), sg * D * 0.27, -hb + tb + (hl - D * 0.26) / 2, z)))); if (q.motor !== false) F.add(put(box(D * 0.4, hl - D * 0.15, D * 0.36, 'struct', 'motor pedestal'), 0, -hb + tb + (hl - D * 0.15) / 2, w2 + D * 0.31)); }
    const lo = (x, y, z) => v3(x, y, z).applyQuaternion(o.quaternion), mports = { outlet: { pos: lo(xo, 0, -vm), dir: lo(1, 0, 0) }, inlet: { pos: lo(0, -w2 - D * 0.06, 0), dir: lo(0, -1, 0) } };
    return { g, rotor, axis: ax, turns: -Math.abs(num(q.turns, 2)), mports };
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
      const lg = new THREE.Group(); lg.name = 'flame layer ' + (i + 1); lg.add(m); lg.P2GSIMPLE = true; o.add(lg); return lg;
    });
    o.P2GFX = { k: 'flame', L, D, fuel };
    return { g, flameSets: [{ layers, L, node: o, sparks: Math.round(num(q.sparks, 8)), oil: fuel !== 'gas' && fuel !== 'hydrogen' && fuel !== 'arc' }] };
  };
  // effect: fire, smoke, steam, explosion, sparks, water jet, pour, spray, drip, splash, puddle. Simple solid shapes for .glb and AR; src/fx.js shows the living picture on web pages
  P2G.EFFECTS = { flame: 'Flame', fire: 'Open fire', smoke: 'Smoke', steam: 'Steam leak', explosion: 'Explosion', sparks: 'Sparks', jet: 'Liquid jet', pour: 'Pouring liquid', spray: 'Spray nozzle', drip: 'Dripping leak', splash: 'Splash', puddle: 'Puddle / pool' };
  B.effect = (p, s, q) => {
    const kind = P2G.EFFECTS[q.kind] ? q.kind : 'fire'; if (q.kind && kind !== q.kind) warn(p.id, 'unknown effect "' + q.kind + '", an open fire is shown');
    const DF = { flame: [0.6, 0.2], fire: [1.5, 1.2], smoke: [3, 0.8], steam: [1.6, 0.25], explosion: [3, 3], sparks: [0.8, 0.02], jet: [1.6, 0.03], pour: [1, 0.05], spray: [0.9, 0.6], drip: [1, 0.006], splash: [0.5, 0.7], puddle: [0.012, 1.2] }[kind];
    const L = Math.max(0.005, num(s[0], DF[0])), D = Math.max(0.002, num(s[1], kind === 'explosion' ? L : kind === 'flame' ? L * 0.35 : DF[1])), g = new THREE.Group(), o = new THREE.Group(), anims = [], fx = []; g.add(o);
    const fk = q.fluid && (P2G.FLUIDS[q.fluid] || P2G.FLUIDS[P2G.FLUID_ALIAS[q.fluid]]) ? q.fluid : 'water', F = P2G.fluid(fk), hot = /molten/.test(fk), oily = /oil|slurry/.test(fk), hex = q.color || { water: '#5fb0e6', oil: '#3a1d06', fuel_oil: '#120a04' }[fk] || F.color, LK = hot ? 'molten' : oily ? 'oil' : 'water', lmat = fluidMat(hex, hot ? 1 : oily ? 0.93 : 0.62, hot ? 0.9 : 0.05, 'effect liquid'), dcol = q.color || (fk === 'water' ? '#a9d4ee' : hex);
    const S = (m, k) => { m.P2GSIMPLE = true; m.name = k; o.add(m); return m; };
    // n shapes that repeat one path: at(u) → [x, y, z, size] with u 0–1 and the number of the shape
    const swarm = (n, geo, mt, nm, loops, at) => { const gr = S(new THREE.Group(), nm), nd = []; for (let i = 0; i < n; i++) { const m = new THREE.Mesh(geo, Array.isArray(mt) ? mt[i % mt.length] : mt); m.name = nm; const u = (i + 0.5) / n, a = at(u, i); m.position.set(a[0], a[1], a[2]); m.scale.setScalar(Math.max(1e-4, a[3])); gr.add(m); nd.push(m); } anims.push({ clip: 'run', make: (T) => { const N = Math.min(240, n * 2 * Math.max(4, Math.ceil(24 / n)) * loops), ts = []; for (let k = 0; k <= N; k++) ts.push((k / N) * T); return nd.flatMap((m, i) => { const ps = [], sc = []; ts.forEach((t, k) => { const u = ((k / N) * loops + (i + 0.5) / n) % 1, a = at(u, i); ps.push(a[0], a[1], a[2]); const w = Math.max(1e-4, u < 1e-6 ? 1e-4 : a[3]); sc.push(w, w, w); }); return [new THREE.VectorKeyframeTrack(m.uuid + '.position', ts, ps), new THREE.VectorKeyframeTrack(m.uuid + '.scale', ts, sc)]; }); } }); };
    const ball = new THREE.SphereGeometry(1, 10, 8), rnd = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); }, dv = dirVec(q.dir || (kind === 'jet' ? '+x' : '+y')).clone().normalize();
    const parab = (v, T) => { const pt = []; for (let i = 0; i <= 28; i++) { const t = (i / 28) * T; pt.push(new THREE.Vector3(v.x * t, v.y * t - 4.905 * t * t, v.z * t)); } return pt; };
    const stream = (pts, r0, r1, nm) => { const c = new THREE.CatmullRomCurve3(pts), geo = new THREE.TubeGeometry(c, 36, 1, 12, false), P = geo.attributes.position, U = geo.attributes.uv, q0 = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { const u = U.getX(i), ce = c.getPointAt(Math.min(1, u)), r = r0 + (r1 - r0) * u; q0.fromBufferAttribute(P, i).sub(ce).multiplyScalar(r).add(ce); P.setXYZ(i, q0.x, q0.y, q0.z); } geo.computeVertexNormals(); const m = new THREE.Mesh(geo, lmat); m.name = nm; m.P2GL = hot ? 'molten' : 'stream'; o.add(m); return m; };
    const pool = (r, h, y) => { const n = 72, sh = new THREE.Shape(), rr = (a) => r * (0.86 + 0.09 * Math.sin(3 * a + 0.7) + 0.05 * Math.sin(5 * a + 2) + 0.03 * Math.sin(9 * a)); for (let i = 0; i < n; i++) { const a = (i / n) * TAU, x = Math.cos(a) * rr(a), z = Math.sin(a) * rr(a); if (i) sh.lineTo(x, z); else sh.moveTo(x, z); } sh.closePath(); const b = Math.min(h * 0.9, r * 0.08), geo = new THREE.ExtrudeGeometry(sh, { depth: Math.max(1e-4, h - b), bevelEnabled: true, bevelThickness: b, bevelSize: b * 1.6, bevelSegments: 3, curveSegments: 1 }); geo.rotateX(-Math.PI / 2); geo.translate(0, y || 0, 0); const m = new THREE.Mesh(geo, lmat); m.name = 'pool'; m.P2GL = LK; o.add(m); return m; };
    const burst = (at, r, k) => { const v = Math.sqrt(2 * 9.81 * r * 0.75); fx.push({ k: 'drops', at, n: Math.round(70 * (k || 1)), life: (2 * v) / 9.81, r: r * 0.22, v, vs: 0.35, cone: 0.95, g: 9.81, s0: r * 0.05, s1: r * 0.03, ring: 1, floor: -0.01, color: dcol, glow: hot }); if (hot) fx.push({ k: 'sparks', at, L: r * 1.4, cone: 1.1, n: 70 }); else if (!oily) fx.push({ k: 'mist', at, life: 0.7, r: r * 0.25, v: r * 0.9, cone: 0.9, s0: r * 0.3, s1: r * 0.9, a: 0.22, n: 14 }); const T = (2 * v) / 9.81; swarm(14, ball, lmat, 'splash drops', 5, (u, i) => { const a = i * 2.4, sp = v * (0.75 + 0.4 * rnd(i, 1)), t = u * T, el = 0.95 - 0.5 * rnd(i, 2); return [at[0] + Math.cos(a) * sp * Math.sin(el) * t * 0.8, Math.max(at[1], at[1] + sp * Math.cos(el * 0.6) * t - 4.905 * t * t), at[2] + Math.sin(a) * sp * Math.sin(el) * t * 0.8, r * 0.045 * Math.sin(Math.PI * Math.min(1, u * 1.02))]; }); };
    const flameSets = [];
    if (kind === 'flame' || kind === 'fire') {
      const fuel = String(q.fuel || (kind === 'fire' ? 'oil' : 'gas')).toLowerCase();
      if (kind === 'flame') { alignY(o, dv); const f = B.flame(p, [L, D], { fuel, sparks: q.sparks }); o.add(f.g); flameSets.push(...f.flameSets); }
      else { [[0, 0, 1], [0.24, 0.1, 0.68], [-0.2, 0.2, 0.74], [0.04, -0.26, 0.62]].forEach(([x, z, k]) => { const f = B.flame(p, [L * k, D * 0.55 * k], { fuel, sparks: 0 }); f.g.position.set(x * D, 0, z * D); f.g.traverse((e) => { delete e.P2GFX; }); f.g.P2GSIMPLE = true; f.g.name = 'fire'; o.add(f.g); flameSets.push(...f.flameSets); }); fx.push({ k: 'fire', L, D, fuel, smoke: q.smoke }); }
    } else if (kind === 'smoke' || kind === 'steam') {
      alignY(o, dv); const st = kind === 'steam', mt = fluidMat(q.color || (st ? '#ffffff' : '#6f6f6f'), st ? 0.32 : 0.42, st ? 0.15 : 0, kind); swarm(11, ball, mt, kind, 2, (u, i) => [Math.sin(i * 2.1) * D * 0.35 * (0.3 + u), u * L, Math.cos(i * 2.7) * D * 0.35 * (0.3 + u), (D * 0.35 + L * 0.13 * u) * Math.min(1, u * 6) * Math.min(1, (1 - u) * 3)]); fx.push({ k: kind, L, D, color: q.color });
    } else if (kind === 'explosion') {
      const ev = Math.max(2.5, num(q.every, 5)), mk = (h, op, gl) => fluidMat(h, op, gl, 'explosion'); const lay = [[mk('#fff2b0', 0.95, 1.4), 0.24, 0.35], [mk('#ff9a1a', 0.75, 1), 0.36, 0.55], [mk('#4a4542', 0.5, 0), 0.5, 1]].map(([m, r, end], j) => { const geo = new THREE.IcosahedronGeometry(1, 4), P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + 0.10 * Math.sin(5 * x + j) * Math.sin(6 * y + 1) + 0.09 * Math.sin(8 * z + 2 * j) * Math.cos(7 * x); P.setXYZ(i, x * k, y * k, z * k); } geo.computeVertexNormals(); const e = S(new THREE.Mesh(geo, m), 'explosion'); e.position.y = D * 0.42; e.scale.setScalar(r * D * 0.9); return [e, r, end]; });
      anims.push({ clip: 'run', make: (T) => { const lp = Math.max(1, Math.round(T / ev)), N = 40 * lp, ts = []; for (let k = 0; k <= N; k++) ts.push((k / N) * T); return lay.map(([e, r, end]) => new THREE.VectorKeyframeTrack(e.uuid + '.scale', ts, ts.flatMap((t, k) => { const u = (k % 40) / 40, w = Math.min(1, u / 0.12), f = u > end * 0.7 ? Math.max(0, 1 - (u - end * 0.7) / (end * 0.3 + 0.01)) : 1, v = Math.max(1e-4, r * D * (0.25 + 0.75 * w) * (u < 0.005 ? 0 : 1) * f); return [v, v, v]; }))); } }); fx.push({ k: 'explosion', D, every: ev });
    } else if (kind === 'sparks') {
      alignY(o, dv); const cone = (num(q.angle, 50) / 2) * Math.PI / 180, v = L * 2.6; swarm(26, ball, [fluidMat('#ffe28a', 1, 1.6, 'spark'), fluidMat('#ff9a2a', 1, 1.4, 'spark')], 'sparks', 6, (u, i) => { const a = i * 2.4, e = cone * Math.sqrt(rnd(i, 3)), t = u * 0.8, sp = v * (0.6 + 0.6 * rnd(i, 5)); return [Math.cos(a) * Math.sin(e) * sp * t, Math.cos(e) * sp * t - 4.9 * t * t * Math.min(1, L), Math.sin(a) * Math.sin(e) * sp * t, Math.max(0.004, L * 0.01) * (1 - u)]; }); fx.push({ k: 'sparks', L, cone });
    } else if (kind === 'jet' || kind === 'pour') {
      let v, T; const drop = Math.max(0.05, num(q.drop, kind === 'pour' ? L : 0.8));
      if (kind === 'pour') { v = dirVec(q.dir || '+x').clone().normalize().multiplyScalar(num(q.speed, 0.35)); v.y = Math.min(0, v.y); T = Math.sqrt((2 * drop) / 9.81); }
      else { const sp = num(q.speed, 0) || L / Math.max(0.05, Math.hypot(dv.x, dv.z) * Math.sqrt((2 * drop) / 9.81) || 1); v = dv.clone().multiplyScalar(sp); T = (v.y + Math.sqrt(v.y * v.y + 2 * 9.81 * drop)) / 9.81; }
      const pts = parab(v, T), end = pts[pts.length - 1]; stream(pts, D / 2, kind === 'pour' ? D * 0.36 : D * 0.75, hot ? 'molten stream' : 'stream'); if (q.splash !== false) { burst([end.x, end.y, end.z], Math.max(0.05, D * (hot ? 3 : 4.5)), 1); const pd = num(q.pool, D * 14); if (pd > 0) pool(pd / 2, Math.max(0.004, D * 0.12), 0).position.copy(end); }
      if (kind === 'jet' && !hot) fx.push({ k: 'drops', dir: [dv.x, dv.y, dv.z], n: 60, life: T, r: D * 0.6, v: v.length(), vs: 0.05, cone: 0.035, g: 9.81, s0: D * 0.18, s1: D * 0.4, color: dcol });
    } else if (kind === 'spray') {
      alignY(o, dv); const cone = Math.atan2(D / 2, L), v = L / 0.42; swarm(24, ball, lmat, 'spray drops', 6, (u, i) => { const a = i * 2.4, e = cone * Math.sqrt(rnd(i, 3)); return [Math.cos(a) * Math.tan(e) * u * L, u * L, Math.sin(a) * Math.tan(e) * u * L, L * 0.012 * Math.min(1, (1 - u) * 5)]; }); fx.push({ k: 'drops', n: 190, life: 0.42, r: 0.004, v, vs: 0.12, cone, g: 3, s0: L * 0.008, s1: L * 0.013, color: dcol, a: 0.8 }, { k: 'mist', life: 0.6, r: 0.01, v: v * 0.72, cone: cone * 0.9, s0: D * 0.12, s1: D * 0.6, a: 0.2, n: 24 });
    } else if (kind === 'drip') {
      const T = Math.sqrt((2 * L) / 9.81), r = Math.max(0.003, D), geo = new THREE.SphereGeometry(1, 12, 10); { const P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i); if (y > 0) { const k = 1 - 0.75 * y; P.setXYZ(i, P.getX(i) * k, y * 1.7, P.getZ(i) * k); } } geo.computeVertexNormals(); }
      swarm(2, geo, lmat, 'drop', Math.max(1, Math.round(num(q.rate, 1) * 5)), (u) => { const h = 0.45; return u < h ? [0, -r * 0.4, 0, r * (0.25 + 0.75 * (u / h))] : [0, -Math.min(L, L * ((u - h) / (0.98 - h)) ** 2), 0, u > 0.98 ? 1e-4 : r]; }); o.children.forEach((c) => { c.P2GSIMPLE = false; c.traverse((m) => { if (m.isMesh) m.P2GL = LK; }); }); pool(Math.max(0.05, r * 26), Math.max(0.003, r * 0.4), 0).position.y = -L;
    } else if (kind === 'splash') { burst([0, 0, 0], L * 1.1, 1.7); pool(D / 2, 0.008, 0); }
    else pool(D / 2, Math.max(0.002, L), 0);
    if (fx.length) o.P2GFX = fx; o.name = P2G.EFFECTS[kind].toLowerCase();
    return { g, flameSets, anims };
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
  function fluidRev(prof, hex, op, name, cut) { const g0 = revCut(prof, 'water', name, cut, 40, 'water'); g0.traverse((o) => { if (!o.isMesh) return; const m = fluidMat(hex, op, 0.15, name); if (!/cut face/.test(o.name)) { o.material = m; return; } const k2 = 'fluidcut|' + hex + '|' + op; if (!mats[k2]) { mats[k2] = m.clone(); mats[k2].side = THREE.DoubleSide; } o.material = mats[k2]; }); return g0; }   // the two cut faces look opposite ways: double-sided, or one half of the liquid is missing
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

  // >>> HVAC set
  // ================= HVAC set (15 Dec 2026): air side · refrigeration · chillers · hot/chilled-water accessories =================
  // Proportions from common catalogue / standard practice (ASHRAE handbook layouts, EN 1886 casing sections, SMACNA duct fittings); not one maker's drawing.
  const HV = { ahuSkin: [0xdde3e8, 0.25, 0.5], alProfile: [0xa9b1b9, 0.7, 0.4], galv: [0xbcc4cb, 0.55, 0.42], media: [0xf2f0e6, 0, 0.95], bagMedia: [0xe8d58e, 0, 0.9], finAl: [0xc6d3dd, 0.55, 0.4], chw: [0x2b7bd1, 0.3, 0.45], hhw: [0xd0492f, 0.3, 0.45], armaflex: [0x2a2d31, 0, 0.9], whitePaint: [0xf1f3f4, 0.05, 0.5], fabric: [0x4a4f56, 0, 0.95], brassM: [0xc9a54a, 0.8, 0.35], liquidLine: [0xc5743b, 0.85, 0.35], compBlack: [0x2d3238, 0.3, 0.5], lcd: [0x1f4f7a, 0, 0.4], foil: [0xd9dde1, 0.75, 0.35], brick: [0xb9886a, 0, 0.95], bladderM: [0x3a3f46, 0, 0.8] };
  // colours are plain sRGB; every page sets THREE.ColorManagement.legacyMode = false, so they show as written
  const LINC = (c) => c;
  Object.keys(HV).forEach((m) => { MDEF[m] = HV[m]; });
  const AIRC = { hot: '#ff8a3d', ret: '#ffc98a', mix: '#ffae66', pre: '#ffd9a8', cold: '#3fa9ff', sup: '#6cc1ff', warm: '#ff9f5a', exh: '#c98f6a' };
  const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
  // building kit: everything is drawn at a nominal size in S and scaled by k; labels and ports are given in nominal metres too
  const kit = (k, name) => {
    const g = new THREE.Group(), S = new THREE.Group(), sub = [], anims = [], solid = [], mports = {}; S.name = name; S.scale.setScalar(k); g.add(S);
    const K = { g, S, sub, anims, solid, mports,
      add: (o, x, y, z) => { if (x !== undefined) put(o, x, y, z); S.add(o); return o; },
      L: (x, y, z, t) => lab(sub, v3(x, y, z).multiplyScalar(k), t, null),
      port: (n, x, y, z, dx, dy, dz) => { mports[n] = { pos: v3(x, y, z).multiplyScalar(k), dir: v3(dx, dy, dz).normalize() }; },
      dots: (pts, cA, cB, n, r, sp, nm, sh) => { const d = new THREE.Group(); d.name = nm + ' flow'; S.add(d); anims.push(flowDots(d, pts, LINC(cA), LINC(cB), n || 1, r, sp, nm, sh || 2)); return d; },
      turn: (node, axis, turns) => { solid.push(node); anims.push({ clip: 'run', make: (T) => [turnTrack(node, axis, turns, T)] }); },
      out: (x) => Object.assign({ g, subLabels: sub, anims, solid, mports }, x || {}) };
    return K;
  };
  Object.assign(CUTS, { back_left: [Math.PI, Math.PI / 2], back_right: [Math.PI / 2, Math.PI / 2] });   // quarter pieces behind the cut plane (x < 0 / x > 0)
  // semi-open centrifugal wheel about x, eye towards −x, back disc at x = 0: curved hub + twisted blades
  const openWheel = (R, re, rh, b, n, k, kb) => {
    const g = new THREE.Group(); g.name = 'centrifugal impeller'; const m = 14, bt = b * 0.32, pt = (t, s) => { const a = (t * Math.PI) / 2, hx = -b + b * Math.sin(a) * 0.96, hr = rh + (R - rh) * (1 - Math.cos(a)), sx = -b + (b - bt) * Math.sin(a), sr = re + (R - re) * (1 - Math.cos(a)); return [hx + (sx - hx) * s, hr + (sr - hr) * s]; };
    const prof = []; for (let i = 0; i <= m; i++) { const [x, r] = pt(i / m, 0); prof.push([r, x]); } g.add(revX(prof.concat([[R, b * 0.08], [rh, b * 0.08]]), k, 'impeller disc + hub', 'none')); g.add(cylX(rh, b * 0.2, -b * 1.05, 'ss', 'impeller nut', 20));
    const pos = []; for (let i = 0; i < n; i++) { const a0 = (i / n) * TAU, short = i % 2 ? 0.35 : 0; for (let j = 0; j < m; j++) { const q = [j, j + 1].map((e) => { const t = short + (1 - short) * (e / m), th = a0 - 1.0 * Math.pow(t, 1.1) - 0.5 * (1 - t); return [0, 1].map((s) => { const [x, r] = pt(t, s); return [x, r * Math.sin(th), r * Math.cos(th)]; }); }); [q[0][0], q[1][0], q[1][1], q[0][0], q[1][1], q[0][1]].forEach((v) => pos.push(...v)); } }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.computeVertexNormals(); const bl = new THREE.Mesh(ge, matD(kb || k)); bl.name = 'twisted blades'; g.add(bl); return g;
  };
  // sampled position track from a function u → v3 offset
  const orbitAnim = (node, fn, n) => ({ clip: 'run', make: (T) => { const ts = [], pv = [], p0 = node.position.clone(); for (let i = 0; i <= n; i++) { const u = i / n, d = fn(u); ts.push(u * T); pv.push(p0.x + d.x, p0.y + d.y, p0.z + d.z); } return [new THREE.VectorKeyframeTrack(node.uuid + '.position', ts, pv)]; } });
  const tubeAlong = (pts, r, k, name, bend, seg) => mesh(sweep(roundPath(pts, bend === undefined ? r * 3 : bend), r, seg || 14), k, name);
  // revX whose quarter cut opens the TOP-front quarter (easier to look into); z offset allowed
  const revXT = (prof, k, name, cut, x, y, z, secK) => { const w = new THREE.Group(); w.name = name; w.position.set(x || 0, y || 0, z || 0); const r0 = revX(prof, k, name, cut, 0, 0, secK); w.add(r0); if (cut === 'quarter') w.rotation.x = -Math.PI / 2; return w; };
  // liquid lying in a horizontal shell along x, up to height h above the axis; half = keep only z < 0 (flush with the cut face)
  const levelFill = (R, h, len, hex, op, name, half) => {
    const a = Math.asin(clampN(h / R, -0.98, 0.98)), sh = new THREE.Shape(), n = 28;   // shape x = z, shape y = y
    for (let i = 0; i <= n; i++) { const t = Math.PI - a + ((Math.PI + 2 * a) * i) / n, zz = R * Math.cos(t), yy = R * Math.sin(t); const z1 = half ? Math.min(zz, -0.001) : zz; if (i) sh.lineTo(z1, yy); else sh.moveTo(z1, yy); }
    sh.closePath(); const geo = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false }); geo.translate(0, 0, -len / 2); geo.rotateY(Math.PI / 2); geo.scale(1, 1, 1);
    // after rotateY(+90°): shape x → −z; flip so shape x = +z
    geo.scale(1, 1, -1); const ix = geo.index; if (ix) { const ar = ix.array; for (let i = 0; i < ar.length; i += 3) { const t = ar[i]; ar[i] = ar[i + 1]; ar[i + 1] = t; } } else { const P = geo.attributes.position; for (let i = 0; i < P.count; i += 3) { const x = [P.getX(i), P.getY(i), P.getZ(i)]; P.setXYZ(i, P.getX(i + 1), P.getY(i + 1), P.getZ(i + 1)); P.setXYZ(i + 1, x[0], x[1], x[2]); } }
    geo.computeVertexNormals(); const m = new THREE.Mesh(geo, fluidMat(LINC(hex), op, 0.15, name)); m.name = name; return m;
  };
  // bundle of straight tubes along x, inside radius R (optionally only where keep(y, z))
  const tubeBundle = (R, len, r, pitch, k, name, keep) => { const gs = []; let row = 0; for (let y = -R + r * 1.6; y <= R - r * 1.6; y += pitch * 0.866, row++) for (let z = -R + (row % 2 ? pitch / 2 : 0); z <= R; z += pitch) { if (Math.hypot(y, z) > R - r * 1.5 || (keep && !keep(y, z))) continue; const c = new THREE.CylinderGeometry(r, r, len, 8, 1); c.rotateZ(Math.PI / 2); c.translate(0, y, z); gs.push(c); } return gs.length ? mesh(merge(gs), k, name) : new THREE.Group(); };
  // rectangular wall panel normal to x with a rectangular hole (hy, hz = hole centre; hh × hw)
  const framePanel = (w, h, t, hy, hz, hh, hw, k, name) => { const g = new THREE.Group(); g.name = name; const y0 = hy - hh / 2, y1 = hy + hh / 2, z0 = hz - hw / 2, z1 = hz + hw / 2;
    [[h / 2 - y1, (h / 2 + y1) / 2, w, 0], [y0 + h / 2, (y0 - h / 2) / 2, w, 0]].forEach(([a, c, b, z]) => { if (a > 1e-4) g.add(put(box(t, a, b, k, name), 0, c, z)); });
    [[w / 2 - z1, (w / 2 + z1) / 2], [z0 + w / 2, (z0 - w / 2) / 2]].forEach(([a, c]) => { if (a > 1e-4) g.add(put(box(t, hh, a, k, name), 0, hy, c)); }); return g; };
  // panel normal to x with a round hole
  const holePanel = (w, h, r, t, k, name) => { const sh = new THREE.Shape(); sh.moveTo(-w / 2, -h / 2); sh.lineTo(w / 2, -h / 2); sh.lineTo(w / 2, h / 2); sh.lineTo(-w / 2, h / 2); sh.closePath(); const hp = new THREE.Path(); hp.absarc(0, 0, r, 0, TAU, true); sh.holes.push(hp); const geo = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false, curveSegments: 36 }); geo.translate(0, 0, -t / 2); geo.rotateY(Math.PI / 2); return mesh(geo, k, name); };
  // multi-blade damper in the y–z plane (flow along x); returns the blade nodes; opposed = neighbours turn against each other
  const bladeSet = (g, w, h, n, a0, opposed, k, name) => { const out = [], ch = h / n; for (let i = 0; i < n; i++) { const b = new THREE.Group(); b.name = name + ' ' + (i + 1) + ' (turns)'; b.position.y = -h / 2 + ch * (i + 0.5); const sg = opposed && i % 2 ? -1 : 1; b.userData.sg = sg; b.rotation.z = sg * a0;
      b.add(box(0.004, ch * 0.98, w, k, name)); b.add(put(box(0.012, ch * 0.16, w, k, 'blade rib'), 0, 0, 0)); b.add(cyl(0.006, w + 0.04, 'z', 'dark', 'blade spindle', 8)); g.add(b); out.push(b); } return out; };
  // plate-fin coil block: air along x, tubes along z; returns a group centred at the origin. rows deep, height h, width w
  const finCoil = (w, h, rows, hdrK, o) => {
    o = o || {}; const g = new THREE.Group(); g.name = o.name || 'finned coil'; const px = o.px || 0.04, py = o.py || 0.06, dx = rows * px, fw = w - 2 * (o.end || 0.06), pit = Math.max(o.pitch || 0.018, fw / 90), ny = Math.max(2, Math.round((h - 0.03) / py)), r = px * 0.2;
    const fs = []; for (let z = -fw / 2; z <= fw / 2 + 1e-6; z += pit) { const b = new THREE.BoxGeometry(dx, h - 0.02, 0.0016); b.translate(0, 0, z); fs.push(b); } g.add(mesh(merge(fs), 'finAl', 'aluminium fins'));
    const Y = (j) => -h / 2 + 0.015 + (h - 0.03) * ((j + 0.5) / ny), X = (i) => -dx / 2 + px * (i + 0.5), ts = [], bs = [], zE = fw / 2 + 0.012;
    for (let j = 0; j < ny; j++) for (let i = 0; i < rows; i++) { const c = new THREE.CylinderGeometry(r, r, 2 * zE, 6, 1, true); c.rotateX(Math.PI / 2); c.translate(X(i), Y(j), 0); ts.push(c); }
    for (let j = 0; j < ny; j++) { for (let i = 1; i + 1 < rows; i += 2) { const t = new THREE.TorusGeometry(px / 2, r, 5, 8, Math.PI); t.rotateX(Math.PI / 2); t.translate((X(i) + X(i + 1)) / 2, Y(j), zE); bs.push(t); } for (let i = 0; i + 1 < rows; i += 2) { const t = new THREE.TorusGeometry(px / 2, r, 5, 8, Math.PI); t.rotateX(-Math.PI / 2); t.translate((X(i) + X(i + 1)) / 2, Y(j), -zE); bs.push(t); } }
    g.add(mesh(merge(ts), 'copper', 'copper tubes')); if (bs.length) g.add(mesh(merge(bs), 'copper', 'return bends'));
    [-1, 1].forEach((sg) => g.add(put(box(dx + 0.02, 0.012, w, 'galv', 'coil frame'), 0, sg * (h / 2), 0)));
    const rh = o.rh || 0.022, zh = zE + rh + 0.004, xs = [X(0), X(rows - 1)];
    if (o.headers !== false) xs.forEach((x, i) => { g.add(put(cyl(rh, h * 0.96, 'y', hdrK, i ? 'supply header' : 'return header', 18), x + (rows < 3 ? (i ? 1 : -1) * rh * 0.7 : 0), 0, zh)); });
    return { g, dx, xs: xs.map((x, i) => x + (rows < 3 ? (i ? 1 : -1) * rh * 0.7 : 0)), zh, rh };
  };
  const texCache = {};
  const canvasMat = (key, w, h, draw, rep, hex, rough) => { if (texCache[key]) return texCache[key]; let m; if (typeof document === 'undefined') m = new THREE.MeshStandardMaterial({ color: hex, roughness: rough || 0.8 }); else { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(rep[0], rep[1]); if (THREE.sRGBEncoding && !('colorSpace' in t)) t.encoding = THREE.sRGBEncoding; else if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace; m = new THREE.MeshStandardMaterial({ map: t, roughness: rough || 0.8, side: THREE.DoubleSide }); } m.name = key; return (texCache[key] = m); };
  const wheelMat = () => canvasMat('heat-wheel matrix', 512, 512, (x, w, h) => { x.fillStyle = '#b9c3cb'; x.fillRect(0, 0, w, h); x.lineWidth = 1.5; for (let r = 8; r < 256; r += 7) { x.strokeStyle = r % 2 ? '#6f7c87' : '#8794a0'; x.beginPath(); const n = Math.round(r * 0.9); for (let i = 0; i <= n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2, rr = r + (i % 2 ? 5 : 0); x.lineTo(256 + rr * Math.cos(a), 256 + rr * Math.sin(a)); } x.stroke(); } x.strokeStyle = '#4b5660'; x.lineWidth = 5; for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; x.beginPath(); x.moveTo(256, 256); x.lineTo(256 + 254 * Math.cos(a), 256 + 254 * Math.sin(a)); x.stroke(); } }, null, 0xb9c3cb, 0.6);
  // spring isolator, small electric motor, control box
  const springIso = (h, r) => { const g = new THREE.Group(); g.name = 'spring isolator'; const pts = [], n = 60; for (let i = 0; i <= n; i++) { const a = (i / n) * TAU * 5; pts.push(v3(r * Math.cos(a), h * (i / n), r * Math.sin(a))); } g.add(mesh(sweep(pts, r * 0.16, 5), 'spring', 'isolator spring')); g.add(put(cyl(r * 1.4, h * 0.08, 'y', 'dark', 'rubber base', 14), 0, h * 0.04, 0)); return g; };
  const motorX = (R, L, k) => { const g = new THREE.Group(); g.name = 'electric motor'; g.add(cylX(R, L, 0, k || 'motor', 'motor frame', 24)); const fs = []; for (let i = 0; i < 20; i++) { const b = new THREE.BoxGeometry(L * 0.86, R * 0.16, R * 0.04); b.translate(0, R * 1.05, 0); b.rotateX((i / 20) * TAU); fs.push(b); } g.add(mesh(merge(fs), k || 'motor', 'cooling ribs')); g.add(cylX(R * 1.03, L * 0.16, L * 0.5, 'dark', 'fan cowl', 24)); g.add(put(box(L * 0.35, R * 0.5, R * 0.7, k || 'motor', 'terminal box'), 0, R * 1.2, 0)); return g; };
  const ctrlBox = (w, h, d, k) => { const g = new THREE.Group(); g.name = 'control panel'; g.add(box(w, h, d, k || 'cubicle', 'control panel')); g.add(put(box(w * 0.5, h * 0.2, 0.006, 'lcd', 'display'), 0, h * 0.25, d / 2)); ['green', 'red', 'yellow'].forEach((c, i) => g.add(put(cyl(Math.min(w, h) * 0.04, 0.012, 'z', c, 'pilot lamp', 12), (i - 1) * w * 0.18, h * 0.02, d / 2))); g.add(put(box(w * 0.04, h * 0.16, 0.02, 'dark', 'door handle'), w * 0.4, -h * 0.1, d / 2)); return g; };
  // valve actuator on a small pipe (control valve)
  const ctrlValve = (r, k) => { const g = new THREE.Group(); g.name = 'control valve + actuator'; g.add(cyl(r * 1.7, r * 2.6, 'y', 'brassM', 'valve body', 16)); g.add(put(cyl(r * 0.7, r * 3, 'z', 'steel', 'stem', 10), 0, 0, r * 2.2)); g.add(put(box(r * 4, r * 5, r * 3.4, k || 'whitePaint', 'actuator'), 0, 0, r * 5)); return g; };

  /* ---------- air-handling unit: any row of sections, airflow along +x. size [width (z), casing height, total length (optional)] ---------- */
  const AHU_LEN = { mixing: 0.85, filter: 0.35, bag_filter: 0.8, cooling_coil: 0.8, heating_coil: 0.4, humidifier: 0.9, heat_wheel: 0.6, fan: 1.35, silencer: 0.9, empty: 0.5 };
  const AHU_AKA = { mixing_box: 'mixing', mix: 'mixing', economizer: 'mixing', economiser: 'mixing', panel_filter: 'filter', pre_filter: 'filter', prefilter: 'filter', filters: 'filter', hepa: 'bag_filter', bag: 'bag_filter', fine_filter: 'bag_filter', cooling: 'cooling_coil', chilled_water_coil: 'cooling_coil', dx_coil: 'cooling_coil', coil: 'cooling_coil', heating: 'heating_coil', hot_water_coil: 'heating_coil', preheat: 'heating_coil', reheat: 'heating_coil', steam_humidifier: 'humidifier', wheel: 'heat_wheel', rotary_heat_exchanger: 'heat_wheel', energy_wheel: 'heat_wheel', supply_fan: 'fan', fan_section: 'fan', plug_fan: 'fan', attenuator: 'silencer', sound_attenuator: 'silencer', access: 'empty', plenum: 'empty' };
  B.ahu = (p, s, q) => {
    const W = clampN(num(s[0], 1.5), 0.5, 6), H = clampN(num(s[1], 1.5), 0.5, 4), f = clampN(H / 1.5, 0.6, 1.5), open = q.cutaway !== false, tp = 0.05, yb = 0.16;
    let list = (Array.isArray(q.sections) ? q.sections : q.sections ? [q.sections] : ['mixing', 'filter', 'bag_filter', 'cooling_coil', 'heating_coil', 'humidifier', 'fan']).map((x) => { const n = String((x && x.kind) || x).toLowerCase().replace(/[\s-]+/g, '_'); return AHU_LEN[n] ? n : AHU_AKA[n] || null; }).filter(Boolean); if (!list.length) list = ['fan'];
    const g = new THREE.Group(), sub = [], anims = [], solid = [], mports = {}, Wi = W - 2 * tp, Hi = H - 2 * tp;
    let lens = list.map((n) => AHU_LEN[n] * (n === 'filter' || n === 'heating_coil' ? 1 : f)); const tot0 = lens.reduce((a, b) => a + b, 0); if (num(s[2], 0) > tot0 * 0.5) lens = lens.map((l) => (l * num(s[2], 0)) / tot0);
    const Lt = lens.reduce((a, b) => a + b, 0), X0 = -Lt / 2, iw = list.indexOf('heat_wheel'), two = iw >= 0;
    const bar = (w, h, d, x, y, z) => g.add(put(box(w, h, d, 'alProfile', 'aluminium frame'), x, y, z));
    // double-skin casing of one section between x0 and x1; y0 = bottom of the deck, hh = its height
    const casing = (x0, x1, y0, hh, o) => {
      const L = x1 - x0, xc = (x0 + x1) / 2, pl = L - 0.03;
      if (!o || !o.noFloor) g.add(put(box(pl, tp, W - 0.06, 'ahuSkin', 'floor panel'), xc, y0 + tp / 2, 0));
      if (!o || !o.noRoof) { if (o && o.roofHole) { const r = o.roofHole, a = (pl - r) / 2; [-1, 1].forEach((sg) => g.add(put(box(a, tp, W - 0.06, 'ahuSkin', 'roof panel'), xc + sg * (pl / 2 - a / 2), y0 + hh - tp / 2, 0))); [-1, 1].forEach((sg) => g.add(put(box(r, tp, (W - 0.06) * 0.14, 'ahuSkin', 'roof panel'), xc, y0 + hh - tp / 2, sg * (W - 0.06) * 0.43))); } else g.add(put(box(pl, tp, W - 0.06, 'ahuSkin', 'roof panel'), xc, y0 + hh - tp / 2, 0)); }
      g.add(put(box(pl, hh - 0.06, tp, 'ahuSkin', 'back panel'), xc, y0 + hh / 2, -W / 2 + tp / 2));
      [x0, x1].forEach((x) => { [-1, 1].forEach((sz) => bar(0.04, hh, 0.04, x, y0 + hh / 2, sz * (W / 2 - 0.02))); bar(0.04, 0.04, W, x, y0 + 0.02, 0); bar(0.04, 0.04, W, x, y0 + hh - 0.02, 0); });
      if (open) { [[y0 + tp / 2], [y0 + hh - tp / 2]].forEach(([y]) => g.add(put(box(pl, tp * 0.96, 0.006, 'section', 'insulated panel (cut)'), xc, y, W / 2 - 0.03 + 0.003))); }
      else { g.add(put(box(pl, hh - 0.06, tp, 'ahuSkin', 'access panel'), xc, y0 + hh / 2, W / 2 - tp / 2)); if (L > 0.45) { g.add(put(box(L * 0.72, hh * 0.8, 0.012, 'whitePaint', 'access door'), xc, y0 + hh / 2, W / 2 + 0.004)); [-0.25, 0.25].forEach((a) => { g.add(put(box(0.03, 0.12, 0.04, 'dark', 'door handle'), xc + L * 0.3, y0 + hh * (0.5 + a), W / 2 + 0.025)); g.add(put(cyl(0.012, 0.08, 'y', 'dark', 'hinge', 8), xc - L * 0.35, y0 + hh * (0.5 + a), W / 2 + 0.016)); }); g.add(put(cyl(0.07, 0.02, 'z', 'glass', 'inspection window', 20), xc, y0 + hh * 0.72, W / 2 + 0.012)); } }
    };
    const airR = 0.021 * f, seg = (pts, c, nm) => { const d = new THREE.Group(); d.name = 'air flow'; g.add(d); anims.push(flowDots(d, pts, LINC(c), LINC(c), 1, airR, 0.13 * f, nm || 'air', 3)); };
    const LANE = [[0.3, 0.3], [0.66, 0.12], [0.48, -0.25]];   // streams: [height fraction, z fraction of the inside width]
    const deck = (names, L0, y0, xs, dir, role, noIn, noOut) => {   // names in airflow order; xs = x where the air enters
      let x = xs, col = role === 'exhaust' ? (noIn ? AIRC.exh : AIRC.ret) : names[0] === 'mixing' ? AIRC.hot : iw >= 0 ? AIRC.hot : AIRC.mix;
      names.forEach((n, i) => {
        const L = L0[i], xa = x, xb = x + dir * L, G = new THREE.Group(); G.name = n.replace(/_/g, ' ') + ' section'; G.position.set((xa + xb) / 2, y0 + H / 2, 0); if (dir < 0) G.rotation.y = Math.PI; g.add(G);
        const T = (a, b, c) => v3(a, b, c).applyQuaternion(G.quaternion).add(G.position), LB = (a, b, c, t) => lab(sub, T(a, b, c), t, null), A = (o, a, b, c) => { if (a !== undefined) put(o, a, b, c); G.add(o); return o; };
        const PT = (nm, a, b, c, d) => { mports[nm] = { pos: T(a, b, c), dir: v3(d[0], d[1], d[2]).applyQuaternion(G.quaternion) }; };
        const zf = W / 2, lane = (a, yy) => LANE.map(([h1, z1]) => [T(a, -Hi / 2 + Hi * (yy === undefined ? h1 : yy), z1 * Wi), h1, z1]);
        const roofHole = n === 'mixing' ? L * 0.6 : 0; casing(Math.min(xa, xb), Math.max(xa, xb), y0, H, { roofHole, noRoof: n === 'heat_wheel', noFloor: false });
        const through = (c0, c1) => LANE.forEach(([h1, z1]) => { const y = -Hi / 2 + Hi * h1, z = z1 * Wi; if (c0 === c1) seg([T(-L / 2, y, z), T(L / 2, y, z)], c0); else { seg([T(-L / 2, y, z), T(-0.02, y, z)], c0); seg([T(0.02, y, z), T(L / 2, y, z)], c1); } });
        if (n === 'mixing') {
          const nB = Math.max(3, Math.round((Hi * 0.8) / 0.16)), oa = A(new THREE.Group(), -L / 2 + 0.02, 0, 0), ra = A(new THREE.Group(), 0, Hi / 2 + tp * 0.5, 0); oa.name = 'outdoor-air damper'; ra.name = 'return-air damper'; ra.rotation.z = Math.PI / 2;
          const b1 = bladeSet(oa, Wi * 0.86, Hi * 0.8, nB, 0.5, true, 'alu', 'damper blade'), b2 = bladeSet(ra, Wi * 0.8, L * 0.56, 3, 0.9, true, 'alu', 'damper blade');
          A(framePanel(Wi, Hi, 0.03, 0, 0, Hi * 0.82, Wi * 0.88, 'ahuSkin', 'end panel'), -L / 2 + 0.015, 0, 0);
          A(box(0.1, 0.16, 0.09, 'nylon', 'damper actuator'), -L / 2 + 0.1, Hi * 0.1, zf + 0.03); A(box(0.16, 0.1, 0.09, 'nylon', 'damper actuator'), 0, Hi / 2 + tp + 0.06, zf * 0.92);
          // return-air spigot on the roof, rain hood on the outdoor-air inlet
          { const cw = L * 0.6, cd = Wi * 0.84, yy = Hi / 2 + tp + 0.1; [[0.012, 0.2, cd, cw / 2, 0], [0.012, 0.2, cd, -cw / 2, 0], [cw, 0.2, 0.012, 0, cd / 2], [cw, 0.2, 0.012, 0, -cd / 2]].forEach(([a, b, c, xx, zz]) => A(box(a, b, c, 'galv', 'return-air spigot'), xx, yy, zz)); [[0.03, cd + 0.06, cw / 2 + 0.015, 0], [0.03, cd + 0.06, -cw / 2 - 0.015, 0]].forEach(([a, c, xx]) => A(box(a, 0.03, c, 'galv', 'duct flange'), xx, yy + 0.1, 0)); [-1, 1].forEach((sg) => A(box(cw + 0.06, 0.03, 0.03, 'galv', 'duct flange'), 0, yy + 0.1, sg * (cd / 2 + 0.015))); }
          { const hd = box(0.34, 0.012, Wi, 'galv', 'rain hood'); hd.rotation.z = 0.55; A(hd, -L / 2 - 0.17, Hi * 0.42, 0); }
          const osc = (u) => 0.45 * Math.sin(TAU * u); anims.push(keyAnim(b1.map((b) => ({ node: b, rz: (u) => b.userData.sg * osc(u) })).concat(b2.map((b) => ({ node: b, rz: (u) => -b.userData.sg * osc(u) })))));
          LANE.forEach(([h1, z1]) => seg([T(-L / 2 - 0.5, -Hi / 2 + Hi * h1 * 0.8, z1 * Wi), T(-L / 2, -Hi / 2 + Hi * h1 * 0.9, z1 * Wi), T(0, -Hi / 2 + Hi * h1, z1 * Wi)], AIRC.hot, 'outdoor air')); [0.25, -0.2].forEach((z) => seg([T(-0.06, Hi / 2 + 0.55, z * Wi), T(-0.06, Hi * 0.3, z * Wi), T(0.05, 0.05, z * Wi)], AIRC.ret, 'return air')); col = AIRC.mix; LANE.forEach(([h1, z1]) => seg([T(0, -Hi / 2 + Hi * h1, z1 * Wi), T(L / 2, -Hi / 2 + Hi * h1, z1 * Wi)], col));
          PT('outdoor_air', -L / 2, 0, 0, [-1, 0, 0]); PT('return_air', 0, Hi / 2 + tp + 0.2, 0, [0, 1, 0]);
          LB(0, Hi / 2 + 0.42, 0, 'return air'); LB(-L / 2 - 0.1, Hi * 0.05, zf, 'outdoor air'); LB(0.05, -Hi * 0.3, zf, 'mixing box: opposed dampers');
        } else if (n === 'filter' || n === 'bag_filter') {
          const nz = Math.max(1, Math.round(Wi / 0.6)), ny = Math.max(1, Math.round(Hi / 0.6)), cz = Wi / nz, cy = Hi / ny, bag = n === 'bag_filter', x0 = bag ? -L / 2 + 0.1 : 0, gs = [], fr = [];
          for (let a = 0; a < nz; a++) for (let b = 0; b < ny; b++) { const zc = -Wi / 2 + cz * (a + 0.5), yc = -Hi / 2 + cy * (b + 0.5);
            [[cy, 0.025, 0, cz / 2 - 0.012], [cy, 0.025, 0, -cz / 2 + 0.012], [0.025, cz, cy / 2 - 0.012, 0], [0.025, cz, -cy / 2 + 0.012, 0]].forEach(([hh, ww, dy, dz]) => { const e = new THREE.BoxGeometry(0.05, hh, ww); e.translate(x0, yc + dy, zc + dz); fr.push(e); });
            if (bag) { const nb = 6, len = Math.min(L - 0.2, 0.6); for (let j = 0; j < nb; j++) { const w0 = (cz - 0.06) / nb, e = new THREE.BoxGeometry(len, cy - 0.07, w0 * 0.92, 4, 1, 1), P = e.attributes.position; for (let v = 0; v < P.count; v++) { const t = clampN((P.getX(v) + len / 2) / len, 0, 1); P.setZ(v, P.getZ(v) * (1 - 0.86 * Math.pow(t, 1.4))); P.setY(v, P.getY(v) * (1 - 0.05 * t)); } e.computeVertexNormals(); e.translate(x0 + len / 2, yc, zc - (cz - 0.06) / 2 + w0 * (j + 0.5)); gs.push(e); } }
            else { const np = 12, w0 = (cz - 0.05) / np; for (let j = 0; j < np * 2; j++) { const e = new THREE.BoxGeometry(0.056, cy - 0.05, 0.003); e.rotateY((j % 2 ? 1 : -1) * 1.15); e.translate(x0, yc, zc - (cz - 0.05) / 2 + (w0 / 2) * (j + 0.5)); gs.push(e); } } }
          A(mesh(merge(fr), 'galv', 'filter frames')); A(mesh(merge(gs), bag ? 'bagMedia' : 'media', bag ? 'filter bags' : 'pleated filter media'));
          { const gd = new THREE.Group(); gd.name = 'filter pressure-drop gauge'; gd.add(cyl(0.055, 0.03, 'z', 'dark', 'gauge case', 24)); gd.add(put(cyl(0.047, 0.004, 'z', 'white', 'dial', 24), 0, 0, 0.016)); const nd = box(0.004, 0.035, 0.004, 'red', 'pointer'); nd.geometry.translate(0, 0.015, 0); nd.rotation.z = -0.5; gd.add(put(nd, 0, 0, 0.02)); A(gd, 0, Hi / 2 + tp * 0.5 - 0.001, zf + 0.02); }
          through(col, col); LB(x0, Hi * 0.28, zf, bag ? 'bag filter (fine, e.g. ePM1 / F7)' : 'pre-filter (pleated, e.g. G4)');
        } else if (n === 'cooling_coil' || n === 'heating_coil') {
          const cool = n === 'cooling_coil', rows = Math.round(clampN(num(q[cool ? 'cooling_rows' : 'heating_rows'], cool ? 6 : 2), 1, 10)), xC = cool ? -L * 0.18 : 0, c = finCoil(Wi - 0.04, Hi - (cool ? 0.16 : 0.06), rows, cool ? 'chw' : 'hhw', { name: cool ? 'cooling coil' : 'heating coil', rh: 0.026 }), yC = cool ? 0.05 : 0;
          A(c.g, xC, yC, -0.02); const zo = zf + 0.16, yT = yC + Hi * 0.32, yB = yC - Hi * 0.32, K1 = cool ? 'chw' : 'hhw', pre = cool ? 'chw' : 'hw';
          // counterflow: supply at the bottom of the air-leaving header, return at the top of the air-entering header
          [[c.xs[1], yB, pre + '_in'], [c.xs[0], yT, pre + '_out']].forEach(([xx, yy, nm]) => { const len = zo - (c.zh - 0.02); A(cyl(0.026, len, 'z', K1, nm === pre + '_in' ? 'water supply stub' : 'water return stub', 16), xC + xx, yy, zo - len / 2); A(cyl(0.05, 0.014, 'z', 'dark', 'threaded flange', 18), xC + xx, yy, zo - 0.007); PT(nm, xC + xx, yy, zo, [0, 0, 1]); });
          const hotW = cool ? ['#2f7fe8', '#8fd0ff'] : ['#ff4a2a', '#ffb08a']; { const d = new THREE.Group(); d.name = 'water flow'; G.add(d); anims.push(flowDots(d, [v3(xC + c.xs[1], yB, zo + 0.1), v3(xC + c.xs[1], yB, c.zh + 0.005), v3(xC + c.xs[1], yT, c.zh + 0.005)], LINC(hotW[0]), LINC(hotW[0]), 1, 0.03, 0.12, 'water', 2)); const e = new THREE.Group(); e.name = 'water flow'; G.add(e); anims.push(flowDots(e, [v3(xC + c.xs[0], yB, c.zh + 0.005), v3(xC + c.xs[0], yT, c.zh + 0.005), v3(xC + c.xs[0], yT, zo + 0.1)], LINC(hotW[1]), LINC(hotW[1]), 1, 0.03, 0.12, 'water', 2)); }
          if (cool) {
            // drip tray under coil + eliminator, U-trap outside, moisture eliminator
            A(box(L * 0.72, 0.012, Wi - 0.04, 'ss', 'drain pan'), L * 0.05, -Hi / 2 + 0.02, 0); [-1, 1].forEach((sg) => A(box(0.01, 0.06, Wi - 0.04, 'ss', 'drain pan'), L * 0.05 + sg * L * 0.36, -Hi / 2 + 0.045, 0)); { const w = new THREE.Mesh(new THREE.BoxGeometry(L * 0.7, 0.015, Wi - 0.06), fluidMat('#4aa3ff', 0.6, 0.2, 'condensate')); w.name = 'condensate'; A(w, L * 0.05, -Hi / 2 + 0.034, 0); }
            A(tubeAlong([v3(L * 0.3, -Hi / 2 + 0.03, zf - 0.1), v3(L * 0.3, -Hi / 2 + 0.03, zf + 0.06), v3(L * 0.3, -Hi / 2 - 0.1, zf + 0.06), v3(L * 0.3, -Hi / 2 - 0.1, zf + 0.15), v3(L * 0.3, -Hi / 2 - 0.02, zf + 0.15), v3(L * 0.3, -Hi / 2 - 0.02, zf + 0.23)], 0.014, 'white', 'condensate U-trap', 0.03)); PT('drain', L * 0.3, -Hi / 2 - 0.02, zf + 0.23, [0, 0, 1]);
            const es = []; for (let z = -Wi / 2 + 0.04; z < Wi / 2 - 0.02; z += 0.035) [-1, 1].forEach((sg) => { const b = new THREE.BoxGeometry(0.05, Hi - 0.18, 0.002); b.rotateY(sg * 0.6); b.translate(L * 0.26 + sg * 0.02, 0.05, z); es.push(b); }); A(mesh(merge(es), 'plastic', 'droplet eliminator'));
            const d = new THREE.Group(); d.name = 'condensate drops'; G.add(d); [0.35, 0.1, -0.15].forEach((zz) => anims.push(flowDots(d, [v3(xC + c.dx / 2 + 0.012, Hi * 0.25, zz * Wi), v3(xC + c.dx / 2 + 0.012, -Hi / 2 + 0.05, zz * Wi)], '#5fb8ff', '#5fb8ff', 1, 0.009, 0.14, 'condensate', 2)));
            LB(L * 0.26, Hi * 0.36, zf, 'droplet eliminator'); LB(L * 0.3, -Hi / 2 - 0.1, zf + 0.2, 'drain pan + U-trap');
          } else { const cv = ctrlValve(0.026); A(cv, xC + c.xs[1], yB, zo - 0.07); cv.rotation.x = -Math.PI / 2; }
          const c2 = cool ? AIRC.cold : col === AIRC.cold ? AIRC.sup : AIRC.warm; through(col, c2); col = c2; LB(xC, Hi * 0.46, zf + 0.05, (cool ? 'cooling coil, ' : 'heating coil, ') + rows + ' rows'); LB(xC + c.xs[1], yB, zo + 0.06, cool ? 'chilled water in' : 'hot water in'); LB(xC + c.xs[0], yT, zo + 0.06, cool ? 'chilled water out' : 'hot water out');
        } else if (n === 'humidifier') {
          const xs1 = -L * 0.28, nl = Math.max(3, Math.round(Hi / 0.25)), hz = Wi / 2 - 0.08; A(cyl(0.03, Hi * 0.9, 'y', 'ss', 'steam header', 18), xs1, 0, hz);
          const nz = []; for (let j = 0; j < nl; j++) { const y = -Hi * 0.4 + (Hi * 0.8 * j) / (nl - 1); A(cyl(0.016, Wi - 0.2, 'z', 'ss', 'steam lance', 14), xs1, y, -0.02); for (let z = -Wi / 2 + 0.16; z < Wi / 2 - 0.16; z += 0.1) { const c = new THREE.CylinderGeometry(0.004, 0.007, 0.018, 8); c.rotateZ(-Math.PI / 2); c.translate(xs1 + 0.022, y, z); nz.push(c); }
            [0.28, -0.05, -0.32].forEach((zz) => { const d = new THREE.Group(); d.name = 'steam'; G.add(d); anims.push(flowDots(d, [v3(xs1 + 0.03, y, zz * Wi), v3(xs1 + L * 0.4, y + 0.04, zz * Wi)], '#ffffff', '#ffffff', 1, 0.016 * f, 0.07 * f, 'steam', 2)); }); }
          A(mesh(merge(nz), 'dark', 'steam nozzles')); A(cyl(0.02, 0.3, 'z', 'ss', 'steam supply', 16), xs1, -Hi * 0.36, hz + 0.15); const cv = ctrlValve(0.02); cv.rotation.x = -Math.PI / 2; A(cv, xs1, -Hi * 0.36, zf + 0.07); PT('steam', xs1, -Hi * 0.36, hz + 0.3, [0, 0, 1]);
          A(box(L * 0.9, 0.01, Wi - 0.04, 'ss', 'drain pan'), 0, -Hi / 2 + 0.012, 0); through(col, col); LB(xs1, Hi * 0.3, zf, 'steam humidifier lances'); LB(xs1, -Hi * 0.36, zf + 0.25, 'steam valve');
        } else if (n === 'fan') {
          const D = num(q.fan_diameter, 0) || Math.min(Wi, Hi) * 0.52, wb = D * 0.3, xw = -L / 2 + 0.22 * f, xm = xw + 0.06 + wb;
          A(holePanel(Wi, Hi, D * 0.31, 0.02, 'galv', 'fan bulkhead'), xw, 0, 0); { const cone = new THREE.Mesh(new THREE.LatheGeometry([[D * 0.36, -0.03 * f], [D * 0.31, 0], [D * 0.27, 0.04 * f], [D * 0.25, 0.08 * f]].map(([r, y]) => new THREE.Vector2(r, y)), 36), matD('steel')); cone.name = 'inlet cone'; cone.rotation.z = -Math.PI / 2; A(cone, xw, 0, 0); }
          const wh = new THREE.Group(); wh.name = 'fan wheel'; wh.rotation.z = -Math.PI / 2; A(wh, xw + 0.05 * f + wb * 0.55, 0, 0); const wr = new THREE.Group(); wr.name = 'plug-fan wheel (turning)'; wh.add(wr); wr.add(impeller(D, wb, 7, 'castBlue')); solid.push(wr); anims.push({ clip: 'run', make: (TT) => [turnTrack(wr, v3(0, 1, 0), -num(q.turns, 6), TT)] });
          const mR = D * 0.17, mL = D * 0.5, mx = xm + wb * 0.3 + mL / 2; A(motorX(mR, mL), mx, 0, 0); A(cylX(mR * 0.22, 0.1 * f, 0, 'steel', 'motor shaft'), xm + wb * 0.1, 0, 0);
          const yF = -Hi / 2 + 0.11; A(box(mL * 1.3, 0.05, D * 0.75, 'struct', 'fan base frame'), mx - mL * 0.1, yF + 0.025, 0); [-1, 1].forEach((sg) => A(box(mL * 0.7, -mR * 0.9 - yF - 0.05, 0.02, 'struct', 'motor pedestal'), mx, (yF + 0.05 - mR * 0.9) / 2, sg * mR * 0.75)); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => A(springIso(0.1, 0.025), mx - mL * 0.1 + a * mL * 0.55, -Hi / 2 + 0.008, b * D * 0.32));
          A(ctrlBox(0.2 * f, 0.34 * f, 0.09, 'plastic'), Math.min(L / 2 - 0.16 * f, mx + mL), Hi * 0.18, -Wi / 2 + 0.05); const yo = Hi * 0.12;
          LANE.forEach(([h1, z1]) => { const y = -Hi / 2 + Hi * h1, a = Math.atan2(y || 0.01, z1), e = v3(xw - 0.02, Math.sin(a) * D * 0.2, Math.cos(a) * D * 0.2); seg([T(-L / 2, y, z1 * Wi), T(e.x, e.y, e.z)], col); seg([T(xw + wb * 0.6, Math.sin(a) * D * 0.55, Math.cos(a) * D * 0.55), T(xm, Math.sin(a) * D * 0.72, Math.cos(a) * D * 0.72), T(L / 2, yo + y * 0.35, z1 * Wi * 0.7), T(L / 2 + 0.55, yo + y * 0.35, z1 * Wi * 0.7)], col); });
          LB(xw + wb, D * 0.6, zf * 0.7, 'plug fan (backward-curved wheel)'); LB(mx, -mR * 1.4, zf * 0.6, 'EC / VFD motor on spring isolators'); if (role === 'exhaust') LB(L / 2 + 0.3, yo, zf * 0.5, 'exhaust air');
        } else if (n === 'heat_wheel') {
          const hT = 2 * H, rW = Math.min(W * 0.5, hT * 0.46) - 0.05, dW = Math.min(0.22, L * 0.4), yM = H / 2; const w = new THREE.Group(); w.name = 'heat wheel'; w.rotation.z = -Math.PI / 2; A(w, 0, yM, 0); const r0 = new THREE.Group(); r0.name = 'heat-recovery wheel (turning)'; w.add(r0); solid.push(r0);
          const disc = new THREE.Mesh(new THREE.CylinderGeometry(rW, rW, dW, 64), [mat('alu'), wheelMat(), wheelMat()]); disc.name = 'aluminium honeycomb matrix'; r0.add(disc); r0.add(cyl(rW * 0.07, dW + 0.06, 'y', 'dark', 'hub', 20)); anims.push({ clip: 'run', make: (TT) => [turnTrack(r0, v3(0, 1, 0), 1, TT)] });
          A(holePanel(Wi, hT - 2 * tp, rW + 0.008, 0.03, 'galv', 'wheel frame + brush seal'), -dW * 0.3, yM, 0); [-1, 1].forEach((sg) => A(box(0.04, 0.05, Wi, 'struct', 'centre beam'), sg * (dW / 2 + 0.03), yM, 0));
          A(motorX(0.05, 0.14), 0, -Hi / 2 + 0.1, Wi / 2 - 0.12); { const bl = new THREE.Mesh(new THREE.TorusGeometry(rW + 0.004, 0.006, 6, 64), mat('belt')); bl.rotation.y = Math.PI / 2; bl.name = 'drive belt'; A(bl, dW * 0.3, yM, 0); }
          { const pz = new THREE.Mesh(new THREE.CircleGeometry(rW, 12, 0, 0.16), matD('yellow')); pz.name = 'purge sector'; pz.rotation.y = Math.PI / 2; A(pz, dW / 2 + 0.012, yM, 0); }
          const c2 = AIRC.pre; through(col, c2); col = c2; LB(0, yM + rW * 0.7, zf, 'heat-recovery wheel: exhaust cools / heats the supply air'); LB(dW, yM + 0.1, zf * 0.4, 'purge sector');
        } else if (n === 'silencer') {
          const nb = Math.max(2, Math.round(Wi / 0.3)), gs = []; for (let j = 0; j < nb; j++) { const b = new THREE.BoxGeometry(L * 0.84, Hi - 0.02, (Wi / nb) * 0.5); b.translate(0, 0, -Wi / 2 + (Wi / nb) * (j + 0.5)); gs.push(b); const c = new THREE.CylinderGeometry((Wi / nb) * 0.25, (Wi / nb) * 0.25, Hi - 0.02, 12); c.translate(-L * 0.42, 0, -Wi / 2 + (Wi / nb) * (j + 0.5)); gs.push(c); } A(mesh(merge(gs), 'galv', 'silencer splitters (mineral wool)')); through(col, col); LB(0, Hi * 0.3, zf, 'silencer splitters');
        } else { through(col, col); LB(0, Hi * 0.3, zf, 'access section'); }
        // open ends
        if (i === 0 && n !== 'mixing' && !noIn) { A(framePanel(Wi, Hi, 0.03, 0, 0, Hi * 0.7, Wi * 0.8, 'ahuSkin', 'end panel'), -L / 2 + 0.015, 0, 0); collar(A, -L / 2 - 0.08, 0, Hi * 0.7, Wi * 0.8, 'galv', 'inlet spigot'); PT(role === 'exhaust' ? 'return_air' : 'air_in', -L / 2 - 0.16, 0, 0, [-1, 0, 0]); LANE.forEach(([h1, z1]) => seg([T(-L / 2 - 0.5, (-Hi / 2 + Hi * h1) * 0.7, z1 * Wi * 0.8), T(-L / 2, (-Hi / 2 + Hi * h1) * 0.9, z1 * Wi)], role === 'exhaust' ? AIRC.ret : iw >= 0 ? AIRC.hot : AIRC.mix)); if (role === 'exhaust') LB(-L / 2 - 0.25, Hi * 0.2, zf * 0.5, 'return air from the rooms'); }
        if (i === names.length - 1 && !noOut) { const fan = n === 'fan', oh = fan ? Hi * 0.5 : Hi * 0.7, ow = Wi * (fan ? 0.6 : 0.8), oy = fan ? Hi * 0.12 : 0; A(framePanel(Wi, Hi, 0.03, oy, 0, oh, ow, 'ahuSkin', 'end panel'), L / 2 - 0.015, 0, 0); collar(A, L / 2 + 0.08, oy, oh, ow, fan ? 'fabric' : 'galv', fan ? 'flexible connection' : 'outlet spigot'); PT(role === 'exhaust' ? 'exhaust_air' : 'supply_air', L / 2 + 0.16, oy, 0, [1, 0, 0]); if (role !== 'exhaust') LB(L / 2 + 0.3, oy + oh * 0.3, 0, 'supply air'); if (!fan) LANE.forEach(([h1, z1]) => seg([T(L / 2, (-Hi / 2 + Hi * h1) * 0.9, z1 * Wi), T(L / 2 + 0.5, (-Hi / 2 + Hi * h1) * 0.7, z1 * Wi * 0.8)], col)); }
        x = xb;
      });
      return x;
    };
    const collar = (A, x, y, h, w, k, name) => { [[0.16, 0.01, w, h / 2, 0], [0.16, 0.01, w, -h / 2, 0], [0.16, h, 0.01, 0, w / 2], [0.16, h, 0.01, 0, -w / 2]].forEach(([a, b, c, yy, zz]) => A(box(a, b, c, k, name), x, y + yy, zz)); const s1 = Math.sign(x) || 1; [[0.03, w + 0.07, h / 2 + 0.015, 0], [0.03, w + 0.07, -h / 2 - 0.015, 0]].forEach(([a, c, yy]) => A(box(0.03, a, c, 'galv', 'duct flange'), x + s1 * 0.08, y + yy, 0)); [-1, 1].forEach((sg) => A(box(0.03, h, 0.03, 'galv', 'duct flange'), x + s1 * 0.08, y, sg * (w / 2 + 0.015))); };
    deck(list, lens, yb, X0, 1, 'supply');
    if (two) {   // exhaust deck on top: return air → filter → wheel → exhaust fan (flows −x)
      const xw0 = X0 + lens.slice(0, iw).reduce((a, b) => a + b, 0), xw1 = xw0 + lens[iw], Lf = 0.45, Le = Math.max(1.0 * f, xw0 - X0), y2 = yb + H;
      if (q.exhaust !== false) { // wheel half above
        casing(xw0, xw1, y2, H, { noFloor: true }); const right = Math.max(Lf, X0 + Lt - xw1 > 0.9 ? 0.8 : Lf);
        // right part ends at the wheel, left part starts at it
        deck(['filter'], [right], y2, xw1 + right, -1, 'exhaust', false, true); deck(['fan'], [Le], y2, xw0, -1, 'exhaust', true, false);
        LANE.forEach(([h1, z1]) => { const y = y2 + tp + Hi * h1; seg([v3(xw1, y, z1 * Wi), v3((xw0 + xw1) / 2 + 0.14, y, z1 * Wi)], AIRC.ret); seg([v3((xw0 + xw1) / 2 - 0.14, y, z1 * Wi), v3(xw0, y, z1 * Wi)], AIRC.exh); });
      }
    }
    // base frame with feet
    const bx0 = X0, bx1 = X0 + Lt; [-1, 1].forEach((sg) => { g.add(put(box(Lt, 0.1, 0.05, 'dark', 'base frame'), 0, yb - 0.05, sg * (W / 2 - 0.03))); }); [bx0 + 0.03, bx1 - 0.03].forEach((x) => g.add(put(box(0.05, 0.1, W, 'dark', 'base frame'), x, yb - 0.05, 0))); const nf = Math.max(2, Math.round(Lt / 1.2) + 1); for (let i = 0; i < nf; i++) [-1, 1].forEach((sg) => g.add(put(box(0.1, 0.06, 0.1, 'gasket', 'rubber foot'), bx0 + 0.08 + ((Lt - 0.16) * i) / (nf - 1), 0.03, sg * (W / 2 - 0.05))));
    return { g, subLabels: sub, anims, solid, mports };
  };

  // ---------- duct lofts: rings swept through stations; a window on the +z side shows the air ----------
  // station {c, u (height direction), v (width direction), a (half height), b (half width), r (0 = rectangular … 1 = round)}
  const loftDuct = (st, k, name, cut, flat) => {
    const N = 48, pos = [], P = (q0, j) => { const t = (j / N) * TAU, c = Math.cos(t), s0 = Math.sin(t), m = Math.max(Math.abs(c), Math.abs(s0)), rr = q0.r === undefined ? 0 : q0.r, e = (1 - rr) / m + rr; return q0.c.clone().addScaledVector(q0.v, q0.b * c * e).addScaledVector(q0.u, q0.a * s0 * e); };
    for (let i = 0; i < st.length - 1; i++) for (let j = 0; j < N; j++) { const t = ((j + 0.5) / N) * TAU; if (cut && cut(i, t)) continue; const a = P(st[i], j), b = P(st[i + 1], j), c = P(st[i + 1], j + 1), d = P(st[i], j + 1); [a, b, c, a, c, d].forEach((v) => pos.push(v.x, v.y, v.z)); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
    if (!flat) { // smooth normals for round ducts: average by position
      const M = new Map(), A = geo.attributes.position, Nn = geo.attributes.normal, key = (i) => [A.getX(i), A.getY(i), A.getZ(i)].map((v) => Math.round(v * 2e4)).join(); for (let i = 0; i < A.count; i++) { const kk = key(i), o = M.get(kk) || [0, 0, 0]; o[0] += Nn.getX(i); o[1] += Nn.getY(i); o[2] += Nn.getZ(i); M.set(kk, o); } for (let i = 0; i < A.count; i++) { const o = M.get(key(i)), l = Math.hypot(...o) || 1; Nn.setXYZ(i, o[0] / l, o[1] / l, o[2] / l); } }
    const m = new THREE.Mesh(geo, matD(k)); m.name = name; return m;
  };
  // the window: ring angle t where the surface faces +z (v = +z → t ≈ 0): keep the lower and upper lips
  const winCut = (i0, i1) => (i, t) => i >= i0 && i < i1 && (t < 0.2 * Math.PI || t > 1.8 * Math.PI);
  const stX = (x, a, b, r) => ({ c: v3(x, 0, 0), u: v3(0, 1, 0), v: v3(0, 0, 1), a, b, r });
  const ductEnd = (a, b, round, k) => { // flange at the origin, normal x
    const g = new THREE.Group(); g.name = round ? 'coupling bead' : 'duct flange (TDC) + corner bolts';
    if (round) { const t = new THREE.Mesh(new THREE.TorusGeometry(a + 0.002, Math.max(0.004, a * 0.025), 6, 40), mat(k || 'galv')); t.rotation.y = Math.PI / 2; g.add(t); }
    else { const f = 0.03; [[2 * b + 2 * f, f, a + f / 2, 0], [2 * b + 2 * f, f, -a - f / 2, 0]].forEach(([w, h, y, z]) => g.add(put(box(0.02, h, w, k || 'galv', 'flange'), 0, y, z))); [-1, 1].forEach((sg) => g.add(put(box(0.02, 2 * a, f, k || 'galv', 'flange'), 0, 0, sg * (b + f / 2)))); const pts = []; [-1, 1].forEach((y) => [-1, 1].forEach((z) => pts.push(v3(0.01, y * (a + f * 0.5), z * (b + f * 0.5))))); g.add(boltHeads(pts, v3(1, 0, 0), 0.009)); }
    return g; };
  const airPath = (g, anims, list, r, sp, nm) => list.forEach(([pts, cA, cB, n]) => { const d = new THREE.Group(); d.name = 'air flow'; g.add(d); anims.push(flowDots(d, pts, LINC(cA), LINC(cB || cA), n || 1, r, sp, nm || 'air', 3)); });
  const AIRCOL = (q) => { const m = { supply: AIRC.sup, cold: AIRC.cold, return: AIRC.ret, exhaust: AIRC.exh, outdoor: AIRC.hot, hot: AIRC.warm }; return m[q.air] || AIRC.sup; };

  /* straight duct along x, pos = centre. rect size [width, height, length]; round / flex size [diameter, length] */
  B.air_duct = (p, s, q) => {
    const kind = ['round', 'flex', 'rect'].includes(q.shape) ? q.shape : 'rect', rd = kind !== 'rect', w = Math.max(0.05, num(s[0], rd ? 0.25 : 0.5)), h = rd ? w : Math.max(0.05, num(s[1], 0.3)), L = Math.max(0.1, rd ? num(s[1], 1.5) : num(s[2], 1.5)), a = h / 2, b = w / 2, win = q.window !== false && L > 0.3;
    const g = new THREE.Group(), sub = [], anims = [], mports = {}, ins = Math.max(0, num(q.insulation, 0)), c = AIRCOL(q), sm = Math.min(a, b);
    if (kind === 'flex') {
      const drop = num(q.drop, 0.35 * L), n = 60, pts = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push(v3(-L / 2 + L * t, -drop * ez(t), 0)); }
      const dirAt = (i) => pts[Math.min(n, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(), st = pts.map((c0, i) => { const d = dirAt(i); return { c: c0, u: v3(-d.y, d.x, 0), v: v3(0, 0, 1), a, b: a, r: 1 }; });
      // corrugated sleeve: ring radius waves along the length
      const fine = [], m = Math.round(Math.min(160, (L / 0.03) * 2)), P = polyPath(pts); for (let i = 0; i <= m; i++) { const r0 = P.at((P.L * i) / m); fine.push({ c: r0.p, u: v3(-r0.t.y, r0.t.x, 0), v: v3(0, 0, 1), a: a * (i % 2 ? 1 : 0.95), b: a * (i % 2 ? 1 : 0.95), r: 1 }); }
      g.add(loftDuct(fine, 'foil', 'flexible duct (insulated, wire helix)', win ? winCut(Math.round(m * 0.3), Math.round(m * 0.7)) : null, true));
      [0, n].forEach((i) => { const e = new THREE.Group(); e.position.copy(pts[i]); const cb = new THREE.Mesh(ringX(a * 1.04, a * 0.97, 0.025), mat('dark')); cb.name = 'clamp band'; e.add(cb); g.add(e); });
      airPath(g, anims, [0.45, -0.1, -0.5].map((f) => [st.filter((_, i) => i % 4 === 0).map((x) => x.c.clone().addScaledVector(x.u, f * a)), c]), sm * 0.07, sm * 0.5);
      mports.in = { pos: pts[0].clone(), dir: v3(-1, 0, 0) }; mports.out = { pos: pts[n].clone(), dir: v3(1, 0, 0) }; lab(sub, v3(0, -drop / 2 + a + 0.08, 0), 'flexible duct Ø' + Math.round(w * 1000) + ' (keep short and stretched)', null);
      return { g, subLabels: sub, anims, mports };
    }
    const xs = [-L / 2, -L * 0.22, L * 0.22, L / 2]; g.add(loftDuct(xs.map((x) => stX(x, a, b, rd ? 1 : 0)), 'galv', rd ? 'spiral duct' : 'rectangular duct', win ? winCut(1, 2) : null, !rd));
    if (rd) { const sp = threadGeo(a + 0.001, -L / 2 + 0.02, L / 2 - 0.02, Math.max(0.09, w * 0.4), 0.003); sp.rotateZ(-Math.PI / 2); if (!win) g.add(mesh(sp, 'galv', 'spiral seam')); else { const ix = sp.index.array, A = sp.attributes.position, out = []; for (let i = 0; i < ix.length; i += 3) { const y = A.getY(ix[i]), z = A.getZ(ix[i]), x = A.getX(ix[i]); if (Math.abs(x) < L * 0.22 && z > 0 && Math.abs(y) < z * 0.75) continue; out.push(ix[i], ix[i + 1], ix[i + 2]); } sp.setIndex(out); g.add(mesh(sp, 'galv', 'spiral seam')); } }
    else { const bd = []; [-1, 1].forEach((sy) => [0.5, -0.5].forEach((m) => { const e = new THREE.BoxGeometry(Math.hypot(L * 0.94, w * 0.94), 0.004, 0.006); e.rotateY(Math.atan2(w, L) * Math.sign(m)); e.translate(0, sy * (a + 0.001), 0); bd.push(e); })); g.add(mesh(merge(bd), 'galv', 'cross-breaking (stiffening)')); }
    [-1, 1].forEach((sg) => g.add(put(ductEnd(a, b, rd), sg * (L / 2 - 0.01), 0, 0)));
    if (win) { const e = []; const z1 = rd ? a * Math.cos(0.2 * Math.PI) : b, y1 = rd ? a * Math.sin(0.2 * Math.PI) : a * Math.tan(0.2 * Math.PI); [-1, 1].forEach((sg) => { e.push(new THREE.BoxGeometry(L * 0.44, 0.008, 0.008).translate(0, sg * y1, z1)); }); g.add(mesh(merge(e), 'section', 'window edge (cut)')); }
    if (ins) { g.add(loftDuct([-L / 2 + 0.03, -L * 0.25, L * 0.25, L / 2 - 0.03].map((x) => stX(x, a + ins, b + ins, rd ? 1 : 0)), 'clad', 'insulation', win ? winCut(1, 2) : null, !rd)); }
    airPath(g, anims, [[0.45, 0.35], [-0.05, 0.1], [-0.5, 0.4]].map(([y, z]) => [[v3(-L / 2, y * a, z * b), v3(L / 2, y * a, z * b)], c]), sm * 0.07, Math.min(0.16, sm * 0.6));
    mports.in = { pos: v3(-L / 2, 0, 0), dir: v3(-1, 0, 0) }; mports.out = { pos: v3(L / 2, 0, 0), dir: v3(1, 0, 0) };
    lab(sub, v3(0, a + ins + 0.06, 0), rd ? 'spiral duct Ø' + Math.round(w * 1000) : 'duct ' + Math.round(w * 1000) + ' × ' + Math.round(h * 1000), null); return { g, subLabels: sub, anims, mports };
  };

  /* duct fittings; inlet end at pos, air enters along +x. size rect [width, height] / round [diameter]; second size in params.to */
  B.duct_fitting = (p, s, q) => {
    const rd = q.shape === 'round', kind = ['elbow', 'tee', 'wye', 'reducer', 'transition', 'offset', 'cap'].includes(q.kind) ? q.kind : 'elbow', w = Math.max(0.05, num(s[0], rd ? 0.25 : 0.5)), h = rd ? w : Math.max(0.05, num(s[1], 0.3)), a = h / 2, b = w / 2, R1 = rd ? 1 : 0, win = q.window !== false, c = AIRCOL(q), sm = Math.min(a, b), to = Array.isArray(q.to) ? q.to : q.to ? [q.to] : [];
    const g = new THREE.Group(), sub = [], anims = [], mports = {}, r = sm * 0.07, sp = Math.min(0.16, sm * 0.6); mports.in = { pos: v3(0, 0, 0), dir: v3(-1, 0, 0) };
    const end = (pos, d, aa, bb, rnd) => { const e = ductEnd(aa, bb, rnd); e.position.copy(pos); e.quaternion.setFromUnitVectors(v3(1, 0, 0), d); g.add(e); }; end(v3(0.01, 0, 0), v3(-1, 0, 0), a, b, rd); let top = a;
    if (kind === 'elbow') {
      const A = clampN(num(q.angle, 90), 15, 90) * deg;
      if (q.vanes && !rd && A > 1.5) { // square mitred elbow with turning vanes
        const Le = h * 0.35 + a, st = [stX(0, a, b, 0), { c: v3(Le, 0, 0), u: v3(-1, 1, 0), v: v3(0, 0, 1), a, b, r: 0 }, { c: v3(Le, Le, 0), u: v3(-1, 0, 0), v: v3(0, 0, 1), a, b, r: 0 }]; g.add(loftDuct(st, 'galv', 'square elbow', win ? winCut(0, 2) : null, true));
        const vs = [], nv = Math.max(4, Math.round(h / 0.06)), rv = h * 0.16; for (let i = 1; i < nv; i++) { const t = -1 + (2 * i) / nv, v0 = new THREE.CylinderGeometry(rv, rv, 2 * b - 0.01, 8, 1, true, 0, Math.PI / 2); v0.rotateX(Math.PI / 2); v0.translate(Le - t * a - rv * 0.5, t * a + rv * 0.5 + 0, 0); vs.push(v0); }
        const vm = new THREE.Mesh(merge(vs), matD('steel')); vm.name = 'turning vanes'; g.add(vm); end(v3(Le, Le - 0.01, 0), v3(0, 1, 0), a, b, false); mports.out = { pos: v3(Le, Le, 0), dir: v3(0, 1, 0) };
        airPath(g, anims, [-0.55, 0, 0.55].map((t) => [roundPath([v3(0, t * a, b * 0.2), v3(Le - t * a, t * a, b * 0.2), v3(Le - t * a, Le, b * 0.2)], rv), c]), r, sp); lab(sub, v3(Le + a + 0.05, 0, 0), 'square elbow with turning vanes', null);
      } else {
        const Rc = num(q.radius, 0) || h * 1.0 + (rd ? h * 0.0 : 0), RR = Math.max(Rc, a * 1.1), n = rd ? 5 : 14, st = []; for (let i = 0; i <= n; i++) { const t = (A * i) / n; st.push({ c: v3(RR * Math.sin(t), RR - RR * Math.cos(t), 0), u: v3(-Math.sin(t), Math.cos(t), 0), v: v3(0, 0, 1), a, b, r: R1 }); }
        g.add(loftDuct(st, 'galv', rd ? 'segmented round elbow' : 'radius elbow', win ? winCut(rd ? 1 : 2, rd ? n - 1 : n - 2) : null, true)); if (rd) st.slice(1, -1).forEach((x) => { const t = new THREE.Mesh(new THREE.TorusGeometry(a + 0.001, 0.004, 5, 36, TAU * (win ? 0.6 : 1)), mat('galv')); t.name = 'segment seam'; t.position.copy(x.c); const m = new THREE.Matrix4().makeBasis(x.v, x.u, v3().crossVectors(x.v, x.u)); t.quaternion.setFromRotationMatrix(m); if (win) t.rotateZ(0.2 * TAU / 1 * 0.5 * 2); g.add(t); });
        const e0 = st[n], d = v3(Math.cos(A), Math.sin(A), 0); end(e0.c.clone().addScaledVector(d, -0.01), d, a, b, rd); mports.out = { pos: e0.c.clone(), dir: d };
        airPath(g, anims, [-0.55, 0, 0.5].map((t) => [st.map((x) => x.c.clone().addScaledVector(x.u, t * a).addScaledVector(x.v, b * 0.2)), c]), r, sp); lab(sub, v3(RR * 0.5 + a * 0.7, RR * 0.2 - a - 0.02, 0), (rd ? 'segmented elbow ' : 'radius elbow ') + Math.round(A / deg) + '°', null);
      }
    } else if (kind === 'tee' || kind === 'wye') {
      const aB = num(to[1], rd ? num(to[0], w) : num(to[1], h)) / 2, bB = Math.min(b, num(to[0], rd ? w : w) / 2), hb = rd ? bB : aB, ang = kind === 'wye' ? 45 * deg : 90 * deg, half = (hb / Math.sin(ang)) + 0.06, xb = half + 0.04, L = xb * 2 + (kind === 'wye' ? hb : 0), Lb = a / Math.sin(ang) + (kind === 'wye' ? hb * 1.2 : 0) + 0.16;
      const X = [0, 0.05, L - 0.05, L]; g.add(loftDuct(X.map((x) => stX(x, a, b, R1)), 'galv', 'main duct', win ? winCut(1, 2) : null, !rd)); const d = v3(Math.cos(ang), Math.sin(ang), 0), c0 = v3(xb, 0, 0), u = v3(-Math.sin(ang), Math.cos(ang), 0);
      const s0 = a * (rd ? 0.72 : 1) / Math.sin(ang); const bst = [s0, s0 + 0.04, Lb - 0.02, Lb].map((t) => ({ c: c0.clone().addScaledVector(d, t), u: u.clone(), v: v3(0, 0, 1), a: hb, b: bB, r: R1 })); bst[0] = Object.assign({}, bst[0], { c: c0.clone().addScaledVector(d, s0), u: v3(-1 / Math.sin(ang), 0, 0) }); g.add(loftDuct(bst, 'galv', 'branch duct', win ? winCut(1, 2) : null, !rd));
      end(v3(L - 0.01, 0, 0), v3(1, 0, 0), a, b, rd); end(c0.clone().addScaledVector(d, Lb - 0.01), d, hb, bB, rd); mports.out = { pos: v3(L, 0, 0), dir: v3(1, 0, 0) }; mports.branch = { pos: c0.clone().addScaledVector(d, Lb), dir: d.clone() };
      const zz = b * 0.2; airPath(g, anims, [[[v3(0, -0.5 * a, zz), v3(L, -0.5 * a, zz)], c], [[v3(0, -0.05 * a, zz), v3(L, -0.05 * a, zz)], c], [roundPath([v3(0, 0.45 * a, zz), c0.clone().add(v3(0.3 * a / Math.tan(ang), 0.45 * a, zz)), c0.clone().addScaledVector(d, Lb).add(v3(0, 0, zz))], a * 0.6), c]], r, sp); top = Lb * Math.sin(ang); lab(sub, v3(xb + hb, Lb * Math.sin(ang) * 0.9, 0), kind === 'wye' ? '45° branch (low loss)' : 'tee branch', null);
    } else {
      const rd2 = q.to_shape ? q.to_shape === 'round' : kind === 'transition' ? !rd : rd, w2 = num(to[0], kind === 'cap' || kind === 'offset' ? w : w * (kind === 'transition' && !rd ? Math.min(1, h / w) * 1 : 0.65)), h2 = rd2 ? w2 : num(to[1], rd ? w2 : kind === 'offset' || kind === 'cap' ? h : h * 0.8), a2 = h2 / 2, b2 = w2 / 2, off = kind === 'offset' ? num(q.offset, h * 1.1) : 0, L = kind === 'cap' ? 0.1 : Math.max(0.25, num(q.length, Math.max(1.6 * Math.abs(w - w2), 1.6 * Math.abs(h - h2), off ? off * 1.5 : 0.3)));
      const n = 12, st = []; for (let i = 0; i <= n; i++) { const t = i / n, e = off ? ez(t) : t, k0 = kind === 'cap' ? 0 : 1; st.push({ c: v3(L * t, off * e, 0), u: v3(0, 1, 0), v: v3(0, 0, 1), a: a + (a2 - a) * t * k0, b: b + (b2 - b) * t * k0, r: R1 + ((rd2 ? 1 : 0) - R1) * t }); }
      g.add(loftDuct(st, 'galv', kind, win && kind !== 'cap' ? winCut(3, 9) : null, !(rd && rd2)));
      if (kind === 'cap') { g.add(put(rd ? cyl(a, 0.006, 'x', 'galv', 'end cap', 36) : box(0.006, h, w, 'galv', 'end cap'), L, 0, 0)); lab(sub, v3(L, a + 0.05, 0), 'end cap', null); }
      else { end(v3(L - 0.01, off, 0), v3(1, 0, 0), a2, b2, rd2); mports.out = { pos: v3(L, off, 0), dir: v3(1, 0, 0) }; airPath(g, anims, [-0.5, 0.05, 0.55].map((t) => [st.map((x) => x.c.clone().add(v3(0, t * x.a, x.b * 0.2))), c]), r, sp); lab(sub, v3(L / 2, off / 2 + a + 0.06, 0), kind === 'offset' ? 'offset (S-piece)' : rd !== rd2 ? (rd ? 'round-to-rectangular transition' : 'rectangular-to-round transition') : 'reducer', null); }
    }
    return { g, subLabels: sub, anims, mports };
  };

  /* dampers: pos = centre, air along +x. size rect [width, height] / round [diameter] */
  B.damper = (p, s, q) => {
    const kind = ['volume', 'motorized', 'fire', 'smoke', 'backdraft'].includes(q.kind) ? q.kind : /motor/.test(q.kind || '') ? 'motorized' : 'volume', rd = q.shape === 'round' && kind !== 'fire', w = Math.max(0.08, num(s[0], rd ? 0.25 : 0.5)), h = rd ? w : Math.max(0.08, num(s[1], 0.4)), a = h / 2, b = w / 2, fire = kind === 'fire' || kind === 'smoke', L = num(q.length, fire ? 0.36 : rd ? 0.3 : 0.22);
    const g = new THREE.Group(), sub = [], anims = [], solid = [], mports = {}, sm = Math.min(a, b), c = AIRCOL(q), T4 = 0.004;
    if (rd) g.add(loftDuct([-L / 2, -L * 0.3, L * 0.3, L / 2].map((x) => stX(x, a, a, 1)), 'galv', 'damper casing', q.window === false ? null : winCut(1, 2), false)); else [[L, T4, w, 0, a, 0], [L, T4, w, 0, -a, 0], [L, h, T4, 0, 0, -b]].concat(q.window === false ? [[L, h, T4, 0, 0, b]] : []).forEach(([x, y, z, X, Y, Z]) => g.add(put(box(x, y, z, 'galv', 'damper casing'), X, Y, Z)));
    [-1, 1].forEach((sg) => g.add(put(ductEnd(a, b, rd), sg * (L / 2 - 0.01), 0, 0)));
    const lanes = [[0.5, 0.45], [0, -0.1], [-0.5, 0.45]], ext = Math.max(0.3, h * 0.6); let fl = null;
    if (!fire) {
      const bd = kind === 'backdraft', n = rd ? 1 : Math.max(2, Math.round(h / 0.11)); let bl;
      if (rd) { const d = new THREE.Group(); d.name = 'damper blade (turns)'; d.userData.sg = 1; d.add(cyl(a * 0.97, 0.004, 'x', 'steel', 'round blade', 36)); d.add(cyl(0.006, w + 0.08, 'z', 'dark', 'spindle', 10)); g.add(d); bl = [d]; }
      else bl = bladeSet(g, w - 0.012, h - 0.01, n, 0, !bd && q.blades !== 'parallel', 'alu', 'damper blade');
      solid.push(...bl); const pose = bd ? (u) => 1.15 * ramp([[0, 0], [0.15, 0], [0.3, 1], [0.75, 1], [0.9, 0], [1, 0]])(u) : (u) => 1.35 - 0.95 * ramp([[0, 0], [0.4, 1], [0.6, 1], [1, 0]])(u);
      anims.push(keyAnim(bl.map((x) => ({ node: x, rz: (u) => x.userData.sg * (pose(u) - pose(0)) })))); bl.forEach((x) => { x.rotation.z = x.userData.sg * pose(0); });
      // linkage / drive on the front side
      const zf = b + 0.035; if (!rd) { const ch = h / n; const rod = put(box(0.012, h - ch, 0.006, 'dark', 'linkage bar'), 0.03, 0, -zf + 0.01); g.add(rod); for (let i = 0; i < n; i++) g.add(put(box(0.05, 0.014, 0.006, 'dark', 'crank arm'), 0.012, -a + ch * (i + 0.5), -zf + 0.016)); }
      if (kind === 'motorized') { g.add(put(box(0.085, 0.17, 0.065, 'nylon', 'electric actuator'), 0, rd ? 0.02 : -a + h / n / 2 + 0.03, -zf - 0.03)); g.add(put(box(0.04, 0.03, 0.02, 'dark', 'spindle clamp'), 0, rd ? 0 : -a + h / n / 2, -zf - 0.07)); lab(sub, v3(0, rd ? 0 : -a * 0.5, -zf - 0.1), 'actuator (0–10 V / on–off)', null); }
      else if (!bd) { const qd = new THREE.Mesh(new THREE.CircleGeometry(0.06, 16, 0, Math.PI / 2), matD('galv')); qd.name = 'locking quadrant'; const y0 = rd ? 0 : -a + h / n / 2; g.add(put(qd, 0, y0, b + 0.02)); const hn = new THREE.Group(); hn.name = 'hand lever (turns)'; hn.add(put(box(0.11, 0.014, 0.005, 'red', 'hand lever'), 0.045, 0, 0)); hn.add(put(mesh(hexGeo(0.012, 0.008).rotateX(Math.PI / 2), 'dark', 'lock nut'), 0, 0, 0.006)); put(hn, 0, y0, b + 0.026); hn.rotation.z = pose(0); g.add(hn); anims.push(keyAnim([{ node: hn, rz: (u) => pose(u) - pose(0) }])); lab(sub, v3(0.08, y0 + 0.07, b + 0.03), 'hand quadrant (set and lock for balancing)', null); }
      fl = new THREE.Group(); lab(sub, v3(0, a + 0.07, 0), { volume: 'volume control damper', motorized: 'motorised control damper', backdraft: 'backdraft (gravity) damper: opens with the air, shuts on reverse flow' }[kind] + (rd || bd ? '' : q.blades === 'parallel' ? ' (parallel blades)' : ' (opposed blades)'), null);
      lanes.forEach(([y, z]) => { const d = new THREE.Group(); d.name = 'air flow'; g.add(d); anims.push(flowDots(d, [v3(-L / 2 - ext, y * a, z * b), v3(L / 2 + ext, y * a, z * b)], LINC(c), LINC(c), 1, sm * 0.06, sm * 0.45, 'air', 3)); if (bd) anims.push(keyAnim([{ node: d, s: (u) => (pose(u) > 0.5 ? 1 : 1e-3) }])); });
    } else {
      // wall (cut) around the damper
      if (q.wall !== false) { const ww = w + 0.5, wh = h + 0.5; const wl = framePanel(ww, wh, 0.15, 0, 0, h + 0.07, w + 0.07, 'brick', 'fire-rated wall'); g.add(wl); const ms = framePanel(w + 0.07, h + 0.07, 0.149, 0, 0, h + 0.005, w + 0.005, 'concrete', 'mortar / fire stopping'); g.add(ms); [-1, 1].forEach((sg) => { const an = framePanel(w + 0.16, h + 0.16, 0.004, 0, 0, h + 0.01, w + 0.01, 'galv', 'retaining angle'); an.position.x = sg * 0.078; g.add(an); }); lab(sub, v3(0, wh / 2 + 0.05, 0), 'fire-rated wall: the damper closes the opening', null); }
      const U = 0.45, shut = ramp([[0, 0], [U, 0], [U + 0.1, 1], [0.94, 1], [1, 0]]); const fire0 = new THREE.Group(); fire0.name = 'fire side'; g.add(fire0);
      if (kind === 'fire') {
        // curtain of interlocking blades folded in the head; released by the fusible link
        const n = Math.max(6, Math.round(h / 0.05)), ch = h / n, cur = []; for (let i = 0; i < n; i++) { const bl = new THREE.Group(); bl.name = 'curtain blade ' + (i + 1) + ' (drops)'; const y1 = a - ch * (i + 0.5), y0 = a - 0.012 - ((n - i) % 2) * 0.004 - (i * 0.05) / n; bl.position.set((i % 2 ? 1 : -1) * 0.004, y0, 0); bl.add(put(box(0.004, ch * 1.04, w - 0.02, i === n - 1 ? 'dark' : 'steel', 'curtain blade'), 0, 0, 0)); bl.userData = { y0, y1 }; bl.scale.y = 0.12; g.add(bl); cur.push(bl); solid.push(bl); }
        anims.push({ clip: 'run', make: (T) => { const N = 96, ts = [], out = []; for (let i = 0; i <= N; i++) ts.push((i / N) * T); cur.forEach((bl) => { const pv = [], sv = []; ts.forEach((t) => { const k = shut(t / T); pv.push(bl.position.x, bl.userData.y0 + (bl.userData.y1 - bl.userData.y0) * k, 0); sv.push(1, 0.12 + 0.88 * k, 1); }); out.push(new THREE.VectorKeyframeTrack(bl.uuid + '.position', ts, pv), new THREE.VectorKeyframeTrack(bl.uuid + '.scale', ts, sv)); }); return out; } });
        const fk = new THREE.Group(); fk.name = 'fusible link 72 °C (melts)'; put(fk, 0.0, a - 0.09, b * 0.25); fk.add(box(0.012, 0.05, 0.022, 'brassM', 'fusible link')); fk.add(put(box(0.004, 0.06, 0.006, 'dark', 'link hook'), 0, 0.04, 0)); g.add(fk); anims.push(keyAnim([{ node: fk, s: (u) => (u > U && u < 0.95 ? 1e-3 : 1) }])); [-1, 1].forEach((sg) => g.add(put(box(0.03, h, 0.012, 'galv', 'blade guide'), 0, 0, sg * (b - 0.008)))); lab(sub, v3(0.02, a - 0.1, b * 0.6), 'fusible link melts (about 72 °C) → curtain drops', null);
      } else {
        const n = Math.max(1, Math.round(h / 0.22)), bl = bladeSet(g, w - 0.012, h - 0.01, n, Math.PI / 2, true, 'steel', 'insulated fire blade'); solid.push(...bl); anims.push(keyAnim(bl.map((x) => ({ node: x, rz: (u) => -x.userData.sg * (Math.PI / 2) * shut(u) })))); g.add(put(box(0.1, 0.2, 0.08, 'red', 'spring-return actuator'), L / 2 - 0.02, 0, -b - 0.06)); g.add(put(cyl(0.012, 0.05, 'y', 'brassM', 'thermal fuse 72 °C'), L / 2 - 0.05, a + 0.03, 0)); lab(sub, v3(L / 2, 0, -b - 0.12), 'spring-return actuator + thermal fuse', null);
      }
      [0.35, -0.3].forEach((zz, i) => { const fg = B.flame(p, [h * 0.75, h * 0.35], { fuel: 'oil' }); fg.g.position.set(-L / 2 - 0.1 - i * 0.08, -a, zz * w); fg.g.name = 'fire'; fire0.add(fg.g); }); const fb = fire0.children.slice(); anims.push(keyAnim(fb.map((x, i) => ({ node: x, s: (u) => { const r = ramp([[0, 0], [0.22, 0], [0.4, 1], [0.92, 1], [0.97, 0], [1, 0]])(u); return r < 0.02 ? 1e-3 : r * (0.9 + 0.12 * Math.sin(TAU * 9 * u + i * 2)); } }))));
      fire0.children.forEach((x) => x.scale.setScalar(1e-3));
      lanes.forEach(([y, z]) => { const d = new THREE.Group(); d.name = 'air flow'; g.add(d); anims.push(flowDots(d, [v3(-L / 2 - ext, y * a * 0.8, z * b), v3(L / 2 + ext, y * a * 0.8, z * b)], LINC(c), LINC(c), 1, sm * 0.06, sm * 0.45, 'air', 3)); anims.push(keyAnim([{ node: d, s: (u) => (shut(u) < 0.3 ? 1 : 1e-3) }])); });
      lab(sub, v3(-L / 2 - 0.1, a * 0.4, b), 'fire side', null);
    }
    mports.in = { pos: v3(-L / 2, 0, 0), dir: v3(-1, 0, 0) }; mports.out = { pos: v3(L / 2, 0, 0), dir: v3(1, 0, 0) };
    return { g, subLabels: sub, anims, solid, mports };
  };

  /* diffusers and grilles. Ceiling kinds: pos = centre of the face at ceiling level, air leaves downwards / sideways. Wall grilles: face towards +z */
  B.air_terminal = (p, s, q) => {
    const KN = { square: 'square', four_way: 'square', '4_way': 'square', round: 'round', circular: 'round', linear: 'linear', slot: 'linear', linear_slot: 'linear', bar: 'linear', swirl: 'swirl', vortex: 'swirl', supply_grille: 'grille', grille: 'grille', register: 'grille', return_grille: 'return', return: 'return', eggcrate: 'return', egg_crate: 'return', jet: 'jet', nozzle: 'jet' }, kind = KN[String(q.kind || 'square').toLowerCase().replace(/[\s-]+/g, '_')] || 'square';
    const g = new THREE.Group(), sub = [], anims = [], mports = {}, PW = 'whitePaint', c = AIRCOL(q); const dn = num(q.neck, 0), tr = 0.011; const path = (l, cA) => airPath(g, anims, l.map((x) => [x, cA || c]), tr, 0.085);
    if (['square', 'round', 'swirl'].includes(kind)) {
      const A = Math.max(0.15, num(s[0], 0.595)), D = dn || A * 0.42, sq = kind !== 'round', seg = sq ? 4 : 40, R = (a) => (sq ? a / Math.SQRT2 : a / 2), cone = (a0, a1, y0, y1, nm) => { const ge = new THREE.CylinderGeometry(R(a0), R(a1), y0 - y1, seg, 1, true); if (sq) ge.rotateY(Math.PI / 4); const m = new THREE.Mesh(sq ? ge.toNonIndexed() : ge, matD(PW)); if (sq) m.geometry.computeVertexNormals(); m.name = nm; m.position.y = (y0 + y1) / 2; g.add(m); };
      if (kind === 'swirl') {
        const sh = new THREE.Shape(); sh.moveTo(-A / 2, -A / 2); sh.lineTo(A / 2, -A / 2); sh.lineTo(A / 2, A / 2); sh.lineTo(-A / 2, A / 2); sh.closePath(); const nS = 24, r0 = A * 0.15, r1 = A * 0.42, vn = []; for (let i = 0; i < nS; i++) { const t = (i / nS) * TAU, h = new THREE.Path(), wd = 0.008 * (A / 0.6), pt = (r, o) => [r * Math.cos(t) - o * Math.sin(t), r * Math.sin(t) + o * Math.cos(t)]; const P = [pt(r0, -wd), pt(r1, -wd * 1.8), pt(r1, wd * 1.8), pt(r0, wd)]; h.moveTo(...P[0]); h.lineTo(...P[3]); h.lineTo(...P[2]); h.lineTo(...P[1]); h.closePath(); sh.holes.push(h); const v = new THREE.BoxGeometry(r1 - r0, 0.02, 0.0025); v.rotateX(0.9); v.translate((r0 + r1) / 2, 0.008, 0); v.rotateY(t); vn.push(v); }
        const ge = new THREE.ExtrudeGeometry(sh, { depth: 0.003, bevelEnabled: false }); ge.rotateX(-Math.PI / 2); g.add(mesh(ge, PW, 'swirl face plate')); g.add(mesh(merge(vn), 'plasticDark', 'adjustable swirl vanes'));
        path([0, 1, 2, 3, 4, 5].map((i) => { const o = []; for (let j = 0; j <= 24; j++) { const t = j / 24, th = (i / 6) * TAU + t * 2.6, r = A * (0.2 + t * 1.15); o.push(v3(r * Math.cos(th), -0.02 - 0.22 * A * Math.sin(t * Math.PI * 0.6) - 0.1 * t, r * Math.sin(th))); } return o; })); lab(sub, v3(A * 0.4, -0.03, A * 0.4), 'swirl diffuser: fast mixing with the room air', null);
      } else {
        cone(A * 0.985, A, 0.004, 0, 'face frame'); const n = kind === 'round' ? 4 : 4; for (let i = 0; i < n; i++) { const o = A * (0.94 - i * 0.23), dr = A * 0.15; cone(Math.max(0.02, o - dr), o, 0.052 + i * 0.004, 0.002 - i * 0.004, sq ? 'louvre ring ' + (i + 1) : 'cone ring ' + (i + 1)); } const pl = sq ? box(A * 0.12, 0.003, A * 0.12, PW, 'centre plate') : cyl(A * 0.07, 0.003, 'y', PW, 'centre plate', 24); g.add(put(pl, 0, -0.006, 0));
        if (sq) { [[0, 1], [1, 0]].forEach(([a, b]) => [-1, 1].forEach((sg) => g.add(put(box(a ? 0.03 : A, 0.003, a ? A : 0.03, PW, 'face frame'), a * sg * (A / 2 - 0.015), 0, b * sg * (A / 2 - 0.015))))); }
        const dirs = sq ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : [0, 1, 2, 3, 4, 5].map((i) => [Math.cos((i * TAU) / 6), Math.sin((i * TAU) / 6)]); path([].concat(...dirs.map(([x, z]) => (sq ? [-0.25, 0.25] : [0]).map((o) => [v3(x * D * 0.2 + z * o * D, 0.2, z * D * 0.2 + x * o * D), v3(x * A * 0.25 + z * o * A * 0.6, 0.05, z * A * 0.25 + x * o * A * 0.6), v3(x * A * 0.5 + z * o * A, -0.02, z * A * 0.5 + x * o * A), v3(x * A * 1.3 + z * o * A * 1.4, -0.05, z * A * 1.3 + x * o * A * 1.4)])))); lab(sub, v3(A * 0.45, -0.03, A * 0.45), sq ? 'four-way ceiling diffuser' : 'round cone diffuser', null); }
      const yN = kind === 'swirl' ? 0.2 : 0.16; // neck / plenum
      if (q.plenum || kind === 'swirl') { const pb = A * 0.92; [[pb, 0.004, pb, 0, yN + 0.1, 0], [0.004, yN + 0.09, pb, pb / 2, (yN + 0.1) / 2 + 0.004, 0], [0.004, yN + 0.09, pb, -pb / 2, (yN + 0.1) / 2 + 0.004, 0], [pb, yN + 0.09, 0.004, 0, (yN + 0.1) / 2 + 0.004, -pb / 2]].forEach(([a, b, d, x, y, z]) => g.add(put(box(a, b, d, 'galv', 'plenum box'), x, y, z))); const Dn = Math.min(D, yN); g.add(put(cyl(Dn / 2, 0.12, 'x', 'galv', 'side spigot', 32), -pb / 2 - 0.06, yN * 0.55, 0)); mports.neck = { pos: v3(-pb / 2 - 0.12, yN * 0.55, 0), dir: v3(-1, 0, 0) }; lab(sub, v3(-pb * 0.3, yN + 0.14, 0), 'plenum box (front open)', null); }
      else { const m = new THREE.Mesh(new THREE.CylinderGeometry(D / 2, D / 2, yN - 0.04, 36, 1, true), matD('galv')); m.name = 'neck'; g.add(put(m, 0, 0.04 + (yN - 0.04) / 2, 0)); const hd = new THREE.Mesh(new THREE.CylinderGeometry(D / 2, R(A * 0.94), 0.03, sq ? 4 : 36, 1, true), matD('galv')); hd.geometry.rotateY(sq ? Math.PI / 4 : 0); hd.name = 'back pan'; g.add(put(hd, 0, 0.066, 0)); const t = new THREE.Mesh(new THREE.TorusGeometry(D / 2 + 0.002, 0.004, 6, 36), mat('galv')); t.rotation.x = Math.PI / 2; g.add(put(t, 0, yN - 0.02, 0)); mports.neck = { pos: v3(0, yN, 0), dir: v3(0, 1, 0) }; }
    } else if (kind === 'linear') {
      const L = Math.max(0.3, num(s[0], 1.2)), nS = Math.round(clampN(num(q.slots, 2), 1, 6)), pw = 0.032, Wd = nS * pw + 0.03; [-1, 1].forEach((sg) => { g.add(put(box(L, 0.004, 0.018, PW, 'border frame'), 0, 0, sg * (Wd / 2 + 0.004))); g.add(put(box(0.004, 0.06, Wd, PW, 'end cap'), sg * L / 2, 0.03, 0)); }); for (let i = 0; i <= nS; i++) g.add(put(box(L, 0.05, 0.008, PW, 'slot rail'), 0, 0.025, -nS * pw / 2 + i * pw)); for (let i = 0; i < nS; i++) { const rl = box(L, 0.006, 0.018, 'plasticDark', 'deflection blade'); rl.rotation.x = i % 2 ? 0.7 : -0.7; g.add(put(rl, 0, 0.02, -nS * pw / 2 + (i + 0.5) * pw)); }
      const ph = 0.24; [[L, 0.004, 0.14, 0, ph + 0.06, 0], [L, ph, 0.004, 0, 0.06 + ph / 2, -0.07], [0.004, ph, 0.14, L / 2, 0.06 + ph / 2, 0], [0.004, ph, 0.14, -L / 2, 0.06 + ph / 2, 0]].forEach(([a, b, d, x, y, z]) => g.add(put(box(a, b, d, 'galv', 'plenum box'), x, y, z))); const Dn = dn || 0.16; g.add(put(cyl(Dn / 2, 0.12, 'z', 'galv', 'spigot', 32), 0, 0.06 + ph * 0.6, -0.13)); mports.neck = { pos: v3(0, 0.06 + ph * 0.6, -0.19), dir: v3(0, 0, -1) };
      path([-0.4, -0.2, 0, 0.2, 0.4].map((f, i) => [v3(f * L * 0.3, 0.2, 0), v3(f * L, 0.05, 0), v3(f * L, -0.02, (i % 2 ? -1 : 1) * 0.03), v3(f * L, -0.05, (i % 2 ? -1 : 1) * 0.75)])); lab(sub, v3(L * 0.35, -0.03, 0.06), 'linear slot diffuser, ' + nS + ' slots', null); lab(sub, v3(-L * 0.3, ph + 0.1, 0), 'plenum (front open)', null);
    } else if (kind === 'jet') {
      const D = Math.max(0.05, num(s[0], 0.25)); const j = new THREE.Group(); j.name = 'ball-type jet nozzle'; g.add(j); j.add(revCut([[D * 0.5, 0], [D * 0.95, 0], [D * 0.95, 0.012], [D * 0.78, 0.02], [D * 0.78, 0.05], [D * 0.74, 0.05]], PW, 'mounting ring', 'none')); const noz = new THREE.Mesh(new THREE.LatheGeometry([[D * 0.72, -0.1 * 1], [D * 0.73, 0], [D * 0.66, D * 0.25], [D * 0.52, D * 0.5], [D * 0.5, D * 0.62]].map(([r, y]) => new THREE.Vector2(r, y)), 40), matD(PW)); noz.name = 'nozzle (turns to aim)'; j.add(noz); j.rotation.x = Math.PI / 2; g.add(put(cyl(D * 0.72, 0.004, 'z', 'galv', 'duct connection', 36), 0, 0, -0.1)); mports.neck = { pos: v3(0, 0, -0.1), dir: v3(0, 0, -1) };
      path([[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]].map(([x, y]) => [v3(x * D, y * D, 0), v3(x * D, y * D, D * 0.6), v3(x * D * 1.8, y * D * 1.8 - 0.02, D * 6)])); lab(sub, v3(0, D * 1.05, 0.05), 'jet nozzle: long throw (halls, atria)', null);
    } else {
      const W = Math.max(0.1, num(s[0], kind === 'return' ? 0.595 : 0.4)), H = Math.max(0.08, num(s[1], kind === 'return' ? 0.595 : 0.2)), G = new THREE.Group(); G.name = kind === 'return' ? 'egg-crate return grille' : 'double-deflection grille'; g.add(G); const fr = 0.028; [[W + 2 * fr, fr, 0, H / 2 + fr / 2], [W + 2 * fr, fr, 0, -H / 2 - fr / 2], [fr, H, W / 2 + fr / 2, 0], [fr, H, -W / 2 - fr / 2, 0]].forEach(([a, b, x, y]) => G.add(put(box(a, b, 0.006, PW, 'border frame'), x, y, 0.003))); [[W, 0.003, 0, H / 2], [W, 0.003, 0, -H / 2]].forEach(([a, b, x, y]) => G.add(put(box(a, b, 0.08, 'galv', 'sleeve'), x, y, -0.04))); [-1, 1].forEach((sg) => G.add(put(box(0.003, H, 0.08, 'galv', 'sleeve'), sg * W / 2, 0, -0.04)));
      const vv = [], hh = []; if (kind === 'return') { const pt = 0.0135 * Math.max(1, W / 0.45); for (let x = -W / 2 + pt; x < W / 2; x += pt) vv.push(new THREE.BoxGeometry(0.001, H, 0.013).translate(x, 0, 0)); for (let y = -H / 2 + pt; y < H / 2; y += pt) hh.push(new THREE.BoxGeometry(W, 0.001, 0.013).translate(0, y, 0)); }
      else { for (let y = -H / 2 + 0.0125; y < H / 2; y += 0.02) hh.push(new THREE.BoxGeometry(W, 0.002, 0.018).translate(0, y, -0.006)); for (let x = -W / 2 + 0.0125; x < W / 2; x += 0.02) { const t = x / (W / 2); const b0 = new THREE.BoxGeometry(0.002, H, 0.018); b0.rotateY(t * 0.45); b0.translate(x, 0, -0.032); vv.push(b0); } }
      G.add(mesh(merge(vv), PW, 'vertical blades'), mesh(merge(hh), PW, 'horizontal blades'));
      if (kind === 'return') { G.rotation.x = Math.PI / 2; mports.neck = { pos: v3(0, 0.08, 0), dir: v3(0, 1, 0) }; const c2 = q.air ? c : AIRC.ret; path([[1, 0.3], [-1, -0.3], [0.3, 1], [-0.3, -1], [0.1, 0.1]].map(([x, z]) => [v3(x * W * 1.1, -0.35, z * H * 1.1), v3(x * W * 0.4, -0.08, z * H * 0.4), v3(x * W * 0.3, 0.16, z * H * 0.3)]), c2); lab(sub, v3(W * 0.4, -0.03, H * 0.5), 'egg-crate return grille', null); }
      else { const ob = []; for (let i = 0; i < 6; i++) { const b = new THREE.BoxGeometry(W * 0.98, 0.002, H / 6); b.rotateX((i % 2 ? 1 : -1) * 0.5); b.translate(0, -H / 2 + (H / 6) * (i + 0.5), -0.1); ob.push(b); } G.add(mesh(merge(ob), 'dark', 'opposed-blade volume damper')); mports.neck = { pos: v3(0, 0, -0.14), dir: v3(0, 0, -1) }; path([-0.8, -0.4, 0, 0.4, 0.8].map((f) => [v3(f * W * 0.45, (f % 0.8 ? 0.2 : -0.2) * H, -0.2), v3(f * W * 0.45, (f % 0.8 ? 0.2 : -0.2) * H, 0.01), v3(f * W * 1.3, (f % 0.8 ? 0.3 : -0.2) * H, 1.1)])); lab(sub, v3(0, H / 2 + 0.07, 0.02), 'double-deflection supply grille: front blades up / down, rear blades left / right', null); }
    }
    return { g, subLabels: sub, anims, mports };
  };

  /* VAV box: nominal drawn for a Ø250 inlet, scaled. Air along +x, pos = centre */
  B.vav_box = (p, s, q) => {
    const D0 = Math.max(0.08, num(s[0], 0.25)), k = D0 / 0.25, rh = q.reheat !== false, K = kit(k, 'VAV box (scale)'), { S } = K, LB = 0.75, Wb = 0.5, Hb = 0.36, xL = -LB / 2, open = q.cutaway !== false, t = 0.025;
    [[LB, t, Wb, 0, Hb / 2 - t / 2, 0], [LB, t, Wb, 0, -Hb / 2 + t / 2, 0], [LB, Hb, t, 0, 0, -Wb / 2 + t / 2]].concat(open ? [] : [[LB, Hb, t, 0, 0, Wb / 2 - t / 2]]).forEach(([a, b, c, x, y, z]) => K.add(box(a, b, c, 'galv', 'casing (acoustic lining)'), x, y, z)); if (open) [-1, 1].forEach((sg) => K.add(box(LB, t, 0.004, 'section', 'lined casing (cut)'), 0, sg * (Hb / 2 - t / 2), Wb / 2)); const hp = holePanel(Wb, Hb, 0.125, t, 'galv', 'inlet panel'); K.add(hp, xL + t / 2, 0, 0);
    // inlet spigot with a window, flow cross, butterfly damper
    S.add(loftDuct([xL - 0.3, xL - 0.24, xL + 0.0, xL + 0.12].map((x) => stX(x, 0.125, 0.125, 1)), 'galv', 'round inlet', open ? winCut(1, 3) : null, false)); K.add(ductEnd(0.125, 0.125, true), xL - 0.29, 0, 0);
    { const cr = new THREE.Group(); cr.name = 'flow cross (averaging Δp sensor)'; cr.add(cyl(0.006, 0.24, 'y', 'alu', 'sensor tube', 10), cyl(0.006, 0.24, 'z', 'alu', 'sensor tube', 10)); K.add(cr, xL - 0.18, 0, 0); ['red', 'nylon'].forEach((c, i) => S.add(tubeAlong([v3(xL - 0.18 + i * 0.015, 0.12, -0.02), v3(xL - 0.18 + i * 0.015, 0.17, -0.02), v3(xL - 0.18 + i * 0.015, 0.21, -0.1), v3(xL + 0.1 + i * 0.015, 0.21, -0.12), v3(xL + 0.1 + i * 0.015, 0.19, -0.12)], 0.003, c, 'Δp tube', 0.02, 8))); }
    const bl = new THREE.Group(); bl.name = 'damper blade (turns)'; bl.add(cyl(0.121, 0.004, 'x', 'steel', 'damper blade', 36), cyl(0.007, 0.36, 'z', 'dark', 'damper shaft', 10)); K.add(bl, xL + 0.02, 0, 0); K.solid.push(bl);
    const op = ramp([[0, 0], [0.12, 0], [0.45, 1], [0.6, 1], [0.95, 0], [1, 0]]); K.anims.push(keyAnim([{ node: bl, rz: (u) => -1.1 * op(u) }])); bl.rotation.z = 1.25;
    const cb = ctrlBox(0.2, 0.14, 0.07, 'whitePaint'); K.add(cb, xL + 0.16, Hb / 2 + 0.07, -0.12); K.add(box(0.1, 0.07, 0.1, 'nylon', 'damper actuator'), xL + 0.02, 0, -Wb / 2 - 0.05);
    if (rh) { const c = finCoil(Wb - 0.02, Hb - 0.06, 2, 'hhw', { name: 'reheat coil', px: 0.035, py: 0.045, end: 0.045, rh: 0.013, pitch: 0.012 }); K.add(c.g, 0.22, 0, 0); [[c.xs[1], -0.1, 'hw_in'], [c.xs[0], 0.1, 'hw_out']].forEach(([x, y, n]) => { K.add(cyl(0.012, 0.16, 'z', 'hhw', n === 'hw_in' ? 'hot water in' : 'hot water out', 12), 0.22 + x, y, c.zh + 0.07); K.port(n, 0.22 + x, y, c.zh + 0.15, 0, 0, 1); }); const cv = ctrlValve(0.011); K.add(cv, 0.22 + c.xs[1], -0.1, c.zh + 0.09); cv.rotation.x = -Math.PI / 2; K.L(0.22, 0.14, Wb / 2, 'hot-water reheat coil + valve'); }
    K.add(framePanel(Wb, Hb, t, 0, 0, Hb * 0.7, Wb * 0.8, 'galv', 'outlet panel'), LB / 2 - t / 2, 0, 0); S.add(loftDuct([LB / 2, LB / 2 + 0.12].map((x) => stX(x, Hb * 0.35, Wb * 0.4, 0)), 'galv', 'outlet collar', null, true)); K.add(ductEnd(Hb * 0.35, Wb * 0.4, false), LB / 2 + 0.11, 0, 0);
    [[0.05, 0.05], [-0.05, 0.03], [0.0, -0.07]].forEach(([y, z], i) => { const d1 = K.dots([v3(xL - 0.5, y, z), v3(xL - 0.02, y, z)], AIRC.cold, AIRC.cold, 1, 0.009, 0.055, 'air', 3), d2 = K.dots([v3(xL + 0.04, y * 1.5, z), v3(-0.05, y * 2, z * 2.2), v3(0.16, y * 2, z * 2.4)], AIRC.cold, AIRC.cold, 1, 0.009, 0.055, 'air', 3), d3 = K.dots([v3(0.28, y * 2, z * 2.4), v3(LB / 2 + 0.4, y * 1.8, z * 2)], rh ? AIRC.warm : AIRC.cold, rh ? AIRC.pre : AIRC.cold, 1, 0.009, 0.055, 'air', 3); if (i) [d1, d2, d3].forEach((d) => K.anims.push(keyAnim([{ node: d, s: (u) => (op(u) > i * 0.3 ? 1 : 1e-3) }]))); });
    [-1, 1].forEach((a) => [-1, 1].forEach((b) => K.add(box(0.04, 0.004, 0.05, 'steel', 'hanger bracket'), a * LB * 0.42, Hb / 2 - 0.002, b * (Wb / 2 + 0.02))));
    K.port('in', xL - 0.3, 0, 0, -1, 0, 0); K.port('out', LB / 2 + 0.12, 0, 0, 1, 0, 0); K.L(xL - 0.2, -0.16, 0.12, 'flow cross measures the air flow'); K.L(xL + 0.02, 0.17, 0.14, 'damper: room thermostat opens it for more cooling'); K.L(xL + 0.16, Hb / 2 + 0.18, -0.12, 'VAV controller + actuator'); return K.out();
  };

  /* fan coil unit: horizontal (ceiling concealed, air +x) or 4-way cassette. size [length / panel side] */
  const scrollFan = (R, w, cutFront) => { // centrifugal scroll about z, outlet towards +x at the top
    const g = new THREE.Group(); g.name = 'scroll housing'; const pts = [], n = 36; for (let i = 0; i <= n; i++) { const t = i / n, a = (30 - 300 * t) * deg, r = R * (1.12 + 0.55 * t); pts.push([r * Math.cos(a), r * Math.sin(a)]); } const last = pts[n], x1 = R * 1.75; pts.push([x1, last[1]]); const yT = pts[0][1]; pts.push([x1, yT]);
    const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); const hp = new THREE.Path(); hp.absarc(0, 0, R * 0.8, 0, TAU, true); sh.holes.push(hp); (cutFront ? [-1] : [-1, 1]).forEach((sg) => { const f = new THREE.Mesh(new THREE.ShapeGeometry(sh, 24), matD('galv')); f.position.z = (sg * w) / 2; f.name = 'housing side (inlet ring)'; g.add(f); });
    const wrap = []; for (let i = 0; i < n + 1; i++) { const [a, b] = pts[i], [c, d] = pts[i + 1]; [[a, b, 1], [a, b, -1], [c, d, -1], [a, b, 1], [c, d, -1], [c, d, 1]].forEach(([x, y, s0]) => wrap.push(x, y, (s0 * w) / 2)); } const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(wrap, 3)); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, matD('galv')); m.name = 'scroll (volute)'; g.add(m);
    if (cutFront) { const e = pts.slice(0, n + 2).map(([x, y]) => v3(x, y, w / 2)); g.add(mesh(sweep(e, R * 0.02, 6), 'section', 'housing (cut edge)')); }
    const wh = new THREE.Group(); wh.name = 'forward-curved wheel (turning)'; const bs = [], nb = 36; for (let i = 0; i < nb; i++) { const b = new THREE.BoxGeometry(R * 0.2, R * 0.02, w * 0.92); b.rotateZ(0.7); b.translate(R * 0.88, 0, 0); b.rotateZ((i / nb) * TAU); bs.push(b); } wh.add(mesh(merge(bs), 'galv', 'wheel blades')); wh.add(put(cyl(R * 0.95, w * 0.02, 'z', 'steel', 'centre disc', 32), 0, 0, 0)); [-1, 1].forEach((sg) => { const r = new THREE.Mesh(new THREE.TorusGeometry(R * 0.95, R * 0.02, 5, 36), mat('steel')); r.position.z = sg * w * 0.46; r.name = 'rim'; wh.add(r); }); g.add(wh); return { g, wh, yT, yTop: last[1], x1 }; };
  B.fcu = (p, s, q) => {
    if (q.kind === 'cassette') {
      const k = Math.max(0.3, num(s[0], 0.95)) / 0.95, K = kit(k, 'cassette (scale)'), { S } = K, A = 0.84, Hc = 0.27, y0 = 0.02;   // face at y = 0, body above
      [[A, 0.012, A, 0, y0 + Hc, 0], [A, Hc, 0.012, 0, y0 + Hc / 2, -A / 2], [0.012, Hc, A, -A / 2, y0 + Hc / 2, 0], [0.012, Hc, A / 2, A / 2, y0 + Hc / 2, -A / 4], [A / 2, Hc, 0.012, -A / 4, y0 + Hc / 2, A / 2]].forEach(([a, b, c, x, y, z]) => K.add(box(a, b, c, 'galv', 'casing'), x, y, z)); K.add(box(0.012, Hc, 0.014, 'section', 'casing (cut)'), A / 2, y0 + Hc / 2, 0); K.add(box(0.014, Hc, 0.012, 'section', 'casing (cut)'), 0, y0 + Hc / 2, A / 2);
      // coil ring round the turbo fan; open at the front-right corner
      const cR = 0.3; [[0, -cR, 0, 2 * cR], [-cR, 0, 1, 2 * cR], [cR, -cR / 2, 1, cR], [-cR / 2, cR, 0, cR]].forEach(([x, z, rot, len]) => { const c = finCoil(len, 0.2, 2, 'chw', { px: 0.025, py: 0.03, end: 0.015, headers: false, pitch: 0.008, name: 'coil' }); if (rot) c.g.rotation.y = 0; else c.g.rotation.y = Math.PI / 2; K.add(c.g, x, y0 + 0.15, z); });
      const fn = new THREE.Group(); fn.name = 'turbo fan (turning)'; const bs = []; for (let i = 0; i < 7; i++) { const b = new THREE.BoxGeometry(0.1, 0.11, 0.004); b.rotateY(-0.7); b.translate(0.16, 0, 0); b.rotateY((i / 7) * TAU); bs.push(b); } fn.add(mesh(merge(bs), 'white', 'fan blades')); fn.add(put(cyl(0.21, 0.004, 'y', 'white', 'back plate', 40), 0, 0.057, 0)); { const r = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.006, 6, 40), mat('white')); r.rotation.x = Math.PI / 2; r.position.y = -0.055; r.name = 'shroud'; fn.add(r); } K.add(fn, 0, y0 + 0.14, 0); K.turn(fn, v3(0, 1, 0), 6); K.add(cyl(0.06, 0.07, 'y', 'motor', 'fan motor', 24), 0, y0 + Hc - 0.05, 0);
      // drain pan ring, ceiling panel with grille and four outlets
      [[0.7, 0.03, 0.07, 0, -0.3], [0.07, 0.03, 0.7, -0.3, 0]].forEach(([a, b, c, x, z]) => K.add(box(a, b, c, 'plastic', 'drain pan'), x, y0 + 0.02, z)); const P = 0.95; [-1, 1].forEach((sg) => { K.add(box(P, 0.02, 0.06, 'whitePaint', 'ceiling panel'), 0, 0, sg * (P / 2 - 0.03)); K.add(box(0.06, 0.02, P, 'whitePaint', 'ceiling panel'), sg * (P / 2 - 0.03), 0, 0); const v1 = box(0.56, 0.006, 0.055, 'whitePaint', 'outlet vane'); v1.rotation.x = -sg * 0.5; K.add(v1, 0, -0.004, sg * 0.375); const v2 = box(0.055, 0.006, 0.56, 'whitePaint', 'outlet vane'); v2.rotation.z = sg * 0.5; K.add(v2, sg * 0.375, -0.004, 0); }); const gr = []; for (let x = -0.29; x <= 0.29; x += 0.025) gr.push(new THREE.BoxGeometry(0.006, 0.012, 0.6).translate(x, 0, 0)); K.add(mesh(merge(gr), 'whitePaint', 'return grille'), 0, 0, 0); K.add(box(0.56, 0.006, 0.56, 'media', 'washable filter'), 0, 0.012, 0);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([x, z]) => { const o = (r, y) => v3(x * r, y, z * r); K.dots([o(0.1, -0.35), o(0.08, 0.02), o(0.1, y0 + 0.13), o(0.22, y0 + 0.15)], AIRC.ret, AIRC.ret, 1, 0.01, 0.06, 'return air', 3); K.dots([o(0.34, y0 + 0.15), o(0.375, 0.04), o(0.4, -0.03), o(0.85, -0.2)], AIRC.cold, AIRC.cold, 1, 0.01, 0.06, 'cold air', 3); });
      [['chw_in', 0.1, 'chw'], ['chw_out', 0.17, 'chw'], ['drain', 0.05, 'white']].forEach(([n, y, c], i) => { K.add(cyl(i === 2 ? 0.01 : 0.013, 0.12, 'x', c, n, 14), -A / 2 - 0.05, y0 + y, -0.2 + i * 0.07); K.port(n, -A / 2 - 0.11, y0 + y, -0.2 + i * 0.07, -1, 0, 0); });
      K.L(0, y0 + Hc + 0.06, 0, 'turbo fan + motor'); K.L(0.3, y0 + 0.2, 0.05, 'coil ring around the fan'); K.L(0.55, -0.1, 0, 'four-way cold air'); K.L(0, -0.12, 0.2, 'return air through grille + filter'); return K.out();
    }
    const L0 = Math.max(0.4, num(s[0], 1.1)), k = 1, K = kit(k, 'fan coil unit'), { S } = K, W = L0, Dp = 0.56, H = 0.27, open = q.cutaway !== false, xb = -Dp / 2, t = 0.002, nF = W > 1.3 ? 3 : W > 0.7 ? 2 : 1;   // W along z
    K.add(box(Dp, t, W, 'galv', 'casing'), 0, -H / 2, 0); K.add(box(Dp * (open ? 0.48 : 1), t, W, 'galv', 'casing top'), open ? Dp * 0.26 : 0, H / 2, 0); [-1, 1].forEach((sg) => { if (sg > 0 && open) return; K.add(box(Dp, H, t, 'galv', 'casing end'), 0, 0, (sg * W) / 2); }); if (open) { K.add(box(Dp * 0.48, 0.006, 0.006, 'section', 'casing (cut)'), Dp * 0.26, H / 2, W / 2); K.add(box(0.006, 0.006, W, 'section', 'casing (cut)'), Dp * 0.02, H / 2, 0); K.add(box(Dp, 0.006, 0.006, 'section', 'casing (cut)'), 0, -H / 2, W / 2); }
    // filter at the inlet, fans on one shaft, inclined coil, drain pan, outlet collar
    const pf = []; const npl = Math.round(W / 0.03); for (let i = 0; i < npl * 2; i++) { const b = new THREE.BoxGeometry(0.02, H * 0.9, 0.002); b.rotateY((i % 2 ? 1 : -1) * 0.8); b.translate(0, 0, -W / 2 + 0.01 + (i * (W - 0.02)) / (npl * 2 - 1)); pf.push(b); } K.add(mesh(merge(pf), 'media', 'return-air filter'), xb + 0.012, 0, 0);
    const R = 0.078, wF = (W - 0.16) / nF * 0.62, xF = xb + 0.17; const spin = []; for (let i = 0; i < nF; i++) { const z = -W / 2 + 0.06 + ((W - 0.12) / nF) * (i + 0.5), f = scrollFan(R, wF, open && i === nF - 1); K.add(f.g, xF, -0.02, z); spin.push(f.wh); } const sh = new THREE.Group(); sh.name = 'fan shaft (turning)'; sh.add(cyl(0.006, W - 0.1, 'z', 'steel', 'fan shaft', 10)); K.add(sh, xF, -0.02, 0); spin.push(sh); spin.forEach((n) => K.turn(n, v3(0, 0, 1), -6)); if (nF !== 1) K.add(cyl(0.05, (W / nF) * 0.22, 'z', 'motor', 'double-shaft motor', 24), xF, -0.02, nF === 2 ? 0 : -W / 2 + 0.06 + (W - 0.12) / nF); else K.add(cyl(0.05, 0.1, 'z', 'motor', 'fan motor', 24), xF, -0.02, -W / 2 + 0.06);
    const rows = Math.round(clampN(num(q.rows, 3), 2, 6)), c = finCoil(W - 0.05, 0.25, rows, 'chw', { px: 0.022, py: 0.026, end: 0.025, rh: 0.011, pitch: 0.007, name: 'chilled-water coil' }); c.g.rotation.z = -0.35; const xc = 0.12; K.add(c.g, xc, 0.01, 0); K.add(box(0.3, 0.004, W, 'ss', 'drain pan'), xc, -H / 2 + 0.012, 0); [-1, 1].forEach((sg) => K.add(box(0.004, 0.03, W, 'ss', 'drain pan'), xc + sg * 0.15, -H / 2 + 0.025, 0)); K.add(cyl(0.01, 0.08, 'z', 'white', 'drain pipe', 12), xc - 0.1, -H / 2 + 0.02, W / 2 + 0.04); K.port('drain', xc - 0.1, -H / 2 + 0.02, W / 2 + 0.08, 0, 0, 1);
    const ca = Math.cos(-0.35), sa = Math.sin(-0.35); [[c.xs[1], -0.09, 'chw_in'], [c.xs[0], 0.09, 'chw_out']].forEach(([x, y, n]) => { const X = xc + x * ca - y * sa, Y = 0.01 + x * sa + y * ca; K.add(cyl(0.011, 0.14, 'z', 'chw', n === 'chw_in' ? 'chilled water in' : 'chilled water out', 14), X, Y, W / 2 + 0.05); K.port(n, X, Y, W / 2 + 0.12, 0, 0, 1); if (n === 'chw_in') { const cv = ctrlValve(0.01); K.add(cv, X, Y, W / 2 + 0.07); cv.rotation.x = -Math.PI / 2; } K.L(X, Y + (n === 'chw_in' ? -0.05 : 0.05), W / 2 + 0.16, n === 'chw_in' ? 'chilled water in (2-port valve)' : 'chilled water out'); });
    S.add(loftDuct([Dp / 2, Dp / 2 + 0.07].map((x) => stX(x, H * 0.42, W * 0.47, 0)), 'galv', 'supply collar', null, true)); [-1, 1].forEach((a) => [-1, 1].forEach((b) => K.add(box(0.05, 0.003, 0.05, 'steel', 'hanger bracket'), a * Dp * 0.4, H / 2, b * (W / 2 + 0.025)))); K.add(ctrlBox(0.16, 0.14, 0.06, 'whitePaint'), -0.05, 0.0, -W / 2 - 0.03).rotation.y = Math.PI;
    for (let i = 0; i < nF; i++) { const z = -W / 2 + 0.06 + ((W - 0.12) / nF) * (i + 0.5); [-0.3, 0.3].forEach((o) => { const zz = z + o * wF; K.dots([v3(xb - 0.25, 0, zz), v3(xb + 0.03, 0, zz), v3(xF - 0.02, 0.0, zz)], AIRC.ret, AIRC.ret, 1, 0.009, 0.05, 'return air', 3); K.dots([v3(xF + 0.02, 0.08, zz), v3(xc - 0.05, 0.07, zz)], AIRC.ret, AIRC.ret, 1, 0.009, 0.05, 'air', 3); K.dots([v3(xc + 0.05, 0.03, zz), v3(Dp / 2 + 0.3, 0.0, zz)], AIRC.cold, AIRC.cold, 1, 0.009, 0.05, 'cold air', 3); }); }
    K.port('return_air', xb, 0, 0, -1, 0, 0); K.port('supply_air', Dp / 2 + 0.07, 0, 0, 1, 0, 0); K.L(xb, H / 2 + 0.03, W * 0.3, 'return-air filter'); K.L(xF, H / 2 + 0.06, W * 0.12, 'centrifugal fans on one motor shaft'); K.L(xc + 0.1, H / 2 + 0.05, -W * 0.2, 'inclined coil + drain pan'); return K.out();
  };

  // ---------- refrigeration circuit ----------
  const REF = { suc: '#4fb3ff', dis: '#ff4a2a', liq: '#ffb02e', mix: '#63d6c8' };
  // involute ribbon (plan view) as an extruded wall from y0 to y0 + h
  const involuteWall = (rb, p0, p1, al, h, k, name) => { const o = [], i2 = [], n = 110, at = (ph, d) => new THREE.Vector2(rb * (Math.cos(ph) + (ph - d) * Math.sin(ph)), rb * (Math.sin(ph) - (ph - d) * Math.cos(ph))); for (let i = 0; i <= n; i++) { const ph = p0 + ((p1 - p0) * i) / n; o.push(at(ph, -al)); i2.push(at(ph, al)); } const geo = new THREE.ExtrudeGeometry(new THREE.Shape(o.concat(i2.reverse())), { depth: h, bevelEnabled: false }); geo.rotateX(-Math.PI / 2); return mesh(geo, k, name); };
  const behind = (o) => { o.position.z -= 0.0004; return o; };   // liquid / gas fills sit a hair behind the metal cut faces
  B.refrigerant_compressor = (p, s, q) => {
    const recip = /recip|piston|semi/.test(q.kind || ''), cut = cutOf(q.cutaway, 'half');
    if (!recip) { // hermetic scroll (after K's two sectioned photos): nominal shell Ø170, 430 high. y: oil 0.03 · motor 0.14–0.25 · bearing housing 0.265–0.305 · scrolls 0.31–0.355 · discharge dome above 0.36
      const k = Math.max(0.05, num(s[0], 0.17)) / 0.17, K = kit(k, 'scroll compressor (scale)'), { S } = K, R = 0.085, t = 0.0045, CB = 'compBlack';
      const dome = (y, sg, h) => { const o = [], n = 12; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI / 2; o.push([R * Math.cos(a), y + sg * h * Math.sin(a)]); } for (let i = n; i >= 0; i--) { const a = (i / n) * Math.PI / 2; o.push([(R - t) * Math.cos(a), y + sg * (h - t) * Math.sin(a)]); } return o; };
      S.add(revCut(dome(0.062, -1, 0.034), CB, 'bottom shell (oil sump)', cut, 48), revCut(tube(R - t, R, 0.062, 0.362), CB, 'hermetic shell', cut, 48), revCut(dome(0.368, 1, 0.052), CB, 'top cap', cut, 48), revCut(tube(R - t, R + 0.003, 0.352, 0.37), CB, 'top cap weld collar', cut, 48));
      { // lobed steel base on four rubber grommets
        const sh = new THREE.Shape(), n = 96; for (let i = 0; i <= n; i++) { const a = (i / n) * TAU, r = 0.088 + 0.036 * Math.pow(Math.abs(Math.cos(2 * a)), 5), x = r * Math.cos(a + TAU / 8), y = r * Math.sin(a + TAU / 8); i ? sh.lineTo(x, y) : sh.moveTo(x, y); } const g0 = new THREE.ExtrudeGeometry(sh, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 2 }); g0.rotateX(-Math.PI / 2); K.add(mesh(g0, CB, 'base plate'), 0, 0.022, 0);
        [0, 1, 2, 3].forEach((i) => { const a = TAU / 8 + (i * TAU) / 4, x = 0.107 * Math.cos(a), z = 0.107 * Math.sin(a); K.add(cyl(0.013, 0.022, 'y', 'gasket', 'rubber grommet', 20), x, 0.011, z); K.add(cyl(0.015, 0.006, 'y', 'gasket', 'rubber grommet', 20), x, 0.033, z); K.add(cyl(0.006, 0.012, 'y', 'bolt', 'mounting sleeve', 14), x, 0.034, z); }); }
      // the three spaces, coloured as in the sectioned picture: oil brown, suction gas blue, discharge gas red
      S.add(behind(fluidRev([[0, 0.033], [R * 0.7, 0.042], [R - t, 0.062], [R - t, 0.082], [0, 0.082]], '#8a5a22', 0.72, 'oil sump', cut))); S.add(behind(fluidRev([[0, 0.083], [R - t - 0.0004, 0.083], [R - t - 0.0004, 0.3], [0, 0.3]], '#6aa8e0', 0.16, 'suction chamber (low pressure)', cut))); S.add(behind(fluidRev([[0, 0.366], [0.05, 0.363], [R - t - 0.001, 0.366], [R * 0.7, 0.4], [0, 0.4145]], '#d8202a', 0.42, 'discharge chamber (high pressure)', cut)));
      // motor: laminated stator, bulging copper windings with string ties, rotor
      S.add(revCut(tube(0.0435, 0.079, 0.142, 0.246), 'lam', 'stator', cut, 48, 'lam')); { const ls = []; for (let y = 0.146; y < 0.245; y += 0.005) { const q = new THREE.BoxGeometry(0.0335, 0.0008, 0.0004); [-1, 1].forEach((sg) => ls.push(q.clone().translate(sg * 0.0612, y, 0.0006))); } S.add(mesh(merge(ls), 'dark', 'stator laminations')); }
      [[0.246, 1], [0.142, -1]].forEach(([y, sg]) => { const pr = []; for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI; pr.push([0.0605 + 0.0155 * Math.cos(a), y + sg * 0.021 * Math.sin(a)]); } S.add(revCut(sg > 0 ? pr : pr.slice().reverse(), 'copper', 'stator winding', cut, 48, 'copper')); const ws = [], ds = []; for (let j = 0; j < 7; j++) { const a = ((j + 0.7) / 7.4) * Math.PI, tt = new THREE.TorusGeometry(0.0605 + 0.0158 * Math.cos(a), 0.0014, 5, 40, cut === 'half' ? Math.PI : TAU); tt.rotateX(-Math.PI / 2); ws.push(tt.translate(0, y + sg * 0.0212 * Math.sin(a), 0)); } S.add(mesh(merge(ws), 'copper', 'winding wires'));
        if (cut === 'half') { [-1, 1].forEach((sx) => { for (let a = 0; a < 26; a++) { const r = 0.0135 * Math.sqrt((a + 0.5) / 26), q = a * 2.4, yy = Math.abs(r * Math.sin(q)) * 1.3 * sg; const c = new THREE.CylinderGeometry(0.0013, 0.0013, 0.001, 8); c.rotateX(Math.PI / 2); ds.push(c.translate(sx * 0.0605 + r * Math.cos(q), y + yy + sg * 0.001, 0.0006)); } }); S.add(mesh(merge(ds), 'bronze', 'cut wire ends')); } });
      // main bearing housing (cast, with pockets) and lower bearing bracket
      S.add(revCut([[0.0125, 0.262], [0.026, 0.262], [0.03, 0.28], [0.06, 0.284], [R - t, 0.284], [R - t, 0.306], [0.064, 0.306], [0.064, 0.2995], [0.026, 0.2995], [0.026, 0.292], [0.0125, 0.292]], 'struct', 'main bearing housing', cut, 48)); { const rb = []; for (let i = 0; i < 9; i++) { const a = Math.PI * (1 + i / 8), q = new THREE.BoxGeometry(0.035, 0.014, 0.004); q.translate(0.05, 0, 0); q.rotateY(-a); rb.push(q.translate(0, 0.276, 0)); } S.add(mesh(merge(rb), 'struct', 'housing ribs')); } S.add(revCut([[0.0115, 0.088], [0.024, 0.088], [0.024, 0.094], [R - t, 0.098], [R - t, 0.103], [0.024, 0.103], [0.0115, 0.108]], 'steel', 'lower bearing bracket', cut, 48)); S.add(revCut(tube(0.0112, 0.0125, 0.262, 0.292), 'bronze', 'main bearing bush', cut, 30, 'bronze'));
      const sh = new THREE.Group(); sh.name = 'shaft + rotor (turning)'; S.add(sh); sh.add(put(cyl(0.011, 0.235, 'y', 'ss', 'shaft', 22), 0, 0.1745, 0), put(cyl(0.0415, 0.1, 'y', 'dark', 'motor rotor', 36), 0, 0.194, 0), put(cyl(0.0418, 0.009, 'y', 'alu', 'rotor end ring', 36), 0, 0.2485, 0), put(cyl(0.0418, 0.009, 'y', 'alu', 'rotor end ring', 36), 0, 0.1395, 0), put(cyl(0.006, 0.03, 'y', 'ss', 'oil pick-up tube', 14), 0, 0.052, 0)); [[0.257, 0], [0.131, Math.PI]].forEach(([y, a]) => { const cw = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.037, 0.0085, 22, 1, false, a, Math.PI), mat('brassM')); cw.name = 'counterweight'; sh.add(put(cw, 0, y, 0)); });
      // scroll set: fixed wrap hangs from its plate, orbiting wrap stands on its plate; Oldham ring stops it turning
      const rb = 0.0029, p0 = 2.4, p1 = 6.35 * Math.PI, al = 0.69, ror = Math.PI * rb - 2 * rb * al, hw = 0.032, yP = 0.3155; sh.add(put(cyl(0.0085, 0.02, 'y', 'ss', 'eccentric pin', 16), ror, 0.3, 0));
      const orb = new THREE.Group(); orb.name = 'orbiting scroll (orbits, does not rotate)'; S.add(orb); orb.add(put(cyl(0.06, 0.008, 'y', 'alu', 'orbiting scroll plate', 48), 0, yP - 0.004, 0)); const ow = involuteWall(rb, p0, p1, al, hw, 'alu', 'orbiting wrap'); ow.rotation.y = Math.PI; ow.position.y = yP; orb.add(ow); orb.position.set(ror, 0, 0);
      const fw = involuteWall(rb, p0, p1, al, hw, 'bronze', 'fixed wrap'); fw.position.y = yP + 0.0004; S.add(fw); S.add(revCut([[0.006, yP + hw], [R - t, yP + hw], [R - t, yP + hw + 0.011], [0.028, yP + hw + 0.011], [0.02, yP + hw + 0.016], [0.006, yP + hw + 0.016]], 'bronze', 'fixed scroll plate + discharge port', cut, 48)); S.add(revCut(tube(0.068, R - t, 0.306, yP + hw), 'bronze', 'fixed scroll rim', cut, 48)); { const ol = new THREE.Group(); ol.name = 'Oldham ring (slides, keeps the scroll from turning)'; const r0 = new THREE.Mesh(ringX(0.062, 0.051, 0.0045), mat('steel')); r0.rotation.z = Math.PI / 2; ol.add(r0); [-1, 1].forEach((sg) => ol.add(put(box(0.009, 0.008, 0.008, 'steel', 'key'), sg * 0.0565, 0.003, 0))); put(ol, 0, 0.3035, 0); S.add(ol); K.solid.push(ol); K.anims.push(orbitAnim(ol, (u) => v3(0, 0, -ror * Math.sin(-TAU * 4 * u)), 96)); }
      // check valve + discharge reflector in the high-pressure dome
      const vd = new THREE.Group(); vd.name = 'discharge check valve (floats)'; vd.add(cyl(0.009, 0.0015, 'y', 'spring', 'valve disc', 22)); put(vd, 0, yP + hw + 0.0185, 0); S.add(vd); K.anims.push(keyAnim([{ node: vd, y: (u) => 0.0022 + 0.0012 * Math.sin(TAU * 8 * u) }])); S.add(revCut([[0, 0.385], [0.022, 0.382], [0.036, 0.372], [0.038, 0.3735], [0.0235, 0.385], [0, 0.3885]], 'steel', 'discharge reflector', cut, 40)); [0.25, 0.5, 0.75].forEach((f) => { const a = Math.PI * (1 + f); K.add(cyl(0.0025, 0.016, 'y', 'steel', 'reflector post', 8), 0.034 * Math.cos(a), 0.3675, 0.034 * Math.sin(a)); });
      const turns = 4, orbit = { clip: 'run', make: (T) => { const n = 96, ts = [], pv = []; for (let i = 0; i <= n; i++) { const a = -TAU * turns * (i / n); ts.push((i / n) * T); pv.push(ror * Math.cos(a), 0, -ror * Math.sin(a)); } return [new THREE.VectorKeyframeTrack(orb.uuid + '.position', ts, pv), turnTrack(sh, v3(0, 1, 0), -turns, T)]; } }; K.anims.push(orbit); K.solid.push(sh, orb);
      // side connections, terminal box, gas paths
      const yS = 0.272, yD = 0.384; K.add(cyl(0.0125, 0.034, 'x', 'copper', 'suction stub', 24), -R - 0.028, yS, 0); K.add(cyl(0.0165, 0.016, 'x', CB, 'suction boss', 24), -R - 0.004, yS, 0); K.add(cyl(0.0085, 0.034, 'x', 'copper', 'discharge stub', 22), -R - 0.02, yD, 0); K.add(cyl(0.0125, 0.02, 'x', 'bronze', 'discharge boss', 22), -R + 0.002, yD, 0); K.port('suction', -R - 0.045, yS, 0, -1, 0, 0); K.port('discharge', -R - 0.037, yD, 0, -1, 0, 0); K.add(box(0.07, 0.075, 0.036, 'plasticDark', 'terminal box'), 0.03, 0.21, -R - 0.015); S.add(tubeAlong([v3(0.03, 0.22, -R + 0.006), v3(0.055, 0.245, -0.055), v3(0.058, 0.262, -0.035)], 0.0022, 'red', 'motor leads', 0.01, 8));
      K.dots([v3(-0.21, yS, 0.002), v3(-0.095, yS, 0.002), v3(-0.08, yS - 0.006, 0.01), v3(-0.074, 0.262, 0.012)], REF.suc, REF.suc, 1, 0.0036, 0.013, 'suction gas', 2); K.dots([v3(-0.0745, 0.25, 0.006), v3(-0.0745, 0.12, 0.006), v3(0, 0.113, 0.045), v3(0.0745, 0.12, 0.006), v3(0.0745, 0.262, 0.006)], REF.suc, REF.suc, 1, 0.0026, 0.016, 'suction gas cools the motor', 2);
      K.dots([v3(-0.076, 0.282, 0.016), v3(-0.076, 0.312, 0.022), v3(-0.064, yP + hw, 0.02)], REF.suc, REF.suc, 1, 0.003, 0.012, 'suction gas', 2); { const sp = []; for (let i = 0; i <= 60; i++) { const t0 = i / 60, r = 0.058 * (1 - t0) + 0.004, a = Math.PI - t0 * 5 * Math.PI; sp.push(v3(r * Math.cos(a), yP + hw + 0.0012, r * Math.sin(a))); } K.dots(sp, REF.suc, REF.dis, 5, 0.003, 0.011, 'gas being compressed', 2); }
      K.dots([v3(0, yP + hw, 0.002), v3(0.004, 0.378, 0.004), v3(-0.02, 0.379, 0.006), v3(-0.045, 0.37, 0.006), v3(-0.06, yD, 0.004), v3(-0.21, yD, 0)], REF.dis, REF.dis, 1, 0.0032, 0.0115, 'hot discharge gas', 2); K.dots([v3(0, 0.04, 0.0065), v3(0, 0.1, 0.0115), v3(0, 0.135, 0.0425)], '#c88a12', '#c88a12', 1, 0.0018, 0.011, 'oil drawn up the shaft', 1);
      K.L(0.062, yP + 0.012, 0.05, 'fixed + orbiting scroll'); K.L(0.03, 0.392, 0.02, 'discharge reflector'); K.L(-0.15, yD + 0.014, 0, 'discharge: hot, high pressure'); K.L(-0.16, yS - 0.018, 0, 'suction: cool, low pressure'); K.L(0.07, 0.294, 0.03, 'main bearing housing'); K.L(0.07, 0.2, 0.03, 'motor: stator, windings, rotor'); K.L(0.05, 0.098, 0.05, 'lower bearing'); K.L(-0.05, 0.055, 0.06, 'oil sump'); K.L(-0.055, 0.31, 0.05, 'Oldham ring'); return K.out();
    }
    // semi-hermetic reciprocating: shaft along z, cylinders in the x–y plane at the front; nominal bore 60
    const k = Math.max(0.1, num(s[0], 0.6)) / 0.6, K = kit(k, 'semi-hermetic compressor (scale)'), { S } = K, M = 'castBlue', bore = 0.035, rc = 0.026, Lr = 0.105, yc = 0.16, yDeck = 0.345, zP = [0.16, 0.03];   // crank centre, cylinder planes
    const half = cut !== 'none'; const zF = 0.215, zB = -0.4;
    // crankcase: open front plane at zP[0], motor barrel behind
    const ring = (ro, ri, z0, z1, nm, kk) => { const g0 = new THREE.Mesh(ringX(ro, ri, z1 - z0), matD(kk || M)); g0.rotation.y = Math.PI / 2; g0.position.set(0, yc, (z0 + z1) / 2); g0.name = nm; S.add(g0); return g0; };
    ring(0.125, 0.115, zB, half ? zP[0] - 0.01 : zF, 'crankcase + motor barrel'); if (half) ring(0.125, 0.115, zP[0] - 0.01, zP[0] - 0.008, 'cut face', 'section'); ring(0.135, 0.02, zB - 0.02, zB, 'motor end cover'); ring(0.115, 0.018, -0.05, -0.03, 'centre bearing wall'); K.add(boltRing('z', v3(0, yc, zB - 0.01), 0.128, 10, 0.009, 0.034, false));
    zP.forEach((z, i) => { const nm = 'cylinder ' + (i + 1), cy = new THREE.Group(); cy.position.set(0, 0, z); S.add(cy); const prof = [[bore, yc + 0.1], [bore + 0.014, yc + 0.1], [bore + 0.014, yDeck], [bore, yDeck]]; cy.add(revCut(prof, M, nm, half && i === 0 ? 'half' : 'none', 36)); });
    K.add(box(0.13, 0.008, 0.25, 'ss', 'valve plate'), 0, yDeck + 0.004, half ? 0.035 : 0.06); const hdz = half ? [-0.09, 0.16] : [-0.09, 0.22]; [[0.13, 0.01, 0, yDeck + 0.05], [0.01, 0.045, -0.06, yDeck + 0.03], [0.01, 0.045, 0.06, yDeck + 0.03], [0.008, 0.045, 0.0, yDeck + 0.03]].forEach(([w, h, x, y]) => K.add(box(w, h, hdz[1] - hdz[0], M, 'cylinder head (suction | discharge)'), x, y, (hdz[0] + hdz[1]) / 2)); if (half) [[0.13, 0.01, 0, yDeck + 0.05], [0.01, 0.045, -0.06, yDeck + 0.03], [0.01, 0.045, 0.06, yDeck + 0.03], [0.008, 0.045, 0.0, yDeck + 0.03]].forEach(([w, h, x, y]) => K.add(box(w, h, 0.002, 'section', 'head (cut face)'), x, y, hdz[1] + 0.001)); K.add(box(0.13, 0.05, 0.008, M, 'head end'), 0, yDeck + 0.03, hdz[0]);
    // crankshaft, rods, pistons
    const cs = new THREE.Group(); cs.name = 'crankshaft + motor rotor (turning)'; cs.position.set(0, yc, 0); S.add(cs); cs.add(put(cyl(0.017, 0.4, 'z', 'ss', 'shaft', 20), 0, 0, -0.2)); cs.add(put(cyl(0.052, 0.2, 'z', 'dark', 'motor rotor', 32), 0, 0, -0.22)); const ph = [0, Math.PI];
    zP.forEach((z, i) => { const a = ph[i], px = rc * Math.sin(a), py = rc * Math.cos(a); cs.add(put(cyl(0.014, 0.03, 'z', 'ss', 'crank pin', 18), px, py, z)); [-1, 1].forEach((sg) => { if (i === 0 && sg > 0 && half) return; const w = box(0.04, 0.09, 0.012, 'steel', 'crank web'); w.position.set(-px * 0.3, -py * 0.3, z + sg * 0.024); cs.add(w); }); }); cs.add(put(cyl(0.017, 0.07, 'z', 'ss', 'main journal', 18), 0, 0, 0.095)); K.turn(cs, v3(0, 0, 1), -4);
    ring(0.112, 0.056, -0.32, -0.12, 'stator', 'lam'); [[-0.34, -0.32], [-0.12, -0.1]].forEach(([a, b]) => ring(0.1, 0.06, a, b, 'stator winding', 'copper'));
    zP.forEach((z, i) => { const pose = (u) => { const a = TAU * 4 * u + ph[i], x = rc * Math.sin(a), y = rc * Math.cos(a), yp = y + Math.sqrt(Lr * Lr - x * x); return { x, y, yp, t: Math.asin(x / Lr) }; }, p0 = pose(0); const pi = new THREE.Group(); pi.name = 'piston ' + (i + 1) + ' (moves)'; pi.position.set(0, yc + p0.yp, z); S.add(pi); pi.add(put(cyl(bore - 0.0006, 0.045, 'y', 'alu', 'piston', 32), 0, 0.008, 0)); [0.02, 0.026].forEach((y) => pi.add(put(cyl(bore - 0.0002, 0.0025, 'y', 'dark', 'piston ring', 32), 0, y, 0)));
      const ro = new THREE.Group(); ro.name = 'connecting rod ' + (i + 1) + ' (moves)'; ro.position.set(0, yc + p0.yp, z + (i === 0 ? 0.0 : 0)); ro.add(put(box(0.014, Lr - 0.03, 0.012, 'steel', 'rod'), 0, -Lr / 2, 0), put(cyl(0.022, 0.018, 'z', 'steel', 'big end', 22), 0, -Lr, 0), cyl(0.011, 0.018, 'z', 'steel', 'small end', 18)); ro.rotation.z = p0.t; S.add(ro); K.solid.push(pi, ro);
      K.anims.push({ clip: 'run', make: (T) => { const n = 128, ts = [], a = [], b = [], qv = [], qq = new THREE.Quaternion(); for (let j = 0; j <= n; j++) { const u = j / n, w = pose(u); ts.push(u * T); a.push(0, yc + w.yp, z); b.push(0, yc + w.yp, z); qq.setFromAxisAngle(v3(0, 0, 1), w.t); qv.push(qq.x, qq.y, qq.z, qq.w); } return [new THREE.VectorKeyframeTrack(pi.uuid + '.position', ts, a), new THREE.VectorKeyframeTrack(ro.uuid + '.position', ts, b), new THREE.QuaternionKeyframeTrack(ro.uuid + '.quaternion', ts, qv)]; } });
      // reed valves: suction opens down on the down-stroke, discharge opens up near the top
      if (i === 0) { const rs = new THREE.Group(), rd = new THREE.Group(); rs.name = 'suction reed (opens down)'; rd.name = 'discharge reed (opens up)'; rs.position.set(-0.03, yDeck - 0.002, z); rd.position.set(0.03, yDeck + 0.01, z); rs.add(put(box(0.026, 0.0012, 0.016, 'spring', 'suction reed'), 0.013, 0, 0)); rd.add(put(box(0.026, 0.0012, 0.016, 'spring', 'discharge reed'), -0.013, 0, 0)); S.add(rs, rd); K.anims.push(keyAnim([{ node: rs, rz: (u) => { const a = (u * 4) % 1; return a > 0.06 && a < 0.5 ? -0.35 * Math.sin(Math.PI * (a - 0.06) / 0.44) : 0; } }, { node: rd, rz: (u) => { const a = (u * 4) % 1; return a > 0.8 ? -0.35 * Math.sin(Math.PI * (a - 0.8) / 0.2) : 0; } }])); } });
    K.add(levelFill(0.114, -0.07, 0.17, '#c88a12', 0.55, 'oil in the crankcase', false), 0, yc, 0.06).rotation.y = Math.PI / 2; [[-0.3], [0.1]].forEach(([z]) => K.add(box(0.26, 0.02, 0.05, M, 'mounting foot'), 0, 0.025, z)); K.add(put(cyl(0.022, 0.012, 'x', 'glass', 'oil sight glass', 20), 0, 0, 0), 0.122, yc - 0.07, 0.04);
    K.add(cyl(0.024, 0.06, 'z', 'steel', 'suction shut-off valve', 20), 0.05, yc + 0.06, zB - 0.05); K.port('suction', 0.05, yc + 0.06, zB - 0.08, 0, 0, -1); K.add(cyl(0.017, 0.07, 'x', 'steel', 'discharge shut-off valve', 20), 0.095, yDeck + 0.03, 0.0); K.port('discharge', 0.13, yDeck + 0.03, 0, 1, 0, 0); K.add(box(0.11, 0.1, 0.16, 'plasticDark', 'terminal box'), 0, yc + 0.17, -0.26);
    const zc = zP[0] + 0.004; K.dots([v3(0.05, yc + 0.06, zB - 0.2), v3(0.05, yc + 0.06, zB), v3(0.06, yc + 0.07, -0.06), v3(-0.03, yDeck + 0.03, -0.05), v3(-0.03, yDeck + 0.03, zc), v3(-0.015, yDeck - 0.015, zc)], REF.suc, REF.suc, 1, 0.005, 0.022, 'suction gas', 2); K.dots([v3(0.015, yDeck - 0.008, zc), v3(0.03, yDeck + 0.03, zc), v3(0.03, yDeck + 0.03, 0), v3(0.25, yDeck + 0.03, 0)], REF.dis, REF.dis, 1, 0.005, 0.02, 'hot discharge gas', 2);
    K.L(0, yDeck - 0.04, zP[0] + 0.05, 'piston + cylinder'); K.L(-0.05, yDeck + 0.08, 0.1, 'suction | discharge chambers, reed valves'); K.L(0.06, yc, 0.2, 'crankshaft + connecting rod'); K.L(0, yc + 0.24, -0.26, 'motor cooled by suction gas'); K.L(0.14, yc - 0.1, 0.04, 'oil sight glass'); return K.out();
  };

  /* thermostatic expansion valve, half section (after K's sectioned photo): liquid in from below, through the adjusting screw and spring chamber, past the valve core, cold mixture out to the right. size [liquid connection Ø] */
  B.expansion_valve = (p, s, q) => {
    const k = Math.max(0.004, num(s[0], 0.012)) / 0.012, K = kit(k, 'expansion valve (scale)'), { S } = K, cut = cutOf(q.cutaway, 'half'), H2 = cut !== 'none', BR = 'brassM', yo = 0.0055, rg = 0.0032;
    // forged body: spring chamber, seat, outlet gallery, neck, head. The band at the gallery is left open to the right
    S.add(revCut([[0.0085, -0.05], [0.0135, -0.05], [0.0135, -0.034], [0.0148, -0.032], [0.0148, yo - rg], [0.0042, yo - rg], [0.0024, yo - rg - 0.0012], [0.0024, -0.0012], [0.0052, -0.0048], [0.0085, -0.0048]], BR, 'valve body: spring chamber + seat', cut, 44)); S.add(revCut([[0.0042, yo - rg], [0.0148, yo - rg], [0.0148, yo + rg], [0.0042, yo + rg]], BR, 'valve body', H2 ? 'back_left' : 'none', 44)); if (H2) S.add(revCut([[0.0124, yo - rg], [0.0148, yo - rg], [0.0148, yo + rg], [0.0124, yo + rg]], BR, 'valve body', 'back_right', 44)); S.add(revCut([[0.001, yo + rg], [0.0148, yo + rg], [0.0148, 0.0175], [0.02, 0.0215], [0.027, 0.0225], [0.027, 0.027], [0.0235, 0.027], [0.0215, 0.0245], [0.012, 0.0215], [0.001, 0.0215]], BR, 'valve body: head', cut, 44));
    S.add(put(mesh(threadGeo(0.0136, -0.049, -0.035, 0.0016, 0.0006), BR, 'inlet thread'), 0, 0, 0)); if (H2) { const th = S.children[S.children.length - 1].geometry, P = th.attributes.position, ix = th.index.array, o = []; for (let i = 0; i < ix.length; i += 3) if (P.getZ(ix[i]) < 0 && P.getZ(ix[i + 1]) < 0.0002) o.push(ix[i], ix[i + 1], ix[i + 2]); th.setIndex(o); }
    // outlet branch to the right: narrow bore, then the wide bore for the pipe; threaded end
    S.add(revX([[rg, 0.0042], [0.0105, 0.0135], [0.0105, 0.044], [0.0078, 0.044], [0.0078, 0.02], [rg, 0.0185]], BR, 'outlet branch', cut, 0, yo)); if (!H2) { const t2 = threadGeo(0.0106, 0.03, 0.043, 0.0016, 0.0006); t2.rotateZ(-Math.PI / 2); K.add(mesh(t2, BR, 'outlet thread'), 0, yo, 0); } else { const tt = threadGeo(0.0106, 0.03, 0.043, 0.0016, 0.0006); tt.rotateZ(-Math.PI / 2); const P = tt.attributes.position, ix = tt.index.array, o = []; for (let i = 0; i < ix.length; i += 3) if (P.getZ(ix[i]) < 0 && P.getZ(ix[i + 1]) < 0.0002) o.push(ix[i], ix[i + 1], ix[i + 2]); tt.setIndex(o); K.add(mesh(tt, BR, 'outlet thread'), 0, yo, 0); }
    S.add(revX(tube(0.0062, 0.0077, 0.022, 0.092), 'copper', 'outlet pipe to the evaporator', cut, 0, yo, 'copper')); S.add(revCut(tube(0.0046, 0.006, -0.1, -0.0512), 'copper', 'liquid inlet pipe', cut, 32, 'copper')); S.add(revCut([[0.006, -0.0665], [0.0165, -0.0665], [0.0165, -0.045], [0.0143, -0.045], [0.0143, -0.0512], [0.006, -0.0512]], BR, 'flare nut', cut, 6));
    // balance (equaliser) tube on the left, under the diaphragm
    K.add(cyl(0.0048, 0.014, 'x', BR, 'balance-tube fitting', 18), -0.021, 0.0135, -0.004); K.add(mesh(hexGeo(0.0125, 0.006).rotateZ(Math.PI / 2), BR, 'flare nut'), -0.03, 0.0135, -0.004); S.add(tubeAlong([v3(-0.032, 0.0135, -0.004), v3(-0.05, 0.0135, -0.004), v3(-0.05, 0.0135, -0.03)], 0.0022, 'copper', 'balance tube (external equaliser)', 0.01)); K.port('equalizer', -0.05, 0.0135, -0.03, 0, 0, -1);
    // power head: cover, corrugated diaphragm, charge, transmission plate
    S.add(revCut([[0.0016, 0.0405], [0.007, 0.039], [0.0115, 0.0335], [0.022, 0.0295], [0.027, 0.0285], [0.027, 0.0265], [0.0215, 0.027], [0.0105, 0.0315], [0.006, 0.0368], [0.0016, 0.0382]], 'steel', 'power head cover', cut, 44)); S.add(behind(fluidRev([[0, 0.0268], [0.021, 0.0269], [0.0104, 0.0312], [0.0058, 0.0365], [0, 0.038]], '#e8662a', 0.5, 'bulb charge pressure', cut)));
    const dia = new THREE.Group(); dia.name = 'diaphragm (flexes)'; dia.position.y = 0.026; S.add(dia); { const up = [], lo = [], n = 24; for (let i = 0; i <= n; i++) { const r = 0.0232 * (i / n), w = r > 0.0095 && r < 0.022 ? 0.0005 * Math.sin((r - 0.0095) * 1500) : 0; up.push([r, 0.00035 + w]); lo.push([r, -0.00035 + w]); } dia.add(revCut(lo.concat(up.reverse()), 'ss', 'corrugated diaphragm', cut, 44, 'ss')); }
    const mv = new THREE.Group(); mv.name = 'transmission plate, push rods and valve core (move)'; S.add(mv); K.solid.push(mv); mv.add(revCut([[0, 0.0225], [0.0105, 0.0225], [0.0105, 0.0254], [0, 0.0254]], 'brassM', 'transmission plate', cut, 36, 'brassM')); [-1, 1].forEach((sg) => mv.add(put(cyl(0.0009, 0.0285, 'y', 'ss', 'push rod', 10), sg * 0.0064, 0.0085, 0.0002))); mv.add(put(mesh(new THREE.CylinderGeometry(0.0012, 0.0038, 0.005, 24), 'ss', 'valve core (cone)'), 0, -0.0036, 0)); mv.add(put(cyl(0.0038, 0.005, 'y', 'ss', 'valve core', 24), 0, -0.0085, 0)); mv.add(put(cyl(0.0078, 0.0018, 'y', 'ss', 'spring cap', 30), 0, -0.0062, 0));
    const spr = new THREE.Group(); spr.name = 'adjusting spring (compresses)'; const Ls = 0.0265; spr.position.y = -0.0071 - Ls; S.add(spr); { const pts = [], n = 150; for (let i = 0; i <= n; i++) { const a = (i / n) * TAU * 5, e = Math.min(1, Math.max(0, (i / n - 0.08) / 0.84)); pts.push(v3(0.0062 * Math.cos(a), 0.0011 + (Ls - 0.0022) * e, 0.0062 * Math.sin(a))); } spr.add(mesh(sweep(pts, 0.0011, 9), 'ss', 'adjusting spring')); }
    S.add(revCut([[0.0028, -0.0425], [0.0084, -0.0425], [0.0084, -0.0337], [0.0028, -0.0337]], 'brassM', 'adjusting screw (hollow: liquid passes)', cut, 36)); { const r0 = []; for (let y = -0.0418; y < -0.034; y += 0.0014) { const tt = new THREE.TorusGeometry(0.0084, 0.0003, 4, 30, H2 ? Math.PI : TAU); tt.rotateX(-Math.PI / 2); r0.push(tt.translate(0, y, 0)); } S.add(mesh(merge(r0), 'brassM', 'screw thread')); }
    // capillary: coil above the head, then down to the bulb strapped on the suction line
    const bx = 0.115, by = 0.052, cp = [v3(0, 0.039, 0), v3(0.0005, 0.044, 0), v3(0.008, 0.05, -0.004)]; for (let i = 0; i <= 130; i++) { const a = (i / 130) * TAU * 5.25 - 0.5, r = 0.027 + 0.0006 * Math.sin(i); cp.push(v3(r * Math.cos(a), 0.053 + 0.0125 * (i / 130), -0.004 + r * Math.sin(a) * 0.96)); } const ce = cp[cp.length - 1]; { const tail = new THREE.CatmullRomCurve3([ce, ce.clone().add(v3(0.02, 0.004, 0.012)), v3(0.064, 0.082, 0.004), v3(bx - 0.036, by + 0.028, 0), v3(bx - 0.024, by + 0.0178, 0)]); const all = cp.slice(0, -1).concat(tail.getPoints(26)); S.add(mesh(sweep(all, 0.0012, 8), 'copper', 'capillary tube (coil)')); }
    K.add(cyl(0.011, 0.12, 'x', 'copper', 'suction line (evaporator outlet)', 28), bx, by, 0); K.add(cyl(0.0066, 0.046, 'x', 'bronze', 'sensing bulb', 24), bx, by + 0.0178, 0); [-1, 1].forEach((sg) => { K.add(mesh(new THREE.SphereGeometry(0.0066, 18, 10), 'bronze', 'bulb end'), bx + sg * 0.023, by + 0.0178, 0); const c = new THREE.Mesh(new THREE.TorusGeometry(0.0155, 0.0011, 6, 32), mat('ss')); c.name = 'bulb strap'; c.scale.y = 1.25; c.rotation.y = Math.PI / 2; K.add(c, bx + sg * 0.013, by + 0.0065, 0); K.add(mesh(hexGeo(0.005, 0.006).rotateX(Math.PI / 2), 'bolt', 'strap screw'), bx + sg * 0.013, by + 0.0065, 0.0165); });
    // warmer suction gas → bulb pressure up → diaphragm pushes down → opens → superheat falls → spring closes it again
    const o = ramp([[0, 0.12], [0.3, 1], [0.5, 1], [0.8, 0.12], [1, 0.12]]), lf = 0.0026; K.anims.push(keyAnim([{ node: mv, y: (u) => -lf * o(u) }, { node: dia, y: (u) => -lf * 0.5 * o(u) }, { node: spr, sy: (u) => 1 - (lf * o(u)) / Ls }])); const warm = fluidMat('#ff7a2a', 0.45, 0.4, 'bulb warms'), hb = new THREE.Mesh(new THREE.CylinderGeometry(0.0074, 0.0074, 0.048, 24).rotateZ(Math.PI / 2), warm); hb.name = 'bulb is warm'; K.add(hb, bx, by + 0.0178, 0); hb.scale.setScalar(1e-3); K.anims.push(keyAnim([{ node: hb, s: (u) => (u > 0.06 && u < 0.46 ? 1 : 1e-3) }]));
    K.dots([v3(0, -0.14, 0.001), v3(0, -0.044, 0.001), v3(0, -0.033, 0.002), v3(0.0022, -0.02, 0.0085), v3(0.0035, -0.0085, 0.0082), v3(0.003, -0.0032, 0.0042)], REF.liq, REF.liq, 1, 0.0019, 0.0062, 'high-pressure liquid', 3); K.dots([v3(0, 0.001, 0.0016), v3(0.002, yo, 0.0016), v3(0.018, yo, 0.0016), v3(0.026, yo, 0.003), v3(0.14, yo, 0.003)], REF.mix, REF.suc, 2, 0.0021, 0.0056, 'cold liquid + flash gas', 3); K.dots([v3(bx + 0.095, by, 0.0125), v3(bx - 0.08, by, 0.0125)], '#ff9d5a', '#ff9d5a', 1, 0.0021, 0.009, 'suction vapour (superheated)', 2);
    K.port('in', 0, -0.1, 0, 0, -1, 0); K.port('out', 0.092, yo, 0, 1, 0, 0);
    K.L(-0.03, 0.037, 0.005, 'power head + diaphragm'); K.L(-0.03, 0.024, 0.01, 'transmission plate'); K.L(-0.03, 0.004, 0.012, 'push rods'); K.L(0.012, -0.008, 0.014, 'valve core + seat: pressure drops here'); K.L(-0.03, -0.02, 0.01, 'adjusting spring'); K.L(0.03, -0.038, 0.01, 'adjusting screw: sets the superheat'); K.L(bx, by + 0.035, 0, 'sensing bulb on the suction line'); K.L(0, 0.073, 0, 'capillary tube'); K.L(0.0, -0.11, 0.004, 'liquid in'); K.L(0.085, yo - 0.016, 0, 'to the evaporator'); K.L(-0.056, 0.0135, -0.02, 'balance tube'); return K.out();
  };

  /* refrigerant receiver, filter-drier, sight glass */
  B.receiver = (p, s, q) => {
    const D = Math.max(0.05, num(s[0], 0.2)), H = Math.max(D * 1.5, num(s[1], 0.7)), hz = q.horizontal === true || q.axis === 'x', cut = cutOf(q.cutaway, 'half'), R = D / 2, t = Math.max(0.003, D * 0.025), hd = R * 0.5, y0 = hz ? 0 : 0.1 + hd, g = new THREE.Group(), sub = [], anims = [], mports = {}, o = new THREE.Group(); g.add(o);
    const pr = []; for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI / 2; pr.push([R * Math.cos(a - Math.PI / 2), -hd + hd * (1 - Math.cos(a))].map((v, j) => (j ? -hd * Math.cos(a) : R * Math.sin(a)))); } const pi = pr.map(([r, y]) => [r * (R - t) / R, y * (hd - t) / hd]); const L = H - 2 * hd; const head = (top) => pr.concat(pi.slice().reverse()).map(([r, y]) => [r, top ? L - y : y]);
    [revCut(head(false), 'compBlack', 'bottom head', cut), revCut(tube(R - t, R, 0, L), 'compBlack', 'receiver shell', cut), revCut(head(true), 'compBlack', 'top head', cut)].forEach((m) => o.add(m));
    if (!hz) { o.position.y = y0; const lv = L * 0.45; const liq = new THREE.Group(); liq.name = 'liquid level (moves)'; o.add(liq); liq.add(fluidRev([[0, 0], [R - t, 0], [R - t, lv], [0, lv]], LINC('#ffb02e'), 0.55, 'liquid refrigerant', cut)); o.add(fluidRev(pi.concat([[0, 0]]), '#ffb02e', 0.55, 'liquid refrigerant', cut)); anims.push(keyAnim([{ node: liq, sy: (u) => 1 + 0.35 * Math.sin(TAU * u) }]));
      const rd = R * 0.1 + 0.004; const inn = [v3(-R * 0.45, L + hd + 0.06, 0), v3(-R * 0.45, L * 0.85, 0)], dip = [v3(R * 0.45, L + hd + 0.06, 0), v3(R * 0.45, -hd * 0.3, 0)]; o.add(tubeAlong(inn, rd, 'copper', 'liquid inlet'), tubeAlong(dip, rd, 'copper', 'outlet dip tube')); [-1, 1].forEach((sg) => o.add(put(cyl(rd * 1.9, 0.03, 'y', 'brassM', 'shut-off (rotalock) valve', 18), sg * R * 0.45, L + hd + 0.03, 0))); [0.3, 0.65].forEach((f) => o.add(put(cyl(R * 0.14, 0.012, 'x', 'glass', 'level sight glass', 18), -R, L * f, 0))); o.add(put(cyl(0.008, 0.05, 'y', 'brassM', 'fusible plug / relief valve', 12), 0, L + hd + 0.02, -R * 0.2));
      const W = (v) => v.clone().add(v3(0, y0, 0)); [[inn.slice().concat([v3(-R * 0.45, lv * 1.2, 0)]), 1], [[dip[1], dip[0], dip[0].clone().add(v3(0, 0.15, 0))], 2]].forEach(([pp]) => { const d = new THREE.Group(); d.name = 'liquid flow'; o.add(d); anims.push(flowDots(d, pp, LINC(REF.liq), LINC(REF.liq), 1, rd * 0.75, rd * 3.4, 'liquid', 2)); }); mports.in = { pos: W(inn[0]), dir: v3(0, 1, 0) }; mports.out = { pos: W(dip[0]), dir: v3(0, 1, 0) };
      [0, 1, 2].forEach((i) => { const a = (i / 3) * TAU + Math.PI / 6 + Math.PI, l = box(0.02, y0 + 0.02, 0.006, 'compBlack', 'leg'); l.rotation.y = -a; g.add(put(l, R * 0.85 * Math.cos(a), (y0 + 0.02) / 2, R * 0.85 * Math.sin(a))); g.add(put(box(0.05, 0.006, 0.04, 'compBlack', 'foot plate'), R * 0.9 * Math.cos(a), 0.003, R * 0.9 * Math.sin(a))); }); lab(sub, v3(0, y0 + L * 0.3, R), 'liquid store: covers load changes and pump-down', null); lab(sub, v3(R * 0.45, y0 + L + hd + 0.1, 0), 'outlet: dip tube takes liquid only', null); lab(sub, v3(-R * 0.45, y0 + L + hd + 0.16, 0), 'liquid from condenser', null); }
    else { o.rotation.z = -Math.PI / 2; o.position.set(-L / 2, R + 0.08, 0); const lq = levelFill(R - t, -R * 0.1, L * 0.99, '#ffb02e', 0.55, 'liquid refrigerant', cut === 'half'); g.add(put(lq, 0, R + 0.08, 0)); const rd = R * 0.1 + 0.004, yt = R + 0.08; g.add(tubeAlong([v3(-L * 0.4, yt + R + 0.07, 0), v3(-L * 0.4, yt + R * 0.6, 0)], rd, 'copper', 'liquid inlet'), tubeAlong([v3(L * 0.4, yt + R + 0.07, 0), v3(L * 0.4, yt - R * 0.75, 0)], rd, 'copper', 'outlet dip tube')); mports.in = { pos: v3(-L * 0.4, yt + R + 0.07, 0), dir: v3(0, 1, 0) }; mports.out = { pos: v3(L * 0.4, yt + R + 0.07, 0), dir: v3(0, 1, 0) }; [[mports.in.pos, v3(-L * 0.4, yt, 0)], [v3(L * 0.4, yt - R * 0.7, 0), mports.out.pos]].forEach((pp) => { const d = new THREE.Group(); d.name = 'liquid flow'; g.add(d); anims.push(flowDots(d, pp.map((v) => v.clone()), LINC(REF.liq), LINC(REF.liq), 1, rd * 0.75, rd * 3.4, 'liquid', 2)); }); [-1, 1].forEach((sg) => g.add(put(box(0.04, 0.1, D * 0.9, 'compBlack', 'saddle foot'), sg * L * 0.3, 0.05, 0))); lab(sub, v3(0, yt + R + 0.04, 0), 'liquid receiver', null); }
    return { g, subLabels: sub, anims, mports };
  };
  B.filter_drier = (p, s, q) => {
    const dp = Math.max(0.004, num(s[0], 0.016)), k = dp / 0.016, K = kit(k, 'filter-drier (scale)'), { S } = K, cut = cutOf(q.cutaway, 'half'), R = 0.038, L = 0.16, t = 0.002;
    S.add(revX([[0.008, -L / 2 - 0.02], [0.012, -L / 2 - 0.02], [R, -L / 2 + 0.005], [R, L / 2 - 0.005], [0.012, L / 2 + 0.02], [0.008, L / 2 + 0.02], [0.008, L / 2 + 0.016], [R - t, L / 2 - 0.007], [R - t, -L / 2 + 0.007], [0.008, -L / 2 - 0.016]], 'painted', 'steel shell', cut)); S.children[0].traverse((o) => { if (o.isMesh && !/cut face/.test(o.name)) o.material = matD('castBlue'); });
    S.add(revX([[0, 0.05], [0.026, 0.05], [0.026, -0.048], [0.012, -0.048], [0.012, 0.03], [0, 0.03]], 'media', 'solid desiccant core (molecular sieve + alumina)', cut, 0, 0, 'bagMedia')); S.add(revX([[0, 0.052], [0.034, 0.052], [0.034, 0.056], [0, 0.056]], 'grating', 'outlet screen', cut)); const pts = []; for (let i = 0; i <= 60; i++) { const a = (i / 60) * TAU * 4; pts.push(v3(-0.066 + 0.018 * (i / 60), 0.018 * Math.cos(a), 0.018 * Math.sin(a))); } S.add(mesh(sweep(pts, 0.0012, 6), 'spring', 'core spring')); [-1, 1].forEach((sg) => K.add(cyl(0.008, 0.035, 'x', 'copper', 'solder connection', 18), sg * (L / 2 + 0.035), 0, 0));
    { const a = box(0.05, 0.01, 0.0015, 'white', 'flow arrow label'); K.add(a, 0, R * 0.2, -R - 0.0005); const pl = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.02, 3), mat('white')); pl.rotation.z = -Math.PI / 2; pl.name = 'flow arrow'; K.add(pl, 0.0, R + 0.0015, -0.002); } K.dots([v3(-0.17, 0, 0.001), v3(-0.07, 0, 0.001), v3(-0.052, 0.031, 0.002), v3(0.0, 0.031, 0.002)], '#b97a1a', '#b97a1a', 1, 0.0035, 0.013, 'liquid with moisture + dirt', 2); K.dots([v3(0.0, 0.028, 0.003), v3(0.01, 0.006, 0.003), v3(0.04, 0.003, 0.002), v3(0.17, 0, 0.001)], '#ffcf5a', '#ffcf5a', 1, 0.0035, 0.013, 'clean dry liquid', 2);
    K.port('in', -L / 2 - 0.0525, 0, 0, -1, 0, 0); K.port('out', L / 2 + 0.0525, 0, 0, 1, 0, 0); K.L(0, R + 0.02, 0, 'filter-drier: takes out water, acid and dirt'); K.L(0.0, -0.015, 0.03, 'desiccant core'); K.L(0.054, -0.03, 0.02, 'screen'); return K.out();
  };
  B.sight_glass = (p, s, q) => {
    const dp = Math.max(0.004, num(s[0], 0.016)), k = dp / 0.016, K = kit(k, 'sight glass (scale)'), { S } = K; S.add(cylX(0.011, 0.07, 0, 'brassM', 'body', 24)); K.add(cyl(0.02, 0.026, 'z', 'brassM', 'glass housing', 32), 0, 0, 0.006); [-1, 1].forEach((sg) => { K.add(mesh(hexGeo(0.024, 0.014).rotateZ(Math.PI / 2), 'brassM', 'flare nut'), sg * 0.038, 0, 0); K.add(cyl(0.008, 0.05, 'x', 'copper', 'connection', 18), sg * 0.065, 0, 0); }); const rg = new THREE.Mesh(ringX(0.02, 0.0145, 0.005), mat('brassM')); rg.rotation.y = Math.PI / 2; rg.name = 'bezel'; K.add(rg, 0, 0, 0.021);
    { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.0145, 0.0145, 0.004, 32).rotateX(Math.PI / 2), fluidMat(LINC('#e0a63c'), 0.95, 0.1, 'liquid refrigerant')); w.name = 'liquid'; K.add(w, 0, 0, 0.0185); } const dry = new THREE.Mesh(new THREE.CylinderGeometry(0.0052, 0.0052, 0.001, 24).rotateX(Math.PI / 2), fluidMat(LINC('#20b050'), 0.99, 0.35, 'indicator dry')); dry.name = 'moisture indicator: green = dry'; K.add(dry, 0, 0, 0.0216); const wet = new THREE.Mesh(new THREE.CylinderGeometry(0.0053, 0.0053, 0.001, 24).rotateX(Math.PI / 2), fluidMat(LINC('#ffd400'), 0.99, 0.35, 'indicator wet')); wet.name = 'moisture indicator: yellow = wet'; K.add(wet, 0, 0, 0.0222); wet.scale.setScalar(1e-3); const gl = new THREE.Mesh(new THREE.SphereGeometry(0.0155, 24, 8, 0, TAU, 0, 0.9).rotateX(Math.PI / 2), mat('glass')); gl.name = 'glass'; K.add(gl, 0, 0, 0.0095);
    const bub = K.dots([v3(-0.014, 0.003, 0.0222), v3(0.014, 0.006, 0.0222)], '#ffffff', '#ffffff', 1, 0.0016, 0.0042, 'flash-gas bubbles', 3), b2 = K.dots([v3(-0.014, -0.007, 0.0222), v3(0.014, -0.0075, 0.0222)], '#ffffff', '#ffffff', 1, 0.0012, 0.0045, 'flash-gas bubbles', 2); const show = ramp([[0, 0], [0.45, 0], [0.55, 1], [0.85, 1], [0.92, 0], [1, 0]]); [bub, b2].forEach((d) => { K.anims.push(keyAnim([{ node: d, s: (u) => (show(u) > 0.5 ? 1 : 1e-3) }])); }); K.anims.push(keyAnim([{ node: wet, s: (u) => (show(u) > 0.5 ? 1 : 1e-3) }]));
    K.port('in', -0.09, 0, 0, -1, 0, 0); K.port('out', 0.09, 0, 0, 1, 0, 0); K.L(0, 0.032, 0.01, 'clear = full liquid · bubbles = low charge'); K.L(0, -0.034, 0.02, 'dot: green = dry · yellow = wet'); return K.out();
  };

  // ---------- water side ----------
  /* fire-tube package boiler (3-pass, wet-back). size [shell Ø, shell length]; burner at −x; pos = floor centre */
  B.fire_tube_boiler = (p, s, q) => {
    const D = Math.max(0.5, num(s[0], 2)), k = D / 2, Ln = clampN(num(s[1], D * 2.1) / k, 2.6, 9), K = kit(k, 'boiler (scale)'), { S } = K, cut = cutOf(q.cutaway, 'half'), hot = q.medium === 'hot_water', R = 1, yc = 1.28, t = 0.03, x0 = -Ln / 2, x1 = Ln / 2, H2 = cut === 'half';
    const C = (o, x, y, z) => K.add(o, x || 0, (y || 0) + yc, z || 0);
    S.add(revXT(tube(R - t, R, x0, x1), 'castBlue', 'pressure shell', cut, 0, yc, 0)); S.add(revXT(tube(R, R + 0.07, x0 + 0.05, x1 - 0.05), 'clad', 'insulation + cladding', cut, 0, yc, 0, 'bagMedia'));
    // flat end plates (tube sheets), full discs with red rim on the cut half
    const sheetK = 'steel'; [x0 + 0.03, x1 - 0.03].forEach((x) => S.add(revXT([[0, x - 0.02], [R - t, x - 0.02], [R - t, x + 0.02], [0, x + 0.02]], sheetK, 'tube sheet', cut, 0, yc, 0)));
    // furnace: corrugated flue, reversal chamber (wet back)
    const rf = 0.33, yf = -0.36, xr = x1 - 0.75, pf = [], pi = []; const nC = Math.round((xr - x0) / 0.14); for (let i = 0; i <= nC * 4; i++) { const x = x0 + ((xr - x0) * i) / (nC * 4), r = rf + 0.018 * Math.sin((i / 4) * TAU); pf.push([r, x]); pi.push([r - 0.016, x]); } S.add(revXT(pf.concat(pi.reverse()), 'steel', 'corrugated furnace (1st pass)', cut, 0, yc + yf, 0));
    const rr = 0.62, xq = x1 - 0.32, yr = -0.12; S.add(revXT([[0, xq - 0.015], [rr, xq - 0.015], [rr, xr], [rr - 0.02, xr], [rr - 0.02, xq - 0.03], [0, xq - 0.03]].map(([a, b]) => [a, b]), 'steel', 'reversal chamber (wet back)', cut, 0, yc + yr, 0)); { const cp = new THREE.Mesh(new THREE.ShapeGeometry((() => { const sh = new THREE.Shape(); const a0 = H2 ? Math.PI / 2 : 0, al = H2 ? Math.PI : TAU; sh.absarc(0, 0, rr, a0, a0 + al, false); const h = new THREE.Path(); h.absarc(0, yf - yr, rf, 0, TAU, true); if (!H2) sh.holes.push(h); return sh; })(), 32), matD('steel')); cp.name = 'reversal chamber tube plate'; cp.rotation.y = -Math.PI / 2; cp.scale.x = H2 ? 1 : 1; C(cp, xr, yr, 0); if (H2) cp.visible = true; }
    // tubes: 2nd pass (reversal → front box), 3rd pass (front box → rear smoke box)
    const keep2 = (y, z) => y + yr < 0.33 && Math.hypot(y + yr - yf, z) > rf + 0.07 && y + yr > -0.36 && Math.abs(z) > 0.1; const L2 = xr - x0, g2 = [], g3 = []; const addT = (list, y, z, a, b) => { const c = new THREE.CylinderGeometry(0.028, 0.028, b - a, 10, 1, true); c.rotateZ(Math.PI / 2); c.translate((a + b) / 2, y, z); list.push(c); };
    for (let y = -0.02; y <= 0.18; y += 0.085) for (let z = -0.4; z <= 0.4; z += 0.085) if (Math.hypot(y - yr, z) < rr - 0.07 && Math.hypot(y - yf, z) > rf + 0.055 && (!H2 || z < 0.03)) addT(g2, y, z, x0, xr); for (let j = 0; j < 2; j++) for (let z = -0.62 + j * 0.0425; z <= 0.62; z += 0.085) { const y = 0.5 - 0.2 * (z / 0.62) ** 2 * 0 - j * 0.08 - 0.02; if (Math.hypot(y, z) < R - 0.12 && (!H2 || z < 0.03)) addT(g3, y, z, x0, x1); }
    for (let i = 0; i < 7; i++) { const a = Math.PI * (0.93 + i * 0.0), y = 0.2 - i * 0.085; const z = -0.8 + i * 0.012; if (Math.hypot(y, z) < R - 0.1) { addT(g3, y, z, x0, x1); if (!H2) addT(g3, y, -z, x0, x1); } } const m2 = mesh(merge(g2), 'bronze', 'fire tubes, 2nd pass'), m3 = mesh(merge(g3), 'copper', 'fire tubes, 3rd pass'); C(m2); C(m3);
    // water and steam space
    const lev = hot ? R - t - 0.02 : 0.62; C(levelFill(R - t, lev, Ln - 0.12, '#2a8cff', 0.2, 'boiler water', H2)); if (!hot) { [0.15, -0.2, -0.55].forEach((x, i) => K.dots([v3(x * Ln * 0.6, yc + 0.5, -0.1 - 0.2 * i), v3(x * Ln * 0.6, yc + lev, -0.1 - 0.2 * i)], '#ffffff', '#ffffff', 1, 0.018, 0.05, 'steam bubbles', 2)); }
    // front smoke box + burner, rear smoke box + stack
    S.add(revXT([[R * 0.98, x0], [R * 0.98, x0 - 0.3], [0.4, x0 - 0.3], [0.4, x0 - 0.27], [R * 0.98 - 0.03, x0 - 0.27], [R * 0.98 - 0.03, x0]].map((a) => a), 'struct', 'front smoke box door', cut, 0, yc, 0)); S.add(revXT([[R * 0.98, x1], [R * 0.98, x1 + 0.32], [0, x1 + 0.32], [0, x1 + 0.29], [R * 0.98 - 0.03, x1 + 0.29], [R * 0.98 - 0.03, x1]], 'struct', 'rear smoke box', cut, 0, yc, 0)); S.add(revXT(tube(rf - 0.02, rf + 0.12, x0 - 0.28, x0), 'bagMedia', 'burner quarl (refractory)', cut, 0, yc + yf, 0));
    const bx = x0 - 0.3; C(cylX(0.2, 0.36, 0, 'castBlue', 'burner head', 32), bx - 0.16, yf, 0); C(cylX(0.13, 0.5, 0, 'ss', 'blast tube', 28), bx + 0.16, yf, 0); C(box(0.5, 0.55, 0.5, 'castBlue', 'burner housing'), bx - 0.55, yf, 0); const bf = scrollFan(0.2, 0.2, true); bf.g.rotation.y = 0; C(bf.g, bx - 0.6, yf - 0.02, 0.38); K.turn(bf.wh, v3(0, 0, 1), -6); C(motorX(0.1, 0.28), bx - 0.6, yf + 0.42, 0); C(cyl(0.05, 0.55, 'y', 'yellow', 'gas supply', 18), bx - 0.2, yf - 0.4, -0.25); C(box(0.14, 0.2, 0.16, 'dark', 'gas safety valves'), bx - 0.2, yf - 0.36, -0.25); K.port('fuel', bx - 0.2, yc + yf - 0.67, -0.25, 0, -1, 0);
    const fl = B.flame(p, [L2 * 0.72, rf * 1.35], { dir: [1, 0, 0], fuel: q.fuel || 'gas' }); fl.g.name = 'flame (burning)'; C(fl.g, x0 + 0.06, yf, 0); const la = fl.flameSets[0].layers; K.anims.push({ clip: 'run', make: (T) => { const n = 72, ts = []; for (let i = 0; i <= n; i++) ts.push((i / n) * T); return la.map((nd, j) => new THREE.VectorKeyframeTrack(nd.uuid + '.scale', ts, [].concat(...ts.map((tt) => { const a = TAU * (tt / T); return [1 + 0.06 * Math.sin(7 * a + j), 0.95 + 0.08 * Math.sin(5 * a + j * 1.3) + 0.04 * Math.sin(11 * a), 1 + 0.06 * Math.cos(6 * a + j)]; })))); } });
    const xs = x1 + 0.16; K.add(cyl(0.2, 1.1, 'y', 'struct', 'flue gas outlet (to stack)', 32), xs, yc + R + 0.45, -0.1); K.port('flue', xs, yc + R + 1, -0.1, 0, 1, 0);
    // gas path through the three passes
    const zz = 0.06; [[-0.12, 0.09], [0.1, 0.02]].forEach(([dy, zo], i) => { K.dots([v3(x0 + L2 * 0.62, yc + yf + dy, zz), v3(xr + 0.1, yc + yf + dy, zz), v3(xq - 0.09, yc + yf + 0.2, zz), v3(xq - 0.1, yc + 0.02 + i * 0.1, zz), v3(xr, yc + 0.06 + i * 0.08, zz)], '#ff3a10', '#ff6a20', 2, 0.03, 0.13, 'combustion gas', 2); }); [0.02, 0.15].forEach((y) => K.dots([v3(xr, yc + y, zz), v3(x0, yc + y, zz)], '#ff7a2a', '#ffae5a', 4, 0.026, 0.14, 'combustion gas', 2)); K.dots([v3(x0, yc + 0.08, zz), v3(x0 - 0.15, yc + 0.12, zz), v3(x0 - 0.15, yc + 0.4, zz), v3(x0, yc + 0.45, zz)], '#ffb060', '#ffb868', 1, 0.026, 0.1, 'combustion gas', 2); [0.4, 0.48].forEach((y) => K.dots([v3(x0, yc + y, zz), v3(x1, yc + y, zz)], '#ffc070', '#c9b8a8', 4, 0.026, 0.14, 'combustion gas', 2)); K.dots([v3(x1 + 0.05, yc + 0.45, 0.02), v3(xs, yc + 0.6, 0), v3(xs, yc + R + 1.4, -0.1)], '#b8aca2', '#a8a8a8', 1, 0.03, 0.13, 'flue gas', 2);
    // mountings: steam outlet / flow, safety valves, gauge glass, feed, blowdown, panel, skid
    const nz = (x, r, nm, pt, top) => { const pp = v3(x, yc + R + (top || 0.3), 0); nozzle(S, pp, v3(0, 1, 0), r, top || 0.3, 'steel', nm); if (pt) K.port(pt, pp.x, pp.y, pp.z, 0, 1, 0); }; nz(0.1, 0.1, hot ? 'hot-water flow' : 'steam outlet', hot ? 'hot_water_out' : 'steam_out', 0.36); if (!hot) K.dots([v3(0.1, yc + 0.72, -0.02), v3(0.1, yc + R + 0.95, 0)], '#ffffff', '#ffffff', 1, 0.035, 0.1, 'steam', 3); else { nz(x1 - 0.8, 0.1, 'hot-water return', 'return_in', 0.36); }
    [0.65, 0.95].forEach((x) => { nozzle(S, v3(x, yc + R + 0.2, 0), v3(0, 1, 0), 0.045, 0.2, 'steel', 'safety valve nozzle'); K.add(cyl(0.05, 0.12, 'y', 'castBlue', 'safety valve body', 18), x, yc + R + 0.27, 0); K.add(cyl(0.035, 0.2, 'y', 'castBlue', 'safety valve bonnet', 16), x, yc + R + 0.43, 0); K.add(cyl(0.04, 0.14, 'z', 'castBlue', 'safety valve outlet', 16), x, yc + R + 0.28, -0.1); });
    const gx = x0 - 0.12; if (!hot) { K.add(cyl(0.014, 0.5, 'y', 'glass', 'gauge glass', 14), x0 + 0.5, yc + 0.6, -R - 0.14).position.set(gx, yc + 0.62, R * 0.0 - 0.0); S.children[S.children.length - 1].position.set(x0 - 0.36, yc + 0.6, -0.35); K.add(cyl(0.011, 0.26, 'y', 'water', 'water in gauge glass', 12), x0 - 0.36, yc + 0.48, -0.35); [0.36, 0.84].forEach((y) => K.add(cyl(0.018, 0.1, 'x', 'brassM', 'gauge cock', 12), x0 - 0.33, yc + y, -0.35)); K.L(x0 - 0.4, yc + 0.95, -0.35, 'water-level gauge glass'); }
    K.add(cyl(0.045, 0.35, 'z', 'pipe', 'feed-water inlet', 18), x1 - 1.1, yc + 0.2, -R - 0.15); K.port('feedwater', x1 - 1.1, yc + 0.2, -R - 0.32, 0, 0, -1); K.add(cyl(0.04, 0.3, 'y', 'pipe', 'blowdown', 18), 0.2, yc - R - 0.1, 0); K.port('blowdown', 0.2, yc - R - 0.25, 0, 0, -1, 0); K.add(ctrlBox(0.5, 0.75, 0.2, 'cubicle'), x0 + 0.5, yc + 0.1, -R - 0.2).rotation.y = Math.PI; { const mn = cyl(0.32, 0.05, 'y', 'castBlue', 'manhole', 28); K.add(mn, -0.75, yc + R + 0.06, 0); }
    [-1, 1].forEach((sg) => { const b = iBeam(Ln + 0.5, 0.2, 0.12, 'struct', 'skid beam'); K.add(b, 0, 0.1, sg * 0.5); }); [x0 + 0.5, x1 - 0.5].forEach((x) => { const sh = new THREE.Shape(); sh.moveTo(-0.75, 0); sh.lineTo(0.75, 0); sh.lineTo(0.75, 0.42); sh.absarc(0, yc - 0.2, R + 0.0, -0.72, -Math.PI + 0.72, true); sh.closePath(); const ge = new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: false }); ge.rotateY(Math.PI / 2); K.add(mesh(ge, 'struct', 'saddle'), x, 0.2, 0); });
    K.L(x0 + L2 * 0.4, yc + yf, rf, '1st pass: flame in the corrugated furnace'); K.L(x1 - 0.5, yc - 0.6, 0.3, 'wet-back reversal chamber'); K.L(0, yc + 0.1, 0.25, '2nd pass fire tubes'); K.L(0.3, yc + 0.5, 0.25, '3rd pass fire tubes'); if (!hot) K.L(-0.6, yc + 0.8, 0.1, 'steam space'); K.L(bx - 0.6, yc + yf + 0.65, 0.2, 'burner + combustion fan'); K.L(0.8, yc + R + 0.65, 0, 'safety valves'); K.L(0.1, yc + R + 0.55, 0.1, hot ? 'hot water out' : 'steam out'); K.L(xs, yc + R + 1.1, 0, 'flue gas to economiser / stack'); return K.out();
  };

  /* closed expansion tank: bladder (default) or diaphragm. size [Ø, height] */
  B.expansion_tank = (p, s, q) => {
    const D = Math.max(0.1, num(s[0], 0.6)), k = D / 0.6, Hn = clampN(num(s[1], D * 2) / k, 0.7, 3), K = kit(k, 'expansion tank (scale)'), { S } = K, cut = cutOf(q.cutaway, 'half'), dm = q.kind === 'diaphragm', R = 0.3, t = 0.008, hd = 0.14, yb = 0.18, y0 = yb + hd, y1 = yb + Hn - 0.18 - hd, M = 'red';
    const hp = (sg, y) => { const o = [], i2 = []; for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI / 2; o.push([R * Math.cos(a), y + sg * hd * Math.sin(a)]); i2.push([(R - t) * Math.cos(a), y + sg * (hd - t) * Math.sin(a)]); } return o.concat(i2.reverse()); }; S.add(revCut(hp(-1, y0), M, 'bottom head', cut), revCut(tube(R - t, R, y0, y1), M, 'steel shell', cut), revCut(hp(1, y1), M, 'top head', cut));
    S.add(fluidRev([[0, y0 - hd + t], [R * 0.7, y0 - hd * 0.7], [R - t - 0.002, y0], [R - t - 0.002, y1], [R * 0.7, y1 + hd * 0.7], [0, y1 + hd - t]], LINC('#bfe6ff'), 0.13, 'nitrogen / air cushion', cut)); const Hm = y1 - y0, wv = (u) => 0.5 - 0.5 * Math.cos(TAU * u);
    if (dm) { const ym = y0 + Hm * 0.35, w = new THREE.Group(); w.name = 'system water (level moves)'; w.position.y = y0 - hd + t; S.add(w); const h0 = ym - w.position.y; w.add(fluidRev([[0, 0.001], [R * 0.7, hd * 0.3], [R - t - 0.004, hd], [R - t - 0.004, h0], [0, h0 + 0.04]], LINC('#ff7a4a'), 0.55, 'water', cut)); w.add(revCut([[0, h0 + 0.04], [R - t - 0.003, h0], [R - t - 0.003, h0 + 0.008], [0, h0 + 0.05]], 'bladderM', 'rubber diaphragm', cut, 40, 'bladderM')); K.anims.push(keyAnim([{ node: w, sy: (u) => 0.8 + 0.75 * wv(u) }])); w.scale.y = 0.8; }
    else { const w = new THREE.Group(); w.name = 'bladder with system water (grows)'; w.position.y = y0 - hd + t + 0.004; S.add(w); const hB = Hm + 2 * hd - 0.12, o = [], i2 = []; for (let i = 0; i <= 20; i++) { const u = i / 20, r = 0.255 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + u * 0.94)), 0.55) * (u < 0.99 ? 1 : 0); o.push([Math.max(0, r), u * hB]); i2.push([Math.max(0, r - 0.006), u * hB]); } o[0][0] = 0.06; i2[0][0] = 0.054; i2[20][1] -= 0.006; w.add(revCut(o.concat(i2.slice().reverse()), 'bladderM', 'rubber bladder', cut, 40, 'bladderM')); w.add(fluidRev([[0, 0]].concat(i2), LINC('#ff7a4a'), 0.92, 'water', cut)); K.anims.push({ clip: 'run', make: (T) => { const n = 60, ts = [], sv = []; for (let i = 0; i <= n; i++) { const v = wv(i / n), r = 0.62 + 0.38 * v; ts.push((i / n) * T); sv.push(r, 0.55 + 0.45 * v, r); } return [new THREE.VectorKeyframeTrack(w.uuid + '.scale', ts, sv)]; } }); w.scale.set(0.62, 0.55, 0.62); }
    nozzle(S, v3(0, 0.02, 0), v3(0, -1, 0), 0.03, yb - 0.01, 'steel', 'system connection'); K.port('system', 0, 0.02, 0, 0, -1, 0); { const d = K.dots([v3(0, 0.02, 0.034), v3(0, y0 - hd + 0.03, 0.034)], '#ff7a4a', '#ff7a4a', 1, 0.01, 0.034, 'water', 2); K.anims.push(keyAnim([{ node: d, s: (u) => (u < 0.5 ? 1 : 1e-3) }])); } K.add(cyl(0.012, 0.06, 'y', 'brassM', 'gas charging valve', 12), 0.08, y1 + hd + 0.01, -0.03); S.add(tubeAlong([v3(-0.1, y1 + hd * 0.92, -0.03), v3(-0.1, y1 + hd + 0.07, -0.03)], 0.008, 'steel', 'gauge siphon')); { const gg = new THREE.Group(); gg.name = 'pressure gauge'; gg.add(cyl(0.05, 0.03, 'z', 'dark', 'gauge case', 28), put(cyl(0.044, 0.002, 'z', 'white', 'dial', 28), 0, 0, 0.016)); const nd = new THREE.Group(); nd.name = 'pointer (moves)'; nd.position.z = 0.02; nd.add(put(box(0.004, 0.036, 0.002, 'red', 'pointer'), 0, 0.014, 0)); gg.add(nd); K.add(gg, -0.1, y1 + hd + 0.12, -0.03); nd.rotation.z = 1.6; K.anims.push(keyAnim([{ node: nd, rz: (u) => -2.2 * wv(u) }])); }
    [0, 1, 2].forEach((i) => { const a = (i / 3) * TAU + Math.PI / 6 + Math.PI, l = box(0.05, yb + hd * 0.7, 0.008, M, 'leg'); l.rotation.y = -a; K.add(l, R * 0.88 * Math.cos(a), (yb + hd * 0.7) / 2, R * 0.88 * Math.sin(a)); K.add(box(0.08, 0.008, 0.08, M, 'foot plate'), R * 0.9 * Math.cos(a), 0.004, R * 0.9 * Math.sin(a)); }); K.L(0.1, y0 + Hm * 0.3, 0.15, 'water heats up and expands into the tank'); K.L(0.15, y1 + 0.03, 0.12, 'gas cushion is compressed, pressure rises a little'); K.L(0, 0.05, 0.08, 'connect at the pump suction side'); K.L(0.1, y1 + hd + 0.07, 0, 'gas charging valve'); return K.out();
  };

  /* tangential air (and dirt) separator. size [pipe OD] */
  B.air_separator = (p, s, q) => {
    const od = Math.max(0.02, num(s[0], 0.1143)), k = od / 0.1143, K = kit(k, 'air separator (scale)'), { S } = K, cut = cutOf(q.cutaway, 'half'), R = 0.17, t = 0.007, y0 = 0.3, y1 = 0.86, hd = 0.085, M = 'castBlue', rp = 0.057;
    const hp = (sg, y) => { const o = [], i2 = []; for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI / 2; o.push([R * Math.cos(a), y + sg * hd * Math.sin(a)]); i2.push([(R - t) * Math.cos(a), y + sg * (hd - t) * Math.sin(a)]); } return o.concat(i2.reverse()); }; S.add(revCut(hp(-1, y0), M, 'bottom head', cut), revCut(tube(R - t, R, y0, y1), M, 'shell', cut), revCut(hp(1, y1), M, 'top head', cut)); S.add(fluidRev([[0, y0 - hd + t], [R * 0.7, y0 - hd * 0.65], [R - t, y0], [R - t, y1], [R * 0.7, y1 + hd * 0.65], [0, y1 + hd - t]], LINC('#2a8cff'), 0.16, 'water', cut));
    const zo = -(R - rp - 0.004), yi = y1 - 0.11, yo = y0 + 0.11, f = flg(0.1143); [[-1, yi, 'in'], [1, yo, 'out']].forEach(([sg, y, n]) => { const xF = sg * (R + 0.16); K.add(cyl(rp, 0.2, 'x', M, n === 'in' ? 'tangential inlet' : 'tangential outlet', 28), sg * (R + 0.06), y, zo); const fg = flangeG(f, 0.1143, 'slip_on', xF, -sg, 'steel'); fg.position.set(0, y, zo); S.add(fg); K.port(n, xF, y, zo, sg, 0, 0); });
    const sc = revCut(tube(0.066, 0.068, y0 - 0.02, y1 - 0.02), 'grating', 'perforated core / strainer tube', cut, 32, 'grating'); S.add(sc); { const rg = []; for (let y = y0; y < y1 - 0.03; y += 0.022) { const tt = new THREE.TorusGeometry(0.069, 0.0016, 4, 24, cut === 'half' ? Math.PI : TAU); tt.rotateX(-Math.PI / 2); rg.push(tt.translate(0, y, 0)); } S.add(mesh(merge(rg), 'ss', 'screen wires')); }
    const spin = []; for (let i = 0; i <= 90; i++) { const u = i / 90, a = Math.PI * 0.5 + u * TAU * 3.0; spin.push(v3(0.118 * -Math.cos(a - Math.PI / 2 + Math.PI / 2) * 1, yi - (yi - yo) * u, -0.118 * Math.sin(a))); } K.dots([v3(-0.5, yi, zo), v3(-0.14, yi, zo)], '#2a8cff', '#2a8cff', 1, 0.011, 0.04, 'water with air', 2); K.dots(spin, '#2a8cff', '#1260c0', 3, 0.0095, 0.05, 'swirling water', 2); K.dots([v3(0.12, yo, zo), v3(0.5, yo, zo)], '#1260c0', '#1260c0', 1, 0.011, 0.04, 'air-free water', 2); [[0.02, 0.012], [-0.025, 0.02], [0.0, -0.02]].forEach(([x, z], i) => K.dots([v3(x, y0 + 0.05 + i * 0.1, z), v3(x * 0.6, y1 + 0.02, z * 0.6), v3(0, y1 + hd + 0.02, 0)], '#ffffff', '#ffffff', 1, 0.0065 - i * 0.001, 0.04, 'air bubbles', 2));
    K.add(cyl(0.014, 0.05, 'y', 'steel', 'vent connection', 14), 0, y1 + hd + 0.02, 0); K.add(cyl(0.034, 0.075, 'y', 'brassM', 'automatic air vent', 24), 0, y1 + hd + 0.08, 0); K.add(cyl(0.009, 0.02, 'y', 'dark', 'vent cap', 12), 0.012, y1 + hd + 0.127, 0); K.port('vent', 0, y1 + hd + 0.137, 0, 0, 1, 0); K.add(cyl(0.02, 0.12, 'y', 'steel', 'blowdown connection', 16), 0, y0 - hd - 0.05, 0); const vb = ctrlValve(0.012); K.add(cyl(0.028, 0.045, 'y', 'brassM', 'blowdown ball valve', 18), 0, y0 - hd - 0.085, 0); K.add(box(0.09, 0.006, 0.014, 'red', 'valve lever'), 0.045, y0 - hd - 0.085, 0.03); K.port('drain', 0, y0 - hd - 0.11, 0, 0, -1, 0);
    [0, 1, 2].forEach((i) => { const a = (i / 3) * TAU + Math.PI / 6 + Math.PI; K.add(cyl(0.012, y0 - 0.02, 'y', M, 'leg', 12), R * 0.92 * Math.cos(a), (y0 - 0.02) / 2, R * 0.92 * Math.sin(a)); K.add(box(0.06, 0.006, 0.06, M, 'foot plate'), R * 0.92 * Math.cos(a), 0.003, R * 0.92 * Math.sin(a)); }); K.L(0.0, y1 + hd + 0.17, 0, 'automatic air vent'); K.L(0.1, (y0 + y1) / 2, 0.08, 'swirl: light air gathers in the centre and rises'); K.L(-0.3, yi + 0.12, zo, 'water with air bubbles in'); K.L(0.3, yo + 0.12, zo, 'air-free water out'); K.L(0.06, y0 - hd - 0.1, 0.03, 'dirt blowdown'); return K.out();
  };

  /* ---------- chillers. kind screw (water-cooled) | centrifugal (water-cooled) | air_cooled. size [length]; pos = floor centre ---------- */
  B.chiller = (p, s, q) => {
    const kn = String(q.kind || 'screw').toLowerCase(), kind = /centrif|turbo|mag/.test(kn) ? 'centrifugal' : /air/.test(kn) ? 'air_cooled' : 'screw', L0 = { screw: 3.6, centrifugal: 4.4, air_cooled: 4.8 }[kind], k = Math.max(0.5, num(s[0], L0)) / L0, K = kit(k, 'chiller (scale)'), { S } = K, cut = q.cutaway === false || q.cutaway === 'none' ? 'none' : 'half';
    // horizontal shell-and-tube barrel along x with a cut window in the middle; returns nothing, adds tubes, tube sheets, water boxes
    const barrel = (o) => { const { L, R, y, z, nm, K1, tubeK, side, ins } = o, t = 0.012, xw = L * 0.34, G = new THREE.Group(); G.name = nm; G.position.set(o.x || 0, y, z); S.add(G); const sk = ins ? 'armaflex' : 'castBlue';
      if (cut === 'none') G.add(revXT(tube(R - t, R, -L / 2, L / 2), sk, nm + ' shell', 'none')); else { G.add(revXT(tube(R - t, R, -L / 2, -xw), sk, nm + ' shell', 'none'), revXT(tube(R - t, R, xw, L / 2), sk, nm + ' shell', 'none'), revXT(tube(R - t, R, -xw, xw), sk, nm + ' shell', o.q || 'half')); [-1, 1].forEach((sg) => { const r0 = new THREE.Mesh(ringX(R, R - t, 0.004), matD('section')); r0.name = 'cut face'; r0.position.x = sg * xw; G.add(r0); }); }
      [-1, 1].forEach((sg) => { G.add(cylX(R + 0.04, 0.035, sg * (L / 2), 'steel', 'tube sheet', 44)); G.add(cylX(R + 0.04, 0.03, sg * (L / 2 + 0.14), K1, 'water-box flange', 44)); G.add(cylX(R, 0.12, sg * (L / 2 + 0.07), K1, 'water box', 44)); G.add(cylX(R * 0.97, 0.025, sg * (L / 2 + 0.165), K1, 'water-box cover', 44)); G.add(boltRing('x', v3(sg * (L / 2 + 0.1), 0, 0), R + 0.022, 20, 0.014, 0.14, true)); });
      G.add(tubeBundle(R - t - 0.015, L, 0.0125, o.pitch || 0.036, tubeK || 'copper', nm + ' tubes', o.keep)); [-0.17, 0, 0.17].forEach((f) => { const sh = new THREE.Mesh(new THREE.CylinderGeometry(R - t - 0.004, R - t - 0.004, 0.008, 40, 1, false, cut === 'none' ? 0 : Math.PI / 2, cut === 'none' ? TAU : Math.PI), matD('steel')); sh.rotation.z = -Math.PI / 2; sh.name = 'tube support plate'; sh.position.x = f * L; if (!o.noSup) G.add(sh); });
      // water nozzles on the box at `side`: inlet low, outlet high
      [[-1, o.pin], [1, o.pout]].forEach(([sg, pn]) => { const px = side * (L / 2 + 0.17), py = sg * R * 0.5, rN = R * 0.3; G.add(cylX(rN, 0.2, px + side * 0.1, K1, pn.replace(/_/g, ' '), 28)); const f = flg(rN * 2), fg = flangeG(f, rN * 2, 'slip_on', px + side * 0.2, -side, 'steel'); fg.position.y = py; G.add(fg); G.children[G.children.length - 2].position.y = py; K.port(pn, (o.x || 0) + px + side * 0.2, y + py, z, side, 0, 0); }); return G; };
    const wdots = (o, cA, cB, nm) => { // two-pass water: in low at `side`, back high — drawn just in front of the cut
      const sx = o.side, xe = o.L / 2 + 0.07, zz = o.z + 0.035, px = (o.x || 0); K.dots([v3(px + sx * (xe + 0.7), o.y - o.R * 0.5, o.z), v3(px + sx * xe, o.y - o.R * 0.5, o.z), v3(px + sx * o.L * 0.33, o.y - o.R * 0.45, zz), v3(px - sx * o.L * 0.33, o.y - o.R * 0.45, zz), v3(px - sx * xe, o.y - o.R * 0.4, zz)], cA, new THREE.Color(cA).lerp(new THREE.Color(cB), 0.5).getStyle(), 4, 0.022, 0.11, nm, 2); K.dots([v3(px - sx * xe, o.y + o.R * 0.3, zz), v3(px - sx * o.L * 0.33, o.y + o.R * 0.38, zz), v3(px + sx * o.L * 0.33, o.y + o.R * 0.38, zz), v3(px + sx * xe, o.y + o.R * 0.5, o.z), v3(px + sx * (xe + 0.7), o.y + o.R * 0.5, o.z)], new THREE.Color(cA).lerp(new THREE.Color(cB), 0.5).getStyle(), cB, 4, 0.022, 0.11, nm, 2); };
    const CH = ['#7fd0ff', '#1260ff'], CW = ['#39c08a', '#ff8a3d'];
    const twinScrew = (Ra, La) => { const g0 = new THREE.Group(); g0.name = 'twin-screw compressor'; const cR = Ra * 1.28; // casing: figure-of-eight, upper half and back kept, front cut
      const cas = (half) => { const sh = new THREE.Shape(), n = 24, c1 = -Ra * 0.8, c2 = Ra * 0.8, P = []; for (let i = 0; i <= n; i++) { const a = Math.PI / 2 + (i / n) * Math.PI; P.push([c1 + cR * Math.cos(a), cR * Math.sin(a)]); } for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + (i / n) * Math.PI; P.push([c2 + cR * Math.cos(a), cR * Math.sin(a)]); } P.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); sh.closePath(); [c1, c2].forEach((c) => { const h = new THREE.Path(); h.absarc(c, 0, Ra * 1.03, 0, TAU, true); if (c === c1) sh.holes.push(h); }); return sh; };
      const ge = (d) => { const e = new THREE.ExtrudeGeometry(cas(), { depth: d, bevelEnabled: false, curveSegments: 24 }); e.translate(0, 0, -d / 2); e.rotateY(Math.PI / 2); return e; };
      if (cut === 'none') g0.add(cylX(cR * 1.5, La, 0, 'castBlue', 'compressor casing', 36)); else { [[La * 0.5 + 0.03, 0.06], [-La * 0.5 - 0.03, 0.06]].forEach(([x, d]) => { const m = cylX(cR * 1.62, d, x, 'castBlue', 'casing end flange', 40); g0.add(m); g0.add(boltRing('x', v3(x, 0, 0), cR * 1.48, 14, 0.014, d + 0.03, true)); }); g0.add(revXT(tube(cR * 1.42, cR * 1.52, -La / 2, La / 2), 'castBlue', 'compressor casing', 'quarter')); }
      const m1 = new THREE.Group(), m2 = new THREE.Group(); m1.name = 'male rotor (turning)'; m2.name = 'female rotor (turning)'; m1.add(mesh(rotorGeo(4, Ra, La * 0.96, Math.PI * 0.9, true), 'steel', 'male rotor, 4 lobes'), cylX(Ra * 0.3, La + 0.12, 0, 'ss', 'shaft')); m2.add(mesh(rotorGeo(6, Ra * 0.92, La * 0.96, Math.PI * 0.6, false), 'bronze', 'female rotor, 6 flutes'), cylX(Ra * 0.26, La + 0.08, 0, 'ss', 'shaft')); m1.position.z = Ra * 0.87; m2.position.z = -Ra * 0.87; g0.add(m1, m2); K.turn(m1, v3(1, 0, 0), 6); K.turn(m2, v3(1, 0, 0), -4); return g0; };
    if (kind === 'screw') {
      const ev = { L: 2.9, R: 0.3, y: 0.52, z: 0, nm: 'evaporator (flooded)', K1: 'chw', side: 1, ins: true, pin: 'chw_in', pout: 'chw_out', keep: (y, z) => y < 0.1 }, cd = { L: 2.9, R: 0.25, y: 1.22, z: 0, nm: 'condenser', K1: 'tank', side: 1, pin: 'cw_in', pout: 'cw_out', keep: (y, z) => y < 0.15 }; barrel(ev); barrel(cd); const xw = 2.9 * 0.34;
      S.add(put(levelFill(0.286, 0.1, 2 * xw, '#37d0c0', 0.35, 'boiling refrigerant', cut === 'half'), 0, ev.y, 0)); S.add(put(levelFill(0.236, -0.15, 2 * xw, '#ffb02e', 0.5, 'condensed refrigerant', cut === 'half'), 0, cd.y, 0)); wdots(ev, CH[0], CH[1], 'chilled water'); wdots(cd, CW[0], CW[1], 'condenser water');
      [-1, 1].forEach((sg) => { K.add(box(0.03, 1.5, 0.66, 'castBlue', 'end support plate'), sg * 1.47, 0.78, 0).visible = true; K.add(box(0.3, 0.04, 0.8, 'dark', 'foot'), sg * 1.4, 0.05, 0); K.add(box(0.2, 0.03, 0.2, 'gasket', 'rubber pad'), sg * 1.4, 0.015, 0.28); });
      const Ra = 0.1, La = 0.46, yc = 1.84, xc = 0.35, cs = twinScrew(Ra, La); K.add(cs, xc, yc, 0); const mt = motorX(0.24, 0.62, 'castBlue'); K.add(mt, xc - La / 2 - 0.38, yc, 0); mt.rotation.y = Math.PI; K.add(box(1.3, 0.06, 0.42, 'struct', 'compressor bracket'), xc - 0.25, 1.53, 0); [-0.5, 0.2].forEach((x) => K.add(box(0.1, 0.08, 0.36, 'struct', 'compressor foot'), xc + x - 0.1, 1.59, 0));
      S.add(tubeAlong([v3(-1.2, ev.y + 0.26, -0.12), v3(-1.2, 1.6, -0.42), v3(-1.2, yc, -0.36), v3(xc - 0.98, yc, -0.1), v3(xc - 0.8, yc, 0)], 0.075, 'armaflex', 'suction line (insulated)', 0.16, 20)); S.add(tubeAlong([v3(xc + La / 2 + 0.05, yc, 0), v3(xc + La / 2 + 0.2, yc, 0), v3(xc + La / 2 + 0.36, yc, 0), v3(xc + La / 2 + 0.36, 1.43, 0)], 0.05, 'copper', 'discharge line', 0.1, 18)); K.add(cylX(0.1, 0.26, 0, 'castBlue', 'oil separator', 26), xc + La / 2 + 0.18, yc, 0);
      S.add(tubeAlong([v3(-0.75, cd.y - 0.24, 0.0), v3(-0.75, cd.y - 0.32, 0.12), v3(-0.75, 0.9, 0.36), v3(-0.3, 0.9, 0.36), v3(-0.3, 0.8, 0.12), v3(-0.3, 0.8, 0.0)], 0.024, 'liquidLine', 'liquid line', 0.05)); const ex = ctrlValve(0.03, 'nylon'); K.add(ex, -0.52, 0.9, 0.36); ex.rotation.x = -Math.PI / 2; ex.rotation.z = 0; ex.rotation.set(0, 0, 0);
      [-0.8, -0.3, 0.2, 0.7].forEach((x, i) => K.dots([v3(x, ev.y + 0.02, 0.03), v3(x, ev.y + 0.24, 0.03)], '#e9fffb', REF.suc, 2, 0.013, 0.05, 'refrigerant vapour', 2)); K.dots([v3(-1.2, ev.y + 0.3, -0.04), v3(-1.2, 1.6, -0.3), v3(-1.2, yc + 0.09, -0.34), v3(xc - 0.8, yc + 0.09, 0)].map((v) => v.add(v3(-0.0, 0, 0.09))), REF.suc, REF.suc, 1, 0.016, 0.07, 'suction vapour', 2); K.dots([v3(xc - La / 2, yc + Ra * 1.05, 0.04), v3(xc + La / 2, yc + Ra * 0.9, 0.12)], REF.suc, REF.dis, 4, 0.014, 0.045, 'gas being compressed', 2); K.dots([v3(xc + La / 2 + 0.415, yc, 0.02), v3(xc + La / 2 + 0.415, 1.46, 0.02)], REF.dis, REF.dis, 1, 0.015, 0.06, 'hot gas', 2); [-0.6, 0, 0.6].forEach((x) => K.dots([v3(x, cd.y + 0.2, 0.03), v3(x, cd.y - 0.16, 0.03)], REF.dis, REF.liq, 4, 0.013, 0.05, 'condensing refrigerant', 2)); K.dots([v3(-0.75, 0.9, 0.39), v3(-0.3, 0.9, 0.39), v3(-0.3, 0.8, 0.15)], REF.liq, REF.mix, 3, 0.011, 0.045, 'liquid refrigerant', 2);
      K.add(ctrlBox(0.62, 1.0, 0.22, 'cubicle'), -1.15, 1.35, 0.5); K.add(box(0.05, 0.9, 0.05, 'struct', 'panel post'), -1.15, 0.42, 0.45); K.add(cyl(0.025, 0.2, 'y', 'brassM', 'refrigerant relief valve', 14), 0.9, cd.y + 0.34, -0.06);
      K.L(0, ev.y - 0.1, 0.3, 'evaporator: refrigerant boils, chills the water'); K.L(0.5, cd.y + 0.02, 0.28, 'condenser: hot gas condenses on the tubes'); K.L(xc, yc + 0.22, 0.1, 'twin-screw compressor'); K.L(xc - 0.75, yc + 0.34, 0, 'motor'); K.L(-0.5, 1.0, 0.42, 'expansion valve'); K.L(-1.15, 1.95, 0.5, 'control panel'); K.L(2.0, ev.y, 0, 'chilled water in / out'); K.L(2.0, cd.y, 0, 'cooling-tower water in / out'); return K.out();
    }
    if (kind === 'centrifugal') { // two-stage machine (after K's two pictures): evaporator in front, condenser behind, big suction riser, compressor + motor on top, starter cabinet and control panel in front
      const Lb = 3.6, ev = { R: 0.5, y: 0.62, z: 0.38, nm: 'evaporator', win: [[-1.62, -0.98], [-0.02, 1.05]], sk: 'castBlue', K1: 'castBlue' }, cd = { R: 0.4, y: 1.08, z: -0.56, nm: 'condenser', win: [[-1.62, -0.95], [0.1, 1.2]], sk: 'castBlue', K1: 'castBlue' }, hf = cut === 'none' ? 'none' : 'half', qt = cut === 'none' ? 'none' : 'quarter';
      const shell2 = (o, kind2) => { const t = 0.014, G = new THREE.Group(); G.name = o.nm; G.position.set(0, o.y, o.z); S.add(G); let x = -Lb / 2; (cut === 'none' ? [] : o.win).forEach(([a0, b0]) => { G.add(revXT(tube(o.R - t, o.R, x, a0), o.sk, o.nm + ' shell', 'none')); G.add(revXT(tube(o.R - t, o.R, a0, b0), o.sk, o.nm + ' shell', kind2)); [a0, b0].forEach((xx) => { const r0 = new THREE.Mesh(ringX(o.R, o.R - t, 0.005), matD('section')); r0.position.x = xx; r0.name = 'cut face'; G.add(r0); }); x = b0; }); G.add(revXT(tube(o.R - t, o.R, x, Lb / 2), o.sk, o.nm + ' shell', 'none'));
        const keep = o === ev ? (y) => y < 0.12 : (y) => y < 0.2 && y > -0.3; G.add(tubeBundle(o.R - t - 0.02, Lb, 0.013, 0.043, 'copper', o.nm + ' tubes', keep));
        // left water box is opened: perforated tube sheet visible behind it (as in the cut-away picture)
        const sx = -Lb / 2; [-1, 1].forEach((sg) => { G.add(cylX(o.R + 0.045, 0.04, sg * Lb / 2, 'steel', 'tube sheet', 48)); G.add(boltRing('x', v3(sg * (Lb / 2 + 0.02), 0, 0), o.R + 0.025, 24, 0.014, 0.09, true)); }); const holes = []; for (let y = -o.R, r = 0; y < o.R; y += 0.0372, r++) for (let z = -o.R + (r % 2 ? 0.0215 : 0); z < o.R; z += 0.043) if (Math.hypot(y, z) < o.R - 0.035 && keep(y, z)) { const c = new THREE.CylinderGeometry(0.0125, 0.0125, 0.004, 10); c.rotateZ(Math.PI / 2); holes.push(c.translate(sx - 0.021, y, z)); } G.add(mesh(merge(holes), 'dark', 'tube ends'));
        const wb = (sg, ct) => { const A = sg * (Lb / 2 + 0.02), Bx = sg * (Lb / 2 + 0.26), C1 = sg * (Lb / 2 + 0.32), pr = [[o.R, A], [o.R, Bx], [o.R * 0.86, C1], [0, C1], [0, C1 - sg * 0.016], [o.R * 0.85, C1 - sg * 0.016], [o.R - 0.016, Bx], [o.R - 0.016, A]]; G.add(revXT(sg > 0 ? pr : pr.slice().reverse(), o.K1, 'water box', ct)); }; wb(1, 'none'); wb(-1, qt); G.add(put(box(0.26, 0.014, 1.9 * o.R, 'steel', 'pass partition'), sx - 0.15, 0, 0));
        // water nozzles on the left box: in at the bottom, out at the top
        [[-1, o === ev ? 'chw_in' : 'cw_in', -0.2], [1, o === ev ? 'chw_out' : 'cw_out', -0.2]].forEach(([sg, pn, dz]) => { const rN = o.R * 0.3, px = sx - 0.3, py = sg * o.R * 0.48, fk = o === ev ? 'chw' : 'tank'; const n0 = new THREE.Mesh(ringX(rN, rN - 0.01, 0.26), matD(fk)); n0.name = pn.replace(/_/g, ' '); n0.position.set(px - 0.12, py, dz * o.R); G.add(n0); const fg = new THREE.Mesh(ringX(rN * 1.5, rN - 0.01, 0.03), matD(fk)); fg.name = 'nozzle flange'; fg.position.set(px - 0.24, py, dz * o.R); G.add(fg); G.add(boltRing('x', v3(px - 0.24, py, dz * o.R), rN * 1.27, 12, 0.011, 0.05, true)); K.port(pn, px - 0.255, o.y + py, o.z + dz * o.R, -1, 0, 0); });
        [-1.2, 0, 1.2].forEach((xx) => { const pl = new THREE.Mesh(new THREE.CylinderGeometry(o.R - t - 0.004, o.R - t - 0.004, 0.01, 44, 1, false, Math.PI / 2, Math.PI), matD('steel')); pl.rotation.z = -Math.PI / 2; pl.position.x = xx; pl.name = 'tube support plate'; G.add(pl); }); return G; };
      const Ge = shell2(ev, hf), Gc = shell2(cd, qt); const wx = (o, i) => [(o.win[i][0] + o.win[i][1]) / 2, o.win[i][1] - o.win[i][0]];
      // refrigerant: boiling pool + perforated mist eliminator in the evaporator, condensate in the condenser
      if (cut !== 'none') [0, 1].forEach((i) => { const [xm, ln] = wx(ev, i); S.add(put(levelFill(0.484, 0.14, ln, '#37d0c0', 0.3, 'boiling refrigerant', true), xm, ev.y, ev.z)); const [x2, l2] = wx(cd, i); S.add(put(levelFill(0.384, -0.27, l2, '#ffb02e', 0.5, 'condensed refrigerant', false), x2, cd.y, cd.z)); }); { const ep = []; for (let x = -1.7; x < 1.7; x += 0.055) ep.push(new THREE.BoxGeometry(0.034, 0.008, 0.72).translate(x, 0, 0)); for (let z = -0.34; z <= 0.35; z += 0.085) ep.push(new THREE.BoxGeometry(3.4, 0.008, 0.03).translate(0, 0, z)); if (cut === 'half') ep.forEach((e) => { const P = e.attributes.position; for (let i = 0; i < P.count; i++) if (P.getZ(i) > 0.02) P.setZ(i, 0.02); }); const m = mesh(merge(ep), 'grating', 'mist eliminator plate'); K.add(m, 0, ev.y + 0.27, ev.z); }
      // end plates and feet
      [-1, 1].forEach((sg) => { const sh = new THREE.Shape(); [[-1.02, 0], [0.96, 0], [0.96, 0.7], [0.5, 1.2], [0.0, 1.35], [-0.2, 1.56], [-0.95, 1.56], [-1.02, 1.1]].forEach(([z, y], i) => (i ? sh.lineTo(-z, y) : sh.moveTo(-z, y))); sh.closePath(); [[ev, 0.45], [cd, 0.36]].forEach(([o]) => { const h = new THREE.Path(); h.absarc(-o.z, o.y, o.R - 0.02, 0, TAU, true); sh.holes.push(h); }); const g0 = new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false }); g0.rotateY(Math.PI / 2); K.add(mesh(g0, 'castBlue', 'end support plate'), sg * (Lb / 2 - 0.05) - 0.015, 0.03, 0); [-0.75, 0.75].forEach((z) => { K.add(box(0.3, 0.03, 0.3, 'castBlue', 'foot plate'), sg * (Lb / 2 - 0.05), 0.03, z); K.add(box(0.26, 0.02, 0.26, 'gasket', 'neoprene pad'), sg * (Lb / 2 - 0.05), 0.01, z); }); });
      // ---- compressor: axis along x at (yA, zA); gas enters from the left
      const yA = 2.08, zA = 0.02, xC = 0.1, G = new THREE.Group(); G.name = 'two-stage centrifugal compressor'; K.add(G, xC, yA, zA); const CC = 'castBlue';
      G.add(revXT([[0.25, -0.62], [0.33, -0.62], [0.33, -0.585], [0.275, -0.585], [0.275, -0.36], [0.4, -0.31], [0.465, -0.25], [0.465, 0.24], [0.53, 0.24], [0.53, 0.3], [0.1, 0.3], [0.1, 0.262], [0.435, 0.262], [0.435, 0.2], [0.44, -0.235], [0.39, -0.282], [0.262, -0.325], [0.215, -0.31], [0.205, -0.36], [0.25, -0.4]], CC, 'compressor casing', hf)); { const bp = []; for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU + 0.07; if (cut !== 'none' && Math.cos(a) > -0.02) continue; bp.push(v3(0.24, 0.498 * Math.sin(a), 0.498 * Math.cos(a))); } G.add(boltHeads(bp, v3(-1, 0, 0), 0.02)); }
      // diaphragm between the stages: diffuser on its left, return channel on its right; shroud of stage 2; volute wall
      G.add(revXT([[0.1, -0.105], [0.29, -0.105], [0.345, -0.085], [0.365, -0.045], [0.345, -0.01], [0.29, 0.0], [0.1, 0.0]], 'steel', 'stage diaphragm', hf)); G.add(revXT([[0.185, 0.045], [0.3, 0.045], [0.44, 0.045], [0.44, 0.062], [0.3, 0.1], [0.235, 0.112], [0.2, 0.085]], 'steel', 'stage 2 inlet wall', hf)); { const rv = []; for (let i = 0; i < 15; i++) { const a = (i / 15) * TAU; if (cut !== 'none' && Math.cos(a) > 0.1) continue; const b1 = new THREE.BoxGeometry(0.042, 0.17, 0.006); b1.rotateX(0.35); b1.translate(0, 0.215, 0); b1.rotateX(a + Math.PI / 2 * 0); const ny = Math.cos(a); rv.push(b1.translate(0.022, 0, 0)); } G.add(mesh(merge(rv.length ? rv : [new THREE.BoxGeometry(1e-4, 1e-4, 1e-4)]), 'bronze', 'return-channel vanes')); }
      const rot = new THREE.Group(); rot.name = 'rotor: shaft, two impellers, pinion (turning)'; G.add(rot); const i1 = openWheel(0.27, 0.185, 0.055, 0.17, 18, 'alu', 'alu'), i2 = openWheel(0.25, 0.16, 0.055, 0.12, 18, 'alu', 'alu'); i1.name = 'stage 1 impeller'; i2.name = 'stage 2 impeller'; rot.add(put(i1, -0.135, 0, 0), put(i2, 0.205, 0, 0), cylX(0.04, 0.86, 0.12, 'ss', 'shaft', 24)); K.turn(rot, v3(1, 0, 0), 9);
      const cog = (r, n, w, kk) => { const gs = [new THREE.CylinderGeometry(r * 0.95, r * 0.95, w, 40)]; for (let i = 0; i < n; i++) { const c = new THREE.BoxGeometry(r * 0.1, w, ((TAU * r) / n) * 0.5); c.translate(r * 0.98, 0, 0); c.rotateY((i / n) * TAU); gs.push(c); } const m = mesh(merge(gs), kk, 'gear'); m.rotation.z = -Math.PI / 2; return m; }; rot.add(put(cog(0.065, 16, 0.09, 'bronze'), 0.42, 0, 0)); const bg = new THREE.Group(); bg.name = 'bull gear on the motor shaft (turning)'; bg.add(cog(0.195, 48, 0.08, 'steel'), cylX(0.045, 0.34, 0.13, 'ss', 'motor shaft')); put(bg, 0.42, -0.26, 0); G.add(bg); K.turn(bg, v3(1, 0, 0), -3); G.add(put(revXT([[0, 0.3], [0.47, 0.3], [0.47, 0.56], [0.06, 0.56], [0.06, 0.535], [0.445, 0.535], [0.445, 0.3]], CC, 'gearbox housing', hf), 0, -0.06, 0));
      // volute: a growing spiral tube behind and around the second stage, outlet at the back towards the condenser
      { const n = 44, N = 18, pos = [], rows = []; for (let i = 0; i <= n; i++) { const f = i / n, a = Math.PI * 0.5 - f * TAU * 0.98, r = 0.055 + 0.07 * f, Rr = 0.45 + r * 0.82, row = []; for (let j = 0; j <= N; j++) { const t0 = (j / N) * TAU, rr = Rr + r * Math.cos(t0); row.push(v3(0.14 + r * Math.sin(t0), rr * Math.cos(a), rr * Math.sin(a))); } rows.push([a, row]); } for (let i = 0; i < n; i++) { const am = (rows[i][0] + rows[i + 1][0]) / 2; if (cut !== 'none' && Math.sin(am) > 0.02) continue; for (let j = 0; j < N; j++) { const A0 = rows[i][1], B0 = rows[i + 1][1]; [A0[j], B0[j], B0[j + 1], A0[j], B0[j + 1], A0[j + 1]].forEach((v) => pos.push(v.x, v.y, v.z)); } } const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.computeVertexNormals(); const vm = new THREE.Mesh(ge, matD(CC)); vm.name = 'volute (spiral casing)'; G.add(vm);
        if (cut !== 'none') [[1, 0.075], [-1, 0.105]].forEach(([sg, r]) => { const r0 = new THREE.Mesh(ringX(r + 0.006, r - 0.008, 0.003), matD('section')); r0.rotation.y = Math.PI / 2; r0.position.set(0.14, sg * (0.45 + r * 0.82), 0.001); r0.name = 'volute (cut face)'; G.add(r0); }); }
      // inlet guide vanes
      const vanes = new THREE.Group(); vanes.name = 'inlet guide vanes'; G.add(put(vanes, -0.47, 0, 0)); const vn = []; for (let i = 0; i < 9; i++) { const h = new THREE.Group(); h.rotation.x = (i / 9) * TAU; const v = new THREE.Group(); v.name = 'guide vane ' + (i + 1) + ' (turns)'; const sh = new THREE.Shape(); sh.moveTo(-0.014, 0.045); sh.lineTo(0.014, 0.045); sh.lineTo(0.07, 0.235); sh.lineTo(-0.07, 0.235); sh.closePath(); v.add(mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.005, bevelEnabled: false }).translate(0, 0, -0.0025).rotateY(Math.PI / 2 * 0), 'bronze', 'guide vane')); v.add(put(cyl(0.008, 0.06, 'y', 'ss', 'vane spindle', 10), 0, 0.255, 0)); h.add(v); vanes.add(h); vn.push(v); } vanes.add(cylX(0.045, 0.06, 0, 'ss', 'vane hub', 20)); K.solid.push(vanes); K.anims.push({ clip: 'run', make: (T) => vn.map((v) => { const ts = [], qv = [], qq = new THREE.Quaternion(); for (let i = 0; i <= 32; i++) { const u = i / 32, a = 0.75 - 0.6 * Math.cos(TAU * u); ts.push(u * T); qq.setFromAxisAngle(v3(0, 1, 0), a); qv.push(qq.x, qq.y, qq.z, qq.w); } return new THREE.QuaternionKeyframeTrack(v.uuid + '.quaternion', ts, qv); }) });
      // suction riser: mitred elbow from the evaporator top to the compressor inlet
      const xR = -0.84; S.add(tubeAlong([v3(xR, ev.y + 0.44, ev.z - 0.06), v3(xR, 1.5, ev.z - 0.06), v3(xR, yA, zA), v3(xC - 0.62, yA, zA)], 0.255, 'castBlue', 'suction riser', 0.27, 30)); [[1.3, ev.z - 0.06]].forEach(([y, z]) => { K.add(cyl(0.31, 0.05, 'y', 'castBlue', 'riser flange', 40), xR, y, z); K.add(boltRing('y', v3(xR, y, z), 0.285, 18, 0.016, 0.1, true)); }); K.add(cylX(0.33, 0.04, 0, 'castBlue', 'compressor inlet flange', 40), xC - 0.645, yA, zA); K.add(boltRing('x', v3(xC - 0.62, yA, zA), 0.3, 18, 0.015, 0.12, true));
      // discharge down to the condenser, motor, supports
      S.add(tubeAlong([v3(xC + 0.14, yA + 0.02, zA - 0.5), v3(xC + 0.14, yA - 0.1, cd.z), v3(xC + 0.14, cd.y + 0.38, cd.z)], 0.125, 'castBlue', 'discharge pipe', 0.1, 24)); K.add(cyl(0.175, 0.045, 'y', 'castBlue', 'discharge flange', 32), xC + 0.14, cd.y + 0.55, cd.z); K.add(boltRing('y', v3(xC + 0.14, cd.y + 0.55, cd.z), 0.155, 12, 0.014, 0.09, true)); const yM = yA - 0.26; { const mt = motorX(0.36, 0.95, 'castBlue'); K.add(mt, xC + 1.06, yM, zA); K.add(box(0.8, 0.07, 0.62, 'castBlue', 'motor bed'), xC + 1.06, yM - 0.4, zA); [[0.75], [1.35]].forEach(([x]) => { K.add(box(0.06, yM - 0.43 - 1.0, 0.1, 'castBlue', 'motor leg'), xC + x, (yM - 0.43 + 1.0) / 2, ev.z - 0.1); K.add(box(0.06, yM - 0.4 - 1.42, 0.1, 'castBlue', 'motor leg'), xC + x, (yM - 0.4 + 1.42) / 2, cd.z + 0.3); }); K.add(box(0.12, 0.5, 0.4, 'castBlue', 'compressor foot'), xC + 0.05, 1.36, zA + 0.02); }
      // starter cabinet and control panel in front
      { const sb = new THREE.Group(); sb.name = 'starter cabinet'; sb.add(box(0.85, 1.2, 0.4, 'cubicle', 'starter cabinet')); [-0.2, 0.2].forEach((x) => sb.add(put(box(0.4, 1.12, 0.012, 'cubicle', 'cabinet door'), x * 1.03, 0, 0.205))); sb.add(put(cyl(0.035, 0.03, 'z', 'dark', 'rotary disconnect', 20), -0.1, 0.18, 0.222), put(box(0.12, 0.022, 0.03, 'ss', 'disconnect handle'), -0.1, 0.18, 0.24), put(box(0.1, 0.07, 0.006, 'yellow', 'warning label'), 0.2, 0.35, 0.214), put(box(0.22, 0.12, 0.006, 'lcd', 'meter window'), -0.2, 0.42, 0.214)); K.add(sb, 1.52, 1.68, 0.86); [-0.3, 0.3].forEach((x) => K.add(box(0.05, 0.22, 0.3, 'castBlue', 'cabinet bracket'), 1.52 + x, 1.06, 0.72)); const cp = ctrlBox(0.5, 0.52, 0.16, 'cubicle'); K.add(cp, -0.42, 1.24, 0.93); [-0.18, 0.18].forEach((x) => K.add(box(0.03, 0.3, 0.04, 'castBlue', 'panel bracket'), -0.42 + x, 1.06, 0.84)); }
      // liquid line with orifice from the condenser to the bottom of the evaporator; oil sump
      S.add(tubeAlong([v3(1.35, cd.y - 0.38, cd.z), v3(1.35, 0.12, cd.z), v3(1.35, 0.1, 0.05), v3(1.35, 0.1, ev.z), v3(1.35, ev.y - 0.48, ev.z)], 0.045, 'liquidLine', 'liquid line', 0.08)); K.add(cyl(0.075, 0.14, 'z', 'brassM', 'expansion orifice', 24), 1.35, 0.11, -0.2); K.add(cylX(0.15, 0.5, 0, 'castBlue', 'oil sump + pump', 28), 0, 0, 0).position.x = 0; S.children[S.children.length - 1].position.set(xC + 0.4, 1.5, -0.12); S.children[S.children.length - 1].scale.setScalar(0.8);
      // flows
      const zf = ev.z + 0.03; [-1.4, -1.15, 0.2, 0.5, 0.85].forEach((x) => K.dots([v3(x, ev.y + 0.05, zf), v3(x, ev.y + 0.25, zf)], '#dffaf6', REF.suc, 2, 0.015, 0.06, 'boiling refrigerant', 2)); K.dots([v3(0.95, ev.y + 0.37, zf), v3(0.0, ev.y + 0.37, zf)], REF.suc, REF.suc, 1, 0.02, 0.1, 'vapour to the riser', 2); K.dots([v3(-1.6, ev.y + 0.37, zf), v3(-1.0, ev.y + 0.37, zf)], REF.suc, REF.suc, 1, 0.02, 0.1, 'vapour to the riser', 2);
      [-1, 1].forEach((sg) => { const P = [[-0.6, 0.12], [-0.34, 0.13], [-0.22, 0.17], [-0.17, 0.26], [-0.16, 0.36], [-0.1, 0.405], [-0.02, 0.405], [0.02, 0.33], [0.025, 0.16], [0.08, 0.11], [0.15, 0.16], [0.17, 0.26], [0.16, 0.4], [0.14, 0.49]].map(([x, r]) => v3(xC + x, yA + sg * r, zA + 0.03)); K.dots(P, REF.suc, REF.dis, 6, 0.015, 0.06, 'gas through the two stages', 3); }); K.dots([v3(xC + 0.14, cd.y + 0.3, cd.z + 0.05), v3(xC + 0.5, cd.y + 0.28, cd.z + 0.1), v3(xC + 0.9, cd.y + 0.26, cd.z + 0.1)], REF.dis, REF.dis, 1, 0.017, 0.08, 'hot gas', 2); [-1.4, -1.15, 0.35, 0.7, 1.05].forEach((x) => K.dots([v3(x, cd.y + 0.28, cd.z + 0.2), v3(x, cd.y - 0.25, cd.z + 0.37)], REF.dis, REF.liq, 4, 0.015, 0.06, 'condensing refrigerant', 2)); K.dots([v3(1.35, 0.11, cd.z + 0.05), v3(1.35, 0.11, ev.z - 0.05)].map((v) => v.add(v3(-0.05, 0.0, 0))), REF.liq, REF.mix, 3, 0.014, 0.06, 'liquid refrigerant', 2);
      [[ev, CH], [cd, CW]].forEach(([o, c]) => { const z = o.z - 0.2 * o.R, xn = -Lb / 2 - 0.55; K.dots([v3(xn - 0.5, o.y - 0.48 * o.R, z), v3(-Lb / 2 - 0.12, o.y - 0.48 * o.R, z), v3(-Lb / 2 - 0.1, o.y - 0.4 * o.R, o.z + 0.03)], c[0], c[0], 1, 0.026, 0.11, 'water in', 2); K.dots([v3(-Lb / 2 - 0.1, o.y + 0.3 * o.R, o.z + 0.03), v3(-Lb / 2 - 0.12, o.y + 0.48 * o.R, z), v3(xn - 0.5, o.y + 0.48 * o.R, z)], c[1], c[1], 1, 0.026, 0.11, 'water out', 2); });
      K.L(0.5, ev.y - 0.1, ev.z + 0.1, 'evaporator: refrigerant boils, chills the water'); K.L(-1.3, ev.y + 0.3, ev.z + 0.1, 'mist eliminator'); K.L(0.9, cd.y + 0.4, cd.z, 'condenser'); K.L(xR, 1.55, 0.66, 'suction riser'); K.L(xC - 0.2, yA + 0.5, zA + 0.1, 'two-stage impellers'); K.L(xC - 0.5, yA + 0.32, zA + 0.1, 'inlet guide vanes: capacity control'); K.L(xC + 0.2, yA + 0.64, zA, 'volute'); K.L(xC + 0.45, yA - 0.2, zA + 0.3, 'speed-increasing gear'); K.L(xC + 1.1, yM + 0.5, zA, 'motor'); K.L(1.52, 1.95, 1.1, 'starter cabinet'); K.L(-0.42, 1.2, 1.05, 'control panel'); K.L(1.35, 0.16, 0.0, 'expansion orifice'); K.L(-2.5, ev.y, ev.z, 'chilled water in / out'); K.L(-2.5, cd.y, cd.z, 'cooling-tower water in / out'); return K.out();
    }
    // air-cooled: V coils with fans on top, evaporator barrel and screw compressors below
    const Lg = 4.8, W = 2.2, nM = 4, pm = (Lg - 0.9) / nM, xs0 = -Lg / 2 + 0.75, yB = 0.95, yT = 2.15;
    [-1, 1].forEach((sg) => { const b = iBeam(Lg, 0.18, 0.1, 'galv', 'base rail'); K.add(b, 0, 0.14, sg * (W / 2 - 0.08)); for (let i = 0; i <= nM; i++) K.add(box(0.06, yT - 0.2, 0.06, 'galv', 'frame post'), xs0 + i * pm, (yT + 0.2) / 2, sg * (W / 2 - 0.05)); K.add(box(Lg - 0.8, 0.06, 0.06, 'galv', 'frame rail'), xs0 + (nM * pm) / 2, yB - 0.04, sg * (W / 2 - 0.05)); K.add(box(Lg - 0.8, 0.08, 0.06, 'galv', 'frame rail'), xs0 + (nM * pm) / 2, yT, sg * (W / 2 - 0.05)); }); [-Lg / 2 + 0.05, -0.6, 1.2, Lg / 2 - 0.05].forEach((x) => K.add(box(0.1, 0.16, W - 0.2, 'galv', 'cross member'), x, 0.14, 0));
    for (let i = 0; i < nM; i++) { const xm = xs0 + (i + 0.5) * pm; // one V per module, opening upwards, coils run along z
      [-1, 1].forEach((sg) => { const c = finCoil(W - 0.16, 1.2, 3, 'copper', { px: 0.026, py: 0.04, end: 0.03, rh: 0.02, pitch: 0.02, headers: true, name: 'condenser coil (V)' }); c.g.rotation.z = -sg * 0.31; K.add(c.g, xm + sg * 0.235, (yB + yT) / 2 + 0.01, 0); });
      K.add(box(pm - 0.02, 0.025, W, 'whitePaint', 'fan deck'), xm, yT + 0.045, 0); [-1, 1].forEach((sz) => { const Rf = 0.4, z = sz * W * 0.245; K.add(revCut([[Rf, 0], [Rf + 0.06, 0], [Rf + 0.015, 0.05], [Rf + 0.015, 0.2], [Rf + 0.03, 0.22], [Rf, 0.22]], 'whitePaint', 'fan shroud', 'none', 36), xm, yT + 0.05, z); K.add(cyl(Rf, 0.008, 'y', 'dark', 'fan opening', 36), xm, yT + 0.06, z); const f = new THREE.Group(); f.name = 'condenser fan (turning)'; f.add(cyl(0.08, 0.09, 'y', 'dark', 'fan motor', 20)); for (let b = 0; b < 5; b++) { const bl = new THREE.BoxGeometry(Rf * 0.78, 0.008, 0.14); bl.rotateX(0.4); bl.translate(Rf * 0.57, 0, 0); bl.rotateY((b / 5) * TAU); f.add(mesh(bl, 'fanp', 'fan blade')); } K.add(f, xm, yT + 0.16, z); K.turn(f, v3(0, 1, 0), 6 + (i % 2)); const gs = []; [0.12, 0.2, 0.28, 0.36].forEach((r) => gs.push(new THREE.TorusGeometry(r, 0.003, 4, 28).rotateX(Math.PI / 2))); for (let a = 0; a < 4; a++) gs.push(new THREE.BoxGeometry(2 * Rf, 0.005, 0.006).rotateY((a * Math.PI) / 4)); K.add(mesh(merge(gs), 'steel', 'fan guard'), xm, yT + 0.275, z); if (sz > 0) K.dots([v3(xm, yT + 0.35, z), v3(xm, yT + 1.0, z)], '#ff8a4a', '#ffb98a', 2, 0.025, 0.13, 'hot air out', 3); });
      [-1, 1].forEach((sg) => K.dots([v3(xm + sg * 0.47, yB - 0.25, W * 0.5), v3(xm + sg * 0.4, yB + 0.25, W * 0.3), v3(xm + sg * 0.1, yB + 0.75, W * 0.28), v3(xm, yT, W * 0.25)], '#bfe0ff', '#ff9d5a', 3, 0.02, 0.13, 'air through the coils', 3)); }
    const ev = { x: 0.75, L: 2.6, R: 0.22, y: 0.52, z: 0.52, nm: 'evaporator', K1: 'chw', side: 1, ins: true, pin: 'chw_in', pout: 'chw_out', keep: (y, z) => true }; barrel(ev); wdots(ev, CH[0], CH[1], 'chilled water'); [-0.9, 0.9].forEach((x) => K.add(box(0.06, 0.12, 0.4, 'galv', 'evaporator saddle'), ev.x + x * 1.1, 0.27, ev.z));
    [-1, 1].forEach((sg, i) => { const xx = -1.25, z = i ? 0.55 : -0.5, cs = twinScrew(0.075, 0.36); K.add(cs, xx + 0.1, 0.52, z); const mt = motorX(0.17, 0.46, 'castBlue'); K.add(mt, xx - 0.42, 0.52, z); mt.rotation.y = Math.PI; K.add(box(0.9, 0.05, 0.3, 'galv', 'compressor mount'), xx - 0.2, 0.28, z); S.add(tubeAlong([v3(xx + 0.34, 0.52, z), v3(xx + 0.5, 0.52, z), v3(xx + 0.5, 0.85, z * 0.9), v3(xx + 0.5, yB + 0.15, z * 0.9)], 0.03, 'copper', 'discharge line', 0.07)); S.add(tubeAlong([v3(ev.x - 0.9, ev.y + 0.2, ev.z), v3(ev.x - 0.9, 0.84, i ? z : 0), v3(xx - 0.55, 0.84, z), v3(xx - 0.55, 0.68, z)], 0.04, 'armaflex', 'suction line (insulated)', 0.09)); if (i) { K.dots([v3(xx + 0.5, 0.56, z + 0.035), v3(xx + 0.5, yB + 0.15, z * 0.9 + 0.035)], REF.dis, REF.dis, 1, 0.012, 0.05, 'hot gas', 2); K.dots([v3(ev.x - 0.95, 0.845, z + 0.045), v3(xx - 0.5, 0.845, z + 0.045)], REF.suc, REF.suc, 1, 0.012, 0.06, 'suction vapour', 2); K.dots([v3(xx - 0.08, 0.52 + 0.08, z + 0.04), v3(xx + 0.28, 0.52 + 0.07, z + 0.1)], REF.suc, REF.dis, 4, 0.01, 0.035, 'gas being compressed', 2); } });
    S.add(tubeAlong([v3(xs0 + nM * pm - 0.1, yB + 0.05, W / 2 - 0.12), v3(xs0 + nM * pm - 0.1, 0.8, W / 2 - 0.12), v3(ev.x + 0.4, 0.8, W / 2 - 0.12), v3(ev.x + 0.4, 0.8, ev.z), v3(ev.x + 0.4, ev.y + 0.2, ev.z)], 0.018, 'liquidLine', 'liquid line', 0.04)); { const fd = cylX(0.05, 0.22, 0, 'castBlue', 'filter-drier', 22); K.add(fd, ev.x + 1.1, 0.8, W / 2 - 0.12); const xv = ctrlValve(0.022, 'nylon'); K.add(xv, ev.x + 0.62, 0.8, W / 2 - 0.12); K.dots([v3(ev.x + 1.5, 0.8, W / 2 - 0.095), v3(ev.x + 0.42, 0.8, W / 2 - 0.095)], REF.liq, REF.mix, 3, 0.009, 0.045, 'liquid refrigerant', 2); }
    K.add(ctrlBox(W * 0.8, 1.75, 0.5, 'cubicle'), -Lg / 2 + 0.32, 1.12, 0).rotation.y = -Math.PI / 2; K.L(0.6, yT + 0.45, W * 0.25, 'axial condenser fans'); K.L(xs0 + pm * 3.5, (yB + yT) / 2, W / 2, 'V condenser coils: refrigerant condenses, air gets hot'); K.L(ev.x, ev.y - 0.05, ev.z + 0.28, 'evaporator: chills the water'); K.L(-1.15, 0.8, 0.75, 'screw compressors (two circuits)'); K.L(-Lg / 2 + 0.1, 2.1, 0, 'power + control panel'); K.L(ev.x + 0.62, 0.95, W / 2, 'electronic expansion valve'); K.L(2.75, ev.y, ev.z, 'chilled water in / out'); return K.out();
  };

  // <<< HVAC set

  // >>> Electrical set
  // ================= Electrical set (17 Dec 2026): generation · panels · substation · cabling · lighting. IEC practice, 60 Hz =================
  Object.assign(MDEF, { genY: [0xe3a81c, 0.2, 0.45], engineG: [0x8b9298, 0.45, 0.5], engineW: [0xe9e6dc, 0.1, 0.5], exhIron: [0x7a4a34, 0.5, 0.7], cellB: [0x14264d, 0.35, 0.25], cellLine: [0xbfc8d2, 0.6, 0.4], pcb: [0x1f6b45, 0.1, 0.6], wBrown: [0x7a4526, 0, 0.6], wBlack: [0x202226, 0, 0.6], wGrey: [0x8b9096, 0, 0.6], wBlue: [0x2f76c9, 0, 0.6], wGY: [0x6fae2c, 0, 0.6], semicon: [0x2a2c30, 0.05, 0.8], xlpe: [0xece8db, 0, 0.5], leadM: [0x7f858c, 0.5, 0.6], swaM: [0xb4bac0, 0.7, 0.4], pvcB: [0x1d1f22, 0, 0.7], silicone: [0x8f9aa3, 0, 0.6], soil: [0x8a6a48, 0, 1], gravel: [0xa9a49a, 0, 1], wood: [0xc79c63, 0, 0.85], digitOn: [0x58e08a, 0, 0.5], lensM: [0xf7f4e6, 0, 0.3], posPlate: [0x6d3f2c, 0.2, 0.7], negPlate: [0x9aa0a6, 0.4, 0.6], agm: [0xf4f4f0, 0, 0.9], trunkG: [0xb9bec3, 0, 0.7], eva: [0xdfe9ef, 0, 0.4] });
  const PHK = ['wBrown', 'wBlack', 'wGrey'], AMP = { ac: '#ffd23a', dc: '#ff8a2a', pwm: '#59d0ff', e: '#7dff5a' };
  const glow = (geo, hex, name, op, g) => { const m = new THREE.Mesh(geo, fluidMat(hex, op === undefined ? 1 : op, g === undefined ? 0.9 : g, name)); m.name = name; return m; };
  const GB = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x || 0, y || 0, z || 0); return g; };
  const GC = (r, len, axis, x, y, z, seg, r2) => { const g = new THREE.CylinderGeometry(r2 === undefined ? r : r2, r, len, seg || 14); if (axis === 'x') g.rotateZ(-Math.PI / 2); else if (axis === 'z') g.rotateX(Math.PI / 2); g.translate(x || 0, y || 0, z || 0); return g; };
  const MG = (gs, k, name) => (gs.length ? mesh(merge(gs), k, name) : new THREE.Group());
  // seven-segment figures, height h, centred, facing +z
  const digits = (str, h, k) => { const gs = [], w = h * 0.55, t = h * 0.13, st = w * 1.45, S7 = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g' }, A = { a: [0, h / 2, 1], g: [0, 0, 1], d: [0, -h / 2, 1], b: [w / 2, h / 4, 0], c: [w / 2, -h / 4, 0], f: [-w / 2, h / 4, 0], e: [-w / 2, -h / 4, 0] }; const C = String(str).split(''), n = C.filter((c) => c !== '.').length; let i = 0; C.forEach((c) => { const x = (i - (n - 1) / 2) * st; if (c === '.') { gs.push(GB(t, t, t * 0.5, x - st / 2, -h / 2, 0)); return; } i++; (S7[c] || '').split('').forEach((s) => { const a = A[s]; gs.push(a[2] ? GB(w, t, t * 0.5, x + a[0], a[1], 0) : GB(t, h / 2, t * 0.5, x + a[0], a[1], 0)); }); }); return MG(gs, k || 'digitOn', 'figures ' + str); };
  // sampled motion: pos(u) → offset [x,y,z] in the parent frame, rot(u) → angle about axis; scale(u)
  const mover = (node, o, n) => ({ clip: o.clip || 'run', make: (T) => { const N = n || 96, ts = [], P = [], Q = [], Z = [], p0 = node.position.clone(), q0 = node.quaternion.clone(), s0 = node.scale.clone(), ax = o.axis || v3(1, 0, 0); for (let i = 0; i <= N; i++) { const u = i / N; ts.push(u * T); if (o.pos) { const d = o.pos(u); P.push(p0.x + d[0], p0.y + d[1], p0.z + d[2]); } if (o.rot) { const q = q0.clone().multiply(new THREE.Quaternion().setFromAxisAngle(ax, o.rot(u))); Q.push(q.x, q.y, q.z, q.w); } if (o.scale) { const w = o.scale(u), s = (Array.isArray(w) ? w : [w, w, w]).map((e) => Math.max(1e-3, e)); Z.push(...(o.abs ? s : [s0.x * s[0], s0.y * s[1], s0.z * s[2]])); } } return [].concat(o.pos ? new THREE.VectorKeyframeTrack(node.uuid + '.position', ts, P) : [], o.rot ? new THREE.QuaternionKeyframeTrack(node.uuid + '.quaternion', ts, Q) : [], o.scale ? new THREE.VectorKeyframeTrack(node.uuid + '.scale', ts, Z) : []); } });

  /* ---------- diesel generator set ----------
     Cylinder data are real engine classes. The crank throws come from the firing order and the V angle, so every piston is in its true place. */
  const ENG = {
    4: { b: 0.102, s: 0.12, v: 0, kva: 60, turbo: 1, ord: [1, 3, 4, 2], ang: [0, 180, 360, 540], L: 3.9 },
    6: { b: 0.137, s: 0.169, v: 0, kva: 500, turbo: 1, ord: [1, 5, 3, 6, 2, 4], ang: [0, 120, 240, 360, 480, 600], L: 14.9 },
    8: { b: 0.17, s: 0.19, v: 60, kva: 1000, turbo: 2, ord: [1, 2, 7, 3, 4, 5, 6, 8], ang: [0, 60, 180, 270, 330, 450, 510, 600], L: 34.5 },
    12: { b: 0.17, s: 0.19, v: 60, kva: 1500, turbo: 4, ord: [1, 12, 9, 4, 5, 8, 11, 2, 3, 10, 7, 6], ang: [0, 60, 120, 180, 240, 300, 360, 420, 480, 540, 600, 660], L: 51.8 },
    16: { b: 0.17, s: 0.19, v: 60, kva: 2000, turbo: 4, ord: [1, 2, 5, 6, 3, 4, 9, 10, 15, 16, 11, 12, 13, 14, 7, 8], ang: [0, 60, 90, 150, 180, 240, 270, 330, 360, 420, 450, 510, 540, 600, 630, 690], L: 69 } };
  B.genset = (p, s, q) => {
    const want = Math.round(num(q.cylinders, 12)), nC = [4, 6, 8, 12, 16].reduce((a, c) => (Math.abs(c - want) < Math.abs(a - want) ? c : a)), E = ENG[nC], V = E.v > 0, m = V ? nC / 2 : nC, cut = q.cutaway !== false;
    const K = kit(1, 'diesel generator set'), b = E.b, r = E.s / 2, l = E.s * 2, P = b * (V ? 1.62 : 1.36), be = (E.v / 2) * (Math.PI / 180), f = b / 0.17, N = 2, deck = r + l + 0.62 * b, hH = 0.95 * b, Lb = m * P + 0.5 * b, Rp = r + 0.6 * b;
    const yb = 0.26 * Math.max(0.6, f), yc = yb + 0.12 * f + Rp + 0.3 * b + 0.1 * f, x0 = -Lb / 2, cx = (j) => x0 + 0.25 * b + (j + 0.5) * P, rad = Math.PI / 180, wb = b * 1.42;
    const phi = {}; E.ord.forEach((c, i) => { phi[c] = E.ang[i]; }); const bankA = -be;   // odd cylinders: right bank seen from the flywheel = −z
    const eng = new THREE.Group(); eng.name = 'diesel engine, ' + nC + ' cylinders'; K.add(eng, 0, yc, 0);
    /* crankshaft */
    const ck = new THREE.Group(); ck.name = 'crankshaft (turns)'; eng.add(ck); { const rj = 0.36 * b, rp = 0.3 * b, tw = 0.16 * P, gs = [], ws = []; for (let j = 0; j <= m; j++) gs.push(GC(rj, P - (V ? 0.62 : 0.56) * P - 2 * tw + 0.03 * P, 'x', x0 + 0.25 * b + j * P, 0, 0, 20)); gs.push(GC(rj, 0.5 * b, 'x', -x0 + 0.1 * b, 0, 0, 20), GC(rj * 0.8, 0.6 * b, 'x', x0 - 0.1 * b, 0, 0, 20));
      for (let j = 0; j < m; j++) { const a = bankA - phi[V ? 2 * j + 1 : j + 1] * rad, y = r * Math.cos(a), z = r * Math.sin(a), pl = (V ? 0.62 : 0.56) * P; gs.push(GC(rp, pl, 'x', cx(j), y, z, 18)); [-1, 1].forEach((sg) => { const w = GB(tw, r * 2 + 0.55 * b, 0.62 * b, 0, -0.06 * b, 0), cwt = GB(tw, 0.5 * b, 1.15 * b, 0, -r - 0.18 * b, 0); [w, cwt].forEach((g) => { g.rotateX(a); g.translate(cx(j) + sg * (pl / 2 + tw / 2), 0, 0); ws.push(g); }); }); } ck.add(MG(gs, 'steel', 'journals and crank pins'), MG(ws, 'dark', 'webs with counterweights')); }
    K.turn(ck, v3(1, 0, 0), N);
    /* banks */
    const banks = V ? [[-be, 1, 'bank A'], [be, 2, 'bank B']] : [[0, 1, 'cylinders']], cyls = [];
    banks.forEach(([ba, first, nm], bi) => {
      const G = new THREE.Group(), open = cut && (!V || bi === 1); G.name = nm; G.rotation.x = ba; eng.add(G); const off = V ? (bi ? 0.15 : -0.15) * P : 0, yl0 = deck - E.s - 0.95 * b, bl = new THREE.Group(); bl.name = 'cylinder block ' + nm; G.add(bl);
      if (open) { bl.add(put(box(Lb, deck - yl0, 0.12 * b, 'engineG', 'block wall (behind)'), 0, (deck + yl0) / 2, -wb / 2 + 0.06 * b), put(box(Lb, 0.1 * b, wb, 'engineG', 'deck plate'), 0, deck - 0.05 * b - 0.0, 0)); bl.children[1].visible = false; bl.remove(bl.children[1]);
        for (let j = 0; j <= m; j++) bl.add(put(box(0.12 * b, deck - yl0, wb * 0.5, 'section', 'block web (cut)'), x0 + 0.25 * b + j * P + off, (deck + yl0) / 2, -wb * 0.25)); }
      else bl.add(put(box(Lb, deck - yl0, wb, 'engineG', 'cylinder block'), 0, (deck + yl0) / 2, 0));
      for (let j = 0; j < m; j++) {
        const c = V ? first + 2 * j : j + 1, x = cx(j) + off, H = new THREE.Group(); H.name = 'cylinder head ' + c; H.position.set(x, deck, 0); G.add(H);
        H.add(put(box(P * 0.93, hH * 0.62, wb * 1.06, 'engineG', 'cylinder head ' + c), 0, hH * 0.31, 0), put(box(P * 0.84, hH * 0.4, wb * 0.86, 'genY', 'valve cover ' + c), 0, hH * 0.82, 0)); H.add(boltHeads([[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, z]) => v3(a * P * 0.36, hH * 0.62, z * wb * 0.48)), v3(0, 1, 0), 0.1 * b));
        { const t = digits(c, hH * 0.2, 'dark'), t2 = digits(c, hH * 0.22, 'dark'); t.position.set(0, hH * 0.82, wb * 0.432); H.add(t); if (V && !bi) t.rotation.y = Math.PI, t.position.z *= -1; t2.rotation.x = -Math.PI / 2; t2.position.set(0, hH * 1.025, 0); if (V && !bi) t2.rotation.z = 0; H.add(t2); }
        // fuel injector line
        if (open) { G.add(put(revCut(tube(b / 2, b / 2 + 0.07 * b, yl0 - 0.1 * b, deck), 'boiler', 'cylinder liner ' + c, 'half', 28), x, 0, 0)); }
        const ph = phi[c] * rad, al = (u) => TAU * N * u - ph, yp = (a) => r * Math.cos(a) + Math.sqrt(l * l - (r * Math.sin(a)) ** 2), y00 = yp(al(0));
        if (open || !cut) { if (!cut) continue; const ps = new THREE.Group(); ps.name = 'piston ' + c; ps.position.set(x, y00, 0); ps.add(put(cyl(b / 2 * 0.985, 0.85 * b, 'y', 'alu', 'piston', 26), 0, 0.17 * b, 0)); [0.5, 0.4, 0.28].forEach((h) => { const t = new THREE.Mesh(new THREE.TorusGeometry(b / 2 * 0.985, 0.014 * b, 5, 28), mat('dark')); t.rotation.x = Math.PI / 2; t.position.y = h * b; t.name = 'piston ring'; ps.add(t); }); G.add(ps); K.solid.push(ps);
          K.anims.push(mover(ps, { pos: (u) => [0, yp(al(u)) - y00, 0] })); }
        { const rd = new THREE.Group(), th = (a) => -Math.asin((r * Math.sin(a)) / l); rd.name = 'connecting rod ' + c; rd.position.set(x, y00, 0); rd.rotation.x = th(al(0)); const wR = V ? 0.27 * P : 0.36 * P; rd.add(MG([GB(wR * 0.55, l * 0.78, 0.2 * b, 0, -l * 0.46, 0), GC(0.2 * b, wR * 0.9, 'x', 0, 0, 0, 16), GC(0.43 * b, wR, 'x', 0, -l, 0, 22)], 'ss', 'connecting rod ' + c)); G.add(rd); K.solid.push(rd);
          const t0 = th(al(0)); K.anims.push(mover(rd, { pos: (u) => [0, yp(al(u)) - y00, 0], rot: (u) => th(al(u)) - t0 })); }
        if (open) { const fl = glow(new THREE.CylinderGeometry(b * 0.45, b * 0.36, 0.16 * b, 20), '#ff7a1a', 'combustion, cylinder ' + c, 0.95, 1); fl.position.set(x, deck - 0.1 * b, 0); G.add(fl); const g = (u) => { let d = (u * N * 360 - phi[c]) % 720; if (d < 0) d += 720; return d < 8 ? d / 8 : d < 110 ? 1 - (d - 8) / 102 : 0; }; fl.scale.setScalar(Math.max(1e-3, g(0))); const s1 = fl.scale.x; K.anims.push(mover(fl, { scale: (u) => g(u) / s1 })); }
      }
      // rails and manifolds along the bank
      G.add(put(cylX(0.1 * b, Lb * 0.96, 0, 'ss', 'fuel rail', 12), 0, deck + hH * 0.15, (V && !bi ? -1 : 1) * wb * 0.62));
      if (!V) { G.add(put(cylX(0.26 * b, Lb * 0.95, 0, 'exhIron', 'exhaust manifold', 18), 0, deck + hH * 0.36, -wb * 0.86)); for (let j = 0; j < m; j++) G.add(put(cyl(0.15 * b, 0.5 * b, 'z', 'exhIron', 'exhaust port ' + (j + 1), 12), cx(j), deck + hH * 0.36, -wb * 0.66)); }
    });
    /* crankcase, sump, ends */
    { const wC = Rp * 2 + 0.35 * b, yt = V ? (deck - E.s - 0.95 * b) * Math.cos(be) : deck - E.s - 0.95 * b; eng.add(put(box(Lb, yt + Rp * 0.35, 0.14 * b, 'engineG', 'crankcase wall'), 0, (yt - Rp * 0.35) / 2, -wC / 2)); if (!cut) eng.add(put(box(Lb, yt + Rp * 0.35, 0.14 * b, 'engineG', 'crankcase wall'), 0, (yt - Rp * 0.35) / 2, wC / 2));
      eng.add(put(box(Lb, 0.16 * b, wC, 'engineG', 'sump rail'), 0, -Rp - 0.08 * b, 0)); if (cut) eng.add(put(box(Lb, Rp * 0.62, 0.1 * b, 'section', 'crankcase (cut)'), 0, -Rp * 0.72, wC / 2)); eng.add(put(box(Lb, Rp * 0.65, 0.14 * b, 'engineG', 'crankcase wall'), 0, -Rp * 0.675, -wC / 2)); eng.add(put(box(Lb * 0.92, 0.42 * b, wC * 0.8, 'dark', 'oil sump'), 0, -Rp - 0.34 * b, 0));
      for (let j = 0; j <= m; j++) eng.add(put(framePanel(wC * 0.94, Rp * 1.5, 0.1 * b, Rp * 0.0, 0, 0.74 * b, 0.74 * b, 'engineG', 'main bearing ' + (j + 1)), x0 + 0.25 * b + j * P, -Rp * 0.22, 0));
      const hE = deck * (V ? 0.95 : 1) + Rp; eng.add(put(box(0.1 * b, hE, wC * 1.02, 'engineG', 'gear-case cover'), x0 - 0.05 * b, hE / 2 - Rp, 0)); const fr = Math.max(wC * 0.62, 0.36 * f); eng.add(put(box(0.12 * b, hE * 0.9, wC, 'engineG', 'rear plate'), -x0 + 0.06 * b, hE * 0.45 - Rp, 0)); eng.userData.fr = fr; eng.add(cylX(0.5 * b, 0.22 * b, x0 - 0.4 * b, 'dark', 'vibration damper', 28)); }
    const wC = Rp * 2 + 0.35 * b, yTop = V ? (deck + hH) * Math.cos(be) + wb * 0.5 * Math.sin(be) : deck + hH;
    /* V: exhaust manifold, after-cooler, turbochargers */
    const turbo = (x, y, z, sg) => { const T = new THREE.Group(), R = 0.62 * b * (V ? 1 : 1.15); T.name = 'turbocharger'; T.add(cylX(0.2 * R, 0.8 * R, 0, 'dark', 'bearing housing', 14)); const sc = (dx, k, nm) => { const t = new THREE.Mesh(new THREE.TorusGeometry(R * 0.62, R * 0.3, 12, 30), mat(k)); t.rotation.y = Math.PI / 2; t.position.x = dx; t.name = nm; T.add(t, cylX(R * 0.66, R * 0.26, dx, k, nm + ' housing', 24)); }; sc(-0.52 * R * sg, 'exhIron', 'turbine volute'); sc(0.52 * R * sg, 'alu', 'compressor volute'); T.add(cylX(R * 0.4, R * 0.6, 1.0 * R * sg, 'alu', 'air inlet', 22), cylX(R * 0.66, R * 1.5, 2.0 * R * sg, 'bagMedia', 'air cleaner', 26), cylX(R * 0.72, R * 0.08, 2.78 * R * sg, 'dark', 'air cleaner cover', 26), put(cyl(R * 0.34, R * 1.2, 'y', 'exhIron', 'exhaust outlet', 18), -0.52 * R * sg, R * 1.1, 0)); eng.add(put(T, x, y, z)); return v3(x - 0.52 * R * sg, yc + y + R * 1.7, z); };
    let exP; if (V) { const yv = deck * Math.cos(be) * 0.97; eng.add(put(cylX(0.34 * b, Lb * 0.98, 0, 'exhIron', 'exhaust manifold (in the V)', 20), 0, yv, 0)); for (let j = 0; j < m; j++) [-1, 1].forEach((sg) => { const t = tubeAlong([v3(cx(j) + sg * 0.15 * P, yv, 0), v3(cx(j) + sg * 0.15 * P, yv + 0.1 * b, sg * 0.45 * b), v3(cx(j) + sg * 0.15 * P, (deck + hH * 0.3) * Math.cos(be) , sg * ((deck + hH * 0.3) * Math.sin(be) - wb * 0.5))], 0.13 * b, 'exhIron', 'exhaust branch', 0.1 * b, 10); eng.add(t); });
      const zt = 0.82 * b, yt = yv + 1.25 * b; exP = [-1, 1].map((sg) => turbo(-x0 - 0.1 * b, yt, sg * zt, 1)); if (E.turbo === 4) [-1, 1].forEach((sg) => exP.push(turbo(x0 + 0.1 * b, yt, sg * zt, -1))); eng.add(put(box(Lb * (E.turbo === 4 ? 0.42 : 0.55), 0.75 * b, 1.35 * b, 'engineW', 'after-cooler (cools the charge air)'), E.turbo === 4 ? 0 : -0.12 * Lb, yv + 1.05 * b, 0)); }
    else exP = [turbo(0.1 * Lb, deck + hH * 0.36, -wb * 1.5, 1)];
    /* auxiliaries at the +z side of the sump */
    { const n = nC <= 4 ? 1 : nC <= 6 ? 2 : nC <= 8 ? 3 : nC <= 12 ? 4 : 5; for (let i = 0; i < n; i++) K.add(put(cyl(0.3 * b, 0.95 * b, 'y', 'genY', 'oil filter ' + (i + 1), 22), 0, 0, 0), x0 + 0.6 * b + i * 0.72 * b, yc - Rp - 0.05 * b, -(wC / 2 + 0.5 * b)); K.add(cylX(0.28 * b, 1.1 * b, 0, 'dark', 'starter motor', 18), -x0 - 0.7 * b, yc - Rp * 0.62, -(wC / 2 + 0.38 * b)); K.add(box(0.8 * b, 0.6 * b, 0.6 * b, 'engineG', 'water pump'), x0 + 0.3 * b, yc + Rp * 0.1, -(wC / 2 + 0.3 * b)); }
    /* flywheel housing + alternator (4 poles: 1800 rpm = 60 Hz) */
    const fr = eng.userData.fr, La = Math.max(0.55, 1.25 * Math.pow(E.kva / 1500, 0.4)), Ra = Math.max(0.25, 0.5 * Math.pow(E.kva / 1500, 0.36)), xf = -x0 + 0.12 * b, xa0 = xf + 0.45 * b, xa1 = xa0 + La, xm = (xa0 + xa1) / 2, qc = cut ? 'quarter' : 'none';
    K.add(revXT([[fr, 0], [fr + 0.04, 0], [fr + 0.04, 0.05], [Ra + 0.02, 0.45 * b], [Ra - 0.03, 0.45 * b], [fr, 0.04]], 'engineG', 'flywheel housing', qc), xf, yc, 0);
    const rot = new THREE.Group(); rot.name = 'alternator rotor + flywheel (turns)'; K.add(rot, 0, yc, 0); rot.add(cylX(fr * 0.86, 0.26 * b, xf + 0.16 * b, 'dark', 'flywheel', 40), cylX(0.13 * Ra + 0.02, La * 1.08, xm, 'steel', 'shaft', 18)); const Lc = La * 0.5, xc = xa0 + La * 0.42, ri = Ra * 0.64;
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU, pl = new THREE.Group(); pl.rotation.x = a; pl.position.x = xc; pl.add(put(box(Lc, ri * 0.55, ri * 0.5, 'lam', 'rotor pole ' + (i + 1)), 0, ri * 0.48, 0), put(box(Lc, ri * 0.2, ri * 0.98, 'lam', 'pole shoe'), 0, ri * 0.8, 0), put(box(Lc * 1.1, ri * 0.4, ri * 0.8, 'copper', 'field winding'), 0, ri * 0.47, 0)); rot.add(pl); }
    { const fb = []; for (let i = 0; i < 16; i++) { const g = GB(0.1 * Ra + 0.02, Ra * 0.28, 0.012, 0, Ra * 0.62, 0); g.rotateY(0); g.rotateX((i / 16) * TAU); g.translate(xa0 + La * 0.09, 0, 0); fb.push(g); } rot.add(MG(fb, 'alu', 'cooling fan')); rot.add(cylX(Ra * 0.3, La * 0.1, xa0 + La * 0.84, 'copper', 'exciter armature', 26), cylX(Ra * 0.26, 0.02, xa0 + La * 0.93, 'alu', 'rotating rectifier', 26)); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; rot.add(put(cylX(0.016, 0.03, 0, 'dark', 'diode ' + (i + 1), 10), xa0 + La * 0.955, Ra * 0.19 * Math.cos(a), Ra * 0.19 * Math.sin(a))); } }
    K.turn(rot, v3(1, 0, 0), N);
    K.add(revXT(tube(Ra * 0.67, Ra * 0.9, xc - Lc / 2, xc + Lc / 2), 'lam', 'stator core', qc, 0, 0, 0, 'lam'), 0, yc, 0); [-1, 1].forEach((sg) => K.add(revXT(tube(Ra * 0.7, Ra * 0.86, Math.min(sg * Lc / 2, sg * (Lc / 2 + 0.1 * La)) + xc, Math.max(sg * Lc / 2, sg * (Lc / 2 + 0.1 * La)) + xc), 'copper', 'stator end winding', qc, 0, 0, 0, 'copper'), 0, yc, 0)); K.add(revXT(tube(Ra * 0.92, Ra, xa0, xa1), 'engineW', 'alternator frame', qc), 0, yc, 0); K.add(revXT(tube(Ra * 0.36, Ra * 0.46, xa0 + La * 0.79, xa0 + La * 0.89), 'copper', 'exciter field', qc, 0, 0, 0, 'copper'), 0, yc, 0); K.add(revXT([[0.15 * Ra, xa1 - 0.02], [Ra, xa1 - 0.02], [Ra, xa1 + 0.02], [0.15 * Ra, xa1 + 0.02]], 'engineW', 'end shield + bearing', qc), 0, yc, 0);
    const tb = [La * 0.62, Ra * 0.6, Ra * 1.35]; K.add(box(tb[0], tb[1], tb[2], 'engineW', 'terminal box'), xm, yc + Ra + tb[1] / 2 - 0.02, -0.0); K.add(box(tb[0] * 0.9, tb[1] * 0.8, 0.01, 'alu', 'terminal box cover'), xm, yc + Ra + tb[1] / 2 - 0.02, tb[2] / 2 + 0.004); PHK.concat('wBlue').forEach((k, i) => S2(xm - tb[0] * 0.3 + i * tb[0] * 0.2, k));
    function S2(x, k) { const a = v3(x, yc + Ra + tb[1] * 0.3, -tb[2] / 2 + 0.02), zz = -tb[2] / 2 - 0.12 * Ra - 0.02; K.S.add(tubeAlong([a, v3(x, a.y, zz), v3(x, yb + 0.02, zz)], 0.02 * Math.max(0.6, f) + 0.004, k, 'output cable', 0.06)); }
    K.port('power', xm, yb, -tb[2] / 2 - 0.12 * Ra - 0.02, 0, -1, 0);
    /* control panel on the alternator box, batteries */
    { const c = new THREE.Group(), w = 0.3 * f + 0.05, h = w * 1.15; c.name = 'control panel'; c.add(box(w, h, 0.4 * w, 'ral7035', 'control panel'), put(box(w * 0.5, h * 0.24, 0.006, 'lcd', 'display'), -w * 0.08, h * 0.22, 0.2 * w + 0.002), put(digits('60.0', h * 0.1, 'digitOn'), -w * 0.08, h * 0.22, 0.2 * w + 0.006), put(cyl(0.06 * w, 0.03, 'z', 'red', 'emergency stop', 20), w * 0.32, h * 0.24, 0.2 * w + 0.012), put(box(w * 0.6, 0.02, 0.006, 'dark', 'key row'), 0, -h * 0.02, 0.2 * w + 0.002)); K.add(c, xa1 - La * 0.24, yc + Ra + tb[1] + h / 2, tb[2] * 0.3); K.L(xa1 - La * 0.24, yc + Ra + tb[1] + h * 1.1, tb[2] * 0.3, 'control panel: start, synchronise, protect'); }
    const zF = Math.max(wC / 2 + 0.3 * b, Ra * 0.82), xr = x0 - 0.5 * b - 0.75 * b - 0.35 * f, Hr = (yTop + yc) * 0.98 - yb, Wr = Math.max(Hr * 0.95, 2 * zF);
    for (let i = 0; i < 2; i++) { const bt = new THREE.Group(); bt.name = '12 V starting battery ' + (i + 1); bt.add(box(0.33, 0.2, 0.17, 'plasticDark', 'battery'), put(cyl(0.011, 0.025, 'y', 'leadM', '+ post', 10), -0.13, 0.11, 0.05), put(cyl(0.011, 0.025, 'y', 'leadM', '− post', 10), 0.13, 0.11, 0.05)); bt.scale.setScalar(Math.max(0.7, f)); K.add(bt, -x0 - 0.1 - i * 0.36 * Math.max(0.7, f), yb + 0.12 * Math.max(0.7, f), zF + 0.2 * f); }
    K.add(box(0.8 * Math.max(0.7, f), 0.02, 0.24 * f, 'dark', 'battery tray'), -x0 - 0.1 - 0.18 * f, yb + 0.005, zF + 0.2 * f);
    /* radiator + fan */
    { const R = Math.min(Hr, Wr) * 0.43, yr = yb + Hr / 2; K.add(framePanel(Wr, Hr, 0.2 * f, 0, 0, Hr * 0.86, Wr * 0.88, 'genY', 'radiator frame'), xr - 0.14 * f, yr, 0); const gs = [], n = 46; for (let i = 0; i < n; i++) gs.push(GB(0.13 * f, 0.0035, Wr * 0.88, xr - 0.14 * f, yr - Hr * 0.43 + (Hr * 0.86 * (i + 0.5)) / n, 0)); K.S.add(MG(gs, 'fin', 'radiator core (fins)')); const ts = []; for (let i = 0; i < 24; i++) ts.push(GC(0.007 * f + 0.002, Hr * 0.86, 'y', xr - 0.14 * f, yr, -Wr * 0.43 + (Wr * 0.86 * (i + 0.5)) / 24, 6)); K.S.add(MG(ts, 'copper', 'radiator tubes')); K.add(holePanel(Wr, Hr, R * 1.04, 0.015, 'genY', 'fan shroud'), xr, yr, 0); K.add(revX(tube(R * 1.04, R * 1.06, 0, 0.2 * f), 'genY', 'fan ring', 'none'), xr, yr, 0);
      const fn = new THREE.Group(); fn.name = 'radiator fan (turns)'; fn.add(cylX(R * 0.2, 0.12 * f, 0, 'dark', 'fan hub', 20)); const nb = 8; for (let i = 0; i < nb; i++) { const g = GB(0.012, R * 0.78, R * 0.34, 0, 0, 0); g.rotateY(0.55); g.translate(0, R * 0.58, 0); g.rotateX((i / nb) * TAU); fn.add(mesh(g, 'fanp', 'fan blade ' + (i + 1))); } K.add(fn, xr + 0.12 * f, yr, 0); K.turn(fn, v3(1, 0, 0), N + 1);
      const yd = yc; K.add(cylX(0.05 * f, x0 - 0.4 * b - xr - 0.12 * f, 0, 'steel', 'fan shaft', 12), (x0 - 0.4 * b + xr + 0.12 * f) / 2, yr, 0); if (Math.abs(yr - yd) > 0.05) { const xbt = x0 - 0.52 * b; [[yr, 0.42 * b], [yd, 0.5 * b]].forEach(([y, rr]) => K.add(cylX(rr, 0.16 * b, 0, 'dark', 'belt pulley', 24), xbt, y, 0)); [-1, 1].forEach((sg) => K.S.add(tubeAlong([v3(xbt, yr, sg * 0.42 * b), v3(xbt, yd, sg * 0.5 * b)], 0.03 * b, 'belt', 'fan belt', 0, 6))); }
      // coolant: hot from the engine to the top of the radiator, cool back to the pump
      const zc = wC * 0.2, a = [v3(x0 + 0.3 * b, yc + deck * 0.62, zc - wC * 0.5), v3(x0 - 1.0 * b, yc + deck * 0.75, zc - wC * 0.5), v3(xr + 0.02, yb + Hr * 0.95, -Wr * 0.28)], c = [v3(xr + 0.02, yb + Hr * 0.06, -Wr * 0.3), v3(x0 - 1.0 * b, yb + Hr * 0.1, -Wr * 0.3), v3(x0 + 0.3 * b, yc + Rp * 0.1, -(wC / 2 + 0.35 * b))]; [[a, 'top hose (hot)'], [c, 'bottom hose (cooled)']].forEach(([Q, nm]) => K.S.add(tubeAlong(Q, 0.24 * b, 'gasket', nm, 0.5 * b))); [-0.3, 0, 0.3].forEach((z) => K.dots([v3(x0 - 0.8 * b, yr + R * 0.3, z * Wr), v3(xr - 0.6 * f, yr + R * 0.3, z * Wr)], '#bfe0ff', '#ff9d5a', 3, 0.02 * f, 0.1 * f, 'cooling air', 3)); K.L(xr - 0.2 * f, yb + Hr * 1.05, 0, 'radiator + fan'); }
    /* skid with day tank */
    { const xs = xr - 0.35 * f, xe = xa1 + 0.15 * f, L = xe - xs, h = yb; [-1, 1].forEach((sg) => K.add(iBeam(L, h * 0.62, h * 0.4, 'dark', 'base frame'), (xs + xe) / 2, h * 0.69, sg * zF * 0.86)); const n = Math.max(4, Math.round(L / 0.8)); for (let i = 0; i <= n; i++) K.add(box(0.07 * f + 0.02, h * 0.5, zF * 1.72, 'dark', 'cross member'), xs + 0.05 + ((L - 0.1) * i) / n, h * 0.69, 0); K.add(box(L * 0.96, h * 0.38, zF * 1.95, 'dark', 'fuel tank in the base'), (xs + xe) / 2, h * 0.19, 0); [x0 + 0.3 * b, -x0 - 0.2 * b, xa0 + La * 0.2, xa1 - La * 0.2].forEach((x, i) => [-1, 1].forEach((sg) => { const hh = i < 2 ? yc - Rp * 0.55 - h : yc - Ra * 0.75 - h; K.add(cyl(0.05 * f + 0.015, 0.05 * f + 0.02, 'y', 'gasket', 'anti-vibration mount', 16), x, h + 0.025 * f + 0.01, sg * zF * 0.86); K.add(box(0.14 * f + 0.03, Math.max(0.03, hh - 0.05 * f), 0.05 * f + 0.01, 'engineG', 'support foot'), x, h + 0.05 * f + hh / 2, sg * zF * 0.8); })); K.port('fuel', xs, h * 0.2, 0, -1, 0, 0); }
    exP.forEach((e, i) => { K.port(exP.length > 1 ? 'exhaust' + (i + 1) : 'exhaust', e.x, e.y, e.z, 0, 1, 0); K.dots([e, e.clone().add(v3(0, 0.5 * Math.max(0.6, f), 0))], '#b08a6a', '#8d8d8d', 2, 0.02 * f, 0.09 * f, 'exhaust gas', 3); }); K.dots([v3(xm, yc + Ra + tb[1] * 0.3, -tb[2] / 2 - 0.12 * Ra - 0.06), v3(xm, yb, -tb[2] / 2 - 0.12 * Ra - 0.06)], AMP.ac, AMP.ac, 1, 0.012, 0.07, 'electric power', 2);
    /* labels */
    const zB = V ? (deck + hH) * Math.sin(be) + wb * 0.4 : wb * 0.5; K.L(0, yc + yTop + (V ? 1.9 : 0.4) * b, 0, (V ? 'V' + nC : 'In-line ' + nC) + ' diesel: ' + nC + ' cylinders, ' + E.L + ' L, about ' + E.kva + ' kVA');
    if (V) { K.L(x0 + Lb * 0.3, yc + deck * 0.8, zB + 0.05, 'bank B: cylinders ' + Array.from({ length: m }, (_, i) => 2 * i + 2).join(' ')); K.L(x0 + Lb * 0.3, yc + yTop, -zB, 'bank A: cylinders ' + Array.from({ length: m }, (_, i) => 2 * i + 1).join(' ')); } K.L(0, yb + 0.02, zF + 0.05, 'firing order ' + E.ord.join('-')); K.L(x0 + Lb * 0.72, yc, wC * 0.55, 'crankshaft, ' + m + ' throws'); K.L(xm, yc - Ra * 0.2, Ra, 'alternator: 4 poles, 1800 rpm = 60 Hz'); K.L(exP[0].x, exP[0].y + 0.05, exP[0].z, E.turbo === 1 ? 'turbocharger' : E.turbo + ' turbochargers');
    /* sound-proof canopy */
    if (q.enclosure) { const xs = xr - 0.5 * f, xe = xa1 + 0.4 * f, L = xe - xs, H = exP[0].y + 0.1, W = Math.max(Wr, 2 * zF) + 0.7 * f, X = (xs + xe) / 2; K.add(box(L, H - yb, 0.06, 'ral7035', 'canopy wall'), X, (H + yb) / 2, -W / 2); K.add(box(L, 0.06, W, 'ral7035', 'canopy roof'), X, H + 0.03, 0); K.add(box(0.06, H - yb, W, 'ral7035', 'canopy end (air in)'), xe, (H + yb) / 2, 0); K.add(framePanel(W, H - yb, 0.06, 0, 0, (H - yb) * 0.8, W * 0.8, 'ral7035', 'canopy end (air out)'), xs, (H + yb) / 2, 0); K.add(box(L, 0.05, W, 'dark', 'canopy base'), X, yb * 0.5, 0); [xs, xe].forEach((x) => K.add(box(0.07, H - yb, 0.07, 'ral7035', 'canopy post'), x, (H + yb) / 2, W / 2)); }
    return K.out();
  };

  /* ---------- enclosures and small devices ---------- */
  // sheet-steel box standing on y0, front open, door hinged on the left
  const cabinet = (K, W, H, D, y0, o) => { o = o || {}; const k = o.k || 'ral7035', t = 0.004 + 0.003 * Math.max(W, H), c = new THREE.Group(); c.name = o.name || 'enclosure'; K.add(c, o.x || 0, y0 + H / 2, 0); c.add(put(box(W, H, t, k, 'back plate'), 0, 0, -D / 2 + t / 2)); [-1, 1].forEach((s) => c.add(put(box(t, H, D, k, 'side wall'), s * (W / 2 - t / 2), 0, 0), put(box(W, t, D, k, s > 0 ? 'top' : 'bottom'), 0, s * (H / 2 - t / 2), 0))); if (o.plate !== false) c.add(put(box(W * 0.9, H * 0.92, 0.003, o.plateK || 'galv', 'mounting plate'), 0, 0, -D / 2 + t + 0.02));
    if (o.door !== false) { const d = new THREE.Group(); d.name = 'door (opens)'; const hs = o.right ? -1 : 1; d.position.set((-hs * W) / 2, 0, D / 2 + t / 2); d.add(put(box(W, H, t, k, 'door'), (hs * W) / 2, 0, 0), put(box(0.02, 0.07, 0.02, 'dark', 'door lock'), hs * (W - 0.04), 0, t)); d.rotation.y = -hs * (o.open === undefined ? 1.95 : o.open); c.add(d); c.userData.door = d; if (o.move !== false) { const a = d.rotation.y; K.anims.push(mover(d, { clip: 'moving', axis: v3(0, 1, 0), rot: (u) => -a * upDown(u) })); } } return c; };
  // modular DIN-rail device: n poles of 17.5 mm; toggle node returned for animation
  const M175 = 0.0175, dinDev = (n, k, o) => { o = o || {}; const g = new THREE.Group(), w = n * M175; g.name = o.name || 'circuit breaker'; g.add(MG([GB(w - 0.0008, 0.085, 0.044, 0, 0, 0.022), GB(w - 0.0008, 0.045, 0.024, 0, 0, 0.056)], k || 'white', g.name)); const gs = []; for (let i = 1; i < n; i++) gs.push(GB(0.0006, 0.085, 0.0006, -w / 2 + i * M175, 0, 0.0442), GB(0.0006, 0.045, 0.0006, -w / 2 + i * M175, 0, 0.0682)); for (let i = 0; i < n; i++) [-1, 1].forEach((s) => gs.push(GC(0.0035, 0.001, 'z', -w / 2 + (i + 0.5) * M175, s * 0.033, 0.0443, 10))); g.add(MG(gs, 'dark', 'pole lines and terminal screws')); const t = new THREE.Group(); t.name = 'toggle'; t.position.set(0, 0, 0.066); t.add(put(box(Math.max(0.011, w - 0.008), 0.009, 0.014, o.tk || 'plasticDark', 'toggle'), 0, 0.004, 0.005)); t.rotation.x = -0.45; g.add(t); if (o.test) g.add(put(box(0.009, 0.009, 0.004, 'yellow', 'test button'), w * 0.28, -0.012, 0.0695)); g.userData.t = t; g.userData.w = w; return g; };
  const dinRail = (len) => MG([GB(len, 0.035, 0.0012, 0, 0, -0.001), GB(len, 0.004, 0.0075, 0, 0.0155, 0.003), GB(len, 0.004, 0.0075, 0, -0.0155, 0.003)], 'galv', 'DIN rail (35 mm)');
  const wire = (K, pts, r, k, nm) => { const m = tubeAlong(pts, r, k, nm || 'wire', r * 5, 6); K.S.add(m); return m; };
  const trunking = (w, h, d) => MG([GB(w, h, d)], 'trunkG', 'wiring duct');
  const trip = (K, dev, clip) => { const t = dev.userData.t; K.anims.push(mover(t, { clip, rot: (u) => (u < 0.3 ? 0 : u < 0.34 ? ((u - 0.3) / 0.04) * 0.9 : u < 0.85 ? 0.9 : u < 0.9 ? 0.9 * (1 - (u - 0.85) / 0.05) : 0) })); };

  /* ---------- distribution board: TPN type B (MCBs both sides of a vertical busbar) or single-phase consumer unit ---------- */
  B.distribution_board = (p, s, q) => {
    const K = kit(1, 'distribution board'), single = /single|consumer|spn/i.test(q.kind || '');
    if (single) {
      const n = Math.max(4, Math.min(16, Math.round(num(q.ways, 10)))), W = (n + 4) * M175 + 0.11, H = 0.28, D = 0.1; const c = cabinet(K, W, H, D, 0, { k: 'whitePaint', name: 'consumer unit', plate: false }); const z = -D / 2 + 0.012, G = new THREE.Group(); c.add(put(G, 0, 0.01, z)); G.add(dinRail(W - 0.04)); let x = -((n + 4) * M175) / 2; const add = (d) => { d.position.x = x + d.userData.w / 2; d.position.z = 0.006; G.add(d); x += d.userData.w; return d; };
      const ms = add(dinDev(2, 'white', { name: 'main switch (2 poles)', tk: 'red' })), rc = add(dinDev(2, 'white', { name: 'residual-current device (30 mA)', test: true })), mc = []; for (let i = 0; i < n; i++) mc.push(add(dinDev(1, 'white', { name: 'MCB ' + (i + 1) }))); const xb = mc[0].position.x - M175 / 2; G.add(put(box(n * M175, 0.012, 0.002, 'copper', 'comb busbar (live)'), xb + (n * M175) / 2, -0.051, 0.03)); mc.forEach((d) => G.add(put(box(0.006, 0.016, 0.0015, 'copper', 'busbar tooth'), d.position.x, -0.043, 0.03)));
      const nb = [['wBlue', 'neutral bar', 0.112], ['wGY', 'earth bar', -0.112]]; nb.forEach(([k, nm, y]) => { G.add(put(box(n * 0.011 + 0.02, 0.011, 0.011, 'brassM', nm), 0, y, 0.02), put(box(n * 0.011 + 0.03, 0.005, 0.02, k, nm + ' support'), 0, y - 0.008, 0.012)); }); mc.forEach((d, i) => { G.add(tubeAlong([v3(d.position.x, 0.04, 0.03), v3(d.position.x, 0.075, 0.034), v3(d.position.x, 0.085, 0.012), v3(d.position.x, 0.14, 0.008)], 0.0018, 'wBrown', 'circuit wire ' + (i + 1), 0.01, 6)); });
      const f0 = mc[Math.min(3, n - 1)]; trip(K, f0); const yb = H / 2 + 0.01; K.dots([v3(ms.position.x, yb - 0.04, 0.03), v3(rc.position.x, yb - 0.04, 0.03)], AMP.ac, AMP.ac, 1, 0.003, 0.014, 'current', 2); K.dots([v3(xb, yb - 0.051, z + 0.038), v3(xb + n * M175, yb - 0.051, z + 0.038)], AMP.ac, AMP.ac, 1, 0.003, 0.018, 'current', 2);
      K.L(ms.position.x, yb + 0.06, 0.06, 'main switch, 2 poles'); K.L(rc.position.x + 0.02, yb - 0.07, 0.06, 'RCD 30 mA'); K.L(mc[n - 1].position.x, yb + 0.06, 0.06, n + ' MCBs (1 pole each)'); K.L(f0.position.x, yb - 0.005, 0.07, 'this MCB trips on a fault'); K.port('supply', -W / 2 + 0.04, H, 0, 0, 1, 0); return K.out();
    }
    const ways = Math.max(2, Math.min(18, 2 * Math.round(num(q.ways, 8) / 2))), nM = ways * 3, side = nM / 2, pit = 0.018, hB = side * pit, W = num(s[0], 0.45), D = num(s[2], 0.13), H = Math.max(num(s[1], 0), hB + 0.47), c = cabinet(K, W, H, D, 0, { name: 'TPN distribution board' }), z = -D / 2 + 0.03, yT = H - 0.31, y0 = 0;
    const im = new THREE.Group(); im.name = 'incomer MCCB (4 poles)'; im.add(box(0.14, 0.16, 0.068, 'plasticDark', 'incomer MCCB (4 poles)'), put(box(0.12, 0.07, 0.012, 'cubicle', 'breaker front'), 0, 0, 0.038)); const h = new THREE.Group(); h.name = 'incomer handle'; h.position.set(0, 0, 0.046); h.add(put(box(0.026, 0.014, 0.026, 'dark', 'handle'), 0, 0.008, 0.008)); im.add(h); K.add(im, 0, H - 0.17, z + 0.04);
    const yBt = yT - 0.04, yBb = yBt - hB; PHK.forEach((k, i) => { K.add(box(0.016, hB + 0.06, 0.005, 'copper', 'busbar L' + (i + 1)), (i - 1) * 0.024, (yBt + yBb) / 2 + 0.03, z + 0.012 + i * 0.008); K.add(box(0.018, 0.02, 0.0065, k, 'phase mark L' + (i + 1)), (i - 1) * 0.024, yBt + 0.045, z + 0.012 + i * 0.008); wire(K, [v3((i - 1.5) * 0.034, H - 0.25, z + 0.04), v3((i - 1.5) * 0.034, H - 0.27, z + 0.04), v3((i - 1) * 0.024, yBt + 0.07, z + 0.02 + i * 0.008), v3((i - 1) * 0.024, yBt + 0.05, z + 0.016 + i * 0.008)], 0.0055, k, 'incomer link L' + (i + 1)); });
    const xs = W / 2 - 0.045, dv = []; for (let sd = 0; sd < 2; sd++) { const sg = sd ? 1 : -1; for (let i = 0; i < side; i++) { const ph = i % 3, y = yBt - (i + 0.5) * pit, d = dinDev(1, 'white', { name: 'MCB ' + (Math.floor(i / 3) * 2 + sd + 1) + 'L' + (ph + 1) }); d.rotation.z = (-sg * Math.PI) / 2; K.add(d, sg * 0.082, y, z + 0.006); dv.push(d); K.add(box(0.036 + (sd ? 1 - ph : ph - 1) * 0.0 , 0.006, 0.002, 'copper', 'busbar tap'), sg * 0.024, y, z + 0.0145 + ph * 0.008); const yy = y; wire(K, [v3(sg * 0.12, yy, z + 0.03), v3(sg * (xs - 0.034 + (i % 4) * 0.006), yy, z + 0.03), v3(sg * (xs - 0.034 + (i % 4) * 0.006), yy - 0.02, z + 0.02 + (i % 3) * 0.004), v3(sg * (xs - 0.034 + (i % 4) * 0.006), 0.0, z + 0.02 + (i % 3) * 0.004)], 0.0019, PHK[ph], 'circuit wire'); } }
    [[-1, 'wBlue', 'neutral bar'], [1, 'wGY', 'earth bar']].forEach(([sg, k, nm]) => { K.add(box(0.011, nM * 0.0105 * 0.5 + 0.05, 0.011, 'brassM', nm), sg * (xs + 0.018), yT - 0.1 - hB / 2 + 0.04, z + 0.016); K.add(box(0.016, nM * 0.0105 * 0.5 + 0.06, 0.008, k, nm + ' support'), sg * (xs + 0.018), yT - 0.1 - hB / 2 + 0.04, z + 0.006); });
    const f0 = dv[4]; trip(K, f0); [0, 1, 2].forEach((i) => K.dots([v3((i - 1) * 0.024, yBt + 0.04, z + 0.018 + i * 0.008), v3((i - 1) * 0.024, yBb, z + 0.018 + i * 0.008)], AMP.ac, AMP.ac, 1, 0.004, 0.03, 'current L' + (i + 1), 2));
    K.L(0, H - 0.1, z + 0.12, 'incomer MCCB, 4 poles'); K.L(-0.1, yBt - 0.02, z + 0.1, ways + ' ways × 3 phases = ' + nM + ' MCBs'); K.L(0, (yBt + yBb) / 2, z + 0.06, 'busbars L1 L2 L3'); K.L(-xs - 0.02, yT - 0.05, z + 0.05, 'neutral bar'); K.L(xs + 0.02, yT - 0.05, z + 0.05, 'earth bar'); K.L(f0.position.x, f0.position.y, z + 0.1, 'this MCB trips on a fault'); K.port('supply', 0, H, 0, 0, 1, 0); K.port('circuits', 0, 0, 0, 0, -1, 0); return K.out();
  };

  // power-semiconductor module on a heatsink, capacitor can, inductor: shared by drives, UPS and solar inverters
  const igbt = (w, h, d, nm, k) => { const g = new THREE.Group(); g.name = nm; g.add(box(w, h * 0.3, d, 'copper', 'module base plate').translateY ? put(box(w, d * 0.18, h, 'copper', 'module base plate'), 0, 0, 0) : new THREE.Group()); g.children[0].rotation.x = Math.PI / 2; g.add(put(box(w * 0.96, h * 0.94, d, k || 'plasticDark', nm), 0, 0, d * 0.55)); [-1, 0, 1].forEach((i) => g.add(put(box(w * 0.2, h * 0.14, d * 0.2, 'copper', 'power terminal'), i * w * 0.3, h * 0.36, d * 1.1))); return g; };
  const capCan = (r, h, nm) => { const g = new THREE.Group(); g.name = nm; g.add(cyl(r, h, 'z', 'wBlue', nm, 22), put(cyl(r * 0.96, h * 0.04, 'z', 'dark', 'capacitor top', 22), 0, 0, h * 0.51)); [-1, 1].forEach((s) => g.add(put(cyl(r * 0.16, h * 0.08, 'z', 'alu', 'capacitor terminal', 10), s * r * 0.4, 0, h * 0.55))); return g; };
  const choke = (w, h, d, nm) => { const g = new THREE.Group(); g.name = nm; g.add(MG([GB(w, h * 0.22, d, 0, h * 0.39, 0), GB(w, h * 0.22, d, 0, -h * 0.39, 0), GB(w * 0.2, h, d, -w * 0.4, 0, 0), GB(w * 0.2, h, d, w * 0.4, 0, 0), GB(w * 0.2, h, d, 0, 0, 0)], 'lam', 'iron core')); [-0.2, 0.2].forEach((x) => g.add(put(box(w * 0.17, h * 0.54, d * 1.35, 'copper', 'winding'), w * x, 0, 0))); return g; };
  const heatsink = (w, h, d, nm) => { const gs = [GB(w, h, d * 0.2, 0, 0, d * 0.4)], n = Math.max(6, Math.round(w / 0.008)); for (let i = 0; i < n; i++) gs.push(GB(0.0018, h, d * 0.8, -w / 2 + (w * (i + 0.5)) / n, 0, -d * 0.1)); return MG(gs, 'alu', nm || 'heatsink'); };
  const pcb = (w, h, nm) => { const g = new THREE.Group(); g.name = nm; g.add(box(w, h, 0.0016, 'pcb', nm)); const gs = []; for (let i = 0; i < 14; i++) { const a = (i * 0.618) % 1, b = (i * 0.377 + 0.13) % 1; gs.push(GB(w * (0.06 + 0.08 * ((i * 0.29) % 1)), h * 0.07, 0.004, (a - 0.5) * w * 0.82, (b - 0.5) * h * 0.82, 0.003)); } g.add(MG(gs, 'plasticDark', 'components')); return g; };
  const boxFan = (K, R, x, y, z, ax, t) => { const f = new THREE.Group(), g = new THREE.Group(); f.name = 'cooling fan (turns)'; for (let i = 0; i < 7; i++) { const b = GB(0.0016, R * 0.62, R * 0.5); b.rotateY(0.6); b.translate(0, R * 0.58, 0); b.rotateX((i / 7) * TAU); f.add(mesh(b, 'fanp', 'fan blade')); } f.add(cylX(R * 0.3, R * 0.3, 0, 'dark', 'fan hub', 16)); g.add(f); g.add(holePanel(R * 2.3, R * 2.3, R * 1.03, R * 0.35, 'plasticDark', 'fan frame')); if (ax === 'y') g.rotation.z = Math.PI / 2; else if (ax === 'z') g.rotation.y = Math.PI / 2; K.add(g, x, y, z); K.turn(f, v3(1, 0, 0), t || 5); return g; };
  // small scope picture of a voltage: kind 'ac' | 'rect' | 'dc' | 'pwm'
  const scope = (kind, w, h) => { const g = new THREE.Group(), P = []; g.name = 'waveform ' + kind; g.add(box(w, h, 0.004, 'dark', 'screen')); const X = (t) => (t - 0.5) * w * 0.88, A = h * 0.36; if (kind === 'pwm') { const n = 24; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, m = Math.sin(t * TAU), dty = Math.abs(m) * 0.92, a = t - dty / n / 2, b = t + dty / n / 2, v = Math.sign(m) * A; P.push([X(a), 0], [X(a), v], [X(b), v], [X(b), 0]); } } else for (let i = 0; i <= 72; i++) { const t = i / 72; P.push([X(t), kind === 'ac' ? A * Math.sin(t * TAU) : kind === 'dc' ? A * 0.75 : A * (0.75 + 0.14 * Math.abs(Math.sin(t * TAU * 3)))]); } const gs = []; for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-7) continue; const q = GB(l + h * 0.015, h * 0.028, 0.002); q.rotateZ(Math.atan2(b[1] - a[1], b[0] - a[0])); q.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.003); gs.push(q); } g.add(glow(merge(gs), kind === 'dc' || kind === 'rect' ? AMP.dc : kind === 'pwm' ? AMP.pwm : AMP.ac, 'trace ' + kind)); return g; };

  /* ---------- variable-speed drive (75 kW class, wall module, front cover off) ---------- */
  B.vsd = (p, s, q) => {
    const kz = num(s[0], 0.33) / 0.33, K = kit(kz, 'variable-speed drive'), W = 0.33, H = 0.74, D = 0.33, t = 0.006; if (kz !== 1) K.S.scale.setScalar(kz);
    [-1, 1].forEach((sg) => K.add(box(t, H, D, 'ral7035', 'housing side'), sg * (W / 2 - t / 2), H / 2, 0)); K.add(box(W, H, t, 'ral7035', 'housing back'), 0, H / 2, -D / 2); K.add(framePanel(W, D, t, 0, 0, D * 0.5, W * 0.8, 'ral7035', 'housing top'), 0, H - t / 2, 0).rotation.set(0, 0, Math.PI / 2); K.S.children[K.S.children.length - 1].rotation.set(Math.PI / 2, 0, Math.PI / 2); K.add(box(W, t, D, 'ral7035', 'gland plate'), 0, t / 2, 0);
    K.add(heatsink(W * 0.86, 0.5, 0.12, 'heatsink'), 0, 0.4, -D / 2 + 0.075); boxFan(K, 0.048, -0.07, 0.1, -D / 2 + 0.075, 'y', 6); boxFan(K, 0.048, 0.07, 0.1, -D / 2 + 0.075, 'y', 7); const z0 = -D / 2 + 0.14;
    for (let i = 0; i < 3; i++) { const g = igbt(0.075, 0.07, 0.03, 'rectifier module L' + (i + 1) + ' (2 diodes)', 'cubicle'); K.add(g, (i - 1) * 0.092, 0.27, z0); } for (let i = 0; i < 3; i++) { const g = igbt(0.08, 0.1, 0.034, 'IGBT module ' + 'UVW'[i] + ' (2 transistors)'); K.add(g, (i - 1) * 0.092, 0.58, z0); }
    for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) K.add(capCan(0.028, 0.1, 'DC-link capacitor ' + (r * 4 + i + 1)), (i - 1.5) * 0.066, 0.375 + r * 0.066 + 0.02, z0 + 0.06); K.add(box(0.27, 0.035, 0.002, 'copper', 'DC busbar +'), 0, 0.375 + 0.02, z0 + 0.122); K.add(box(0.27, 0.035, 0.002, 'copper', 'DC busbar −'), 0, 0.461, z0 + 0.122); K.add(choke(0.09, 0.075, 0.05, 'DC choke'), 0.095, 0.2, z0 + 0.05);
    ['L1', 'L2', 'L3'].forEach((n, i) => { const x = -0.13 + i * 0.03; K.add(box(0.024, 0.04, 0.03, 'plasticDark', 'terminal ' + n), x, 0.06, 0.02); wire(K, [v3(x, 0.08, 0.02), v3(x, 0.13, 0.03), v3((i - 1) * 0.092, 0.19, z0 + 0.04), v3((i - 1) * 0.092, 0.235, z0 + 0.035)], 0.006, PHK[i], 'input ' + n); wire(K, [v3(x, 0.045, 0.02), v3(x, -0.06, 0.02)], 0.007, PHK[i], 'supply cable ' + n); }); ['U', 'V', 'W'].forEach((n, i) => { const x = 0.07 + i * 0.03, xe = W / 2 - 0.02; K.add(box(0.024, 0.04, 0.03, 'plasticDark', 'terminal ' + n), x, 0.06, 0.02); const xb = 0.148 - i * 0.0; K.add(box(0.005, 0.46, 0.012, 'copper', 'output bar ' + n), xb + 0.001, 0.36, z0 + 0.06 + i * 0.022); wire(K, [v3((i - 1) * 0.092, 0.62, z0 + 0.04), v3((i - 1) * 0.092, 0.66, z0 + 0.06 + i * 0.022), v3(xb, 0.66, z0 + 0.06 + i * 0.022), v3(xb, 0.58, z0 + 0.06 + i * 0.022)], 0.005, 'copper', 'output link ' + n); wire(K, [v3(xb, 0.135, z0 + 0.06 + i * 0.022), v3(xb, 0.11, z0 + 0.06 + i * 0.022), v3(x, 0.1, 0.03), v3(x, 0.08, 0.02)], 0.005, 'copper', 'output link ' + n); wire(K, [v3(x, 0.045, 0.02), v3(x, -0.06, 0.02)], 0.007, PHK[i], 'motor cable ' + n); });
    const cb = new THREE.Group(); cb.name = 'control board + keypad'; cb.add(pcb(0.13, 0.22, 'control board'), put(box(0.07, 0.1, 0.018, 'plasticDark', 'keypad'), 0, 0.03, 0.014), put(box(0.054, 0.03, 0.002, 'lcd', 'display'), 0, 0.055, 0.024), put(digits('45.0', 0.015), 0, 0.055, 0.026)); [0, 1, 2, 3, 4, 5].forEach((i) => cb.add(put(box(0.012, 0.009, 0.004, i === 0 ? 'green' : i === 2 ? 'red' : 'white', i === 0 ? 'start key' : i === 2 ? 'stop key' : 'key'), (i % 3 - 1) * 0.018, 0.02 - Math.floor(i / 3) * 0.016, 0.024))); K.add(cb, -0.07, 0.62, D / 2 - 0.03); K.add(box(0.12, 0.012, 0.016, 'green', 'control terminals'), -0.07, 0.5, D / 2 - 0.02); [-1, 1].forEach((sg) => K.add(box(0.006, 0.02, 0.16, 'galv', 'board bracket'), -0.07 + sg * 0.06, 0.725, D / 2 - 0.11));
    if (q.waves !== false) [['ac', -0.3, 0.1, 'supply: 60 Hz sine'], ['dc', -0.3, 0.42, 'DC link: smooth DC'], ['pwm', -0.3, 0.66, 'output: PWM, 0–60 Hz']].forEach(([k, x, y, tx]) => { K.add(scope(k, 0.2, 0.12), x, y, 0.12); K.L(x, y + 0.085, 0.12, tx); });
    const zd = z0 + 0.065; [0, 1, 2].forEach((i) => { const x = (i - 1) * 0.092; K.dots([v3(-0.13 + i * 0.03, -0.05, 0.03), v3(-0.13 + i * 0.03, 0.12, 0.035), v3(x, 0.19, z0 + 0.05), v3(x, 0.25, z0 + 0.05)], AMP.ac, AMP.ac, 1, 0.0042, 0.022, 'AC in', 2); K.dots([v3(x, 0.6, z0 + 0.05), v3(x, 0.67, z0 + 0.07 + i * 0.022), v3(0.155, 0.67, z0 + 0.07 + i * 0.022), v3(0.155, 0.12, z0 + 0.07 + i * 0.022), v3(0.07 + i * 0.03, 0.1, 0.04), v3(0.07 + i * 0.03, -0.05, 0.03)], AMP.pwm, AMP.pwm, 1, 0.0042, 0.022, 'PWM out', 3); }); K.dots([v3(0, 0.3, zd), v3(-0.04, 0.345, z0 + 0.13), v3(-0.04, 0.5, z0 + 0.13), v3(0, 0.55, zd)], AMP.dc, AMP.dc, 1, 0.005, 0.024, 'DC', 2); [-0.07, 0.07].forEach((x) => K.dots([v3(x, 0.0, -D / 2 + 0.06), v3(x, H + 0.08, -D / 2 + 0.06)], '#bfe0ff', '#ff9d5a', 4, 0.006, 0.05, 'cooling air', 3));
    K.L(0.06, 0.25, z0 + 0.1, '1 · rectifier: 6 diodes'); K.L(0.1, 0.43, z0 + 0.16, '2 · DC link: 8 capacitors + choke'); K.L(0.06, 0.58, z0 + 0.1, '3 · inverter: 6 IGBTs'); K.L(-0.07, 0.75, D / 2, 'control board + keypad'); K.L(-0.1, 0.0, 0.05, 'supply L1 L2 L3'); K.L(0.1, 0.0, 0.05, 'motor U V W'); K.L(0.12, 0.12, -D / 2 + 0.05, 'heatsink fans'); K.port('line', -0.1, 0, 0.02, 0, -1, 0); K.port('load', 0.1, 0, 0.02, 0, -1, 0); return K.out();
  };

  /* ---------- VRLA battery: 2 V per cell, so 12 V = 6 cells; one long side open ---------- */
  const vrla = (w, h, d, nc, cut, nm) => { const g = new THREE.Group(), t = 0.004, cw = (w - t) / nc; g.name = nm || 'battery'; if (!cut) { g.add(box(w, h * 0.9, d, 'plasticDark', 'battery case').translateY(-h * 0.05), put(box(w * 1.01, h * 0.1, d * 1.02, 'cubicle', 'battery lid'), 0, h * 0.45, 0)); } else {
      g.add(put(box(w, h * 0.9, t, 'plasticDark', 'case wall'), 0, -h * 0.05, -d / 2 + t / 2), put(box(w, t, d, 'plasticDark', 'case bottom'), 0, -h / 2 + t / 2, 0), put(box(w * 1.01, h * 0.1, d * 1.02, 'cubicle', 'battery lid'), 0, h * 0.45, 0)); for (let i = 0; i <= nc; i++) g.add(put(box(t, h * 0.9, d, i === 0 || i === nc ? 'plasticDark' : 'section', i === 0 || i === nc ? 'case end' : 'cell wall'), -w / 2 + t / 2 + i * cw, -h * 0.05, 0));
      for (let c = 0; c < nc; c++) { const np = 4, nn = np + 1, P = [], N = [], S = [], x0 = -w / 2 + t + c * cw + cw * 0.04, iw = cw * 0.84, pt = iw / (np + nn), hp = h * 0.62, dp = d * 0.9; for (let k = 0; k < nn + np; k++) { const x = x0 + (k + 0.5) * pt; (k % 2 ? P : N).push(GB(pt * 0.5, hp, dp, x, -h * 0.12, 0.0)); if (k < nn + np - 1) S.push(GB(pt * 0.4, hp * 1.03, dp * 1.01, x + pt / 2, -h * 0.12, 0)); (k % 2 ? P : N).push(GB(pt * 0.5, h * 0.06, dp * 0.16, x, -h * 0.12 + hp / 2 + h * 0.03, (k % 2 ? 1 : -1) * dp * 0.28)); } g.add(MG(P, 'posPlate', 'cell ' + (c + 1) + ': 4 positive plates (lead dioxide)'), MG(N, 'negPlate', 'cell ' + (c + 1) + ': 5 negative plates (lead)'), MG(S, 'agm', 'cell ' + (c + 1) + ': glass-mat separators')); [1, -1].forEach((sg) => g.add(put(box(iw, h * 0.035, dp * 0.2, 'leadM', 'plate strap'), x0 + iw / 2, -h * 0.12 + hp / 2 + h * 0.075, sg * dp * 0.28))); if (c < nc - 1) g.add(put(box(cw * 0.3, h * 0.05, dp * 0.16, 'leadM', 'cell connector (series)'), x0 + cw * 0.96 - cw * 0.04, -h * 0.12 + hp / 2 + h * 0.11, (c % 2 ? -1 : 1) * dp * 0.28)); } }
    for (let c = 0; c < nc; c++) g.add(put(cyl(Math.min(0.012, cw * 0.28), 0.004, 'y', 'dark', 'vent valve ' + (c + 1), 14), -w / 2 + (c + 0.5) * (w / nc), h * 0.502, 0)); [[-1, 'red', '+ terminal'], [1, 'wBlue', '− terminal']].forEach(([s, k, n]) => g.add(put(cyl(0.009, 0.016, 'y', 'leadM', n, 14), s * w * (nc > 1 ? 0.42 : 0.26), h * 0.52, d * 0.3), put(cyl(0.014, 0.003, 'y', k, n + ' ring', 16), s * w * (nc > 1 ? 0.42 : 0.26), h * 0.504, d * 0.3))); return g; };
  B.battery = (p, s, q) => { const V = [2, 4, 6, 12].reduce((a, c) => (Math.abs(c - num(q.volts, 12)) < Math.abs(a - num(q.volts, 12)) ? c : a)), nc = V / 2, w = num(s[0], nc === 1 ? 0.15 : 0.055 * nc), h = num(s[1], nc === 1 ? 0.35 : 0.215), d = num(s[2], nc === 1 ? 0.2 : 0.173), K = kit(1, 'VRLA battery'); K.add(vrla(w, h, d, nc, q.cutaway !== false, V + ' V battery'), 0, h / 2, 0); for (let c = 0; c < nc; c++) K.dots([v3(-w / 2 + (c + 0.3) * (w / nc), h * 0.45, d * 0.47), v3(-w / 2 + (c + 0.75) * (w / nc), h * 0.45, d * 0.47)], '#ffe27a', '#ff8a2a', 1, w / nc * 0.045, w / nc * 0.17, 'ions', 2); K.L(0, h * 1.12, 0, V + ' V = ' + nc + (nc > 1 ? ' cells × 2 V in series' : ' cell')); K.L(-w * 0.3, h * 0.3, d / 2, 'plates and glass-mat separators'); K.L(w * 0.42, h * 1.05, d * 0.3, '− terminal'); K.L(-w * 0.42, h * 1.05, d * 0.3, '+ terminal'); K.port('plus', -w * 0.42, h * 1.04, d * 0.3, 0, 1, 0); K.port('minus', w * 0.42, h * 1.04, d * 0.3, 0, 1, 0); return K.out(); };

  /* ---------- double-conversion UPS with battery cabinet; mode: normal | battery | bypass ---------- */
  B.ups = (p, s, q) => {
    const K = kit(1, 'UPS'), W = 0.7, H = 1.9, D = 0.85, mode = /bat/i.test(q.mode || '') ? 'battery' : /byp/i.test(q.mode || '') ? 'bypass' : 'normal', xE = -0.6, xB = 0.42, WB = 1.15; cabinet(K, W, H, D, 0.1, { x: xE, name: 'UPS cabinet', open: 2.1 }); K.add(box(W, 0.1, D * 0.95, 'dark', 'plinth'), xE, 0.05, 0); const z = -D / 2 + 0.05;
    const sec = (y, nm, n, dev) => { K.add(heatsink(0.5, 0.2, 0.14, nm + ' heatsink'), xE, y, z + 0.08); for (let i = 0; i < n; i++) K.add(igbt(0.11, 0.1, 0.04, nm + ' ' + dev + ' ' + (i + 1)), xE + (i - (n - 1) / 2) * 0.15, y, z + 0.16); }; const yR = 0.62, yI = 1.2, yS = 1.6; sec(yR, 'rectifier', 3, 'IGBT module'); sec(yI, 'inverter', 3, 'IGBT module'); sec(yS, 'static bypass switch', 3, 'thyristor pair'); for (let i = 0; i < 10; i++) K.add(capCan(0.032, 0.14, 'DC-link capacitor ' + (i + 1)), xE + (i % 5 - 2) * 0.1, 0.87 + Math.floor(i / 5) * 0.085, z + 0.14); K.add(choke(0.26, 0.2, 0.14, 'input filter choke'), xE - 0.12, 0.3, z + 0.16); K.add(choke(0.2, 0.2, 0.14, 'output filter choke'), xE + 0.17, 0.3, z + 0.16);
    { const dr = new THREE.Group(); dr.name = 'display'; K.add(box(0.5, 0.1, 0.05, 'plasticDark', 'mimic panel'), xE, 1.86, D / 2 - 0.05); K.add(box(0.14, 0.06, 0.004, 'lcd', 'display'), xE, 1.86, D / 2 - 0.022); K.add(digits(mode === 'battery' ? '15' : '100', 0.035), xE, 1.86, D / 2 - 0.018); } [-0.18, 0, 0.18].forEach((x) => { const f = boxFan(K, 0.07, xE + x, 2.0 - 0.02, -0.05, 'y', 4); });
    // batteries: blocks of 12 V in series
    const nb = Math.max(8, Math.min(60, Math.round(num(q.batteries, 40)))), per = 8, sh = Math.ceil(nb / per), pw = (WB - 0.08) / per, ph = (H - 0.12) / sh, bh = Math.min(0.215, ph * 0.68); cabinet(K, WB, H, D, 0.1, { x: xB, name: 'battery cabinet', plate: false, open: 2.1, right: true }); K.add(box(WB, 0.1, D * 0.95, 'dark', 'plinth'), xB, 0.05, 0); const bx = [], lids = [], links = []; for (let i = 0; i < nb; i++) { const r = Math.floor(i / per), c = i % per, x = xB - WB / 2 + 0.04 + (c + 0.5) * pw, y = 0.1 + 0.05 + r * ph; bx.push(GB(pw * 0.86, bh * 0.9, 0.33, x, y + bh * 0.45 + 0.01, 0.12)); lids.push(GB(pw * 0.87, bh * 0.1, 0.335, x, y + bh * 0.95 + 0.01, 0.12)); if (c < per - 1 && i < nb - 1) links.push(GB(pw * 0.62, 0.006, 0.014, x + pw / 2, y + bh + 0.024, (c % 2 ? 1 : -1) * 0.09 + 0.12)); [-1, 1].forEach((sg) => links.push(GC(0.008, 0.014, 'y', x + (c % 2 ? 0 : 0) + sg * pw * 0.2, y + bh + 0.016, sg * 0.09 + 0.12, 8))); }
    K.S.add(MG(bx, 'plasticDark', nb + ' batteries, 12 V each'), MG(lids, 'cubicle', 'battery lids'), MG(links, 'copper', 'series links')); for (let r = 0; r < sh; r++) K.add(box(WB - 0.03, 0.012, 0.5, 'galv', 'battery shelf ' + (r + 1)), xB, 0.1 + 0.045 + r * ph, 0.1);
    const zf = z + 0.3, xo = xE + 0.28, xi = xE - 0.28, acIn = [v3(xi, 0.1, zf), v3(xi, yR, zf), v3(xE - 0.05, yR, zf)], dc = [v3(xE, yR + 0.04, zf), v3(xE, yI - 0.04, zf)], out = [v3(xE + 0.05, yI, zf), v3(xo, yI, zf), v3(xo, 0.1, zf)], byp = [v3(xi, 0.1, zf), v3(xi, yS, zf), v3(xo, yS, zf), v3(xo, 0.1, zf)], bat = [v3(xB - 0.4, 0.92, 0.3), v3(xE + 0.32, 0.92, zf + 0.05), v3(xE + 0.02, 0.92, zf)];
    if (mode === 'normal') { K.dots(acIn, AMP.ac, AMP.ac, 1, 0.013, 0.07, 'mains AC', 2); K.dots(dc, AMP.dc, AMP.dc, 1, 0.013, 0.07, 'DC', 2); K.dots(out, AMP.pwm, AMP.pwm, 1, 0.013, 0.07, 'clean AC', 2); K.dots(bat.slice().reverse(), '#ffc27a', '#ffc27a', 1, 0.008, 0.11, 'battery charging', 2); } else if (mode === 'battery') { K.dots(bat, AMP.dc, AMP.dc, 1, 0.014, 0.07, 'battery DC', 2); K.dots([v3(xE, 0.92, zf), v3(xE, yI - 0.04, zf)], AMP.dc, AMP.dc, 1, 0.013, 0.07, 'DC', 2); K.dots(out, AMP.pwm, AMP.pwm, 1, 0.013, 0.07, 'clean AC', 2); } else K.dots(byp, AMP.ac, AMP.ac, 1, 0.013, 0.07, 'bypass AC', 3);
    K.L(xE, yR, zf + 0.06, 'rectifier: AC → DC'); K.L(xE, 0.92, zf + 0.06, 'DC link'); K.L(xE, yI, zf + 0.06, 'inverter: DC → clean AC'); K.L(xE, yS, zf + 0.06, 'static bypass switch'); K.L(xB, H + 0.2, 0.1, nb + ' batteries × 12 V = ' + nb * 12 + ' V DC'); K.L(xE, H + 0.28, 0, { normal: 'normal: mains feeds the load and charges the batteries', battery: 'mains failed: the batteries feed the load', bypass: 'bypass: mains feeds the load directly' }[mode]); K.port('line', xi, 0, 0, 0, -1, 0); K.port('load', xo, 0, 0, 0, -1, 0); return K.out();
  };

  /* ---------- PLC control panel ---------- */
  B.plc_panel = (p, s, q) => {
    const K = kit(1, 'PLC panel'), W = Math.max(0.6, num(s[0], 0.8)), H = Math.max(0.8, num(s[1], 1.2)), D = num(s[2], 0.3), c = cabinet(K, W, H, D, 0, { name: 'PLC panel', open: 1.75 }), z = -D / 2 + 0.045, n = Math.max(1, Math.min(16, Math.round(num(q.io, 8)))), w = W * 0.86, Y = [H - 0.22, H - 0.46, H - 0.7, H - 0.92].map((y) => y);
    [H - 0.1, H - 0.34, H - 0.58, H - 0.81, Math.max(0.12, H - 1.04)].forEach((y, i) => K.add(box(w, 0.05, 0.07, 'trunkG', 'wiring duct'), 0, y, z + 0.035)); [-1, 1].forEach((sg) => K.add(box(0.05, H - 0.1 - Math.max(0.12, H - 1.04) + 0.05, 0.07, 'trunkG', 'wiring duct'), sg * (w / 2 + 0.005), (H - 0.1 + Math.max(0.12, H - 1.04)) / 2, z + 0.035)); Y.slice(0, 4).forEach((y) => K.add(dinRail(w - 0.07), 0, y, z + 0.005));
    // row 1: supply
    let x = -w / 2 + 0.06; const put1 = (o, ww, y, zz) => { K.add(o, x + ww / 2, y, zz === undefined ? z + 0.01 : zz); x += ww + 0.004; return o; }; put1(dinDev(3, 'white', { name: 'main breaker (3 poles)' }), 3 * M175, Y[0]); for (let i = 0; i < 4; i++) put1(dinDev(1, 'white', { name: 'control MCB ' + (i + 1) }), M175, Y[0]); x += 0.02; { const g = new THREE.Group(); g.name = '24 V DC power supply'; g.add(put(box(0.06, 0.125, 0.11, 'alu', '24 V DC power supply'), 0, 0, 0.055), put(box(0.05, 0.02, 0.004, 'green', 'output terminals'), 0, -0.045, 0.111)); put1(g, 0.06, Y[0]); }
    // row 2: CPU and I/O cards, 16 channels each
    x = -w / 2 + 0.06; { const g = new THREE.Group(); g.name = 'CPU'; g.add(put(box(0.07, 0.13, 0.1, 'plasticDark', 'CPU'), 0, 0, 0.05), put(box(0.045, 0.028, 0.003, 'lcd', 'CPU display'), 0, 0.035, 0.101), put(box(0.014, 0.012, 0.006, 'ss', 'network port'), -0.012, -0.045, 0.101), put(box(0.014, 0.012, 0.006, 'ss', 'network port'), 0.012, -0.045, 0.101)); put1(g, 0.07, Y[1]); } const avail = w / 2 - 0.05 - x, wI = Math.min(0.035, avail / n - 0.004), names = ['DI', 'DI', 'DI', 'DO', 'DO', 'AI', 'AI', 'AO'], leds = [[], [], []];
    for (let i = 0; i < n; i++) { const kd = names[Math.floor((i / n) * names.length)], g = new THREE.Group(), nm = { DI: 'digital input', DO: 'digital output', AI: 'analogue input', AO: 'analogue output' }[kd] + ' card ' + (i + 1) + (kd[0] === 'D' ? ' (16 channels)' : ' (8 channels)'); g.name = nm; g.add(put(box(wI, 0.13, 0.09, 'cubicle', nm), 0, 0, 0.045), put(box(wI * 0.85, 0.06, 0.012, 'plasticDark', 'front connector'), 0, -0.028, 0.094), put(box(wI, 0.008, 0.002, { DI: 'wBlue', DO: 'genY', AI: 'green', AO: 'red' }[kd], 'card colour'), 0, 0.058, 0.0905)); const xx = x + wI / 2; if (kd[0] === 'D') for (let j = 0; j < 16; j++) leds[(i * 5 + j * 7) % 3].push(GB(0.0035, 0.0025, 0.002, xx + (j % 2 ? 0.006 : -0.006), Y[1] + 0.048 - Math.floor(j / 2) * 0.0055, z + 0.101)); put1(g, wI, Y[1]); for (let j = 0; j < 4; j++) wire(K, [v3(xx - wI * 0.3 + j * wI * 0.2, Y[1] - 0.045, z + 0.11), v3(xx - wI * 0.3 + j * wI * 0.2, Y[1] - 0.075, z + 0.1), v3(xx - wI * 0.3 + j * wI * 0.2, Y[1] - 0.095, z + 0.05)], 0.0011, 'wBlue', 'signal wire'); }
    leds.forEach((gs, i) => { if (!gs.length) return; const c0 = gs.reduce((a, g) => { g.computeBoundingBox(); return a; }, 0); const m = glow(merge(gs), '#4dff6a', 'channel lamps ' + (i + 1)); K.S.add(m); if (i) K.anims.push(mover(m, { pos: (u) => [0, 0, Math.sin(TAU * (u * (i + 1) * 2 + i * 0.3)) > 0 ? 0 : -0.006] }, 64)); });
    // row 3: relays, row 4: terminals
    x = -w / 2 + 0.06; const nr = Math.min(14, Math.floor((w - 0.12) / 0.03)); for (let i = 0; i < nr; i++) { const g = new THREE.Group(); g.name = 'interface relay ' + (i + 1); g.add(put(box(0.024, 0.07, 0.03, 'plasticDark', 'relay base'), 0, 0, 0.015), put(box(0.022, 0.032, 0.035, 'glass', 'relay cover'), 0, 0.004, 0.047), put(box(0.014, 0.022, 0.024, 'copper', 'relay coil'), 0, 0.004, 0.043)); put1(g, 0.026, Y[2]); }
    if (Y[3] > 0.2) { const nt = Math.floor((w - 0.12) / 0.0062), A = [], G1 = [], Sx = []; for (let i = 0; i < nt; i++) { const xx = -w / 2 + 0.06 + (i + 0.5) * 0.0062; (i % 8 === 7 ? G1 : A).push(GB(0.0056, 0.05, 0.045, xx, Y[3], z + 0.03)); [-1, 1].forEach((sg) => Sx.push(GC(0.0016, 0.001, 'z', xx, Y[3] + sg * 0.015, z + 0.053, 6))); } K.S.add(MG(A, 'cubicle', nt + ' field terminals'), MG(G1, 'wGY', 'earth terminals'), MG(Sx, 'dark', 'terminal screws')); for (let i = 0; i < Math.min(8, nt); i++) wire(K, [v3(-w / 2 + 0.07 + i * 0.07, Y[3] - 0.022, z + 0.035), v3(-w / 2 + 0.07 + i * 0.07, Y[3] - 0.07, z + 0.04), v3(-w / 2 + 0.07 + i * 0.07, 0.0, 0)], 0.005, 'pvcB', 'field cable ' + (i + 1)); K.L(0, Y[3], z + 0.1, 'field terminals'); }
    const d = c.userData.door; d.add(put(box(0.3, 0.2, 0.012, 'plasticDark', 'HMI touch panel'), W / 2, H * 0.2, 0.008), put(box(0.26, 0.16, 0.002, 'lcd', 'HMI screen'), W / 2, H * 0.2, 0.0155)); [['green', 'run lamp'], ['red', 'fault lamp'], ['white', 'power lamp']].forEach(([k, nm], i) => d.add(put(cyl(0.012, 0.014, 'z', k, nm, 18), W / 2 + (i - 1) * 0.06, H * 0.04, 0.012))); d.add(put(cyl(0.02, 0.022, 'z', 'red', 'emergency stop', 22), W / 2, -H * 0.05, 0.02), put(cyl(0.032, 0.003, 'z', 'yellow', 'emergency-stop plate', 24), W / 2, -H * 0.05, 0.006));
    K.dots([v3(-w / 2 + 0.2, Y[0] - 0.06, z + 0.12), v3(-w / 2 + 0.1, Y[1] + 0.07, z + 0.12)], AMP.dc, AMP.dc, 1, 0.003, 0.016, '24 V DC', 2); K.L(-w / 2 + 0.22, Y[0] + 0.08, z + 0.1, 'breakers + 24 V DC supply'); K.L(-w / 2 + 0.09, Y[1] + 0.085, z + 0.1, 'CPU'); K.L(w * 0.12, Y[1] + 0.085, z + 0.1, n + ' input / output cards'); K.L(0, Y[2] + 0.05, z + 0.1, nr + ' interface relays'); K.L(-W / 2 - W * 0.12, H * 0.72, D / 2 + W * 0.5, 'HMI on the door'); K.port('supply', 0, H, 0, 0, 1, 0); K.port('field', 0, 0, 0, 0, -1, 0); return K.out();
  };

  /* ---------- energy meter with three ring current transformers ---------- */
  B.energy_meter = (p, s, q) => {
    const K = kit(1, 'energy meter'), din = /din/i.test(q.kind || ''), val = String(q.reading === undefined ? '0482.6' : q.reading).slice(0, 7); const g = new THREE.Group(); g.name = 'power and energy meter'; if (din) { g.add(MG([GB(0.07, 0.09, 0.044, 0, 0, 0.022), GB(0.07, 0.045, 0.022, 0, 0, 0.055)], 'white', 'meter body (4 modules)'), put(box(0.048, 0.02, 0.001, 'lcd', 'display'), 0, 0.006, 0.0667), put(digits(val, 0.0095), 0, 0.006, 0.068)); for (let i = 0; i < 8; i++) g.add(put(cyl(0.003, 0.001, 'z', 'dark', 'terminal ' + (i + 1), 10), (i % 4 - 1.5) * M175, i < 4 ? 0.037 : -0.037, 0.0445)); } else { g.add(put(box(0.096, 0.096, 0.012, 'plasticDark', 'meter front 96 × 96 mm'), 0, 0, 0.006), put(box(0.09, 0.09, 0.055, 'dark', 'meter body'), 0, 0, -0.0275), put(box(0.08, 0.056, 0.001, 'lcd', 'display'), 0, 0.012, 0.0125)); ['230.4', '231.0', '229.8'].forEach((t, i) => g.add(put(digits(t, 0.0105), 0.004, 0.031 - i * 0.0185, 0.0135))); for (let i = 0; i < 4; i++) g.add(put(box(0.014, 0.007, 0.003, 'cubicle', 'key ' + (i + 1)), (i - 1.5) * 0.019, -0.032, 0.013)); } const yM = 0.22; K.add(g, 0, yM, din ? 0 : 0.03); if (din) K.add(dinRail(0.14), 0, yM, 0); const bl = glow(new THREE.SphereGeometry(0.0022, 8, 6), '#ff4a3a', 'pulse lamp (1 flash = fixed energy)'); K.add(bl, din ? 0.029 : 0.042, yM + (din ? -0.012 : -0.045), din ? 0.067 : 0.043); K.anims.push(mover(bl, { scale: (u) => ((u * 4) % 1 < 0.25 ? 1 : 0.15) }));
    if (q.ct !== false) PHK.forEach((k, i) => { const x = (i - 1) * 0.09, t = new THREE.Group(); t.name = 'ring current transformer L' + (i + 1); const r = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.012, 14, 32), mat('plasticDark')); r.rotation.x = Math.PI / 2; r.name = 'ring core with winding'; t.add(r, put(box(0.03, 0.022, 0.016, 'plasticDark', 'secondary terminals S1 S2'), 0, 0, 0.042)); K.add(t, x, 0.075, 0); K.add(cyl(0.011, 0.2, 'y', k, 'main cable L' + (i + 1), 18), x, 0.09, 0); K.add(cyl(0.0075, 0.22, 'y', 'copper', 'conductor', 14), x, 0.09, 0); [-1, 1].forEach((sg) => wire(K, [v3(x + sg * 0.006, 0.08, 0.05), v3(x + sg * 0.006, 0.11, 0.055), v3(x * 0.25 + sg * 0.004, 0.15, 0.03), v3(x * 0.25 + sg * 0.004, yM - 0.045, din ? 0.025 : -0.0)], 0.0013, sg > 0 ? 'wBlack' : 'red', 'secondary wire')); K.dots([v3(x, -0.02, 0.013), v3(x, 0.2, 0.013)], AMP.ac, AMP.ac, 1, 0.003, 0.018, 'main current', 2); K.dots([v3(x + 0.006, 0.085, 0.053), v3(x + 0.006, 0.11, 0.058), v3(x * 0.25 + 0.004, 0.15, 0.033), v3(x * 0.25 + 0.004, yM - 0.04, din ? 0.03 : 0.0)], AMP.e, AMP.e, 1, 0.0018, 0.014, 'secondary current (max. 5 A)', 1); }), K.L(0.09, 0.075, 0.05, 'ring CTs: e.g. 400 A → 5 A'); K.L(0, yM + 0.065, 0.04, din ? 'DIN-rail energy meter (kWh)' : 'panel meter, 96 × 96 mm (V, A, kW, kWh)'); return K.out();
  };

  /* ---------- outdoor substation. Post-insulator heights and impulse levels: IEC 60273 series ---------- */
  const HVT = [[12, 0.215, 75, 0.045, 0.3, 0.35], [24, 0.305, 125, 0.048, 0.45, 0.5], [36, 0.445, 170, 0.05, 0.6, 0.7], [72.5, 0.77, 325, 0.055, 1.4, 1.1], [145, 1.5, 650, 0.065, 2.8, 2.0], [245, 2.3, 1050, 0.075, 4.2, 3.0], [420, 3.15, 1425, 0.09, 6.2, 4.4]];   // kV (highest), height, BIL, core radius, phase spacing, insulator centres of a disconnector
  const hvOf = (kv) => { const k = num(kv, 145), k2 = k === 132 ? 145 : k === 110 ? 123 : k === 230 || k === 220 ? 245 : k === 380 || k === 400 ? 420 : k === 69 || k === 66 ? 72.5 : k === 13.8 || k === 11 ? 17.5 : k === 33 || k === 34.5 ? 36 : k; const r = HVT.reduce((a, c) => (Math.abs(Math.log(c[0] / k2)) < Math.abs(Math.log(a[0] / k2)) ? c : a)); return { kv: r[0], h: r[1], bil: r[2], r: r[3], ph: r[4], cc: r[5], nom: { 12: '11–13.8', 24: '22', 36: '33', 72.5: '69', 145: '132', 245: '230', 420: '380' }[r[0]] }; };
  // alternating-shed post insulator from y = 0 to h, metal fittings at both ends
  const postIns = (h, r, mk) => { const g = new THREE.Group(), units = h > 1.75 ? Math.ceil(h / 1.6) : 1, hu = h / units, K1 = mk || 'porcelain'; g.name = 'post insulator'; let ns = 0; for (let u = 0; u < units; u++) { const y0 = u * hu, fh = Math.min(0.06, hu * 0.13), a = y0 + fh, b = y0 + hu - fh, n = Math.max(2, Math.round((b - a) / 0.05)), p = (b - a) / n, P = [[0, a], [r, a]]; for (let i = 0; i < n; i++) { const y = a + i * p, o = r + (i % 2 ? 0.42 : 0.62) * Math.min(0.1, r * 1.35); P.push([r, y + p * 0.2], [o, y + p * 0.3], [o, y + p * 0.38], [r * 1.03, y + p * 0.78]); } P.push([r, b], [0, b]); ns += n; const m = new THREE.Mesh(new THREE.LatheGeometry(P.map(([x, y]) => new THREE.Vector2(x, y)), 28), matD(K1)); m.name = 'insulator body with ' + n + ' sheds'; g.add(m); [[y0, 1], [y0 + hu, -1]].forEach(([y, s]) => { g.add(put(cyl(r * 1.3, fh, 'y', 'galv', 'metal fitting', 24), 0, y + (s * fh) / 2, 0), put(cyl(r * 1.75, fh * 0.28, 'y', 'galv', 'fitting plate', 24), 0, y + s * fh * 0.14, 0)); }); if (u) g.add(boltRing('y', v3(0, y0, 0), r * 1.52, 4, 0.016, fh * 0.9, true)); } g.userData.ns = ns; return g; };
  B.post_insulator = (p, s, q) => { const E = hvOf(q.kv), h = num(s[0], E.h), K = kit(1, 'post insulator'), g = postIns(h, E.r * Math.max(0.6, Math.min(1.5, h / E.h)), /sil|comp|poly/i.test(q.material || '') ? 'silicone' : 'porcelain'); K.add(g); K.L(0, h + 0.06, 0, E.nom + ' kV system · ' + Math.round(h * 1000) + ' mm · BIL ' + E.bil + ' kV'); K.L(E.r * 1.7, h * 0.5, 0, g.userData.ns + ' sheds (long + short)'); K.port('top', 0, h, 0, 0, 1, 0); K.port('base', 0, 0, 0, 0, -1, 0); return K.out(); };

  // lattice-free tubular/channel support, top at y = h
  const hvStand = (K, x, z, h, w, d) => { [-1, 1].forEach((a) => [-1, 1].forEach((b) => { K.add(box(0.07, h, 0.07, 'galv', 'support leg'), x + a * w / 2, h / 2, z + b * d / 2); K.add(box(0.2, 0.02, 0.2, 'galv', 'base plate'), x + a * w / 2, 0.01, z + b * d / 2); })); [0.08, 0.55, 0.96].forEach((f) => { [-1, 1].forEach((b) => K.add(box(w, 0.05, 0.05, 'galv', 'support rail'), x, h * f, z + b * d / 2)); [-1, 1].forEach((a) => K.add(box(0.05, 0.05, d, 'galv', 'support rail'), x + a * w / 2, h * f, z)); }); const brace = (p1, p2) => K.S.add(tubeAlong([p1, p2], 0.016, 'galv', 'support brace', 0, 6)); [-1, 1].forEach((b) => { brace(v3(x - w / 2, h * 0.1, z + b * d / 2), v3(x + w / 2, h * 0.54, z + b * d / 2)); brace(v3(x + w / 2, h * 0.56, z + b * d / 2), v3(x - w / 2, h * 0.94, z + b * d / 2)); }); };
  /* disconnector: centre break (2 insulators turn 90°) or double break (middle insulator turns); earth switch is interlocked: it closes only when the disconnector is open */
  B.disconnector = (p, s, q) => {
    const E = hvOf(q.kv), K = kit(1, 'disconnector'), dbl = /double/i.test(q.kind || ''), np = Math.max(1, Math.min(3, Math.round(num(q.poles, 3)))), es = q.earth_switch !== false, hs = num(q.support, 2.5), cc = E.cc, span = dbl ? cc * 1.7 : cc, yb = hs + 0.14, yT = yb + 0.14 + E.h, k = Math.max(0.35, Math.min(1.3, E.h / 1.5)), mk = /sil|comp|poly/i.test(q.material || '') ? 'silicone' : 'porcelain', zs = (i) => (i - (np - 1) / 2) * E.ph, rt = 0.035 * k + 0.008;
    const opn = (u) => (u < 0.04 ? 0 : u < 0.28 ? ez((u - 0.04) / 0.24) : u < 0.72 ? 1 : u < 0.96 ? 1 - ez((u - 0.72) / 0.24) : 0), ear = (u) => (u < 0.34 ? 0 : u < 0.46 ? ez((u - 0.34) / 0.12) : u < 0.54 ? 1 : u < 0.66 ? 1 - ez((u - 0.54) / 0.12) : 0);
    const move = (node, axis, ang, f) => K.anims.push(mover(node, { clip: 'moving', axis, rot: (u) => ang * f(u) }));
    if (hs > 0.3) [-1, 1].forEach((sg) => hvStand(K, (sg * span) / 2, 0, hs, 0.45 * Math.max(0.7, k), Math.max(0.45, (np - 1) * E.ph * 0.8)));
    [-1, 1].forEach((sg) => K.add(iBeam(Math.max(0.6, (np - 1) * E.ph + 0.6), 0.12, 0.1, 'galv', 'cross beam'), (sg * span) / 2, hs + 0.0, 0).rotateY(Math.PI / 2));
    for (let i = 0; i < np; i++) {
      const z = zs(i), nm = np > 1 ? ' L' + (i + 1) : ''; [-1, 1].forEach((sg) => K.add(box(span + 0.5 * k, 0.12, 0.05, 'galv', 'base channel'), 0, yb - 0.02, z + sg * 0.09 * Math.max(0.7, k)));
      const col = (x, rot, label) => { const c = new THREE.Group(); c.name = label; K.add(c, x, yb, z); c.add(put(cyl(0.11 * Math.max(0.6, k), 0.1, 'y', 'galv', rot ? 'bearing housing' : 'insulator seat', 24), 0, 0.05, 0)); const r = new THREE.Group(); r.name = rot ? label + ' (turns)' : label; c.add(r); r.add(put(cyl(0.14 * Math.max(0.6, k), 0.03, 'y', rot ? 'steel' : 'galv', 'turntable', 24), 0, 0.12, 0), put(postIns(E.h, E.r, mk), 0, 0.14, 0)); return r; };
      const yt = 0.14 + E.h;   // in column frame
      const term = (g, sg) => { g.add(put(cyl(0.06 * k + 0.02, 0.08 * k, 'y', 'alu', 'terminal head', 20), 0, yt + 0.04 * k, 0)); };
      if (!dbl) {
        const A = col(-span / 2, true, 'left insulator' + nm), C = col(span / 2, true, 'right insulator' + nm), L = span / 2; [[A, 1, 'male'], [C, -1, 'female']].forEach(([g, d, t]) => { term(g); const ya = yt + 0.1 * k; g.add(put(box(0.16 * k, 0.08 * k, 0.12 * k, 'alu', 'arm clamp'), 0, ya, 0)); if (t === 'male') { g.add(put(cylX(rt, L - 0.09 * k, 0, 'alu', 'current arm (male contact)', 18), d * (L - 0.09 * k) / 2, ya, 0), put(box(0.22 * k, 0.07 * k, 0.02, 'copper', 'contact blade'), d * (L - 0.02 * k), ya, 0)); } else { g.add(put(cylX(rt, L - 0.14 * k, 0, 'alu', 'current arm (female contact)', 18), d * (L - 0.14 * k) / 2, ya, 0)); [-1, 1].forEach((b) => [-1, 0, 1].forEach((v) => g.add(put(box(0.2 * k, 0.018 * k, 0.014, 'copper', 'contact finger'), d * (L - 0.06 * k), ya + v * 0.024 * k, b * 0.024)))); } });
        move(A, v3(0, 1, 0), Math.PI / 2, opn); move(C, v3(0, 1, 0), -Math.PI / 2, opn);   // the crossed rod turns them opposite ways: both arms swing to the back
        [-1, 1].forEach((sg) => K.add(box(0.26 * k, 0.02, 0.1 * k, 'alu', 'line terminal pad'), sg * (span / 2 + 0.16 * k), yb + yt + 0.095 * k, z).name = 'line terminal pad'); K.S.add(tubeAlong([v3(-span / 2 + 0.06, yb + 0.1, z + 0.16 * k), v3(span / 2 - 0.06, yb + 0.1, z - 0.16 * k)], 0.012, 'steel', 'cross rod: both insulators turn together', 0, 8));
      } else {
        const A = col(-span / 2, false, 'left insulator' + nm), M = col(0, true, 'middle insulator' + nm), C = col(span / 2, false, 'right insulator' + nm), ya = yt + 0.1 * k; M.add(put(box(0.18 * k, 0.1 * k, 0.14 * k, 'alu', 'arm clamp'), 0, ya, 0), put(cylX(rt, span - 0.16 * k, 0, 'alu', 'moving arm', 18), 0, ya, 0)); [-1, 1].forEach((sg) => M.add(put(box(0.16 * k, 0.06 * k, 0.018, 'copper', 'contact blade'), sg * (span / 2 - 0.04 * k), ya, 0))); [[A, -1], [C, 1]].forEach(([g, sg]) => { term(g); g.add(put(box(0.12 * k, 0.1 * k, 0.03, 'alu', 'contact carrier'), sg * 0.06 * k, ya, 0), put(box(0.24 * k, 0.02, 0.1 * k, 'alu', 'line terminal pad'), sg * 0.2 * k, yt + 0.07 * k, 0)); [-1, 1].forEach((b) => [-1, 0, 1].forEach((v) => g.add(put(box(0.15 * k, 0.016 * k, 0.012, 'copper', 'contact finger'), -sg * 0.03 * k, ya + v * 0.022 * k, b * 0.022)))); }); move(M, v3(0, 1, 0), Math.PI / 2, opn);
      }
      if (es) { const L = E.h + 0.22 * k + 0.1, xe = span / 2 + 0.0, pv = new THREE.Group(), zz = z + E.r * 2 + 0.12 * k; pv.name = 'earth blade' + nm + ' (swings up)'; K.add(pv, xe - 0.0, yb + 0.06, zz); pv.add(put(cylX(0.016 * k + 0.008, L, -L / 2, 'alu', 'earth blade', 14), -L / 2, 0, 0), put(box(0.1 * k, 0.05 * k, 0.016, 'copper', 'earth contact'), -L, 0, 0)); pv.children[0].position.x = -L / 2; move(pv, v3(0, 0, 1), -Math.PI / 2, ear); K.add(box(0.05, 0.09 * k, 0.12 * k + E.r * 2, 'copper', 'earthing contact on the live side'), xe, yb + yt + 0.1 * k, z + (E.r * 2 + 0.12 * k) / 2); }
      K.port('line' + (np > 1 ? i + 1 : ''), -span / 2 - 0.28 * k, yb + yt + 0.1 * k, z, -1, 0, 0); K.port('load' + (np > 1 ? i + 1 : ''), span / 2 + 0.28 * k, yb + yt + 0.1 * k, z, 1, 0, 0);
      { const y = yb + yt + 0.1 * k + rt + 0.012, d = K.dots([v3(-span / 2, y, z), v3(0, y, z), v3(span / 2, y, z)], AMP.ac, AMP.ac, 1, 0.014 + 0.012 * k, span / 14, 'load current' + nm, 2); K.anims.push(mover(d, { clip: 'moving', scale: (u) => (opn(u) > 0.02 ? 0 : 1) }, 192)); }
    }
    if (np > 1) K.S.add(tubeAlong([v3(-span / 2 + 0.13, yb + 0.06, zs(0)), v3(-span / 2 + 0.13, yb + 0.06, zs(np - 1))], 0.016, 'steel', 'gang rod: the poles move together', 0, 8)); if (es) K.add(cyl(0.022, Math.max(0.3, (np - 1) * E.ph + 0.5), 'z', 'steel', 'earth-switch shaft', 12), span / 2, yb + 0.06, E.r * 2 + 0.12 * k);
    if (hs > 1) { const zf = zs(np - 1) * 0.8 + 0.2; [[-span / 2, 'disconnector drive box', opn], [span / 2, 'earth-switch drive box', ear]].forEach(([x, n, f], i) => { if (i && !es) return; K.add(box(0.34, 0.46, 0.26, 'ral7035', n), x, 1.2, zf + 0.22); K.add(cyl(0.045, 0.02, 'z', i ? 'red' : 'dark', 'position indicator', 20), x, 1.28, zf + 0.36); const pp = new THREE.Group(); pp.name = 'drive pipe (turns)'; pp.add(cyl(0.024, hs - 1.42, 'y', 'galv', 'drive pipe', 14), put(box(0.12, 0.03, 0.02, 'galv', 'lever'), 0.05, (hs - 1.42) / 2 - 0.03, 0)); K.add(pp, x, (hs + 1.42) / 2, zf + 0.22); move(pp, v3(0, 1, 0), Math.PI / 2, f); K.L(x, 1.5, zf + 0.35, n); }); }
    K.L(0, yT + 0.35 * k, zs(0), (dbl ? 'double-break' : 'centre-break') + ' disconnector, ' + E.nom + ' kV, ' + np + (np > 1 ? ' poles' : ' pole')); K.L(0, yT + 0.1 * k, zs(np - 1), 'contacts: open only without load'); if (es) K.L(span / 2 - E.h * 0.6, yb + 0.02, zs(np - 1) + 0.3, 'earth blade: closes only when the disconnector is open'); return K.out();
  };

  /* ---------- busbars: tubular outdoor | flat copper (low voltage) | sandwich busbar trunking ---------- */
  B.busbar = (p, s, q) => {
    const kd = /trunk|duct|sandwich/i.test(q.kind || '') ? 'trunking' : /lv|flat|low/i.test(q.kind || '') ? 'flat' : 'tubular', K = kit(1, 'busbar');
    if (kd === 'tubular') { const E = hvOf(q.kv), L = num(s[0], 8), hs = num(q.support, 2.5), k = Math.max(0.35, Math.min(1.3, E.h / 1.5)), D = num(q.diameter, E.kv >= 245 ? 0.2 : E.kv >= 145 ? 0.12 : E.kv >= 72.5 ? 0.1 : 0.06), nS = Math.max(2, Math.round(L / 6) + 1), mk = /sil|comp|poly/i.test(q.material || '') ? 'silicone' : 'porcelain'; for (let j = 0; j < nS; j++) { const x = -L / 2 + 0.5 + ((L - 1) * j) / (nS - 1); if (hs > 0.3) hvStand(K, x, 0, hs, 0.4, 1.6 * E.ph); K.add(iBeam(2 * E.ph + 0.5, 0.14, 0.12, 'galv', 'cross beam'), x, hs + 0.07, 0).rotateY(Math.PI / 2); for (let i = 0; i < 3; i++) { K.add(postIns(E.h, E.r, mk), x, hs + 0.14, (i - 1) * E.ph); K.add(box(0.16 * k + 0.04, 0.05, D * 1.4, 'alu', j ? 'sliding tube clamp (lets the tube expand)' : 'fixed tube clamp'), x, hs + 0.14 + E.h + 0.02, (i - 1) * E.ph); } } const y = hs + 0.14 + E.h + 0.04 + D / 2; for (let i = 0; i < 3; i++) { const z = (i - 1) * E.ph; K.add(cylX(D / 2, L, 0, 'alu', 'aluminium tube L' + (i + 1), 28), 0, y, z); [-1, 1].forEach((sg) => { const e = new THREE.Mesh(new THREE.SphereGeometry(D * 0.62, 18, 12), mat('alu')); e.name = 'corona ball'; K.add(e, (sg * L) / 2, y, z); }); K.dots([v3(-L / 2, y + D / 2 + 0.02, z), v3(L / 2, y + D / 2 + 0.02, z)], AMP.ac, AMP.ac, 1, 0.03 * Math.max(0.5, k), 0.3 * Math.max(0.5, k), 'current L' + (i + 1), 2); K.L(-L / 2, y + 0.25, z, 'L' + (i + 1)); K.port('end' + (i + 1), L / 2, y, z, 1, 0, 0); K.port('start' + (i + 1), -L / 2, y, z, -1, 0, 0); } K.L(0, y + 0.45, 0, E.nom + ' kV tubular busbar, Ø' + Math.round(D * 1000) + ' mm, phases ' + E.ph + ' m apart'); return K.out(); }
    if (kd === 'flat') { const L = num(s[0], 1.2), w = num(s[1], 0.1), t = num(s[2], 0.01), nb = Math.max(1, Math.min(4, Math.round(num(q.bars, 2)))), pp = nb * t * 2 - t + 0.06, ph = [['L1', 'wBrown'], ['L2', 'wBlack'], ['L3', 'wGrey'], ['N', 'wBlue'], ['PE', 'wGY']], y = 0.12 + w / 2; ph.forEach(([n, c], i) => { const pe = n === 'PE', m = pe ? 1 : nb, hh = pe ? w / 2 : w; for (let b = 0; b < m; b++) { const z = (2 - i) * pp + (b - (m - 1) / 2) * 2 * t; K.add(box(L * 0.56, hh, t, 'copper', 'copper bar ' + n), -L * 0.22, y, z); K.add(box(L * 0.56, hh, t, 'copper', 'copper bar ' + n + ' (second length)'), L * 0.22, y, z + t); } K.add(box(0.05, hh * 1.01, m * 2 * t + 0.002, c, 'phase colour ' + n), -L * 0.4, y, (2 - i) * pp); const gs = []; [-1, 1].forEach((a) => [-1, 1].forEach((b) => gs.push(v3(a * w * 0.25, y + b * hh * 0.25, (2 - i) * pp + m * t + t * 0.5)))); K.S.add(boltHeads(gs, v3(0, 0, 1), 0.012, 'steel')); K.S.add(boltHeads(gs.map((g) => v3(g.x, g.y, (2 - i) * pp - (m - 0.5) * t - t * 0.0)), v3(0, 0, -1), 0.012, 'steel')); K.L(-L * 0.46, y + w * 0.75, (2 - i) * pp, n); K.dots([v3(-L / 2, y + hh / 2 + 0.006, (2 - i) * pp), v3(L / 2, y + hh / 2 + 0.006, (2 - i) * pp)], AMP.ac, AMP.ac, 1, pe || n === 'N' ? 0.0001 : 0.006, 0.05, 'current ' + n, 2); }); [-0.34, 0.34].forEach((f) => { [-1, 1].forEach((sg) => K.add(box(0.03, 0.05, pp * 5 + 0.02, 'epoxy', 'busbar support (insulating comb)'), f * L, y + sg * (w / 2 + 0.02), 0)); K.add(box(0.03, 0.09, pp * 5 + 0.02, 'galv', 'support rail'), f * L, 0.045 - 0.0, 0); }); K.L(0, y + w * 1.3, 0, 'bolted joint: 4 bolts for each bar'); K.L(L * 0.3, y + w, pp * 2, nb + ' bars of ' + Math.round(w * 1000) + ' × ' + Math.round(t * 1000) + ' mm for each phase'); K.port('end', L / 2, y, 0, 1, 0, 0); K.port('start', -L / 2, y, 0, -1, 0, 0); return K.out(); }
    const L = num(s[0], 2.4), h = num(s[1], 0.16), W = 0.13, y = 0.2, names = ['L1', 'L2', 'L3', 'N'], ck = ['wBrown', 'wBlack', 'wGrey', 'wBlue'], xj = 0; [-1, 1].forEach((sg) => { const len = L / 2 - 0.14, xc = sg * (L / 4 + 0.07), cutE = sg < 0; names.forEach((n, i) => { const z = (i - 1.5) * 0.011; const st = cutE ? i * 0.07 : 0, sf = cutE ? st + 0.035 : 0; K.add(box(L / 2 - st, h * 0.82, 0.0065, 'copper', 'conductor ' + n), sg * L / 4 + st / 2, y, z); K.add(box(len - sf, h * 0.84, 0.002, ck[i], 'insulation film ' + n), xc + sf / 2, y, z + 0.0048); }); const Lh = cutE ? len * 0.62 : len, xh = cutE ? xc + len * 0.19 : xc; [-1, 1].forEach((a) => { K.add(box(a > 0 ? Lh : len, h, 0.004, 'alu', 'aluminium housing side'), a > 0 ? xh : xc, y, a * 0.028); K.add(box(len, 0.004, W, 'alu', 'housing flange (cooling)'), xc, y + (a * h) / 2, 0); }); }); K.add(box(0.2, h * 1.05, 0.004, 'galv', 'joint cover (behind)'), xj, y, -0.036); names.concat('x').forEach((n, i) => K.add(box(0.15, h * 0.9, 0.0025, 'epoxy', 'joint insulator plate'), xj, y, (i - 2) * 0.011)); K.add(cyl(0.011, 0.1, 'z', 'steel', 'single joint bolt', 16), xj, y, 0); K.add(cyl(0.03, 0.006, 'z', 'spring', 'spring washer', 24), xj, y, 0.036); K.S.add(boltHeads([v3(xj, y, 0.039)], v3(0, 0, 1), 0.024, 'steel')); { const g = new THREE.Group(); g.name = 'plug-in tap-off box'; g.add(box(0.28, 0.22, 0.16, 'ral7035', 'tap-off box with MCCB'), put(box(0.05, 0.03, 0.03, 'red', 'rotary handle'), 0, 0, 0.09)); K.add(g, L * 0.3, y - h / 2 - 0.13, 0.02); K.L(L * 0.3, y - 0.2, 0.12, 'plug-in tap-off box'); } names.forEach((n, i) => K.dots([v3(-L / 2, y + h * 0.35 - i * 0.03, 0.026), v3(-L / 2 + (L / 2 - 0.14) * 0.36, y + h * 0.35 - i * 0.03, 0.026)], AMP.ac, AMP.ac, 1, 0.005, 0.04, 'current ' + n, 2)); K.L(0, y + h * 0.75, 0, 'joint pack with one torque bolt'); K.L(-L * 0.42, y + h * 0.75, 0, 'four conductors pressed together (L1 L2 L3 N)'); K.L(L * 0.25, y + h * 0.7, 0, 'aluminium housing = earth conductor'); K.port('end', L / 2, y, 0, 1, 0, 0); K.port('start', -L / 2, y, 0, -1, 0, 0); return K.out();
  };

  /* ---------- earthing grid in a block of soil, front half dug away ---------- */
  B.earthing_grid = (p, s, q) => {
    const W = num(s[0], 9), D = num(s[1], 6), dp = num(q.depth, 0.6), sp = Math.max(1, num(q.spacing, 3)), nx = Math.max(1, Math.round(W / sp)), nz = Math.max(1, Math.round(D / sp)), Lr = num(q.rod_length, 3), K = kit(1, 'earthing grid'), y = 0, yg = y - dp, mg = 0.7, X = (i) => -W / 2 + (W * i) / nx, Zz = (j) => -D / 2 + (D * j) / nz; const soilH = Lr + dp + 0.3, K0 = new THREE.Group(); K.S.position.y = soilH; const Lp = (x, yy, z, t) => lab(K.sub, v3(x, yy + soilH, z), t, null);
    K.add(box(W + 2 * mg, dp * 0.94, D * 0.28 + mg, 'soil', 'soil'), 0, -dp * 0.53, -D / 2 - mg + (D * 0.28 + mg) / 2); K.add(box(W + 2 * mg, dp * 0.06 + 0.06, D * 0.28 + mg, 'gravel', 'gravel: keeps step voltage low'), 0, -0.02, -D / 2 - mg + (D * 0.28 + mg) / 2); K.add(box(W + 2 * mg, soilH - dp - 0.1, 0.12, 'soil', 'soil (section behind)'), 0, -dp - (soilH - dp - 0.1) / 2, -D / 2 - mg + 0.06); K.add(box(W + 2 * mg, 0.06, D + 2 * mg, 'soil', 'trench floor'), 0, -soilH + 0.03, 0);
    const rc = 0.02, gs = [], js = []; for (let j = 0; j <= nz; j++) gs.push(GC(rc, W, 'x', 0, yg, Zz(j), 10)); for (let i = 0; i <= nx; i++) gs.push(GC(rc, D, 'z', X(i), yg, 0, 10)); K.S.add(MG(gs, 'copper', 'bare copper conductor, 120 mm² (drawn thicker)')); for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) js.push(GB(0.11, 0.09, 0.11, X(i), yg, Zz(j))); K.S.add(MG(js, 'bronze', js.length + ' exothermic weld joints')); const rods = []; for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) if (i === 0 || i === nx || j === 0 || j === nz) { const g = GC(0.022, Lr, 'y', X(i), yg - Lr / 2, Zz(j), 10), c = GC(0.022, 0.12, 'y', X(i), yg - Lr - 0.06, Zz(j), 10, 0.022); rods.push(g, GC(0.002, 0.1, 'y', X(i), yg - Lr - 0.05, Zz(j), 10, 0.022).rotateX(0)); c.dispose(); } K.S.add(MG(rods, 'bronze', 'earth rods (copper-bonded steel)')); const nr = rods.length / 2, nj = js.length;
    // equipment being earthed, riser and inspection pit
    { const x = X(Math.floor(nx / 2)), z = -D / 2; K.add(box(1.1, 0.12, 0.9, 'concrete', 'equipment base'), x, 0.06, z - 0.0); K.add(box(0.9, 1.3, 0.7, 'ral7035', 'equipment frame (earthed)'), x, 0.77, z); K.S.add(tubeAlong([v3(x + 0.36, 0.35, z + 0.36), v3(x + 0.36, 0.1, z + 0.5), v3(x + 0.36, yg, z + 0.5), v3(x + 0.36, yg, z)], 0.02, 'wGY', 'earth riser', 0.12)); const P0 = v3(x + 0.36, 0.5, z + 0.4); for (const tx of [X(0), X(nx)]) for (const tz of [Zz(0), Zz(nz)]) K.dots([P0, v3(x + 0.36, yg + 0.05, z + 0.5), v3(x, yg + 0.05, z), v3(tx, yg + 0.05, z), v3(tx, yg + 0.05, tz), v3(tx, yg - Lr, tz)], '#ffef5a', '#ff5a2a', 4, 0.055, 0.4, 'fault current', 4); Lp(x, 1.6, z, 'fault on the equipment frame'); Lp(x + 0.4, 0.15, z + 0.6, 'earth riser'); }
    { const x = X(nx), z = Zz(nz); K.add(revCut(tube(0.17, 0.22, -0.42, 0.0), 'concrete', 'inspection pit', 'half', 24), x, -0.0, z); K.add(cyl(0.2, 0.03, 'y', 'dark', 'pit cover (moved aside)', 24), x + 0.45, -0.43 + 0.0, z + 0.1); K.S.add(tubeAlong([v3(x, yg, z), v3(x, -0.1, z)], 0.022, 'bronze', 'rod head for testing', 0)); Lp(x, 0.2, z, 'inspection pit: measure the earth resistance here'); }
    Lp(-W / 4, yg + 0.15, Zz(nz), 'mesh ' + (W / nx).toFixed(1).replace('.0', '') + ' × ' + (D / nz).toFixed(1).replace('.0', '') + ' m, ' + dp + ' m deep, ' + nj + ' welded joints'); Lp(X(0), yg - Lr * 0.6, Zz(nz), nr + ' earth rods, ' + Lr + ' m long'); K.mports.riser = { pos: v3(X(Math.floor(nx / 2)) + 0.36, soilH, -D / 2 + 0.5), dir: v3(0, 1, 0) }; return K.out();
  };

  /* ---------- power and control cables, stripped back step by step so every layer shows ---------- */
  const strands = (n) => { const R = [[0, 0]]; let l = 1; while (R.length < n) { const m = 6 * l; for (let i = 0; i < m; i++) R.push([l, (i / m) * TAU]); l++; } return R; };   // 1 + 6 + 12 + 18 + 24 …
  // stranded round conductor, outer radius r, along x from a to b, centre (y, z)
  const conductor = (r, n, a, b, y, z, k, nm) => { const S = strands(n), L = S[S.length - 1][0], rs = r / (2 * L + 1), gs = S.map(([l, t]) => GC(rs * 1.02, b - a, 'x', (a + b) / 2, y + l * 2 * rs * Math.cos(t), z + l * 2 * rs * Math.sin(t), 8)); return MG(gs, k || 'copper', (nm || 'conductor') + ', ' + S.length + ' wires'); };
  const jk = (K, r, a, b, y, z, k, nm) => { const c = cylX(r, b - a, (a + b) / 2, k, nm, r > 0.02 ? 32 : 22); c.position.y = y; c.position.z = z; K.S.add(c); return c; };
  const wiresOn = (r, rw, a, b, y, z, k, nm) => { const n = Math.floor((TAU * r) / (2.15 * rw)), gs = []; for (let i = 0; i < n; i++) { const t = (i / n) * TAU, g = GC(rw, b - a, 'x', (a + b) / 2, y + r * Math.cos(t), z + r * Math.sin(t), 7); gs.push(g); } const m = MG(gs, k, nm + ', ' + n + ' wires'); m.userData.n = n; return m; };
  B.power_cable = (p, s, q) => {
    const kd = /^mv.*3|mv_3c/i.test(q.kind || '') ? 'mv_3c' : /mv/i.test(q.kind || '') ? 'mv_1c' : /hv/i.test(q.kind || '') ? 'hv_1c' : /contr|sign/i.test(q.kind || '') ? 'control' : 'lv', od0 = { lv: 0.05, mv_1c: 0.045, mv_3c: 0.095, hv_1c: 0.105, control: 0.022 }[kd], OD = num(s[0], od0), L = num(s[1], OD * 8), K = kit(1, 'cable'), R = OD / 2, y = R, x1 = L / 2; let xs = -L / 2; const step = (f) => { const a = xs; xs += f * L; return a; }, lb = (r, a, b, t) => K.L((a + b) / 2, y + r + R * 0.35, 0, t);
    const list = [];   // [radius, x start, material, name]
    if (kd === 'mv_1c' || kd === 'hv_1c') { const hv = kd === 'hv_1c', nw = hv ? 61 : 37, A = hv ? [[0.42, 'conductor: copper, ' + nw + ' wires'], [0.45, 'inner semiconducting layer'], [0.74, 'XLPE insulation'], [0.765, 'outer semiconducting layer'], [0.79, 'water-blocking tape'], [0.86, 'lead sheath'], [1, 'PE outer sheath']] : [[0.4, 'conductor: copper, ' + nw + ' wires'], [0.44, 'inner semiconducting layer'], [0.74, 'XLPE insulation'], [0.78, 'outer semiconducting layer'], [0.82, 'copper-tape screen (earthed)'], [1, 'PVC outer sheath']], mk = hv ? ['copper', 'semicon', 'xlpe', 'semicon', 'white', 'leadM', 'pvcB'] : ['copper', 'semicon', 'xlpe', 'semicon', 'copper', 'red'], w = hv ? [0.13, 0.08, 0.18, 0.09, 0.08, 0.12] : [0.14, 0.09, 0.2, 0.1, 0.13]; A.forEach(([r, nm], i) => { const a = step(w[i] || 0); if (!i) K.S.add(conductor(R * r, nw, a, x1, y, 0, 'copper', 'copper conductor')); else jk(K, R * r, a, x1, y, 0, mk[i], nm); K.L(a + (w[i] || x1 * 2 / L - 0.0) * L * 0.45 * (i === A.length - 1 ? 0.5 : 1), y + (i % 2 ? -1 : 1) * R * (i % 2 ? 1.5 : 1.35), 0, nm); if (!hv && i === 4) { const t = []; for (let j = 0; j * R * 0.5 < (w[4] || 0.1) * L * 0.9; j++) t.push(new THREE.TorusGeometry(R * r, R * 0.008, 4, 28).rotateY(Math.PI / 2 - 0.2).translate(a + (j + 0.3) * R * 0.5, y, 0)); K.S.add(MG(t, 'bronze', 'tape overlap')); } }); K.dots([v3(-L / 2 - R, y, R * 0.0), v3(-L / 2 + w[0] * L, y + R * 0.43, 0)].map((v, i) => v3(v.x, y + R * 0.43, 0)), AMP.ac, AMP.ac, 1, R * 0.07, R * 0.4, 'current', 2); K.port('end', x1, y, 0, 1, 0, 0); K.port('core', -L / 2, y, 0, -1, 0, 0); return K.out(); }
    const nc = kd === 'mv_3c' ? 3 : kd === 'control' ? Math.max(2, Math.min(37, Math.round(num(q.cores, 12)))) : Math.max(1, Math.min(5, Math.round(num(q.cores, 4)))), arm = q.armour !== false && kd !== 'control', rIn = R * (arm ? 0.72 : 0.84), C = []; if (nc <= 5) { const rc = nc === 1 ? rIn * 0.96 : (rIn * 0.97) / (1 + 1 / Math.sin(Math.PI / nc)); for (let i = 0; i < nc; i++) { const t = (i / nc) * TAU + Math.PI / 4; C.push([nc === 1 ? 0 : rc / Math.sin(Math.PI / nc) * Math.cos(t), nc === 1 ? 0 : rc / Math.sin(Math.PI / nc) * Math.sin(t), rc]); } } else { // layers of cores: centre group then rings
      const ly = nc <= 7 ? [1, nc - 1] : nc <= 12 ? [3, nc - 3] : nc <= 19 ? [1, 6, nc - 7] : nc <= 27 ? [3, 9, nc - 12] : [1, 6, 12, nc - 19], d = (2 * rIn * 0.97) / (2 * (ly[0] === 1 ? 0.5 : 1.08) + 2 * (ly.length - 1) + 0.0); ly.forEach((m, j) => { const rr = (ly[0] === 1 ? 0 : 0.577) * d + j * d * 0.98; for (let i = 0; i < m; i++) { const t = (i / m) * TAU; C.push([m === 1 ? 0 : rr * Math.cos(t), m === 1 ? 0 : rr * Math.sin(t), d * 0.49]); } }); }
    const a0 = step(kd === 'mv_3c' ? 0.12 : 0.16), a1 = step(kd === 'mv_3c' ? 0.07 : 0.2), a2 = kd === 'mv_3c' ? step(0.16) : xs, a3 = kd === 'mv_3c' ? step(0.09) : xs, ab = step(0.15), as = arm ? step(0.16) : xs, ao = xs, ck = kd === 'control' ? null : nc === 1 ? ['wBrown'] : nc === 3 && kd !== 'mv_3c' ? ['wBrown', 'wBlue', 'wGY'] : ['wBrown', 'wBlack', 'wGrey', 'wBlue', 'wGY'], nw = kd === 'mv_3c' ? 37 : kd === 'control' ? 7 : 19;
    C.forEach(([dy, dz, rc], i) => { const n = 'core ' + (i + 1), rk = rc * (kd === 'control' ? 0.52 : kd === 'mv_3c' ? 0.45 : 0.76); K.S.add(conductor(rk, nw, a0, kd === 'control' ? a1 + L * 0.04 : x1, y + dy, dz, 'copper', n + ' copper conductor')); if (kd === 'mv_3c') { jk(K, rc * 0.5, a1 - 0.0, x1, y + dy, dz, 'semicon', n + ' inner semiconducting layer'); jk(K, rc * 0.86, a1 + L * 0.03, x1, y + dy, dz, 'xlpe', n + ' XLPE insulation'); jk(K, rc * 0.92, a2 + L * 0.03, x1, y + dy, dz, 'semicon', n + ' outer semiconducting layer'); jk(K, rc * 0.98, a3, x1, y + dy, dz, 'copper', n + ' copper-tape screen'); } else { jk(K, rc * 0.985, a1, x1, y + dy, dz, kd === 'control' ? 'cubicle' : ck[i], n + ' insulation'); if (kd === 'control') { const t = digits(i + 1, rc * 0.8, 'dark'); t.position.set(a1 + L * 0.06, y + dy, dz + rc * 1.0); if (dz > 0) K.S.add(t); } } K.dots([v3(a0 - R * 0.8, y + dy + rk, dz), v3(a1, y + dy + rk, dz)], AMP.ac, AMP.ac, 1, Math.max(rk * 0.16, R * 0.03), R * 0.35, 'current', 2); });
    jk(K, rIn, ab, x1, y, 0, 'pvcB', kd === 'control' ? 'tape + inner covering' : 'filler + inner sheath (bedding)'); let nWire = 0; if (arm) { const rw = R * 0.055, m = wiresOn(rIn + rw, rw, as, x1, y, 0, 'swaM', 'steel-wire armour'); nWire = m.userData.n; K.S.add(m); } jk(K, R, ao, x1, y, 0, kd === 'mv_3c' ? 'red' : 'pvcB', 'outer sheath');
    K.L((a0 + a1) / 2, y + R * 1.5, 0, nw + '-wire copper conductors'); K.L((a1 + ab) / 2, y - R * 1.5, 0, kd === 'mv_3c' ? 'XLPE insulation with semiconducting layers and copper screen' : nc + (nc > 1 ? ' insulated cores' : ' insulated core')); K.L((ab + as) / 2, y + R * 1.4, 0, 'inner sheath'); if (arm) K.L((as + ao) / 2, y - R * 1.4, 0, 'steel-wire armour: ' + nWire + ' wires'); K.L((ao + x1) / 2, y + R * 1.5, 0, 'outer sheath'); K.port('end', x1, y, 0, 1, 0, 0); K.port('core', -L / 2, y, 0, -1, 0, 0); return K.out();
  };

  /* ---------- cable gland for steel-wire-armoured cable, cut open ---------- */
  B.cable_gland = (p, s, q) => {
    const T = [[16, 0.012], [20, 0.019], [25, 0.025], [32, 0.033], [40, 0.041], [50, 0.052], [63, 0.065], [75, 0.077]], M = num(q.thread, num(s[0], 0.025) * 1000), E = T.reduce((a, c) => (Math.abs(c[0] - M) < Math.abs(a[0] - M) ? c : a)), m = E[0] / 1000, od = E[1], r = m / 2, K = kit(1, 'cable gland'), cut = q.cutaway === false ? 'none' : 'quarter', Ro = od / 2, ra = Ro * 0.82, rb = Ro * 0.7, hx = Math.max(m, od * 1.16) * 1.22, y = hx * 0.7, u = m, A = (prof, k, n) => K.add(revXT(prof, k, n, cut), 0, y, 0);
    // x: enclosure wall at 0, cable comes from +x
    K.add(holePanel(hx * 2.6, hx * 2.6 > 2 * y ? 2 * y : hx * 2.6, r * 1.02, 0.003, 'ral7035', 'enclosure wall'), 0.0015, y, 0); const hexNut = (x0, len, af, ri, k, n) => { const g = new THREE.Group(); g.name = n; const R6 = af / Math.sqrt(3), P = []; const sh = new THREE.Shape(), op = cut !== 'none'; const N = 72, a0 = op ? Math.PI / 2 : 0, a1 = op ? TAU : TAU, rad = (a) => { const b = ((a % (Math.PI / 3)) + Math.PI / 3) % (Math.PI / 3) - Math.PI / 6; return (af / 2) / Math.cos(b); }; for (let i = 0; i <= N; i++) { const a = a0 + ((a1 - a0) * i) / N, R0 = rad(a); i ? sh.lineTo(R0 * Math.cos(a), R0 * Math.sin(a)) : sh.moveTo(R0 * Math.cos(a), R0 * Math.sin(a)); } for (let i = N; i >= 0; i--) { const a = a0 + ((a1 - a0) * i) / N; sh.lineTo(ri * Math.cos(a), ri * Math.sin(a)); } const ge = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false }); ge.rotateY(Math.PI / 2); ge.scale(1, 1, -1); ge.translate(x0, 0, 0); const me = new THREE.Mesh(ge, matD(k)); me.name = n; g.add(me); K.add(g, 0, y, 0); return g; };
    const th = (x0, x1, rr) => { const gs = [], pt = 0.0015, n = Math.round((x1 - x0) / pt); for (let i = 0; i < n; i++) { const g = new THREE.TorusGeometry(rr, pt * 0.28, 5, 30, cut === 'none' ? TAU : 1.5 * Math.PI); g.rotateZ(cut === 'none' ? 0 : Math.PI / 2); g.rotateY(Math.PI / 2); g.scale(1, 1, -1); g.translate(x0 + (i + 0.5) * pt, y, 0); gs.push(g); } K.S.add(MG(gs, 'brassM', 'thread M' + E[0] + ' × 1.5')); };
    const Lt = 0.015, nI = r * 0.82; A(tube(nI, r * 0.97, -Lt, 0.003), 'brassM', 'entry thread'); th(-Lt, -0.0005, r * 0.975); hexNut(-0.0075, 0.005, hx * 0.98, r * 1.0, 'brassM', 'locknut'); A(tube(r * 1.02, r * 1.5, 0.003, 0.0045), 'nylon', 'sealing washer (IP66)'); const xa = 0.0045, w1 = 0.5 * u; hexNut(xa, w1 * 0.6, hx, nI, 'brassM', 'entry body'); A([[nI, xa + w1 * 0.6], [Ro * 1.06, xa + w1 * 0.6], [Ro * 1.06, xa + w1 * 1.1], [ra * 0.86, xa + w1 * 1.1], [nI, xa + w1 * 0.9]], 'brassM', 'entry body (inner)'); A([[rb * 1.01, xa + w1 * 1.12], [ra * 0.9, xa + w1 * 1.12], [ra * 1.02, xa + w1 * 1.5], [ra * 0.93, xa + w1 * 1.75], [rb * 1.01, xa + w1 * 1.75]], 'ss', 'armour cone'); A([[Ro * 1.14, xa + w1 * 1.2], [Ro * 1.18, xa + w1 * 1.2], [Ro * 1.18, xa + w1 * 1.8], [ra * 1.14, xa + w1 * 1.8], [ra * 1.12, xa + w1 * 1.45]], 'bronze', 'clamping ring'); hexNut(xa + w1 * 0.95, w1 * 1.05, hx, Ro * 1.19, 'brassM', 'clamping nut'); const xb = xa + w1 * 2.0; A([[Ro * 1.02, xb], [Ro * 1.28, xb], [Ro * 1.28, xb + w1 * 0.25], [Ro * 1.02, xb + w1 * 0.25]], 'brassM', 'gland body'); A([[Ro * 1.0, xb + w1 * 0.27], [Ro * 1.24, xb + w1 * 0.27], [Ro * 1.24, xb + w1 * 0.6], [Ro * 1.08, xb + w1 * 0.72], [Ro * 1.0, xb + w1 * 0.72]], 'gasket', 'outer seal (rubber)'); hexNut(xb + w1 * 0.25, w1 * 0.8, hx * 0.98, Ro * 1.25, 'brassM', 'outer seal nut'); A([[Ro * 1.03, xb + w1 * 0.74], [Ro * 1.24, xb + w1 * 0.74], [Ro * 1.24, xb + w1 * 1.05], [Ro * 1.03, xb + w1 * 1.05]], 'brassM', 'nut lip');
    // the cable inside: cores, inner sheath, armour flared over the cone, outer sheath
    const xe = xb + 2.6 * u; jk(K, rb, -0.6 * u, xe, y, 0, 'pvcB', 'inner sheath'); { const rw = ra * 0.065, n = Math.floor((TAU * (ra - rw)) / (2.15 * rw)), gs = []; for (let i = 0; i < n; i++) { const t = (i / n) * TAU, at = (x, rr) => v3(x, y + rr * Math.cos(t), rr * Math.sin(t)); gs.push(sweep([at(xa + w1 * 1.16, ra * 0.97), at(xa + w1 * 1.5, ra * 1.09), at(xa + w1 * 1.85, ra * 1.0), at(xb, ra - rw), at(xb + w1 * 0.3, ra - rw)], rw, 6)); } K.S.add(MG(gs, 'swaM', 'armour wires, ' + n)); K.L(xa + w1 * 1.4, y + hx * 0.2, hx * 0.4, 'armour wires (' + n + ') clamped on the cone = earth contact'); } jk(K, Ro, xb + w1 * 0.05, xe, y, 0, 'pvcB', 'outer sheath'); const c4 = rb * 0.95 / (1 + Math.SQRT2); ['wBrown', 'wBlack', 'wGrey', 'wBlue'].forEach((k, i) => { const t = (i / 4) * TAU + Math.PI / 4, yy = y + c4 * Math.SQRT2 * Math.cos(t), zz = c4 * Math.SQRT2 * Math.sin(t); jk(K, c4 * 0.98, -2.2 * u, -0.5 * u, yy, zz, k, 'core ' + (i + 1)); jk(K, c4 * 0.72, -2.7 * u, -2.2 * u, yy, zz, 'copper', 'core ' + (i + 1) + ' conductor'); });
    { const t = new THREE.Group(); t.name = 'earth tag'; t.add(put(box(0.0015, hx * 0.5, hx * 0.36, 'copper', 'earth tag'), 0, -hx * 0.68, 0)); K.add(t, 0.004, y * 1.0, 0); } K.L(-Lt * 0.6, y + r * 1.5, 0, 'M' + E[0] + ' entry thread + locknut'); K.L(xb + w1 * 0.5, y + hx * 0.75, 0, 'outer seal (rubber)'); K.L(0, 2 * y + u * 0.2, 0, 'enclosure wall'); K.L(xe, y + Ro * 1.5, 0, 'armoured cable, Ø' + Math.round(od * 1000) + ' mm'); K.port('cable', xe, y, 0, 1, 0, 0); K.port('cores', -2.7 * u, y, 0, -1, 0, 0); return K.out();
  };

  /* ---------- junction box: sheet-steel / plastic IP66, or flameproof Ex d with a threaded cover ---------- */
  const glandSimple = (d, k) => { const g = new THREE.Group(); g.name = 'cable gland M' + Math.round(d * 1000); g.add(put(mesh(hexGeo(d * 1.5, d * 0.4), k, 'gland body'), 0, -d * 0.2, 0), put(mesh(hexGeo(d * 1.45, d * 0.45), k, 'gland nut'), 0, -d * 0.7, 0), put(cyl(d * 0.6, d * 0.25, 'y', k, 'gland dome', 18), 0, -d * 1.02, 0), put(cyl(d * 0.36, d * 3, 'y', 'pvcB', 'cable', 16), 0, -d * 2.4, 0)); return g; };
  B.junction_box = (p, s, q) => {
    const ex = /ex|flame/i.test(q.kind || ''), K = kit(1, 'junction box'), n = Math.max(2, Math.min(60, Math.round(num(q.terminals, 12)))), ng = Math.max(1, Math.min(8, Math.round(num(q.glands, ex ? 3 : 4))));
    if (ex) { const R = num(s[0], 0.14) / 2, H = R * 1.1, y = R * 2.6, k = 'alu'; const b = revCut([[0, -H * 0.5], [R, -H * 0.5], [R, H * 0.45], [R * 0.9, H * 0.45], [R * 0.9, -H * 0.38], [0, -H * 0.38]], k, 'flameproof body', 'none', 40); b.rotation.x = Math.PI / 2; K.add(b, 0, y, 0); const th = []; for (let i = 0; i < 7; i++) th.push(new THREE.TorusGeometry(R * 0.9, 0.0007, 5, 44).translate(0, 0, H * 0.44 - i * 0.002)); K.add(MG(th, 'steel', 'long cover thread: cools the flame'), 0, y, 0); const cv = new THREE.Group(); cv.name = 'threaded cover (screws in)'; cv.add(put(cyl(R * 1.04, H * 0.16, 'z', k, 'cover', 40), 0, 0, H * 0.1), put(cyl(R * 0.895, H * 0.2, 'z', k, 'cover thread', 40), 0, 0, -H * 0.05)); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; cv.add(put(box(R * 0.16, R * 0.16, H * 0.12, k, 'cover lug'), R * 0.8 * Math.cos(a), R * 0.8 * Math.sin(a), H * 0.22)); } cv.position.set(R * 2.3, y - R * 0.5, H * 1.6); K.S.add(cv); K.anims.push(mover(cv, { clip: 'moving', axis: v3(0, 0, 1), pos: (u) => { const a = upDown(u); const b = Math.min(1, a * 1.8), c = Math.max(0, (a - 0.55) / 0.45); return [-R * 2.3 * b, R * 0.5 * b, -H * 1.13 * c]; }, rot: (u) => upDown(u) * TAU * 2 })); for (let i = 0; i < ng; i++) { const a = ng === 1 ? Math.PI : Math.PI / 2 + (i * Math.PI) / (ng - 1 || 1), hub = new THREE.Group(); hub.add(put(cyl(R * 0.32, R * 0.5, 'y', k, 'threaded hub', 22), 0, -R * 1.15, 0)); const g = glandSimple(0.02, 'brassM'); g.position.y = -R * 1.4; hub.add(g); hub.rotation.z = a - Math.PI; K.add(hub, 0, y, 0); } const m = Math.min(n, 8); for (let i = 0; i < m; i++) K.add(box((R * 1.2) / m * 0.9, 0.022, 0.018, i === m - 1 ? 'wGY' : 'cubicle', 'terminal ' + (i + 1)), -R * 0.6 + ((i + 0.5) * R * 1.2) / m, y, -H * 0.3 + 0.012); K.add(box(R * 1.3, 0.026, 0.002, 'yellow', 'Ex d marking plate'), 0, y + R * 0.62, -H * 0.36); K.L(0, y + R * 1.5, 0, 'flameproof (Ex d) box: an explosion inside cannot get out'); K.L(R * 2.3, y + R * 0.6, H * 1.6, 'threaded cover'); K.L(-R * 0.3, y, 0.02, m + ' terminals'); return K.out(); }
    const W = num(s[0], 0.3), H = num(s[1], 0.2), D = num(s[2], 0.12), y0 = 0.14, t = 0.003, k = q.material === 'steel' ? 'ss' : 'ral7035'; [[W, H, t, 0, 0, -D / 2], [t, H, D, -W / 2, 0, 0], [t, H, D, W / 2, 0, 0], [W, t, D, 0, H / 2, 0], [W, t, D, 0, -H / 2, 0]].forEach(([a, b, c, x, y, z], i) => K.add(box(a, b, c, k, ['back', 'side', 'side', 'top', 'gland plate'][i]), x, y0 + H / 2 + y, z)); K.add(framePanel(D, W, 0.005, 0, 0, W - 0.016, D - 0.016, 'gasket', 'gasket (IP66)'), 0, 0, 0).visible = true; { const g = K.S.children.pop(); const f = framePanel(W, H, 0.005, 0, 0, H - 0.014, W - 0.014, 'gasket', 'gasket (IP66)'); f.rotation.y = Math.PI / 2; K.add(f, 0, y0 + H / 2, D / 2); } const cv = new THREE.Group(); cv.name = 'cover'; cv.add(box(W * 1.01, H * 1.01, 0.012, k, 'cover')); [-1, 1].forEach((a) => [-1, 1].forEach((b) => cv.add(put(cyl(0.005, 0.022, 'z', 'steel', 'cover screw', 12), a * (W / 2 - 0.012), b * (H / 2 - 0.012), 0)))); const cz = Math.max(D * 0.9, 0.1); cv.position.set(W * 1.1, y0 + H * 0.5, D / 2 + cz); K.S.add(cv); K.anims.push(mover(cv, { clip: 'moving', pos: (u) => { const a = upDown(u); return [-W * 1.1 * Math.min(1, a * 1.6), 0, -(cz - 0.008) * Math.max(0, (a - 0.62) / 0.38)]; } })); const wt = Math.min(0.0082, (W - 0.07) / n), xt = -((n - 1) * wt) / 2, yt = y0 + H * 0.56, zt = -D / 2 + 0.014, A = [], G1 = [], Sx = []; K.add(dinRail(W - 0.03), 0, yt, zt - 0.005); for (let i = 0; i < n; i++) { (i === n - 1 ? G1 : A).push(GB(wt * 0.92, 0.048, 0.042, xt + i * wt, yt, zt + 0.023)); [-1, 1].forEach((sg) => Sx.push(GC(Math.min(0.002, wt * 0.32), 0.001, 'z', xt + i * wt, yt + sg * 0.014, zt + 0.0445, 8))); } K.S.add(MG(A, 'cubicle', n - 1 + ' terminals'), MG(G1, 'wGY', 'earth terminal'), MG(Sx, 'dark', 'terminal screws')); const dg = Math.min(0.025, ((W - 0.03) / ng) * 0.55); for (let i = 0; i < ng; i++) { const x = ((i - (ng - 1) / 2) * (W - 0.03)) / ng; const g = glandSimple(dg, 'plasticDark'); K.add(g, x, y0 - 0.002, 0); for (let j = 0; j < 3; j++) { const it = Math.min(n - 1, Math.round(((i + (j + 0.5) / 3) / ng) * (n - 1))), xx = xt + it * wt; wire(K, [v3(x + (j - 1) * 0.004, y0 + 0.004, 0), v3(x + (j - 1) * 0.004, y0 + H * 0.16, 0), v3(xx, y0 + H * 0.24, zt + 0.03), v3(xx, yt - 0.024, zt + 0.03)], 0.0014, PHK[j], 'wire'); } } K.L(0, y0 + H * 1.12, 0, 'junction box IP66'); K.L(0, yt + 0.035, zt + 0.05, n + ' terminals (last one = earth)'); K.L(-W * 0.4, y0 - 0.05, 0, ng + ' cable glands'); K.L(W * 1.1, y0 + H * 0.9, cv.position.z, 'cover'); return K.out();
  };

  /* ---------- cable tray, ladder, basket, trunking: straight | elbow | riser | tee, with cables ---------- */
  B.cable_tray = (p, s, q) => {
    const kd = /perf|tray/i.test(q.kind || '') ? 'perforated' : /bask|mesh|wire/i.test(q.kind || '') ? 'basket' : /trunk/i.test(q.kind || '') ? 'trunking' : 'ladder', sh = /elb|bend/i.test(q.shape || '') ? 'elbow' : /ris/i.test(q.shape || '') ? 'riser' : /tee/i.test(q.shape || '') ? 'tee' : 'straight', W = num(s[0], kd === 'trunking' ? 0.1 : 0.3), h = num(s[1], kd === 'ladder' ? 0.1 : kd === 'trunking' ? 0.1 : 0.06), L = num(s[2], sh === 'straight' ? 2 : 1.4), K = kit(1, 'cable ' + kd), k = 'galv', R = Math.max(0.3, W), nc = Math.max(0, Math.min(30, Math.round(num(q.cables, kd === 'ladder' ? 4 : 6)))), t = 0.002;
    // centre line with tangent T and side vector N (bottom normal U)
    const P = [], arc = 14; const push = (x, y, z, T, U) => P.push({ c: v3(x, y, z), T, U, N: new THREE.Vector3().crossVectors(T, U) }); const ux = v3(1, 0, 0), uy = v3(0, 1, 0);
    if (sh === 'straight' || sh === 'tee') { push(-L / 2, 0, 0, ux, uy); push(L / 2, 0, 0, ux, uy); } else { const l = L - R - W / 2 * 0; push(-l, 0, 0, ux, uy); for (let i = 0; i <= arc; i++) { const a = (i / arc) * (Math.PI / 2), c = Math.cos(a), n = Math.sin(a); if (sh === 'elbow') push(R * n, 0, R * (1 - c), v3(c, 0, n), uy); else push(R * n, R * (1 - c), 0, v3(c, n, 0), v3(-n, c, 0)); } if (sh === 'elbow') push(R, 0, R + l, v3(0, 0, 1), uy); else push(R, R + l, 0, v3(0, 1, 0), v3(-1, 0, 0)); }
    const at = (p0, n, u) => p0.c.clone().addScaledVector(p0.N, n).addScaledVector(p0.U, u); const G = { m: [], d: [], c: [] };
    const ribbon = (f1, f2, out) => { const pos = [], idx = []; P.forEach((p0) => { [f1, f2].forEach(([n, u]) => { const v = at(p0, n, u); pos.push(v.x, v.y, v.z); }); }); for (let i = 0; i + 1 < P.length; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); out.push(g); };
    const D2 = (gs, kk, nm) => { if (!gs.length) return; const m = new THREE.Mesh(merge(gs), matD(kk)); m.name = nm; K.S.add(m); };
    const cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + P[i].c.distanceTo(P[i - 1].c)); const LL = cum[cum.length - 1], pos = (d) => { let i = 1; while (i < cum.length - 1 && cum[i] < d) i++; const f = (d - cum[i - 1]) / (cum[i] - cum[i - 1] || 1), a = P[i - 1], b = P[i]; return { c: a.c.clone().lerp(b.c, f), T: a.T.clone().lerp(b.T, f).normalize(), U: a.U.clone().lerp(b.U, f).normalize(), N: a.N.clone().lerp(b.N, f).normalize() }; };
    const bar = (p0, w, hh, d, n, u) => { const g = GB(w, hh, d), m = new THREE.Matrix4().makeBasis(p0.T, p0.U, p0.N); g.applyMatrix4(m); const v = at(p0, n, u); g.translate(v.x, v.y, v.z); return g; }; let nr = 0;
    const rails = (skip) => [-1, 1].forEach((sg) => { if (skip === sg) return; const o = []; ribbon([sg * W / 2, 0], [sg * W / 2, h], o); if (kd !== 'basket' && kd !== 'trunking') { ribbon([sg * W / 2, h], [sg * (W / 2 + (kd === 'ladder' ? 0.018 : -0.012)), h], o); if (kd === 'ladder') ribbon([sg * W / 2, 0], [sg * (W / 2 + 0.018), 0], o); } D2(o, k, 'side rail'); });
    if (kd === 'ladder') { rails(sh === 'tee' ? 1 : 0); const sp = 0.3, n = Math.floor((LL - 0.1) / sp) + 1; for (let i = 0; i < n; i++) G.m.push(bar(pos((LL - (n - 1) * sp) / 2 + i * sp), 0.04, 0.02, W, 0, 0.025)); nr = n; D2(G.m, k, n + ' rungs, 300 mm apart'); }
    else if (kd === 'basket') { const r = 0.0025, gs = [], nl = Math.round(W / 0.05), path = (n, u) => sweep(P.map((p0) => at(p0, n, u)), r, 6); for (let i = 0; i <= nl; i++) gs.push(path(-W / 2 + (i * W) / nl, 0)); [0.5, 1].forEach((f) => [-1, 1].forEach((sg) => gs.push(path(sg * W / 2, h * f)))); const m = Math.round(LL / 0.1); for (let i = 0; i <= m; i++) { const p0 = pos((i / m) * LL); gs.push(sweep([at(p0, -W / 2, h), at(p0, -W / 2, 0), at(p0, W / 2, 0), at(p0, W / 2, h)], r, 5)); } D2(gs, k, 'wire basket, mesh 50 × 100 mm'); }
    else { rails(sh === 'tee' ? 1 : 0); const o = []; ribbon([-W / 2, 0], [W / 2, 0], o); D2(o, k, kd === 'trunking' ? 'trunking body' : 'tray bottom'); if (kd === 'perforated') { const n = Math.floor(LL / 0.05), m = Math.max(1, Math.floor(W / 0.05) - 1); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) G.d.push(bar(pos((i + 0.5) * (LL / n)), 0.025, 0.0012, 0.007, (j - (m - 1) / 2) * (W / (m + 1)), 0)); D2(G.d, 'dark', 'ventilation slots'); } else { const o2 = []; const PP = P.slice(); const half = P.length > 2 ? PP.slice(Math.floor(P.length / 2)) : [pos(LL * 0.45), PP[PP.length - 1]]; const sv = P.splice(0, P.length, ...half); ribbon([-W / 2 - 0.002, h], [W / 2 + 0.002, h], o2); ribbon([-W / 2 - 0.002, h], [-W / 2 - 0.002, h - 0.015], o2); ribbon([W / 2 + 0.002, h], [W / 2 + 0.002, h - 0.015], o2); P.splice(0, P.length, ...sv); D2(o2, k, 'lid (half taken off)'); } }
    // tee: branch towards +z with the side opened
    if (sh === 'tee') { const g = 0.0, oz = []; [-1, 1].forEach((sg) => { K.add(box(L / 2 - W / 2 - 0.15, h, t, k, 'side rail'), sg * (L / 2 + W / 2 + 0.15) / 2, h / 2, W / 2); const c = box(0.215, h, t, k, 'corner plate (45°)'); c.rotation.y = sg * Math.PI / 4; K.add(c, sg * (W / 2 + 0.075), h / 2, W / 2 + 0.075); K.add(box(t, h, L / 2 - 0.15, k, 'branch side rail'), sg * W / 2, h / 2, W / 2 + 0.15 + (L / 2 - 0.15) / 2); }); if (kd === 'ladder') { for (let i = 0; i < Math.floor((L / 2) / 0.3); i++) oz.push(GB(W, 0.02, 0.04, 0, 0.025, W / 2 + 0.2 + i * 0.3)); D2(oz, k, 'branch rungs'); } else if (kd === 'basket') { for (let i = 0; i <= Math.round(W / 0.05); i++) oz.push(GC(0.0025, L / 2, 'z', -W / 2 + i * 0.05, 0, W / 2 + L / 4, 6)); for (let i = 1; i <= Math.round(L / 0.2); i++) oz.push(GC(0.0025, W, 'x', 0, 0, W / 2 + i * 0.1, 6)); D2(oz, k, 'branch basket'); } else D2([GB(W, 0.0015, L / 2, 0, 0, W / 2 + L / 4)], k, 'branch bottom'); K.port('branch', 0, h / 2, W / 2 + L / 2, 0, 0, 1); }
    // cables lie on the rungs, touching
    const u0 = kd === 'ladder' ? 0.035 : 0.003, sizes = [0.018, 0.013, 0.022, 0.016, 0.011, 0.02], cs = []; let n0 = -W / 2 + 0.02, cnt = 0, lay = 0; for (let i = 0; i < nc; i++) { const r = sizes[i % 6] * (kd === 'trunking' ? 0.35 : 1); if (n0 + 2 * r > W / 2 - 0.012) break; const nn = n0 + r; n0 += 2 * r + 0.004; cs.push([nn, r]); cnt++; } cs.forEach(([nn, r], i) => { const teeB = sh === 'tee' && i >= Math.ceil(cnt / 2); let pts; if (teeB) { const zb = W / 2 + L / 2; pts = roundPath([v3(-L / 2, u0 + r + 0.0, nn), v3(W / 2 - (nn + W / 2) , u0 + r, nn), v3(W / 2 - (nn + W / 2), u0 + r, zb)], 0.12); } else pts = P.map((p0) => at(p0, nn, u0 + r)); const dense = []; for (let j = 0; j + 1 < pts.length; j++) { dense.push(pts[j]); } dense.push(pts[pts.length - 1]); K.S.add(mesh(sweep(dense, r, 14), i % 3 === 1 ? 'red' : i % 3 === 2 ? 'wGrey' : 'pvcB', 'cable ' + (i + 1))); if (kd === 'ladder' || kd === 'perforated') for (let d = 0.3; d < LL * (teeB ? 0.3 : 1); d += 0.9) G.c.push(bar(pos(d), 0.006, 0.0015, 2 * r + 0.008, nn, u0 + 2 * r + 0.0015)); if (r > 0.004 && i % 2 === 0) K.dots(pts.map((v) => v.clone().add((sh === 'riser' ? v3(-0.0, 0, 0) : v3(0, r * 1.15, 0)))), AMP.ac, AMP.ac, 1, r * 0.22, 0.12, 'current', 2); }); D2(G.c, 'dark', 'cable ties');
    if (sh === 'straight' && q.hangers !== false) [-0.32, 0.32].forEach((f) => { K.add(box(0.041, 0.021, W + 0.16, k, 'support channel'), f * L, -0.0115, 0); [-1, 1].forEach((sg) => { K.add(cyl(0.005, 0.55, 'y', 'steel', 'threaded rod M10', 10), f * L, 0.24, sg * (W / 2 + 0.055)); K.S.add(boltHeads([v3(f * L, 0.0, sg * (W / 2 + 0.055))], v3(0, 1, 0), 0.01, 'steel')); }); });
    K.L(0, h + 0.1, sh === 'elbow' ? R * 0.3 : 0, { ladder: 'cable ladder, ' + nr + ' rungs', perforated: 'perforated cable tray', basket: 'wire basket', trunking: 'cable trunking with lid' }[kd] + ', ' + Math.round(W * 1000) + ' mm wide'); if (cnt) K.L(P[0].c.x * 0.8, u0 + 0.06, 0, cnt + ' cables'); const e0 = P[0], e1 = P[P.length - 1]; K.mports.start = { pos: at(e0, 0, h / 2), dir: e0.T.clone().negate() }; K.mports.end = { pos: at(e1, 0, h / 2), dir: e1.T.clone() }; return K.out();
  };

  /* ---------- cable drum: turns and layers from the cable size, length calculated ---------- */
  B.cable_drum = (p, s, q) => {
    const Df = num(s[0], 1.6), W = num(s[1], 0.9), d = Math.max(0.008, num(q.cable_diameter, 0.04)), steel = /steel/i.test(q.material || ''), K = kit(1, 'cable drum'), Db = num(q.barrel, Df * 0.5), tw = steel ? 0.025 : 0.06, Wi = W - 2 * tw, R = Df / 2, y = R, nt = Math.max(1, Math.floor(Wi / (d * 1.02))), nl = Math.max(1, Math.min(Math.floor(((Df - 0.12 - Db) / 2 - d) / (d * 0.87)) + 1, Math.round(num(q.layers, 99)))), fk = steel ? 'steel' : 'wood'; const dr = new THREE.Group(); dr.name = 'drum (turns)'; K.add(dr, 0, y, 0); let len = 0;
    [-1, 1].forEach((sg) => { const f = revX(tube(0.045, R, sg * (Wi / 2 + (sg > 0 ? 0 : 0)) - (sg < 0 ? tw : 0), sg * (Wi / 2) + (sg > 0 ? tw : 0)), fk, 'drum flange', 'none'); dr.add(f); if (!steel) { const gs = [], n = Math.round(Df / 0.14); for (let i = 1; i < n; i++) { const yy = -R + (i * Df) / n, c = 2 * Math.sqrt(Math.max(0, R * R - yy * yy)); gs.push(GB(0.002, 0.006, c * 0.995, sg * (W / 2 + 0.0005), yy, 0)); } dr.add(MG(gs, 'dark', 'plank joints')); } dr.add(cylX(0.11, 0.012, sg * (W / 2 + 0.004), 'steel', 'centre plate', 24), cylX(0.042, 0.016, sg * (W / 2 + 0.006), 'dark', 'spindle hole', 20)); const bp = []; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; bp.push(v3(sg * (W / 2 + 0.002), Db * 0.42 * Math.cos(a), Db * 0.42 * Math.sin(a))); } dr.add(boltHeads(bp, v3(sg, 0, 0), 0.02, 'steel')); }); dr.add(cylX(Db / 2, Wi, 0, fk, 'barrel', 36));
    // layers: full rings (only the outer two are drawn round; inner ones are hidden)
    for (let l = 0; l < nl; l++) { const rr = Db / 2 + d / 2 + l * d * 0.87, off = l % 2 ? d * 0.5 : 0, m = l % 2 ? nt - 1 : nt; len += Math.PI * 2 * rr * Math.max(1, m); if (l < nl - 1) continue; const gs = []; for (let i = 0; i < m; i++) { const x = -((nt - 1) * d * 1.02) / 2 + i * d * 1.02 + off; gs.push(new THREE.TorusGeometry(rr, d / 2, 9, 56).rotateY(Math.PI / 2).translate(x, 0, 0)); } dr.add(MG(gs, 'pvcB', 'cable, layer ' + nl + ' with ' + m + ' turns')); } if (nl > 1) dr.add(cylX(Db / 2 + (nl - 1) * d * 0.87, Wi * 0.985, 0, 'pvcB', 'inner layers', 48)); const ro = Db / 2 + d / 2 + (nl - 1) * d * 0.87, xl = (nt * d) / 2 - d; K.S.add(tubeAlong([v3(xl, y - ro, 0), v3(xl, y - ro, R * 0.75), v3(xl, Math.max(d / 2, (y - ro) * 0.2), R * 1.3), v3(xl, d / 2, R * 2.1)], d / 2, 'pvcB', 'cable pulled off from the bottom', d * 6, 14)); if (q.turning !== false) K.turn(dr, v3(1, 0, 0), 1);
    [-1, 1].forEach((sg) => { if (q.stand === false) return; const x = sg * (W / 2 + 0.14); [-1, 1].forEach((b) => K.S.add(tubeAlong([v3(x, y, 0), v3(x, 0.03, b * R * 0.6)], 0.028, 'yellow', 'drum jack leg', 0))); K.add(box(0.1, 0.03, R * 1.3, 'yellow', 'jack foot'), x, 0.015, 0); }); if (q.stand !== false) { K.S.position.y = 0.06; K.add(cylX(0.036, W + 0.42, 0, 'steel', 'spindle', 18), 0, y, 0); } const Lm = Math.round(len / 10) * 10; K.L(0, Df + 0.18, 0, 'cable Ø' + Math.round(d * 1000) + ' mm: ' + nt + ' turns × ' + nl + (nl > 1 ? ' layers' : ' layer') + ' ≈ ' + Lm + ' m'); K.L(W / 2 + 0.05, y + R * 0.6, 0, 'flange Ø' + Df + ' m'); K.L(xl, 0.2, R * 1.8, 'pull from the bottom, never twist'); K.port('cable', xl, d / 2 + 0.06, R * 2.1, 0, 0, 1); return K.out();
  };

  /* ---------- solar: 144 half-cut-cell module (exploded) or a table of modules on piles ---------- */
  const PVM = { w: 1.134, h: 2.278, t: 0.035, wp: 550 };   // 72-cell class, 182 mm cells: 6 columns × 24 half cells
  const pvCells = (out, ln, M, full) => { const cw = 0.182, ch = 0.091, g = 0.003, mid = 0.018, y0 = -(24 * ch + 22 * g + mid) / 2, x0 = -(6 * cw + 5 * g) / 2; for (let c = 0; c < 6; c++) for (let r = 0; r < 24; r++) { const x = x0 + c * (cw + g) + cw / 2, y = y0 + r * (ch + g) + (r >= 12 ? mid - g : 0) + ch / 2, q = new THREE.PlaneGeometry(cw, ch); q.translate(x, y, 0); if (M) q.applyMatrix4(M); out.push(q); if (full) for (let b = 0; b < 10; b++) { const l = new THREE.PlaneGeometry(0.0007, ch); l.translate(x - cw / 2 + (b + 0.5) * cw / 10, y, 0.0004); if (M) l.applyMatrix4(M); ln.push(l); } } };
  B.pv_array = (p, s, q) => {
    const K = kit(1, 'solar array'), m = PVM;
    if (/mod|panel|single/i.test(q.kind || '')) { const ex = q.exploded === false ? 0 : num(q.exploded === true ? 1 : q.exploded, 1), G = new THREE.Group(); G.name = 'solar module'; K.S.add(G); G.rotation.x = -0.28; G.position.set(0, m.h / 2 * Math.cos(0.28) + 0.05, 0); const lay = [['frame', 0], ['junction box', -2.4], ['backsheet', -1.6], ['rear EVA', -0.8], ['cells', 0.5], ['front EVA', 1.3], ['glass', 2.1]], dz = 0.16 * ex, at = {}; lay.forEach(([n, z]) => { const g = new THREE.Group(); g.name = n; g.position.z = z * dz; G.add(g); at[n] = g; if (ex && n !== 'frame') K.anims.push(mover(g, { clip: 'moving', pos: (u) => [0, 0, -z * dz * upDown(u)] })); });
      const f = at.frame; [-1, 1].forEach((sg) => { f.add(put(box(0.012, m.h, m.t, 'alu', 'aluminium frame'), sg * (m.w / 2 - 0.006), 0, -m.t / 2 + 0.003), put(box(m.w, 0.012, m.t, 'alu', 'aluminium frame'), 0, sg * (m.h / 2 - 0.006), -m.t / 2 + 0.003), put(box(0.03, m.h, 0.002, 'alu', 'frame flange'), sg * (m.w / 2 - 0.015), 0, -m.t + 0.004)); }); const sheet = (g, t, k, n) => { const b = box(m.w - 0.026, m.h - 0.026, t, k, n); g.add(b); return b; }; sheet(at.glass, 0.0032, 'glass', 'tempered glass, 3.2 mm'); sheet(at['front EVA'], 0.0012, 'glass', 'EVA film'); sheet(at['rear EVA'], 0.0012, 'eva', 'EVA film'); sheet(at.backsheet, 0.001, 'white', 'backsheet'); const c = [], l = []; pvCells(c, l, null, true); [[c, 'cellB', '144 half-cut silicon cells (6 × 24)'], [l, 'cellLine', 'cell ribbons (10 for each cell)']].forEach(([gs, k, n]) => { const me = new THREE.Mesh(merge(gs), matD(k)); me.name = n; at.cells.add(me); });
      { const rb = []; for (let i = 0; i < 6; i++) [-1, 1].forEach((sg) => rb.push(GB(0.18, 0.005, 0.0006, (i - 2.5) * 0.185, sg * 1.122, 0.0005))); for (let i = 0; i < 6; i++) rb.push(GB(0.18, 0.005, 0.0006, (i - 2.5) * 0.185, 0, 0.0005)); at.cells.add(MG(rb, 'cellLine', 'cross ribbons')); } for (let i = 0; i < 3; i++) { at['junction box'].add(put(box(0.06, 0.1, 0.018, 'plasticDark', 'junction box ' + (i + 1) + ' (bypass diode)'), (i - 1) * 0.37, 0, -0.012)); } [[-1, 'red'], [1, 'pvcB']].forEach(([sg, k]) => at['junction box'].add(tubeAlong([v3(sg * 0.39, 0, -0.018), v3(sg * 0.47, 0.05, -0.03), v3(sg * 0.49, 0.5, -0.03)], 0.003, k, sg < 0 ? 'cable +' : 'cable −', 0.04, 8), put(cyl(0.008, 0.05, 'y', 'plasticDark', 'MC4 connector', 12), sg * 0.49, 0.52, -0.03)));
      const L3 = (g, y, t) => { const v = v3(m.w / 2, y, g.position.z).applyEuler(G.rotation).add(G.position); K.L(v.x + 0.05, v.y, v.z, t); }; L3(at.glass, -0.9, 'tempered glass'); if (ex) { L3(at['front EVA'], -0.6, 'EVA film'); L3(at['rear EVA'], 0.0, 'EVA film'); L3(at.backsheet, 0.3, 'backsheet'); L3(at['junction box'], 0.6, '3 junction boxes with bypass diodes'); } L3(at.cells, -0.3, '144 half cells = 6 × 24, about ' + m.wp + ' W'); L3(f, 0.95, 'aluminium frame'); for (let i = 0; i < 3; i++) K.dots([v3((i - 1) * 0.35, 2.3, 2.0), v3((i - 1) * 0.35, 1.1 + (i - 1) * 0.3, 0.5 * ex + 0.12)], '#fff3b0', '#ffd23a', 2, 0.018, 0.12, 'sunlight', 2); return K.out(); }
    const nr = Math.max(1, Math.min(4, Math.round(num(q.rows, 2)))), nc = Math.max(1, Math.min(30, Math.round(num(q.cols, 10)))), tl = (num(q.tilt, 20) * Math.PI) / 180, gp = 0.02, W = nc * m.w + (nc - 1) * gp, H = nr * m.h + (nr - 1) * gp, clr = num(q.clearance, 0.6), yc = clr + (H / 2) * Math.sin(tl) + 0.12, T = new THREE.Group(); T.name = 'module table'; T.position.y = yc; T.rotation.x = -Math.PI / 2 + tl; K.S.add(T); const C = [], gl = [], fr = [], bk = [], cl = [];
    for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) { const x = -W / 2 + m.w / 2 + c * (m.w + gp), y = -H / 2 + m.h / 2 + r * (m.h + gp); pvCells(C, [], new THREE.Matrix4().makeTranslation(x, y, 0.0345)); bk.push(GB(m.w - 0.02, m.h - 0.02, 0.004, x, y, 0.031)); [-1, 1].forEach((sg) => fr.push(GB(0.012, m.h, m.t, x + sg * (m.w / 2 - 0.006), y, m.t / 2), GB(m.w, 0.012, m.t, x, y + sg * (m.h / 2 - 0.006), m.t / 2))); if (c) [-0.25, 0.25].forEach((f) => cl.push(GB(gp + 0.02, 0.05, 0.004, x - m.w / 2 - gp / 2, y + f * m.h, m.t + 0.002))); }
    { const me = new THREE.Mesh(merge(C), mat('cellB')); me.name = nr * nc + ' modules × 144 half cells'; T.add(me); } T.add(MG(bk, 'white', 'module laminate'), MG(fr, 'alu', 'module frames')); if (cl.length) T.add(MG(cl, 'steel', 'module clamps')); const np = 2 * nr; for (let i = 0; i < np; i++) T.add(put(box(W + 0.1, 0.06, 0.05, 'galv', 'purlin ' + (i + 1)), 0, -H / 2 + (Math.floor(i / 2) * (m.h + gp)) + m.h * (i % 2 ? 0.75 : 0.25), -0.028)); const ns = Math.max(2, Math.round(W / 3) + 0), two = nr > 1; for (let i = 0; i < ns; i++) { const x = -W / 2 + W * ((i + 0.5) / ns); T.add(put(box(0.06, H * 0.82, 0.08, 'galv', 'rafter ' + (i + 1)), x, 0, -0.095)); (two ? [-0.26, 0.26] : [0]).forEach((f) => { const z = -f * H * Math.cos(tl), yt = yc + f * H * Math.sin(tl) - 0.13; K.add(box(0.1, yt + 0.5, 0.06, 'galv', 'driven pile (continues 1.5 m into the soil)'), x, (yt - 0.5) / 2, z); }); if (two) K.S.add(tubeAlong([v3(x, yc - 0.26 * H * Math.sin(tl) * 0.2 - 0.35, 0.26 * H * Math.cos(tl) * 1.0), v3(x, yc + 0.26 * H * Math.sin(tl) - 0.2, -0.26 * H * Math.cos(tl))], 0.02, 'galv', 'brace', 0, 8)); } K.add(box(W + 0.6, 0.02, H * Math.cos(tl) + 0.6, 'soil', 'ground'), 0, -0.01, 0);
    const str = num(q.string, Math.min(20, nr * nc)), yl = yc - (H / 2) * Math.sin(tl) + 0.1, zl = (H / 2) * Math.cos(tl); K.dots([v3(-W / 2, yl + 0.05, zl + 0.04), v3(W / 2, yl + 0.05, zl + 0.04), v3(W / 2 + 0.15, 0.3, zl)], AMP.dc, AMP.dc, 1, 0.03, 0.2, 'DC current', 2); [-0.3, 0, 0.3].forEach((f) => K.dots([v3(f * W, yc + 2.6, 1.2), v3(f * W, yc + 0.12, 0)], '#fff3b0', '#ffd23a', 2, 0.035, 0.28, 'sunlight', 2)); K.L(0, yc + H / 2 * Math.sin(tl) + 0.4, -H / 2 * Math.cos(tl), nr + ' × ' + nc + ' = ' + nr * nc + ' modules, about ' + ((nr * nc * m.wp) / 1000).toFixed(1) + ' kWp'); K.L(-W / 2, yc + 0.2, 0, 'tilt ' + Math.round((tl * 180) / Math.PI) + '°'); K.L(W * 0.3, yc - 0.45, 0.2, 'purlins, rafters and driven piles'); K.port('dc_plus', W / 2 + 0.15, 0.3, zl, 1, 0, 0); K.port('dc_minus', W / 2 + 0.15, 0.2, zl, 1, 0, 0); return K.out();
  };

  /* ---------- string inverter (100 kW class), cover off ---------- */
  B.pv_inverter = (p, s, q) => {
    const W = 1.05, H = 0.66, D = 0.3, y0 = 0.5, K = kit(num(s[0], W) / W, 'solar inverter'), nm = Math.max(1, Math.min(10, Math.round(num(q.mppt, 10)))), t = 0.004, z0 = -D / 2 + 0.16; [[W, H, t, 0, 0, z0 - 0.03 + 0.0], [t, H, D - 0.13, -W / 2, 0, 0.065], [t, H, D - 0.13, W / 2, 0, 0.065], [W, t, D - 0.13, 0, H / 2, 0.065], [W, t, D - 0.13, 0, -H / 2, 0.065]].forEach(([a, b, c, x, y, z]) => K.add(box(a, b, c, 'whitePaint', 'housing'), x, y0 + H / 2 + y, z)); K.add(heatsink(W * 0.9, H * 0.8, 0.12, 'rear heatsink'), 0, y0 + H / 2, -D / 2 + 0.06); for (let i = 0; i < 4; i++) boxFan(K, 0.045, (i - 1.5) * 0.2, y0 + 0.02, -D / 2 + 0.06, 'y', 5 + (i % 2));
    const xd = -W * 0.14, pd = (W * 0.62) / nm, x0 = -W / 2 + 0.05; for (let i = 0; i < nm; i++) { const x = x0 + (i + 0.5) * pd; for (let j = 0; j < 2; j++) [['red', -1], ['plasticDark', 1]].forEach(([k, sg]) => K.add(cyl(0.007, 0.045, 'y', k, 'DC connector ' + (sg < 0 ? '+' : '−') + ' string ' + (2 * i + j + 1), 12), x + sg * pd * 0.17, y0 - 0.02, 0.02 + j * 0.05)); K.add(choke(pd * 0.72, 0.075, 0.05, 'boost choke, MPPT ' + (i + 1)), x, y0 + 0.2, z0 + 0.03); K.add(igbt(pd * 0.6, 0.05, 0.02, 'boost transistor + diode, MPPT ' + (i + 1)), x, y0 + 0.3, z0); wire(K, [v3(x - pd * 0.17, y0 + 0.01, 0.03), v3(x - pd * 0.17, y0 + 0.08, z0 + 0.06), v3(x, y0 + 0.15, z0 + 0.06)], 0.003, 'red', 'DC +'); } for (let i = 0; i < 10; i++) K.add(capCan(0.026, 0.08, 'DC-link capacitor ' + (i + 1)), x0 + 0.035 + i * 0.064, y0 + 0.42, z0 + 0.045); K.add(box(W * 0.62, 0.02, 0.002, 'copper', 'DC busbar'), x0 + W * 0.31, y0 + 0.42, z0 + 0.1); for (let i = 0; i < 3; i++) { const x = W * 0.2 + i * 0.1; K.add(igbt(0.085, 0.1, 0.034, 'inverter module L' + (i + 1)), x, y0 + 0.52, z0); K.add(choke(0.085, 0.11, 0.06, 'output filter choke L' + (i + 1)), x, y0 + 0.36, z0 + 0.035); K.add(box(0.06, 0.05, 0.05, 'plasticDark', 'grid relay L' + (i + 1)), x, y0 + 0.24, z0 + 0.03); K.add(box(0.03, 0.045, 0.04, 'cubicle', 'AC terminal L' + (i + 1)), x, y0 + 0.12, z0 + 0.03); wire(K, [v3(x, y0 + 0.1, z0 + 0.03), v3(x * 0.4 + 0.18, y0 + 0.03, 0.04), v3(x * 0.4 + 0.18, y0 - 0.12, 0.04)], 0.009, PHK[i], 'AC cable L' + (i + 1)); K.dots([v3(x, y0 + 0.5, z0 + 0.09), v3(x, y0 + 0.13, z0 + 0.09)], AMP.pwm, AMP.ac, 3, 0.006, 0.035, 'AC out', 2); } const bd = pcb(0.3, 0.1, 'control board'); K.add(bd, -0.2, y0 + 0.57, z0 + 0.06);
    for (let i = 0; i < nm; i++) { const x = x0 + (i + 0.5) * pd; K.dots([v3(x, y0 - 0.06, 0.06), v3(x, y0 + 0.12, z0 + 0.09), v3(x, y0 + 0.4, z0 + 0.11)], AMP.dc, AMP.dc, 1, 0.0055, 0.04, 'DC from the strings', 2); } K.dots([v3(x0, y0 + 0.42, z0 + 0.112), v3(W * 0.16, y0 + 0.42, z0 + 0.112), v3(W * 0.2, y0 + 0.52, z0 + 0.1), v3(W * 0.2 + 0.2, y0 + 0.52, z0 + 0.1)], AMP.dc, AMP.dc, 1, 0.006, 0.04, 'DC link', 2); K.add(box(0.1, 0.04, 0.02, 'red', 'DC isolator handle'), -W / 2 + 0.07, y0 - 0.018, 0.13); [-1, 1].forEach((sg) => K.add(box(0.05, y0 + H * 0.9, 0.04, 'galv', 'mounting post'), sg * W * 0.4, (y0 + H * 0.9) / 2, -D / 2 - 0.03)); K.L(x0 + W * 0.3, y0 - 0.1, 0.1, nm + ' MPPT inputs, 2 strings each'); K.L(x0 + W * 0.3, y0 + 0.24, z0 + 0.1, '1 · boost stage: finds the best voltage (MPPT)'); K.L(x0 + W * 0.3, y0 + 0.46, z0 + 0.12, '2 · DC link'); K.L(W * 0.3, y0 + 0.6, z0 + 0.08, '3 · inverter bridge'); K.L(W * 0.3, y0 + 0.36, z0 + 0.1, '4 · filter chokes'); K.L(W * 0.3, y0 + 0.22, z0 + 0.1, '5 · grid relays'); K.port('dc_in', x0 + W * 0.31, y0 - 0.05, 0.04, 0, -1, 0); K.port('ac_out', 0.3, y0 - 0.12, 0.04, 0, -1, 0); return K.out();
  };

  /* ---------- light fittings (LED) ---------- */
  B.light_fitting = (p, s, q) => {
    const kd = ['panel', 'batten', 'highbay', 'flood', 'street', 'bulkhead', 'downlight', 'exit'].find((k) => String(q.kind || 'panel').toLowerCase().replace(/[^a-z]/g, '').includes(k.slice(0, 5))) || 'panel', K = kit(1, 'light fitting'), beam = q.beam !== false, LED = '#fff6d8', led = (gs, n) => K.S.add(glow(merge(gs), LED, n, 1, 1)), cone = (x, y, z, h, a, dir, r0) => { if (!beam) return; const r = (r0 || 0.02) + h * Math.tan((a / 2) * Math.PI / 180), g = new THREE.CylinderGeometry(r0 || 0.02, r, h, 36, 1, true); g.translate(0, -h / 2, 0); const m = new THREE.Mesh(g, fluidMat('#ffe9a0', 0.16, 0.5, 'light beam')); m.material.side = THREE.DoubleSide; m.name = 'light beam'; if (dir) m.quaternion.setFromUnitVectors(v3(0, -1, 0), dir.clone().normalize()); K.add(m, x, y, z); };
    if (kd === 'panel') { const W = num(s[0], 0.595), L = num(s[1], W), t = 0.011; [-1, 1].forEach((sg) => { K.add(box(0.014, t, L, 'whitePaint', 'frame'), sg * (W / 2 - 0.007), 0, 0); K.add(box(W, t, 0.014, 'whitePaint', 'frame'), 0, 0, sg * (L / 2 - 0.007)); }); K.S.add(glow(GB(W - 0.028, 0.002, L - 0.028, 0, -t / 2 + 0.0015, 0), '#fffaf0', 'diffuser (lit)', 1, 0.8)); K.add(box(W - 0.02, 0.001, L - 0.02, 'alu', 'back plate'), 0, t / 2 - 0.0005, 0); const n = Math.round(L / 0.012), gs = []; for (let i = 0; i < n; i++) [-1, 1].forEach((sg) => gs.push(GB(0.002, 0.003, 0.003, sg * (W / 2 - 0.016), 0, -L / 2 + 0.02 + ((L - 0.04) * (i + 0.5)) / n))); led(gs, 2 * n + ' LEDs along two edges'); K.add(box(0.12, 0.022, 0.04, 'white', 'LED driver'), 0, t / 2 + 0.02, 0); K.S.add(tubeAlong([v3(0.06, t / 2 + 0.02, 0), v3(0.12, t / 2 + 0.05, 0), v3(0.12, 0.25, 0)], 0.0035, 'white', 'supply cable', 0.02, 8)); cone(0, -t / 2, 0, 0.28, 50, null, W * 0.45); K.L(0, 0.08, 0, 'LED panel ' + Math.round(W * 1000) + ' × ' + Math.round(L * 1000) + ' mm, edge-lit: ' + 2 * n + ' LEDs'); K.port('supply', 0.12, 0.25, 0, 0, 1, 0); }
    else if (kd === 'batten') { const L = num(s[0], 1.2); K.add(box(L, 0.03, 0.06, 'whitePaint', 'body with driver'), 0, 0, 0); const n = Math.round(L / 0.01), gs = []; for (let i = 0; i < n; i++) gs.push(GB(0.003, 0.002, 0.003, -L / 2 + ((i + 0.5) * L) / n, -0.018, 0)); led(gs, n + ' LEDs'); K.add(cyl(0.03, L, 'x', 'glass', 'diffuser', 24), 0, -0.02, 0); [-1, 1].forEach((sg) => K.add(box(0.006, 0.064, 0.064, 'whitePaint', 'end cap'), sg * L / 2, -0.015, 0)); cone(0, -0.05, 0, 0.3, 70, null, 0.06); K.L(0, 0.06, 0, 'LED batten ' + L + ' m, ' + n + ' LEDs'); K.port('supply', -L / 2, 0, 0, -1, 0, 0); }
    else if (kd === 'highbay') { const R = num(s[0], 0.34) / 2, f = []; K.add(cyl(R, 0.02, 'y', 'fanp', 'aluminium body', 48), 0, 0, 0); for (let i = 0; i < 36; i++) { const g = GB(R * 0.62, 0.045, 0.003, R * 0.66, 0.032, 0); g.rotateY((i / 36) * TAU); f.push(g); } K.S.add(MG(f, 'fanp', '36 cooling fins')); K.add(cyl(R * 0.36, 0.09, 'y', 'fanp', 'LED driver housing', 36), 0, 0.055, 0); const gs = []; let n = 0; [0.2, 0.38, 0.56, 0.74, 0.9].forEach((r) => { const m = Math.round(r * 44); for (let i = 0; i < m; i++) { const a = (i / m) * TAU; gs.push(GB(0.0055, 0.002, 0.0055, R * r * Math.cos(a), -0.011, R * r * Math.sin(a))); n++; } }); led(gs, n + ' LEDs'); K.add(cyl(R * 0.97, 0.004, 'y', 'glass', 'lens', 48), 0, -0.014, 0); K.add(revCut(tube(0.008, 0.013, 0, 0.005), 'steel', 'hook base', 'none', 16), 0, 0.1, 0); { const h = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.004, 8, 24), mat('steel')); h.name = 'hook'; K.add(h, 0, 0.125, 0); } cone(0, -0.02, 0, 0.32, 60, null, R * 0.9); K.L(0, 0.2, 0, 'LED high bay, ' + n + ' LEDs, for halls above 6 m'); K.L(R, 0.04, 0, '36 cooling fins'); K.port('supply', 0, 0.1, 0, 0, 1, 0); }
    else if (kd === 'flood') { const W = num(s[0], 0.36), H = W * 0.75, G = new THREE.Group(); G.name = 'floodlight head'; G.rotation.x = 0.5; G.add(box(W, H, 0.045, 'fanp', 'housing')); const f = []; for (let i = 0; i < 20; i++) f.push(GB(0.003, H * 0.92, 0.04, -W * 0.46 + (i * W * 0.92) / 19, 0, -0.04)); G.add(MG(f, 'fanp', '20 cooling fins')); const gs = []; for (let i = 0; i < 12; i++) for (let j = 0; j < 8; j++) gs.push(GB(0.007, 0.007, 0.003, (i - 5.5) * W * 0.074, (j - 3.5) * H * 0.105, 0.0235)); G.add(glow(merge(gs), LED, '96 LEDs (12 × 8)', 1, 1), put(box(W * 0.94, H * 0.92, 0.004, 'glass', 'tempered glass'), 0, 0, 0.028)); K.add(G, 0, H * 0.85, 0); [-1, 1].forEach((sg) => K.add(box(0.006, H * 0.85, 0.03, 'steel', 'bracket'), sg * (W / 2 + 0.008), H * 0.43, 0)); K.add(box(W + 0.022, 0.006, 0.04, 'steel', 'bracket'), 0, 0.003, 0); cone(0, H * 0.85, 0.02, 0.35, 50, v3(0, -Math.sin(0.5), Math.cos(0.5)), W * 0.4); K.L(0, H * 1.5, 0, 'LED floodlight, 96 LEDs, IP66'); K.port('supply', 0, H * 0.85, -0.07, 0, 0, -1); }
    else if (kd === 'street') { const H = num(s[0], 8), A = 1.4; { const pr = [[0.085, 0], [0.085, 1.2], [0.06, 1.25], [0.035, H * 0.96], [0, H * 0.96], [0, 0]]; K.add(revCut(pr, 'galv', 'conical steel pole', 'none', 28), 0, 0.02, 0); } K.add(box(0.36, 0.02, 0.36, 'galv', 'base plate'), 0, 0.01, 0); K.S.add(boltHeads([[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => v3(a * 0.14, 0.02, b * 0.14)), v3(0, 1, 0), 0.024, 'steel')); K.add(box(0.1, 0.32, 0.01, 'dark', 'service door (fuse box)'), 0, 0.7, 0.085); K.S.add(tubeAlong([v3(0, H * 0.94, 0), v3(0.02, H, 0), v3(A, H + 0.12, 0)], 0.028, 'galv', 'arm', 0.3)); const G = new THREE.Group(); G.name = 'LED head'; G.add(box(0.62, 0.06, 0.26, 'ral7035', 'luminaire body'), put(box(0.24, 0.05, 0.2, 'ral7035', 'driver compartment'), -0.16, 0.05, 0)); const f = []; for (let i = 0; i < 12; i++) f.push(GB(0.004, 0.03, 0.22, 0.02 + i * 0.023, 0.045, 0)); G.add(MG(f, 'ral7035', '12 cooling fins')); const gs = []; for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) gs.push(GB(0.012, 0.004, 0.012, -0.0 + i * 0.024, -0.032, (j - 1.5) * 0.05)); G.add(glow(merge(gs), LED, '48 LEDs (12 × 4) with lenses', 1, 1)); G.add(put(cyl(0.03, 0.05, 'y', 'glass', 'photocell (switches on at night)', 16), -0.24, 0.1, 0)); G.rotation.z = 0.08; K.add(G, A + 0.3, H + 0.14, 0); cone(A + 0.4, H + 0.1, 0, H * 0.45, 60, null, 0.15); K.L(A, H + 0.5, 0, 'LED street light, 48 LEDs, ' + H + ' m pole'); K.L(0, 0.95, 0.1, 'service door with fuse'); K.port('supply', 0, 0, 0, 0, -1, 0); }
    else if (kd === 'downlight') { const R = num(s[0], 0.17) / 2; K.add(revCut(tube(R * 0.82, R, -0.003, 0.003), 'whitePaint', 'trim ring', 'none', 40), 0, 0, 0); K.add(revCut([[R * 0.82, 0], [R * 0.84, 0], [R * 0.5, 0.06], [R * 0.48, 0.06]], 'alu', 'reflector', 'none', 40), 0, 0, 0); const gs = []; for (let i = 0; i < 19; i++) { const [l, t] = strands(19)[i]; gs.push(GB(0.004, 0.002, 0.004, l * R * 0.18 * Math.cos(t), 0.057, l * R * 0.18 * Math.sin(t))); } led(gs, '19 LEDs'); const f = []; for (let i = 0; i < 24; i++) { const g = GB(R * 0.5, 0.05, 0.002, R * 0.45, 0.088, 0); g.rotateY((i / 24) * TAU); f.push(g); } K.S.add(MG(f, 'fanp', '24 cooling fins')); [-1, 1].forEach((sg) => K.add(box(0.03, 0.002, 0.012, 'spring', 'spring clip'), sg * (R * 0.95), 0.02, 0).rotateZ(sg * 0.5)); cone(0, -0.003, 0, 0.2, 50, null, R * 0.75); K.L(0, 0.15, 0, 'LED downlight Ø' + Math.round(R * 2000) + ' mm'); K.port('supply', 0, 0.11, 0, 0, 1, 0); }
    else if (kd === 'bulkhead') { const W = num(s[0], 0.3); K.add(box(W, W * 0.5, 0.05, 'plasticDark', 'housing IP65'), 0, W * 0.4, 0); K.add(box(W * 0.88, W * 0.4, 0.03, 'glass', 'polycarbonate cover'), 0, W * 0.4, 0.04); const gs = []; for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) gs.push(GB(0.006, 0.006, 0.002, (i - 4.5) * W * 0.08, W * 0.4 + (j - 1) * W * 0.11, 0.027)); led(gs, '30 LEDs'); [-0.3, 0, 0.3].forEach((f) => K.add(box(0.006, W * 0.46, 0.01, 'plasticDark', 'guard bar'), f * W, W * 0.4, 0.062)); cone(0, W * 0.4, 0.05, 0.16, 70, v3(0, -0.2, 1), W * 0.2); K.L(0, W * 0.8, 0, 'LED bulkhead, 30 LEDs, IP65'); K.port('supply', 0, W * 0.65, 0, 0, 1, 0); }
    else { const W = num(s[0], 0.35), y = 0.12; K.add(box(W, W * 0.46, 0.045, 'whitePaint', 'housing with battery'), 0, y + W * 0.23, 0); K.S.add(glow(GB(W * 0.94, W * 0.4, 0.004, 0, y + W * 0.23, 0.024), '#17a05a', 'lit exit sign (ISO 7010 green)', 1, 0.5)); const w = []; { const X = -W * 0.2, Y = y + W * 0.23, u = W * 0.1, lim = (a, b, c, d, t) => { const l = Math.hypot(c - a, d - b), g = GB(l * u + t * 0.6, t, 0.003); g.rotateZ(Math.atan2(d - b, c - a)); g.translate(X + ((a + c) / 2) * u, Y + ((b + d) / 2) * u, 0.0275); w.push(g); }; w.push(GC(u * 0.22, 0.003, 'z', X + 0.45 * u, Y + 1.35 * u, 0.0275, 18)); lim(0.3, 0.95, -0.1, 0.1, u * 0.42); lim(0.3, 0.85, 0.85, 0.5, u * 0.2); lim(0.2, 0.85, -0.5, 0.75, u * 0.2); lim(-0.5, 0.75, -0.7, 0.35, u * 0.18); lim(-0.1, 0.1, 0.45, -0.35, u * 0.26); lim(0.45, -0.35, 0.3, -1.1, u * 0.22); lim(-0.1, 0.1, -0.5, -0.6, u * 0.26); lim(-0.5, -0.6, -1.2, -0.7, u * 0.22); const ax = W * 0.17; w.push(GB(W * 0.2, W * 0.045, 0.003, ax, Y, 0.0275)); [-1, 1].forEach((sg) => { const g = GB(W * 0.12, W * 0.045, 0.003); g.rotateZ(sg * 0.75); g.translate(ax + W * 0.075, Y - sg * W * 0.036, 0.0275); w.push(g); }); } K.S.add(MG(w, 'white', 'running man + arrow')); K.add(box(0.02, 0.02, 0.01, 'green', 'battery-charged lamp'), W * 0.4, y - 0.004, 0); [-1, 1].forEach((sg) => K.add(cyl(0.004, 0.12, 'y', 'steel', 'suspension rod', 10), sg * W * 0.35, y + W * 0.46 + 0.06, 0)); K.L(0, y + W * 0.55, 0, 'emergency exit light: battery inside for 1–3 hours'); K.port('supply', 0, y + W * 0.46, 0, 0, 1, 0); }
    if (beam) K.anims.push(); return K.out();
  };

  // ================= Electrical set, part 2 (from K's images): SF6 breakers, GIS bay =================
  Object.assign(MDEF, { ptfe: [0xf3f1ea, 0, 0.5], silver: [0xdfe3e6, 0.85, 0.25], brownP: [0x4a2a20, 0.05, 0.35], greyP: [0x7f96a0, 0.05, 0.45], gisP: [0xe8e0c8, 0.15, 0.5], barrier: [0x2b2b2e, 0, 0.6], barrierP: [0xf2f2ee, 0, 0.6], absorb: [0x7c2340, 0, 0.9], ctCore: [0x5a7a4c, 0.3, 0.6], livO: [0xd9792b, 0.5, 0.4], livB: [0x2f7fc0, 0.5, 0.4], insG: [0x8fc77f, 0, 0.6] });
  const seg01 = (u, a, b) => (u <= a ? 0 : u >= b ? 1 : ez((u - a) / (b - a)));
  // hollow insulator with alternating sheds along y from 0 to h, outer radius r0 (bottom) → r1 (top)
  const hollowIns = (h, r0, r1, wall, k, cut, o) => { o = o || {}; const n = Math.max(4, Math.round(h / (o.pitch || 0.045))), p = h / n, sh = o.shed || 0.055, P = [[r0 - wall, 0]], rr = (y) => r0 + ((r1 - r0) * y) / h; for (let i = 0; i < n; i++) { const y = i * p, r = rr(y), q = r + sh * (i % 2 ? 0.62 : 1); P.push([r, y], [r, y + p * 0.16], [q, y + p * 0.3], [q, y + p * 0.4], [r * 1.02, y + p * 0.8]); } P.push([r1, h], [r1 - wall, h]); const g = revCut(P, k, (o.name || 'insulator') + ', ' + n + ' sheds', cut || 'none', 30, o.sec || k); g.userData.n = n; return g; };
  const ribFlange = (r, h, k, nm) => { const g = new THREE.Group(); g.name = nm; g.add(put(cyl(r, h, 'y', k, nm, 30), 0, h / 2, 0), put(cyl(r * 1.22, h * 0.22, 'y', k, nm + ' plate', 30), 0, h * 0.11, 0)); const gs = []; for (let i = 0; i < 8; i++) { const b = GB(r * 0.24, h * 0.72, 0.012, r * 1.06, h * 0.5, 0); b.rotateY((i / 8) * TAU); gs.push(b); } g.add(MG(gs, k, 'ribs')); return g; };

  /* SF6 puffer interrupter, vertical, y = 0 at the closed main contact; 145 kV size at k = 1. opn(u): 0 closed … 1 open (clip Moving parts).
     Order as in the drawing: main contacts part after 30 mm, arcing contacts after 50 mm, arc blown out by the compressed gas before the end of the 130 mm stroke. */
  const IST = 0.13;
  const interrupter = (K, G, k, cut, opn, o) => {
    o = o || {}; const I = new THREE.Group(); I.name = o.name || 'SF6 puffer interrupter'; I.scale.setScalar(k); G.add(I); const c = cut ? 'half' : 'none', up = o.up || 0.34, dn = o.dn || 0.62, seg = 30, FX = o.fk || 'livO', MV = o.mk || 'livB';
    // fixed side
    I.add(revCut([[0, 0.17], [0.03, 0.17], [0.034, 0.2], [0.03, 0.24], [0.03, up], [0, up]], FX, 'contact support', c, seg, FX)); I.add(revCut([[0.03, 0.17], [0.084, 0.125], [0.084, 0.1], [0.074, 0.1], [0.03, 0.145]], FX, 'contact carrier', c, seg, FX));
    { const gs = [], n = 24; for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU; if (cut && Math.sin(a) > 0) continue; const f = GB(0.008, 0.135, 0.016, 0.079, 0.045, 0), tip = GB(0.013, 0.02, 0.016, 0.0775, -0.02, 0); [f, tip].forEach((g) => { g.rotateY(-a); gs.push(g); }); } I.add(MG(gs, FX, 'fixed main contact, 24 fingers')); }
    I.add(revCut([[0, -0.05], [0.006, -0.05], [0.011, -0.044], [0.011, 0.17], [0, 0.17]], FX, 'fixed arcing contact (pin)', 'none', 16)); I.add(put(cyl(0.0113, 0.02, 'y', 'dark', 'tungsten-copper tip', 16), 0, -0.037, 0));
    // piston and lower contact (fixed)
    I.add(revCut([[0.023, -0.24], [0.0755, -0.24], [0.0755, -0.262], [0.032, -0.262], [0.032, -dn + 0.02], [0.023, -dn + 0.02]], FX, 'piston (fixed)', c, seg, FX)); I.add(revCut([[0.0865, -0.3], [0.096, -0.29], [0.096, -dn + 0.03], [0.0865, -dn + 0.03]], FX, 'lower contact (current collector)', c, seg, FX)); I.add(revCut([[0.022, -dn], [0.11, -dn], [0.11, -dn + 0.03], [0.022, -dn + 0.03]], FX, 'contact base', c, seg, FX));
    // moving side
    const M = new THREE.Group(); M.name = 'moving contact with puffer cylinder'; I.add(M); M.add(revCut([[0.04, -0.06], [0.0855, -0.06], [0.0855, -0.36], [0.0785, -0.36], [0.0785, -0.082], [0.04, -0.072]], MV, 'puffer cylinder', c, seg, MV), revCut([[0.048, -0.06], [0.0705, -0.06], [0.0705, -0.004], [0.066, 0], [0.048, 0]], 'silver', 'moving main contact (silvered)', c, seg, MV), revCut([[0.034, -0.062], [0.047, -0.062], [0.047, 0.02], [0.036, 0.11], [0.032, 0.11], [0.0135, 0.052], [0.0135, 0.032], [0.034, 0.004]], 'ptfe', 'PTFE nozzle', c, seg, 'insG'), revCut([[0.0122, -dn - 0.1], [0.02, -dn - 0.1], [0.02, -0.02], [0.018, 0.0], [0.0115, 0.0], [0.0115, -0.02], [0.0122, -0.025]], MV, 'moving arcing contact + drive tube', c, seg, MV));
    { const gs = []; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; if (cut && Math.sin(a) > 0.1) continue; const g = GB(0.022, 0.008, 0.006, 0.03, -0.067, 0); g.rotateY(-a); gs.push(g); } M.add(MG(gs, MV, 'gas ports (open between the ribs)')); }
    K.solid.push(M); K.anims.push(mover(M, { clip: 'moving', pos: (u) => [0, -IST * opn(u), 0] }, 240));
    // arc from the pin tip to the moving arcing contact, then gas blast
    const arcOn = (u) => { const d = IST * opn(u), op = opn(u + 0.002) > opn(u); return op && d > 0.05 && d < 0.112 ? d - 0.05 : 0; }, A = new THREE.Group(); A.name = 'arc'; A.position.set(0, -0.05, 0); { const z = [0, 0.5, -0.55, 0.6, -0.4, 0.35, 0], pts = z.map((v, i) => v3(v * 0.007, -i / (z.length - 1), 0)), gs = []; for (let i = 1; i < pts.length; i++) { const d = pts[i].clone().sub(pts[i - 1]), g = new THREE.CylinderGeometry(0.0046, 0.0046, d.length(), 7); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), d.clone().normalize())); const m = pts[i].clone().add(pts[i - 1]).multiplyScalar(0.5); g.translate(m.x, m.y, m.z); gs.push(g); } A.add(glow(merge(gs), '#b9a2ff', 'arc', 1, 1)); } I.add(A); A.scale.setScalar(1e-3); K.anims.push(mover(A, { clip: 'moving', abs: true, scale: (u) => { const l = arcOn(u); return l ? [1, l, 1] : 0; } }, 480));
    { const d = new THREE.Group(); d.name = 'compressed gas flow'; I.add(d); [-1, 1].forEach((s) => K.anims.push(flowDots(d, [v3(s * 0.06, -0.21, 0), v3(s * 0.035, -0.14, 0), v3(s * 0.024, -0.1, 0), v3(s * 0.008, -0.06, 0), v3(s * 0.012, -0.01, 0), v3(s * 0.03, 0.07, 0)], LINC('#ffe27a'), LINC('#ff9d4a'), 3, 0.0042, 0.024, 'compressed gas', 5))); d.scale.setScalar(1e-3); K.anims.push(mover(d, { clip: 'moving', abs: true, scale: (u) => (opn(u + 0.002) > opn(u) && IST * opn(u) > 0.045 ? 1 : 0) }, 480)); }
    I.userData = { M, up, dn }; return I;
  };
  /* ---------- outdoor SF6 circuit breaker: live tank (interrupter on top of the insulator) or dead tank (interrupter in an earthed tank) ---------- */
  const springCoil = (len, r, n, w, nm) => { const P = []; for (let i = 0; i <= n * 10; i++) { const a = (i / 10) * TAU; P.push(v3(r * Math.cos(a), (len * i) / (n * 10), r * Math.sin(a))); } return mesh(sweep(P, w, 6), 'spring', nm); };
  const CBO = (u) => (u < 0.1 ? 0 : u < 0.4 ? seg01(u, 0.1, 0.34) : u < 0.72 ? 1 : 1 - seg01(u, 0.72, 0.84));
  // spring drive behind an open door: closing spring, opening spring, charging motor, coils; inner box w × h × d, centre given
  const springDrive = (K, x, y, z, w, h, d, ry) => { const g = new THREE.Group(); g.name = 'spring drive mechanism'; const t = 0.004; g.add(put(box(w, h, t, 'ral7035', 'cubicle back'), 0, 0, -d / 2)); [-1, 1].forEach((s) => g.add(put(box(t, h, d, 'ral7035', 'cubicle side'), (s * w) / 2, 0, 0), put(box(w, t, d, 'ral7035', 'cubicle plate'), 0, (s * h) / 2, 0))); const dr = new THREE.Group(); dr.name = 'cubicle door (open)'; dr.position.set(w / 2, 0, d / 2); dr.add(put(box(w, h, t, 'ral7035', 'door'), -w / 2, 0, 0), put(cyl(0.04, 0.008, 'z', 'glass', 'window', 20), -w * 0.25, h * 0.36, 0.004)); dr.rotation.y = 1.9; g.add(dr); g.add(put(springCoil(h * 0.5, w * 0.12, 8, w * 0.02, 'closing spring'), -w * 0.27, -h * 0.36, 0), put(springCoil(h * 0.42, w * 0.085, 8, w * 0.016, 'opening spring'), w * 0.02, -h * 0.36, 0), put(cylX(w * 0.1, w * 0.3, 0, 'motor', 'charging motor', 20), w * 0.24, -h * 0.3, 0), put(cyl(w * 0.16, 0.02, 'z', 'steel', 'charging gear', 30), -w * 0.12, h * 0.25, d * 0.08), put(cyl(w * 0.05, 0.03, 'z', 'bronze', 'pinion', 16), w * 0.1, h * 0.25, d * 0.08), put(box(w * 0.1, h * 0.09, 0.05, 'copper', 'trip coil'), w * 0.28, h * 0.1, 0), put(box(w * 0.1, h * 0.09, 0.05, 'copper', 'closing coil'), w * 0.28, h * 0.24, 0)); const fl = new THREE.Group(); fl.name = 'position indicator'; fl.add(put(box(w * 0.14, h * 0.05, 0.004, 'green', 'OPEN = green'), 0, h * 0.06, 0), put(box(w * 0.14, h * 0.05, 0.004, 'red', 'CLOSED = red'), 0, 0, 0)); fl.position.set(w * 0.28, h * 0.4, d * 0.3); g.add(fl); K.anims.push(mover(fl, { clip: 'moving', pos: (u) => [0, -h * 0.06 * CBO(u), 0] }, 120)); g.rotation.y = ry || 0; K.add(g, x, y, z); return g; };
  B.sf6_breaker = (p, s, q) => {
    const dead = /dead/i.test(q.kind || ''), E0 = hvOf(Math.min(245, num(q.kv, 145))), E = E0.kv < 72 ? hvOf(72.5) : E0, f = E.h / 1.5, fr = Math.pow(f, 0.55), np = Math.max(1, Math.min(3, Math.round(num(q.poles, 3)))), cut = q.cutaway !== false, K = kit(1, 'SF6 circuit breaker'), ik = /sil|comp|poly/i.test(q.material || '') ? 'silicone' : dead ? 'greyP' : 'brownP';
    if (!dead) {
      const ph = { 72.5: 1.35, 145: 1.75, 245: 3.2 }[E.kv], hs = num(q.support, 2.2), bh = 0.24 * fr, bw = 0.3 * fr, yb = hs + bh, Lb = (np - 1) * ph + 0.75 * fr, hSup = E.h, hInt = 1.12 * f, r0 = 0.115 * fr, rI = 0.165 * fr, zs = (i) => (i - (np - 1) / 2) * ph;
      K.add(box(bw, bh, Lb, 'galv', 'base beam (drive shafts inside)'), 0, hs + bh / 2, 0); [-1, 1].forEach((sg) => { const z = np > 1 ? sg * ph * (np - 1) * 0.31 : sg * 0.2; K.add(box(0.2 * fr, hs, 0.14 * fr, 'galv', 'support column'), 0, hs / 2, z); K.add(box(1.1 * fr, 0.1, 0.24, 'galv', 'foot'), 0, 0.05, z); K.S.add(boltHeads([[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => v3(a * 0.48 * fr, 0.1, z + b * 0.08)), v3(0, 1, 0), 0.03, 'steel')); });
      for (let i = 0; i < np; i++) {
        const z = zs(i), C = new THREE.Group(), c = cut && i === np - 1, cc = c ? 'half' : 'none', nm = np > 1 ? ' L' + (i + 1) : ''; C.name = 'breaker pole' + nm; K.add(C, 0, yb, z); C.add(ribFlange(r0 * 1.25, 0.14 * fr, 'alu', 'base flange')); C.add(put(cyl(0.13 * fr, 0.07, 'y', 'alu', 'gear cover', 28), 0, -bh - 0.035, 0)); const y1 = 0.14 * fr; C.add(put(hollowIns(hSup, r0, r0 * 0.92, 0.022 * fr, ik, cc, { name: 'support insulator (phase to earth)', shed: 0.055 * fr }), 0, y1, 0)); const y2 = y1 + hSup, hm = 0.26 * fr;
        C.add(put(revCut([[r0 * 0.75, 0], [r0 * 1.3, 0], [r0 * 1.15, hm * 0.4], [rI * 1.5, hm * 0.62], [rI * 1.5, hm * 0.78], [rI * 1.22, hm * 0.82], [rI * 1.22, hm], [r0 * 0.75, hm]], 'alu', 'middle flange = lower terminal', cc, 32), 0, y2, 0)); C.add(boltRing('y', v3(0, y2 + hm * 0.7, 0), rI * 1.38, 12, 0.016 * fr, hm * 0.28, true)); if (c) { C.children[C.children.length - 1].visible = true; } const pad = (y, sg, n) => { C.add(put(box(0.28 * fr, 0.022, 0.15 * fr, 'alu', n), sg * (rI * 1.4 + 0.12 * fr), y, 0)); }; pad(y2 + hm * 0.7, -1, 'lower terminal pad');
        const y3 = y2 + hm; C.add(put(hollowIns(hInt, rI, rI * 0.95, 0.026 * fr, ik, cc, { name: 'interrupter porcelain', shed: 0.05 * fr, pitch: 0.036 }), 0, y3, 0)); const y4 = y3 + hInt; C.add(put(revCut([[rI * 0.6, 0], [rI * 1.28, 0], [rI * 1.28, 0.05 * fr], [rI * 1.1, 0.07 * fr], [rI * 1.1, 0.2 * fr], [rI * 0.8, 0.25 * fr], [0, 0.25 * fr], [0, 0.22 * fr], [rI * 0.75, 0.22 * fr], [rI * 0.95, 0.18 * fr], [rI * 0.95, 0.04 * fr], [rI * 0.6, 0.03 * fr]], 'alu', 'top flange = upper terminal', cc, 32), 0, y4, 0)); { const t = box(0.34 * fr, 0.024, 0.17 * fr, 'alu', 'upper terminal pad'); t.rotation.z = 0.35; C.add(put(t, rI * 0.9, y4 + 0.29 * fr, 0)); }
        if (c) { C.add(put(revCut(tube(0.045 * fr, rI * 0.86, 0.05 * fr, 0.17 * fr), 'absorb', 'absorbent (keeps the gas dry)', 'half', 30), 0, y4, 0)); const kI = fr * 1.12, yI = y3 + hInt * 0.56, dn = (yI - y2 - hm * 0.5) / kI, up = (y4 + 0.2 * fr - yI) / kI, I = interrupter(K, C, kI, true, CBO, { up, dn }); I.position.y = yI; const rod = new THREE.Group(); rod.name = 'insulating drive rod (moves)'; rod.add(put(cyl(0.03 * fr, hSup * 0.95, 'y', 'ptfe', 'insulating drive rod', 18), 0, y1 + hSup * 0.5, 0), put(cyl(0.022 * fr, 0.2 * fr, 'y', 'steel', 'rod end', 14), 0, y1 - 0.02, 0)); C.add(rod); K.anims.push(mover(rod, { clip: 'moving', pos: (u) => [0, -IST * kI * CBO(u), 0] }, 240)); C.add(fluidRev([[0, y3 * 1.0], [rI * 0.8, y3], [rI * 0.8, y4], [0, y4]], '#ffe27a', 0.14, 'SF6 gas', 'half'));
          const Yl = yb + yI, zz = z + rI + 0.05; K.L(rI * 1.8, yb + y4 + 0.13 * fr, z, 'absorbent'); K.L(rI * 1.4, Yl + 0.12 * kI, zz, 'fixed contacts: main + arcing'); K.L(-rI * 1.4, Yl + 0.02 * kI, zz, 'PTFE nozzle'); K.L(rI * 1.4, Yl - 0.16 * kI, zz, 'puffer cylinder (moves)'); K.L(-rI * 1.4, Yl - 0.27 * kI, zz, 'piston (fixed): compresses the gas'); K.L(r0 * 1.8, yb + y1 + hSup * 0.5, zz, 'insulating drive rod'); K.dots([v3(-0.4 * fr, yb + y2 + hm * 0.7, z + 0.1 * kI), v3(-0.09 * kI, yb + y2 + hm * 0.7, z + 0.1 * kI), v3(-0.09 * kI, Yl - 0.06 * kI, z + 0.02), v3(-0.075 * kI, Yl + 0.1 * kI, z + 0.02), v3(-0.02 * kI, Yl + 0.2 * kI, z + 0.04), v3(0, yb + y4 + 0.2 * fr, z + 0.06)], AMP.ac, AMP.ac, 1, 0.011 * fr, 0.06 * fr, 'main current', 2); const d = K.S.children[K.S.children.length - 1]; K.anims.push(mover(d, { clip: 'moving', scale: (u) => (CBO(u) > 0.3 ? 0 : 1) }, 240)); }
        K.port('line' + (np > 1 ? i + 1 : ''), rI * 0.9 + 0.16 * fr, yb + y4 + 0.35 * fr, z, 1, 0.4, 0); K.port('load' + (np > 1 ? i + 1 : ''), -rI * 1.4 - 0.26 * fr, yb + y2 + hm * 0.7, z, -1, 0, 0); if (i === 0) K.L(0, yb + y4 + 0.5 * fr, z, 'live-tank SF6 breaker, ' + E.nom + ' kV, ' + np + (np > 1 ? ' poles' : ' pole'));
      }
      springDrive(K, bw / 2 + 0.02 + 0.22, hs - 0.5, np > 1 ? 0 : 0, 0.62, 0.9, 0.44, Math.PI / 2); K.L(bw / 2 + 0.7, hs - 0.05, 0, 'spring drive: one spring opens, one closes'); K.add(box(0.05, 0.1, 0.1, 'dark', 'gas-density monitor'), bw / 2 + 0.03, hs + bh / 2, (np > 1 ? 0.5 : 0.1) * ph); return K.out();
    }
    // dead tank: current along x, poles along z; bushings lean out, outer poles also sideways
    const R = 0.27 * fr, t = 0.012 * fr, L = 1.75 * fr, ph = 0.78 * fr, hs = num(q.support, 1.75), yT = hs + R + 0.06, xb = 0.56 * fr, tilt = 0.24, hB = E.h * 1.12, zs = (i) => (i - (np - 1) / 2) * ph;
    for (let i = 0; i < np; i++) {
      const z = zs(i), c = cut && i === np - 1, T = new THREE.Group(), nm = np > 1 ? ' L' + (i + 1) : '', side = np === 3 ? (i - 1) * 0.34 : 0; T.name = 'earthed tank' + nm; K.add(T, 0, yT, z); const rn = R * 0.72;
      T.add(shellX(-L / 2, L / 2, R, t, [{ x: -xb, th: side, r: rn }, { x: xb, th: side, r: rn }, { x: -xb, th: Math.PI, r: R * 0.5 }, { x: xb, th: Math.PI, r: R * 0.5 }], 'alu', 'grounded tank', c)); [-1, 1].forEach((sg) => { T.add(revX(tube(R * 0.0 + (c ? 0 : 0), R * 1.16, Math.min(sg * L / 2, sg * (L / 2 + 0.03)), Math.max(sg * L / 2, sg * (L / 2 + 0.03))), 'galv', 'end cover', c ? 'half' : 'none')); T.add(revX(tube(R * 1.0, R * 1.16, Math.min(sg * (L / 2 - 0.03), sg * L / 2), Math.max(sg * (L / 2 - 0.03), sg * L / 2)), 'alu', 'tank flange', c ? 'half' : 'none')); if (!c) T.add(boltRing('x', v3(sg * L / 2, 0, 0), R * 1.09, 16, 0.016, 0.1, true)); const hh = new THREE.Group(); hh.name = 'hand hole (service opening)'; hh.position.set(sg * xb, -R * 0.94, 0); hh.add(put(revCut(tube(R * 0.5, R * 0.54, -0.1 * fr, 0.04 * fr), 'alu', 'hand-hole neck', c ? 'half' : 'none', 28), 0, 0, 0), put(cyl(R * 0.66, 0.03, 'y', 'galv', 'hand-hole cover', 28), 0, -0.11 * fr, 0), boltRing('y', v3(0, -0.11 * fr, 0), R * 0.6, 12, 0.013, 0.07, true)); T.add(hh);
        // bushing
        const Bq = new THREE.Group(); Bq.name = 'bushing ' + (sg < 0 ? 'line' : 'load') + nm; Bq.position.set(sg * xb, 0, 0); Bq.rotation.set(side, 0, -sg * tilt); T.add(Bq); const cc = c ? 'half' : 'none', hn = R * 0.8, hc = 0.34 * fr; Bq.add(put(revCut(tube(rn, rn + t, hn, hn + hc + 0.08), 'alu', 'bushing neck', cc, 30), 0, 0, 0)); Bq.add(put(revCut([[rn + t * 1.4, 0], [rn * 1.62, 0], [rn * 1.62, hc], [rn + t * 1.4, hc], [rn + t * 1.4, hc - 0.012], [rn * 1.56, hc - 0.012], [rn * 1.56, 0.012], [rn + t * 1.4, 0.012]], 'alu', 'current-transformer housing', cc, 34), 0, hn + 0.05, 0)); const nc = 4; for (let j = 0; j < nc; j++) Bq.add(put(revCut(tube(rn + t * 2.2, rn * 1.5, 0, (hc / nc) * 0.8), 'ctCore', 'current-transformer core ' + (j + 1), cc, 30, 'copper'), 0, hn + 0.05 + (hc * (j + 0.14)) / nc, 0)); const yi = hn + hc + 0.08; Bq.add(put(ribFlange(rn * 1.0, 0.08 * fr, 'alu', 'bushing flange'), 0, yi, 0)); if (c) { Bq.remove(Bq.children[Bq.children.length - 1]); Bq.add(put(revCut(tube(rn * 0.8, rn * 1.2, 0, 0.07 * fr), 'alu', 'bushing flange', 'half', 30), 0, yi, 0)); } const ins = hollowIns(hB, rn * 0.95, rn * 0.62, 0.02 * fr, ik, cc, { name: 'bushing insulator', shed: 0.045 * fr, pitch: 0.04 }); Bq.add(put(ins, 0, yi + 0.07 * fr, 0)); const yt = yi + 0.07 * fr + hB; Bq.add(put(cyl(rn * 0.72, 0.06 * fr, 'y', 'alu', 'top cap', 26), 0, yt + 0.03 * fr, 0), put(box(0.2 * fr, 0.018, 0.2 * fr, 'alu', 'terminal pad'), 0, yt + 0.075 * fr, 0)); if (c) { Bq.add(put(cyl(0.026 * fr, yt - 0.05, 'y', 'livO', 'conductor in the bushing', 18), 0, (yt + 0.05) / 2, 0), fluidRev([[0, hn], [rn * 0.9, hn], [rn * 0.55, yt], [0, yt]], '#ffe27a', 0.14, 'SF6 gas', 'half')); } const tp = v3(0, yt + 0.08 * fr, 0).applyEuler(Bq.rotation).add(v3(sg * xb, yT, z)); K.port((sg < 0 ? 'line' : 'load') + (np > 1 ? i + 1 : ''), tp.x, tp.y, tp.z, sg * 0.4, 1, 0); if (c) { if (sg > 0) { K.L(tp.x, tp.y - hB * 0.5, tp.z + 0.1, 'bushing, ' + ins.userData.n + ' sheds'); const tc = v3(0, hn + 0.2 * fr, 0).applyEuler(Bq.rotation).add(v3(sg * xb, yT, z)); K.L(tc.x + rn * 1.8, tc.y, tc.z, 'ring current transformers: 4 cores at each bushing'); } } if (sg < 0 && i === 0) K.L(0, tp.y + 0.15, z, 'dead-tank SF6 breaker, ' + E.nom + ' kV, ' + np + (np > 1 ? ' poles' : ' pole')); });
      if (c) { const kI = fr * 1.25, I0 = new THREE.Group(); I0.name = 'interrupter assembly'; I0.rotation.z = Math.PI / 2; T.add(I0); const up = 0.47 * fr / kI, dn = 0.62 * fr / kI, I = interrupter(K, I0, kI, true, CBO, { up, dn }); I.position.y = 0.12 * fr; [[-1, 'fixed-side'], [1, 'moving-side']].forEach(([sg, n]) => { T.add(revX([[0.03 * fr, sg * (L / 2)], [R * 0.62, sg * (L / 2)], [R * 0.36, sg * (xb + 0.12 * fr)], [0.03 * fr, sg * (xb + 0.12 * fr)]].map(([a, b]) => [a, b]), 'epoxy', n + ' support insulator', 'half', 0, 0, 'epoxy')); const sp = new THREE.Mesh(new THREE.SphereGeometry(0.075 * fr, 20, 14), mat('livO')); sp.name = 'conductor joint + field shield'; sp.position.set(sg * xb, 0, 0); T.add(sp); T.add(cylX(0.034 * fr, 0.2 * fr, sg * (xb + 0.06 * fr), 'livO', 'conductor', 18)); });
        const rod = new THREE.Group(); rod.name = 'insulating drive rod (moves)'; rod.add(cylX(0.018 * fr, L / 2 - 0.42 * fr + 0.25, L / 4 + 0.36 * fr, 'ptfe', 'insulating drive rod', 16)); T.add(rod); K.anims.push(mover(rod, { clip: 'moving', pos: (u) => [IST * kI * CBO(u), 0, 0] }, 240)); T.add(fluidXh(L * 0.985, R * 0.985, '#ffe27a', 0.14, 'SF6 gas')); const zz = z + R * 0.5; K.L(0, yT + R * 1.25, z, 'interrupter inside the earthed tank'); K.L(-0.12 * fr, yT - R * 0.75, zz, 'nozzle + arcing contacts'); K.L(0.2 * fr, yT + R * 0.6, zz, 'puffer cylinder (moves)'); K.L(-L / 2 + 0.1, yT - R * 0.9, zz, 'SF6 gas, about 6 bar'); const y = yT + 0.1 * fr; K.dots([v3(-xb, yT + R * 1.6, z + 0.05), v3(-xb, yT + 0.03, z + 0.09 * fr), v3(-0.25 * fr, yT + 0.05 * fr, z + 0.05 * fr), v3(-0.12 * fr, y, z + 0.02), v3(0.3 * fr, y, z + 0.02), v3(xb, yT + 0.03, z + 0.09 * fr), v3(xb, yT + R * 1.6, z + 0.05)], AMP.ac, AMP.ac, 1, 0.011 * fr, 0.06 * fr, 'main current', 2); const d = K.S.children[K.S.children.length - 1]; K.anims.push(mover(d, { clip: 'moving', scale: (u) => (CBO(u) > 0.3 ? 0 : 1) }, 240)); }
    }
    { const Lz = Math.max(0.5, (np - 1) * ph + 2 * R), w = 2 * xb * 0.9; hvStand(K, 0, 0, hs, w, Lz * 0.86); for (const sg of [-1, 1]) K.add(box(0.09, 0.08, Lz, 'galv', 'tank saddle beam'), sg * xb * 0.62, hs + 0.04, 0); const xc = L / 2 + 0.03 + 0.28 * fr; springDrive(K, xc + 0.06, yT - 0.42, 0, Math.min(1.1, Math.max(0.62, Lz * 0.6)), 1.0, 0.5, Math.PI / 2); K.add(box(0.3 * fr + 0.04, 0.2, Lz * 0.94, 'ral7035', 'linkage housing'), L / 2 + 0.16 * fr, yT, 0); K.L(xc + 0.4, yT + 0.25, 0, 'mechanism and control cubicle'); K.L(0, hs * 0.5, Lz * 0.45, 'support structure'); } return K.out();
  };
  // cylindrical shell along x with round openings {x, th (0 = up, towards +z), r}; half = only the z < 0 half with red cut faces
  function shellX(x0, x1, R, t, holes, k, name, half, secK) {
    const nx = Math.max(6, Math.round((x1 - x0) / 0.022)), nt = half ? 30 : 60, a0 = half ? Math.PI : 0, al = half ? Math.PI : TAU, pos = [], sec = [], dx = (x1 - x0) / nx, inH = (x, th) => holes.some((h) => Math.cos(th - h.th) > 0 && Math.hypot(x - h.x, R * Math.sin(th - h.th)) < h.r), P = (x, th, r) => [x, r * Math.cos(th), r * Math.sin(th)], quad = (A, a, b, c, d) => A.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nt; j++) { const xa = x0 + i * dx, xb = xa + dx, ta = a0 + (al * j) / nt, tb = a0 + (al * (j + 1)) / nt; if (inH((xa + xb) / 2, (ta + tb) / 2)) continue; quad(pos, P(xa, ta, R + t), P(xa, tb, R + t), P(xb, tb, R + t), P(xb, ta, R + t)); quad(pos, P(xa, ta, R), P(xb, ta, R), P(xb, tb, R), P(xa, tb, R)); }
    const mk = (A, kk, n) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, matD(kk)); m.name = n; return m; }, G = new THREE.Group(); G.name = name; G.add(mk(smoothN(pos), k, name)); { const a = G.children[0].geometry; a.computeVertexNormals(); const p = a.attributes.position, n = a.attributes.normal; for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i), l = Math.hypot(y, z), s = l > R + t / 2 ? 1 : -1; n.setXYZ(i, 0, (s * y) / l, (s * z) / l); } }
    if (half) { for (let i = 0; i < nx; i++) [0, Math.PI].forEach((th) => { const xa = x0 + i * dx, xb = xa + dx; if (inH((xa + xb) / 2, th)) return; quad(sec, P(xa, th, R), P(xb, th, R), P(xb, th, R + t), P(xa, th, R + t)); }); if (sec.length) G.add(mk(sec, secK || 'section', name + ' (cut face)')); } return G;
  }
  function smoothN(a) { return a; }
  function fluidXh(L, R, hex, op, nm) { const g = fluidRev([[0, -L / 2], [R, -L / 2], [R, L / 2], [0, L / 2]], hex, op, nm, 'half'); g.rotation.z = -Math.PI / 2; return g; }

  /* ---------- gas-insulated switchgear: one double-busbar cable bay, three phases in each enclosure, cut along the middle ----------
     Arrangement and numbers as in the maker's section drawing; bay width 0.8 m, depth about 4 m. */
  B.gis_bay = (p, s, q) => {
    const K = kit(1, 'GIS bay'), cut = q.cutaway !== false, W = 0.8, kv = hvOf(Math.min(145, num(q.kv, 145))), gk = 'gisP', OF = [[0.1, 0], [-0.055, 0.092], [-0.055, -0.092]], rc = 0.021, t = 0.012, yC = 0.78, x3 = 1.28, x7 = 2.5, xB = 0.7, y1 = 1.5, y2 = 2.22, xK = 3.36, half = cut;
    // timeline: breaker, disconnectors, earthing switches and back — the interlocked order
    const T = { cb: (u) => seg01(u, 0.04, 0.1) - seg01(u, 0.9, 0.94), d7: (u) => seg01(u, 0.14, 0.22) - seg01(u, 0.8, 0.87), d3: (u) => seg01(u, 0.25, 0.33) - seg01(u, 0.7, 0.78), w: (u) => seg01(u, 0.37, 0.43) - seg01(u, 0.6, 0.66), f: (u) => seg01(u, 0.46, 0.48) - seg01(u, 0.55, 0.59) };
    const vx = (xa, xb, y, R, holes, nm) => { const g = shellX(xa, xb, R, t, holes, gk, nm, half); K.add(g, 0, y, 0); return g; }, vy = (x, ya, yb, R, holes, nm) => { const g = shellX(ya, yb, R, t, holes, gk, nm, half); g.rotation.z = Math.PI / 2; K.add(g, x, 0, 0); return g; };
    // flange pair with barrier insulator; gas-tight = dark, gas-permeable = white
    const flY = (x, y, R, tight) => { const c = half ? 'half' : 'none'; K.add(revCut(tube(R, R + 0.055, -0.022, 0.022), 'alu', 'flange joint', c, 34), x, y, 0); K.add(revCut(tube(0, R, -0.012, 0.012), tight ? 'barrier' : 'barrierP', tight ? 'gas-tight barrier insulator' : 'gas-permeable insulator', c, 30, tight ? 'barrier' : 'barrierP'), x, y, 0); if (!half) K.S.add(boltRing('y', v3(x, y, 0), R + 0.035, 12, 0.014, 0.08, true)); }, flX = (x, y, R, tight) => { const c = half ? 'half' : 'none'; K.add(revX(tube(R, R + 0.055, -0.022, 0.022), 'alu', 'flange joint', c), x, y, 0); K.add(revX(tube(0, R, -0.012, 0.012), tight ? 'barrier' : 'barrierP', tight ? 'gas-tight barrier insulator' : 'gas-permeable insulator', c, 0, 0, tight ? 'barrier' : 'barrierP'), x, y, 0); };
    const cond = (pts, i, nm) => K.S.add(tubeAlong(pts, rc, 'livO', (nm || 'conductor') + ' L' + (i + 1), 0.05, 12));
    const Rb = 0.275, Rv = 0.215, Rn = 0.185;
    /* 1 · breaker tank with three interrupters */
    const xa = 0.98, xe = 2.82; vx(xa, xe, yC, Rb, [{ x: x3, th: 0, r: Rv }, { x: x7, th: 0, r: Rv }], 'circuit-breaker enclosure'); [[xa, 1], [xe, -1]].forEach(([x, sg]) => K.add(revX(tube(sg < 0 ? Rn * 0.8 : 0.07, Rb + 0.05, -0.02, 0.02), 'alu', 'end cover', half ? 'half' : 'none'), x, yC, 0));
    OF.forEach(([dy, dz], i) => { const G = new THREE.Group(); G.name = 'interrupter L' + (i + 1); G.rotation.z = -Math.PI / 2; K.add(G, 1.94, yC + dy, dz); const ks = 0.72; interrupter(K, G, ks, i === 1 && cut, T.cb, { up: 0.42, dn: 0.62, name: 'circuit-breaker interrupter L' + (i + 1) }); cond([v3(x3 - dy, yC + dy, dz), v3(1.94 - 0.6 * ks, yC + dy, dz)], i, 'breaker conductor'); cond([v3(1.94 + 0.4 * ks, yC + dy, dz), v3(x7 + dy, yC + dy, dz)], i, 'breaker conductor'); cond([v3(x7 + dy, yC + dy, dz), v3(xe - 0.1, yC + dy, dz)], i, 'earthing contact'); const rd = new THREE.Group(); rd.name = 'insulating drive rod L' + (i + 1); rd.add(cylX(0.012, 0.66, 0, 'ptfe', 'insulating drive rod', 12)); K.add(rd, 1.2, yC + dy * 0.6, dz * 0.6); rd.visible = true; K.anims.push(mover(rd, { clip: 'moving', pos: (u) => [-IST * ks * T.cb(u), 0, 0] }, 240)); });
    K.add(box(0.2, 0.34, 0.34, 'galv', 'drive gear housing'), 0.84, yC, 0); K.add(box(0.48, 1.05, W * 0.94, 'ral7035', '2 · spring drive with breaker control'), 0.26, 0.62, 0); K.add(box(0.36, 1.3, W * 0.94, 'ral7035', '14 · integrated local control cubicle'), 0.2, 1.82, 0); K.add(box(0.005, 0.5, 0.34, 'lcd', 'mimic diagram + bay controller'), 0.017, 2.05, 0); [1.08, 2.72].forEach((x) => { K.add(box(0.06, yC - Rb, 0.3, 'galv', 'support foot'), x, (yC - Rb) / 2, 0); K.add(box(0.2, 0.02, 0.42, 'galv', 'foot plate'), x, 0.01, 0); });
    /* left column: busbar disconnectors II (top) and I, busbars on the left */
    vy(x3, yC + Rb * 0.94, y2 + 0.3, Rv, [{ x: y1, th: 0, r: Rn }, { x: y2, th: 0, r: Rn }, { x: y1, th: Math.PI, r: 0.07 }, { x: y2, th: Math.PI, r: 0.07 }], 'busbar-disconnector enclosure'); flY(x3, yC + Rb + 0.1, Rv, true); flY(x3, (y1 + y2) / 2, Rv, false); K.add(revCut(tube(0.05, Rv + 0.05, -0.015, 0.015), 'alu', 'top cover', half ? 'half' : 'none', 34), x3, y2 + 0.3, 0);
    const xg0 = xB + 0.24, sw = (y, f, nm, num3) => { // sliding contacts between the column and the busbar
      vx(xB + 0.2, x3 - Rv * 0.96, y, Rn, [], nm + ' branch'); flX(xB + 0.27, y, Rn, true); OF.forEach(([dy, dz], i) => { cond([v3(x3 - dy, y + dy * 0.85, dz), v3(x3 - 0.1, y + dy * 0.85, dz)], i, 'fixed contact'); K.S.add(put(cylX(rc * 1.7, 0.09, 0, 'livO', 'contact shield', 16), x3 - 0.13, y + dy * 0.85, dz)); K.S.add(put(cylX(rc * 1.5, 0.06, 0, 'livO', 'busbar-side contact', 16), xB + 0.3, y + dy * 0.85, dz)); cond([v3(xB + 0.3, y + dy * 0.85, dz), v3(xB + dy * 0.0 + 0.0 + (i === 0 ? 0 : 0.0), y + dy * 0.85, dz * 1.0)], i, 'busbar tap'); const m = new THREE.Group(); m.name = nm + ' moving contact L' + (i + 1); m.add(cylX(rc * 0.95, 0.24, 0, 'silver', nm + ' moving contact', 16)); K.add(m, xB + 0.42 + (f ? 0 : 0.15), y + dy * 0.85, dz); if (f) K.anims.push(mover(m, { clip: 'moving', pos: (u) => [0.15 * f(u), 0, 0] }, 240)); }); K.add(box(0.12, 0.13, 0.13, 'galv', nm + ' drive'), x3 + Rv + 0.1, y, 0); K.add(cylX(0.05, 0.12, 0, 'alu', 'drive neck', 18), x3 + Rv + 0.02, y, 0); };
    sw(y1, T.d3, '3 · busbar disconnector I'); sw(y2, null, '5 · busbar disconnector II (open: spare busbar)');
    [[y1, '4 · busbar I (in service)'], [y2, '6 · busbar II']].forEach(([y, nm]) => { const zL = cut ? 0.0 : W / 2, g = shellX(-W / 2, zL, 0.25, t, [{ x: 0, th: 1.5 * Math.PI, r: Rn }], gk, nm + ' enclosure', false); g.rotation.y = -Math.PI / 2; K.add(g, xB, y, 0); K.add(put(revCut(tube(0.25, 0.262, 0, 0.002), 'section', nm + ' (cut face)', 'none', 40), 0, 0, 0), xB, y, zL).rotation.x = Math.PI / 2; OF.forEach(([dy, dz], i) => { const c = cyl(rc * 1.25, cut ? W / 2 + 0.12 : W, 'z', 'livO', nm + ' conductor L' + (i + 1), 18); K.add(c, xB, y + dy * 0.85, 0); c.position.x = xB + (i === 0 ? 0 : i === 1 ? 0.09 : -0.09); c.position.z = cut ? -W / 4 + 0.06 : 0; }); K.add(cyl(0.25 + 0.05, 0.03, 'z', 'alu', 'busbar flange', 36), xB, y, -W / 2); });
    OF.forEach(([dy, dz], i) => cond([v3(x3 - dy, yC + dy, dz), v3(x3 - dy, y2 + 0.2, dz)], i, 'riser'));
    /* earthing switches: pins that slide from the earthed wall to the conductor */
    const es = (x, y, dir, f, nm, gap, sx) => { const g = new THREE.Group(), v = v3(...dir); g.name = nm; g.position.set(x, y, 0); g.quaternion.setFromUnitVectors(v3(0, -1, 0), v); K.S.add(g); g.add(put(revCut(tube(0.0, 0.135, 0, 0.14), 'alu', nm + ' housing', half && Math.abs(dir[0]) < 0.5 ? 'half' : 'none', 24), 0, 0.02, 0), put(box(0.13, 0.12, 0.15, f === T.f ? 'red' : 'galv', nm + ' drive'), 0, 0.22, 0)); OF.forEach(([a, b], i) => { const m = new THREE.Group(); m.name = nm + ' pin L' + (i + 1); const l = 0.16; m.add(cyl(0.011, l, 'y', 'copper', nm + ' pin', 12)); m.position.set((sx || -1) * a, 0.02 + l / 2 - 0.02, b); g.add(m); K.anims.push(mover(m, { clip: 'moving', pos: (u) => [0, -gap * f(u), 0] }, 240)); }); };
    es(x3, y2 + 0.315, [0, -1, 0], T.w, '8 · work-in-progress earthing switch', 0.15); es(xe + 0.03, yC, [-1, 0, 0], T.w, '9 · work-in-progress earthing switch', 0.15);
    /* right column: CT, feeder disconnector, high-speed earthing switch, VT, cable */
    vy(x7, yC + Rb * 0.94, y2 + 0.24, Rv, [{ x: y2, th: Math.PI, r: Rn }, { x: y2, th: 0, r: 0.09 }], 'feeder enclosure'); flY(x7, yC + Rb + 0.1, Rv, true); flY(x7, y1 + 0.28, Rv, false); K.add(revCut(tube(0.0, Rv + 0.05, -0.015, 0.015), 'alu', 'top cover', half ? 'half' : 'none', 34), x7, y2 + 0.24, 0);
    for (let j = 0; j < 4; j++) K.add(revCut(tube(0.158, 0.205, 0, 0.065), 'ctCore', '11 · current-transformer core ' + (j + 1), half ? 'half' : 'none', 32, 'copper'), x7, y1 - 0.2 + j * 0.085, 0); K.add(box(0.14, 0.22, 0.2, 'galv', 'CT terminal box'), x7 - Rv - 0.08, y1 - 0.06, 0);
    OF.forEach(([dy, dz], i) => { const X = x7 + dy; cond([v3(X, yC + dy, dz), v3(X, y2 - 0.26, dz)], i, 'feeder conductor'); K.S.add(put(cyl(rc * 1.7, 0.08, 'y', 'livO', 'contact shield', 16), X, y2 - 0.26, dz)); K.S.add(put(cyl(rc * 1.6, 0.07, 'y', 'livO', 'contact shield', 16), X, y2 - 0.07, dz)); const m = new THREE.Group(); m.name = '7 · feeder disconnector moving contact L' + (i + 1); m.add(cyl(rc * 0.95, 0.24, 'y', 'silver', '7 · feeder-disconnector moving contact', 16)); K.add(m, X, y2 - 0.165, dz); K.anims.push(mover(m, { clip: 'moving', pos: (u) => [0, 0.15 * T.d7(u), 0] }, 240)); const yo = y2 + dy * 0.85; cond([v3(X, y2 - 0.07, dz), v3(X, yo, dz), v3(xK + (i === 0 ? 0 : i === 1 ? 0.12 : -0.12), yo, dz * 1.25)], i, 'outgoing conductor'); });
    vx(x7 + Rv * 0.96, xK - 0.27, y2, Rn, [], 'connecting enclosure'); flX(x7 + Rv + 0.16, y2, Rn, true); es(x7 - Rv - 0.02, y2, [1, 0, 0], T.f, '10 · make-proof earthing switch (high speed)', 0.17, 0.85);
    const Rk = 0.3, yk0 = 0.98; vy(xK, yk0, y2 + 0.28, Rk, [{ x: y2, th: 0, r: Rn }], '13 · cable-connection enclosure'); flY(xK, y2 + 0.28, Rk, true); K.add(revCut(tube(0.0, Rk + 0.06, -0.02, 0.02), 'alu', 'cable entry plate', half ? 'half' : 'none', 36), xK, yk0, 0);
    OF.forEach(([dy, dz], i) => { const X = xK + (i === 0 ? 0 : i === 1 ? 0.12 : -0.12), Z0 = i === 0 ? -0.1 : 0.06 * (i === 1 ? 1 : 1), yo = y2 + dy * 0.85; cond([v3(X, yo, dz * 1.25), v3(X, yo - 0.12, Z0), v3(X, yk0 + 0.74, Z0)], i, 'cable contact'); K.add(revCut([[0, 0], [0.075, 0], [0.03, 0.7], [0, 0.7]], 'epoxy', '13 · cable sealing end L' + (i + 1), 'none', 24), X, yk0 + 0.06, Z0); K.add(revCut([[0, -0.3], [0.035, -0.3], [0.062, 0], [0, 0]], 'galv', 'cable gland cone L' + (i + 1), 'none', 22), X, yk0 - 0.02, Z0); K.add(cyl(0.034, yk0 - 0.3, 'y', 'pvcB', 'HV cable L' + (i + 1), 18), X, (yk0 - 0.3) / 2, Z0); });
    { const yv = y2 + 0.3; K.add(revCut([[Rk, 0], [Rk + t, 0], [Rk + t, 0.5], [0.2, 0.66], [0, 0.66], [0, 0.645], [0.19, 0.645], [Rk, 0.49]], gk, '12 · voltage-transformer enclosure', half ? 'half' : 'none', 36), xK, yv, 0); OF.forEach(([dy, dz], i) => { const X = xK + (i === 0 ? 0 : i === 1 ? 0.13 : -0.13), Z0 = i === 0 ? -0.12 : 0.03; K.add(revCut(tube(0.03, 0.07, 0, 0.17), 'copper', 'VT primary winding L' + (i + 1), 'none', 24), X, yv + 0.22, Z0); K.add(box(0.03, 0.32, 0.03, 'lam', 'VT core'), X, yv + 0.31, Z0); K.add(box(0.17, 0.03, 0.03, 'lam', 'VT core yoke'), X, yv + 0.46, Z0); cond([v3(X, y2 + dy * 0.85, dz * 1.25), v3(X, y2 + 0.2, Z0), v3(X, yv + 0.22, Z0)], i, 'VT connection'); }); K.add(box(0.2, 0.06, 0.16, 'galv', 'VT terminal box'), xK, yv + 0.69, 0); }
    /* current while closed */
    OF.forEach(([dy, dz], i) => { if (cut && i === 2) return; const z = dz + rc + 0.012, yb = y1 + dy * 0.85, X7 = x7 + dy; K.dots([v3(xB + 0.05, yb, z), v3(x3 - dy, yb, z), v3(x3 - dy, yC + dy, z), v3(X7, yC + dy, z + 0.05), v3(X7, y2 + dy * 0.85, z), v3(xK - 0.12, y2 + dy * 0.85, z)], AMP.ac, AMP.ac, 1, 0.011, 0.08, 'current L' + (i + 1), 3); const d = K.S.children[K.S.children.length - 1]; K.anims.push(mover(d, { clip: 'moving', scale: (u) => (T.cb(u) > 0.3 ? 0 : 1) }, 240)); });
    const zl = 0.3; [['1 · circuit breaker', 1.94, yC - 0.42], ['2 · spring drive', 0.26, 0.0], ['14 · local control cubicle', 0.2, 2.55], ['4 · busbar I', xB - 0.15, y1 - 0.34], ['6 · busbar II', xB - 0.1, y2 + 0.34], ['3 · busbar disconnector I', x3 - 0.25, y1 - 0.28], ['5 · busbar disconnector II', x3 - 0.28, y2 - 0.28], ['8 · earthing switch', x3, y2 + 0.66], ['9 · earthing switch', xe + 0.42, yC - 0.12], ['10 · high-speed earthing switch', x7 - 0.45, y2 + 0.2], ['7 · feeder disconnector', x7 + 0.1, y2 - 0.18], ['11 · current transformer', x7 + 0.1, y1 - 0.1], ['12 · voltage transformer', xK, y2 + 1.1], ['13 · cable sealing ends', xK + 0.3, 1.4]].forEach(([n, x, y]) => K.L(x, y, zl, n)); K.L(1.9, 3.3, 0, 'GIS bay ' + kv.nom + ' kV: double busbar, three phases in one enclosure, 0.8 m wide'); K.port('cable', xK, 0, 0, 0, -1, 0); K.port('busbar1', xB, y1, -W / 2, 0, 0, -1); K.port('busbar2', xB, y2, -W / 2, 0, 0, -1);
    K.g.children[0].position.x = -1.85; K.sub.forEach((l) => (l.local.x -= 1.85)); Object.values(K.mports).forEach((m) => (m.pos.x -= 1.85)); return K.out();
  };

  // ================= Electrical set, part 2: synchronous generator (5 MVA class) and direct-drive wind turbine =================
  Object.assign(MDEF, { genG: [0x1f6b4a, 0.25, 0.5], coilW: [0xf2ecdc, 0, 0.7], fieldR: [0xb5342c, 0.15, 0.5], gelW: [0xeef1f3, 0.05, 0.4], magnetK: [0x3c4148, 0.6, 0.4], nacB: [0x2369ad, 0.25, 0.45], castW: [0xd5dade, 0.35, 0.5] });
  /* brushless salient-pole synchronous generator, shaft along x, drive end at −x. Every pole, slot, coil and diode is a real one:
     speed = 120 f / poles, slots = 3 phases × poles × 6 (4 poles) or × 4 (6 and 8 poles) */
  B.synchronous_generator = (p, s, q) => {
    const kva = num(q.kva, 5000), k = Math.pow(kva / 5000, 0.3), kv = num(q.kv, 13.8), hz = num(q.hz, 60), np = [4, 6, 8].reduce((a, c) => (Math.abs(c - num(q.poles, 4)) < Math.abs(a - num(q.poles, 4)) ? c : a)), spp = np === 4 ? 6 : 4, ns = 3 * np * spp, K = kit(k, 'synchronous generator'), cut = q.cutaway !== false, fk = q.color === 'green' ? 'genG' : 'engineG';
    const fr = np === 4 ? 1 : np === 6 ? 1.12 : 1.24, Rb = 0.43 * fr, Rs = Rb + 0.095, Rc = 0.63 * fr + 0.02, Rf = Rc + 0.1, Lc = 1.08 / fr, yc = Rf + 0.14, xL = -Lc / 2, xR = Lc / 2, xe0 = xL - 0.5, xe1 = xR + 0.44, qc = cut ? 'quarter' : 'none', rpm = (120 * hz) / np, open = (a) => cut && a > 0.001 && a < Math.PI / 2 - 0.001;   // a: 0 = up, π/2 = towards +z
    const at = (x, r, a) => v3(x, yc + r * Math.cos(a), r * Math.sin(a));
    /* stator: back iron, teeth, two coil sides in each slot, diamond end turns */
    K.add(revXT(tube(Rs, Rc, xL, xR), 'lam', 'stator core (laminated)', qc, 0, 0, 0, 'lam'), 0, yc, 0); { const rib = [], teeth = [], bars = [], wd = []; for (let i = 1; i < 5; i++) { const x = xL + (i * Lc) / 5; rib.push(x); } const pw = (TAU * Rb) / ns, tw = pw * 0.5; for (let i = 0; i < ns; i++) { const a = ((i + 0.5) / ns) * TAU, at2 = (i / ns) * TAU; const R1 = (g, r, ang) => { g.translate(0, r, 0); g.rotateX(ang); return g; }; if (!open(at2)) teeth.push(R1(GB(Lc, Rs - Rb + 0.004, tw), (Rs + Rb) / 2, at2)); if (!open(a)) { bars.push(R1(GB(Lc + 0.1, 0.04, pw * 0.42), Rb + 0.028, a), R1(GB(Lc + 0.1, 0.04, pw * 0.42), Rb + 0.073, a)); wd.push(R1(GB(Lc, 0.006, pw * 0.44), Rb + 0.004, a)); } }
      const G = new THREE.Group(); G.name = 'stator winding, ' + ns + ' slots'; G.position.y = yc; G.add(MG(teeth, 'lam', ns + ' stator teeth'), MG(bars, 'coilW', ns + ' slots × 2 coil sides'), MG(wd, 'epoxy', 'slot wedges')); K.S.add(G); rib.forEach((x) => K.add(revXT(tube(Rb + 0.002, Rc + 0.001, x - 0.004, x + 0.004), 'dark', 'cooling-air duct', qc), 0, yc, 0));
      const pitch = Math.round((ns / np) * 5 / 6), ends = []; [-1, 1].forEach((sg) => { for (let i = 0; i < ns; i++) { const a0 = ((i + 0.5) / ns) * TAU, a1 = a0 + (pitch / ns) * TAU, am = (a0 + a1) / 2, x0 = (sg * Lc) / 2 + sg * 0.05, xt = x0 + sg * 0.2; if (cut) { const n = (v) => ((v % TAU) + TAU) % TAU; if (open(n(a0)) || open(n(a1)) || open(n(am))) continue; } const A = (x, r, a) => v3(x, r * Math.cos(a), r * Math.sin(a)); ends.push(sweep([A(x0 - sg * 0.03, Rb + 0.028, a0), A(x0 + sg * 0.02, Rb + 0.03, a0), A(x0 + sg * 0.1, Rb + 0.045, (a0 * 3 + a1) / 4), A(xt - sg * 0.02, Rb + 0.055, am - 0.01), A(xt, Rb + 0.066, am), A(xt - sg * 0.02, Rb + 0.08, am + 0.01), A(x0 + sg * 0.1, Rb + 0.08, (a0 + a1 * 3) / 4), A(x0 + sg * 0.02, Rb + 0.073, a1), A(x0 - sg * 0.03, Rb + 0.073, a1)], pw * 0.21, 5)); } }); const e = MG(ends, 'coilW', 'end turns: coil pitch ' + pitch + ' slots'); e.position.y = yc; K.S.add(e); K.L(xL - 0.1, yc + Rs * 0.2, Rs + 0.06, 'stator: ' + ns + ' slots, ' + ns + ' coils, pitch ' + pitch); }
    /* frame, end brackets, feet */
    K.add(revXT(tube(Rf - 0.014, Rf, xe0, xe1), fk, 'frame', qc), 0, yc, 0); for (let i = 0; i < 5; i++) { const x = xL + 0.02 + (i * (Lc - 0.04)) / 4; K.add(revXT(tube(Rc, Rf - 0.014, x - 0.008, x + 0.008), fk, 'frame rib', qc), 0, yc, 0); } const rs = 0.085; [[xe0, 1], [xe1, -1]].forEach(([x, d]) => { K.add(revXT([[rs * 1.75, x], [Rf, x], [Rf, x + d * 0.025], [rs * 2.1, x + d * 0.025], [rs * 2.1, x + d * 0.09], [rs * 1.75, x + d * 0.09]].map((v) => v).sort(() => 0), fk, 'end bracket', qc), 0, yc, 0); K.add(revXT(tube(rs * 1.0, rs * 1.25, x - 0.03 + d * 0.04, x + 0.03 + d * 0.04), 'steel', 'bearing inner ring', qc, 0, 0, 0, 'steel'), 0, yc, 0); K.add(revXT(tube(rs * 1.5, rs * 1.75, x - 0.03 + d * 0.04, x + 0.03 + d * 0.04), 'steel', 'bearing outer ring', qc, 0, 0, 0, 'steel'), 0, yc, 0); const bs = []; for (let i = 0; i < 13; i++) { const a = (i / 13) * TAU; if (open(a)) continue; const g = GC(rs * 0.125, 0.045, 'x', x + d * 0.04, yc + rs * 1.375 * Math.cos(a), rs * 1.375 * Math.sin(a), 12); bs.push(g); } K.S.add(MG(bs, 'ss', 'bearing rollers')); });
    [-1, 1].forEach((sz) => { [xL + 0.1, xR - 0.1].forEach((x) => { K.add(box(0.36, 0.035, 0.24, fk, 'foot'), x, 0.0175, sz * (Rf - 0.02)); [-0.15, 0.15].forEach((d) => K.add(box(0.02, yc - 0.36, 0.14, fk, 'foot rib'), x + d, (yc - 0.36) / 2, sz * (Rf - 0.09))); K.S.add(boltHeads([v3(x - 0.09, 0.035, sz * (Rf + 0.04)), v3(x + 0.09, 0.035, sz * (Rf + 0.04))], v3(0, 1, 0), 0.03, 'steel')); }); });
    { const n = 12, g = []; for (let i = 0; i < n; i++) { const y = -Rf * 0.62 + i * 0.03; g.push(GB(0.22, 0.012, 0.014, xe1 - 0.22, yc + y, Math.sqrt(Rf * Rf - y * y))); } K.S.add(MG(g, 'dark', 'air-inlet louvre')); }
    /* drive-end adapter with perforated guard, coupling hub */
    K.add(revXT(tube(Rf * 0.8, Rf * 0.82, xe0 - 0.3, xe0), fk, 'adapter guard', qc), 0, yc, 0); K.add(revXT(tube(Rf * 0.8, Rf * 0.92, xe0 - 0.32, xe0 - 0.3), fk, 'adapter ring', qc), 0, yc, 0); { const g = []; for (let i = 0; i < 44; i++) for (let j = 0; j < 4; j++) { const a = ((i + (j % 2) / 2) / 44) * TAU; if (open(a) || a > 5.9) continue; const d = GB(0.026, 0.002, 0.026); d.rotateY(Math.PI / 4); d.translate(xe0 - 0.26 + j * 0.065, Rf * 0.821, 0); d.rotateX(a); d.translate(0, yc, 0); g.push(d); } K.S.add(MG(g, 'dark', 'ventilation holes')); }
    /* rotor */
    const R = new THREE.Group(); R.name = 'rotor (turns)'; K.add(R, 0, yc, 0); const xend = xe1 + 0.62; R.add(revX([[0, xe0 - 0.34], [rs, xe0 - 0.34], [rs, xe0 + 0.1], [rs * 1.35, xe0 + 0.12], [rs * 1.7, xL - 0.12], [rs * 1.7, xR + 0.12], [rs * 1.35, xe1 - 0.1], [rs, xe1 - 0.08], [rs, xend], [0, xend]], 'steel', 'shaft', 'none')); R.add(cylX(rs * 1.9, 0.14, xe0 - 0.17, 'alu', 'coupling hub', 30), cylX(rs * 3, 0.035, xe0 - 0.3, 'alu', 'coupling flange', 36), boltRing('x', v3(xe0 - 0.3, 0, 0), rs * 2.5, 12, 0.026, 0.09, true));
    const gap = 0.008, Ro = Rb - gap, span = (TAU / np) * 0.7, coilN = 16; for (let i = 0; i < np; i++) { const P = new THREE.Group(); P.name = 'pole ' + (i + 1) + (i % 2 ? ' (S)' : ' (N)'); P.rotation.x = ((i + 0.5) / np) * TAU; R.add(P); const hw = Ro * Math.sin(span / 2), bw = hw * 0.62, ys = Ro * Math.cos(span / 2) - 0.03, sh = new THREE.Shape(); sh.moveTo(-hw, ys); for (let j = 0; j <= 12; j++) { const a = -span / 2 + (span * j) / 12; sh.lineTo(Ro * Math.sin(a), Ro * Math.cos(a)); } sh.lineTo(hw, ys); sh.closePath(); const ge = new THREE.ExtrudeGeometry(sh, { depth: Lc * 0.99, bevelEnabled: false }); ge.rotateY(Math.PI / 2); ge.scale(1, 1, -1); ge.translate(-Lc * 0.495, 0, 0); { const idx = ge.attributes.position; for (let a = 0; a < idx.count; a += 3) { for (const at of [ge.attributes.position, ge.attributes.normal, ge.attributes.uv]) { const n = at.itemSize; for (let c = 0; c < n; c++) { const t = at.array[(a + 1) * n + c]; at.array[(a + 1) * n + c] = at.array[(a + 2) * n + c]; at.array[(a + 2) * n + c] = t; } } } ge.computeVertexNormals(); } P.add(mesh(ge, 'lam', 'pole shoe'));
      const y0 = rs * 1.6, hb = ys - y0; P.add(put(box(Lc * 0.99, hb, bw * 2, 'lam', 'pole body'), 0, y0 + hb / 2, 0)); const ct = hb * 0.82 / coilN, cw = (hw - bw) * 0.86, ts = []; for (let j = 0; j < coilN; j++) { const y = ys - 0.012 - (j + 0.5) * ct, nar = cw * (np > 4 ? 1 - 0.42 * (j / coilN) : 1 - 0.35 * (j / coilN)); [-1, 1].forEach((z) => ts.push(GB(Lc * 0.99, ct * 0.72, nar, 0, y, z * (bw + 0.004 + nar / 2)))); [-1, 1].forEach((x) => ts.push(GB(cw * 0.9, ct * 0.72, 2 * bw + 2 * nar, x * (Lc * 0.495 + cw * 0.46), y, 0))); } P.add(MG(ts, 'fieldR', 'field coil ' + (i + 1) + ' (copper strip, layers shown)')); const db = []; for (let j = 0; j < 8; j++) { const a = -span * 0.42 + (span * 0.84 * j) / 7; db.push(GC(0.008, Lc * 1.05, 'x', 0, (Ro - 0.016) * Math.cos(a), (Ro - 0.016) * Math.sin(a), 8)); } P.add(MG(db, 'copper', 'damper bars (8)')); [-1, 1].forEach((x) => { const g = []; for (let j = 0; j < 7; j++) { const a = -span * 0.42 + (span * 0.84 * (j + 0.5)) / 7, b = GB(0.014, 0.028, Ro * span * 0.84 / 7 + 0.006); b.translate(x * Lc * 0.52, Ro - 0.02, 0); b.rotateX(a); g.push(b); } P.add(MG(g, 'copper', 'damper end ring segment')); }); }
    { const g = []; for (let i = 0; i < np; i++) for (let j = 0; j < 5; j++) { const b = GB(0.05, 0.05, 0.1); b.translate(-Lc * 0.4 + j * Lc * 0.2, Ro * 0.66, 0); b.rotateX((i / np) * TAU); g.push(b); } R.add(MG(g, 'alu', 'coil V-blocks between the poles')); }
    { const x = xL - 0.31, g = []; for (let i = 0; i < 18; i++) { const b = GB(0.11, Rb * 0.36, 0.008); b.rotateY(0.45); b.translate(x, Rb * 0.78, 0); b.rotateX((i / 18) * TAU); g.push(b); } R.add(MG(g, 'alu', 'fan, 18 blades'), revX(tube(rs * 1.2, Rb * 0.62, x - 0.02, x + 0.02), 'alu', 'fan hub', 'none')); K.L(x, yc + Rb * 0.7, Rb * 0.5, 'fan'); }
    /* exciter and rotating rectifier */
    const xx = xe1 + 0.2, rx = 0.2; R.add(revX(tube(rs, rx, xx - 0.075, xx + 0.075), 'lam', 'exciter armature (turns)', 'none')); { const g = []; for (let i = 0; i < 36; i++) { const b = GB(0.21, 0.02, 0.016); b.translate(xx, rx - 0.004, 0); b.rotateX((i / 36) * TAU); g.push(b); } R.add(MG(g, 'copper', 'exciter three-phase winding')); } const xd = xx + 0.2; R.add(cylX(rx * 0.95, 0.018, xd, 'alu', 'rectifier disc', 36)); for (let i = 0; i < 6; i++) { const a = ((i + 0.5) / 6) * TAU; R.add(put(mesh(hexGeo(0.04, 0.03).rotateZ(Math.PI / 2), i % 2 ? 'dark' : 'red', 'rotating diode ' + (i + 1)), xd + 0.024, rx * 0.68 * Math.cos(a), rx * 0.68 * Math.sin(a))); } R.add(put(box(0.03, 0.05, 0.08, 'wBlue', 'surge suppressor'), xd + 0.024, 0, rx * 0.5)); K.add(revXT(tube(rx + 0.045, rx + 0.1, xx - 0.07, xx + 0.07), 'lam', 'exciter stator (fixed)', qc, 0, 0, 0, 'lam'), 0, yc, 0); { const g = []; for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU; if (open(a)) continue; const b = GB(0.12, 0.04, 0.07), c = GB(0.17, 0.026, 0.1); [b, c].forEach((e, j) => { e.translate(xx, rx + 0.028, 0); e.rotateX(a); e.translate(0, yc, 0); }); g.push(c); K.S.add(mesh(b, 'lam', 'exciter pole ' + (i + 1))); } K.S.add(MG(g, 'copper', 'exciter field coils (8 poles)')); } K.add(revXT([[rx + 0.1, xe1 + 0.025], [rx + 0.16, xe1 + 0.025], [rx + 0.16, xe1 + 0.6], [0.0, xe1 + 0.66], [0, xe1 + 0.648], [rx + 0.148, xe1 + 0.59], [rx + 0.148, xe1 + 0.04], [rx + 0.1, xe1 + 0.04]], fk, 'exciter cover', qc), 0, yc, 0);
    K.turn(R, v3(1, 0, 0), np === 4 ? 2 : np === 6 ? 2 : 1);
    /* terminal box: 6 ends, line side and star point */
    const yb = yc + Rf, bx = 0.15, bw = 0.95, bh = 0.5, bd = 1.0; K.add(box(bw, bh, 0.012, fk, 'terminal box back'), bx, yb + bh / 2, -bd / 2); [-1, 1].forEach((sg) => K.add(box(0.012, bh, bd, fk, 'terminal box side'), bx + (sg * bw) / 2, yb + bh / 2, 0)); K.add(box(bw + 0.03, 0.014, bd + 0.03, fk, 'terminal box roof'), bx, yb + bh, 0); K.add(box(bw, 0.014, bd, fk, 'terminal box floor'), bx, yb, 0); if (!cut) K.add(box(bw, bh, 0.012, fk, 'terminal box cover'), bx, yb + bh / 2, bd / 2);
    for (let i = 0; i < 3; i++) { const z = (i - 1) * 0.27; [[-0.25, 'line terminal ' + 'UVW'[i], PHK[i]], [0.25, 'star-point terminal ' + (i + 1), 'wBlue']].forEach(([dx, n, kk]) => { K.add(postIns(0.17, 0.028, 'porcelain'), bx + dx, yb + 0.007, z); K.add(box(0.05, 0.11, 0.012, 'copper', n), bx + dx, yb + 0.23, z); K.add(box(0.052, 0.02, 0.014, kk, 'phase colour'), bx + dx, yb + 0.275, z); }); } K.add(box(0.03, 0.012, 0.66, 'copper', 'star-point busbar (neutral)'), bx + 0.25, yb + 0.2, 0); for (let i = 0; i < 3; i++) K.port('phase' + (i + 1), bx - 0.25, yb + 0.28, (i - 1) * 0.27, 0, 1, 0); K.port('shaft', xe0 - 0.34, yc, 0, -1, 0, 0); if (!cut) K.S.add(K.S.children.pop());
    for (let i = 0; i < 3; i++) K.dots([v3(bx - 0.25, yb - 0.02, (i - 1) * 0.27), v3(bx - 0.25, yb + 0.34, (i - 1) * 0.27)], AMP.ac, AMP.ac, 2, 0.011, 0.07, 'output current ' + 'UVW'[i], 2); K.dots([v3(xx, yc + rx * 0.6, 0.16), v3(xd, yc + rx * 0.6, 0.14), v3(xe1 - 0.12, yc + rs * 1.6, 0.1), v3(xR + 0.05, yc + Rb * 0.6, 0.16)], AMP.dc, AMP.dc, 1, 0.01, 0.06, 'DC field current', 2); K.dots([v3(xe1 - 0.2, yc + Rf * 0.6, Rf * 1.1), v3(xe1 - 0.2, yc + Rb * 0.5, Rb * 0.9), v3(xL - 0.2, yc + Rb * 0.55, Rb * 0.9), v3(xe0 + 0.1, yc + Rf * 0.7, Rf * 1.15)], '#bfe0ff', '#ff9d5a', 3, 0.014, 0.12, 'cooling air', 3);
    const A = kva / (Math.sqrt(3) * kv); K.L(0, yb + bh + 0.22, 0, 'brushless synchronous generator ' + (kva / 1000).toFixed(1).replace('.0', '') + ' MVA, ' + kv + ' kV, ' + Math.round(A) + ' A'); K.L(0, yc, Rf * 1.05, 'rotor: ' + np + ' salient poles → ' + rpm + ' rpm at ' + hz + ' Hz'); K.L(xd, yc + rx + 0.1, rx + 0.1, 'rotating rectifier: 6 diodes, no brushes'); K.L(xx - 0.05, yc - rx - 0.12, rx + 0.1, 'exciter'); K.L(xe0 - 0.2, yc + rs * 3.4, 0.2, 'coupling hub (drive end)'); K.L(bx, yb + bh * 0.8, 0.55, 'terminal box: 3 line ends + star point'); return K.out();
  };

  /* ---------- 1.5 MW direct-drive permanent-magnet wind turbine: hub axis along x, wind from −x. kind: turbine (full height) | nacelle ---------- */
  // blade from root (y = 0) to tip (y = L): round root → airfoil, chord along z (rotor plane), twist towards the wind
  const wtBlade = (L, rr, cmax) => { const n = 30, m = 26, pos = [], idx = [], foil = (t) => { const a = t * TAU, x = (1 + Math.cos(a)) / 2, yt = 5 * 0.2 * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4), cam = 0.04 * (1 - (2 * x - 1) ** 2); return [x - 0.3, (Math.sin(a) >= 0 ? 1 : -1) * yt + cam]; }; for (let i = 0; i <= n; i++) { const f = Math.pow(i / n, 1.25), y = f * L, b = seg01(f, 0.03, 0.2), c = f < 0.2 ? 2 * rr + (cmax - 2 * rr) * seg01(f, 0.04, 0.2) : cmax * (1 - 0.9 * Math.pow((f - 0.2) / 0.8, 0.85)), tw = (f < 0.2 ? 13 : 13 * Math.pow(1 - (f - 0.2) / 0.8, 1.6)) * (Math.PI / 180), th = f < 0.2 ? 1.6 : 1.6 - 0.75 * ((f - 0.2) / 0.8), tip = i === n ? 0.15 : 1; for (let j = 0; j < m; j++) { const t = j / m, a = t * TAU, ci = [0.5 * 2 * rr * Math.cos(a), rr * Math.sin(a)], fo = foil(t), af = [fo[0] * c * tip, fo[1] * c * th * tip], zc = ci[0] + (af[0] - ci[0]) * b, xc = ci[1] + (af[1] - ci[1]) * b; pos.push(xc * Math.cos(tw) - zc * Math.sin(tw) * 1.0 - 0.0012 * y * y * 0.35, y, zc * Math.cos(tw) + xc * Math.sin(tw)); } } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + ((j + 1) % m), c = a + m, d = b + m; idx.push(a, c, b, b, c, d); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  B.wind_turbine = (p, s, q) => {
    const full = !/nac/i.test(q.kind || ''), D = num(q.rotor_diameter, 82), Hh = full ? num(q.hub_height, 85) : 4.2, K = kit(1, 'wind turbine'), cut = q.cutaway !== false, np = Math.max(8, 2 * Math.round(num(q.poles, 88) / 2)), y0 = Hh, hf = cut ? 'half' : 'none', Rg = 2.35, rpm = num(q.rpm, 17.3), xg = -1.55, xh = -3.55, Tr = 2;
    const N = new THREE.Group(); N.name = 'nacelle'; K.add(N, 0, y0, 0); const A = (o, x, y, z) => { if (x !== undefined) put(o, x, y, z); N.add(o); return o; };
    /* rotor: hub, three blades with pitch drives, generator rotor outside */
    const R = new THREE.Group(); R.name = 'rotor (turns)'; R.position.x = 0; N.add(R); R.add(put(new THREE.Mesh(new THREE.SphereGeometry(1.0, 30, 20), mat('castW')), xh, 0, 0)); R.children[0].name = 'cast hub'; R.add(cylX(0.85, 1.1, xh + 0.95, 'castW', 'hub neck', 36), cylX(1.05, 0.1, xh + 1.42, 'castW', 'hub flange', 40), boltRing('x', v3(xh + 1.42, 0, 0), 0.95, 36, 0.05, 0.22, true));
    const Lb = full ? D / 2 - 1.15 : 2.4, rr = 0.94; for (let i = 0; i < 3; i++) { const B0 = new THREE.Group(), nm = 'blade ' + (i + 1); B0.name = nm + ' mounting'; B0.position.x = xh; B0.rotation.x = (i / 3) * TAU; R.add(B0); B0.add(put(cyl(0.86, 0.55, 'y', 'castW', 'blade flange of the hub', 36), 0, 0.72, 0), put(cyl(1.02, 0.12, 'y', 'steel', 'pitch bearing', 44), 0, 1.03, 0)); const bl = new THREE.Group(); bl.name = nm + ' (pitches)'; bl.position.y = 1.1; B0.add(bl); if (full) bl.add(mesh(wtBlade(Lb, rr, 3.1 * (D / 82)), 'gelW', nm)); else { bl.add(put(revCut(tube(rr - 0.07, rr, 0, Lb), 'gelW', nm + ' root (cut off)', 'none', 44), 0, 0, 0)); } bl.add(boltRing('y', v3(0, 0.06, 0), rr - 0.03, 54, 0.03, 0.2, true)); bl.add(put(revCut(tube(1.0, 1.07, -0.02, 0.12), 'belt', 'toothed belt', 'none', 44), 0, 0, 0)); K.anims.push(mover(bl, { clip: 'moving', axis: v3(0, 1, 0), rot: (u) => (Math.PI / 2) * upDown(u) }));
      const pd = new THREE.Group(); pd.name = 'pitch drive ' + (i + 1); pd.position.set(-1.05, 0.95, 0.42); pd.add(put(cyl(0.16, 0.5, 'y', 'nacB', 'pitch motor', 20), 0, -0.42, 0), put(cyl(0.2, 0.28, 'y', 'castW', 'pitch gearbox', 22), 0, -0.04, 0), put(cyl(0.12, 0.2, 'y', 'steel', 'belt pulley', 20), 0, 0.2, 0)); B0.add(pd); B0.add(put(box(0.5, 0.36, 0.3, 'castW', 'pitch cabinet with capacitors'), -0.95, 0.45, -0.5)); }
    const Lg = 1.25, xr = xg - Lg / 2; R.add(revX(tube(Rg, Rg + 0.07, xg - Lg / 2, xg + Lg / 2), 'gelW', 'generator rotor (outside, turns)', hf)); R.add(revX([[1.05, xr - 0.08], [Rg + 0.07, xr - 0.02], [Rg + 0.07, xr + 0.04], [1.05, xr]], 'castW', 'rotor disc', hf)); { const g = []; for (let i = 0; i < np; i++) { const a = ((i + 0.5) / np) * TAU; if (cut && Math.sin(a) > 0) continue; const m = GB(Lg * 0.94, 0.045, ((TAU * Rg) / np) * 0.72); m.translate(xg, Rg - 0.023, 0); m.rotateX(a); (g[i % 2] = g[i % 2] || []).push(m); } R.add(MG(g[0] || [], 'magnetK', 'permanent magnets N (' + np + ' poles)'), MG(g[1] || [], 'fieldR', 'permanent magnets S')); }
    K.solid.push(R); K.anims.push({ clip: 'run', make: (T) => [turnTrack(R, v3(1, 0, 0), -1, T)] });
    R.add(revX([[1.9, xh + 1.25], [2.0, xh + 1.25], [2.05, xh + 0.2], [1.85, xh - 0.9], [1.3, xh - 1.7], [0.5, xh - 2.1], [0, xh - 2.16], [0, xh - 2.1], [0.48, xh - 2.04], [1.25, xh - 1.65], [1.78, xh - 0.87], [1.97, xh + 0.2]], 'gelW', 'spinner', cut ? 'quarter' : 'none'));
    /* fixed axle, stator */
    A(revX([[0.4, xg - Lg / 2 - 0.35], [0.62, xg - Lg / 2 - 0.35], [0.85, xg + Lg / 2 + 0.3], [1.15, xg + Lg / 2 + 0.55], [1.15, xg + Lg / 2 + 0.75], [0.6, xg + Lg / 2 + 0.75], [0.6, xg]], 'castW', 'fixed hollow axle', hf)); [xg - 0.75, xg + 0.35].forEach((x, i) => A(revX(tube(0.74 + i * 0.1, 0.96, x - 0.1, x + 0.1), 'steel', 'main bearing ' + (i + 1), hf, 0, 0, 'steel'))); const ns = Math.round(np * 3); A(revX(tube(1.95, 2.18, xg - Lg * 0.42, xg + Lg * 0.42), 'lam', 'stator core', hf, 0, 0, 'lam')); { const g = [], e = []; for (let i = 0; i < ns; i++) { const a = ((i + 0.5) / ns) * TAU; if (cut && Math.sin(a) > 0) continue; const b = GB(Lg * 0.86, 0.09, ((TAU * 2.24) / ns) * 0.5); b.translate(xg, 2.235, 0); b.rotateX(a); g.push(b); [-1, 1].forEach((sg) => { const c = GB(0.13, 0.16, ((TAU * 2.2) / ns) * 0.72); c.translate(xg + sg * (Lg * 0.43 + 0.05), 2.19, 0); c.rotateX(a); e.push(c); }); } A(MG(g, 'copper', 'stator winding, ' + ns + ' slots')); A(MG(e, 'copper', 'stator end winding')); } for (let i = 0; i < 6; i++) { const a = ((i + 0.5) / 6) * TAU; if (cut && Math.sin(a) > 0.2) continue; const b = GB(0.14, 1.1, 0.2); b.translate(xg + 0.2, 1.42, 0); b.rotateX(a); A(mesh(b, 'castW', 'stator arm')); }
    /* bed frame, yaw system, cabinets, shell, wind sensors */
    const xt = 0.9; A(revX(tube(0.7, 1.15, xg + Lg / 2 + 0.75, xt - 0.3), 'castW', 'main frame (cast)', hf)); A(put(cyl(1.28, 0.9, 'y', 'castW', 'main frame over the tower', 44), xt, -1.2, 0)); A(put(box(1.3, 1.0, 1.5, 'castW', 'main frame elbow'), xt - 0.25, -0.55, -0.2)); A(put(box(3.0, 0.06, 2.6, 'grating', 'platform'), xt + 0.5, -0.72, 0)); const yb = new THREE.Group(); yb.name = 'yaw bearing with teeth'; yb.add(cyl(1.42, 0.16, 'y', 'steel', 'yaw bearing', 60)); { const g = []; for (let i = 0; i < 96; i++) { const t = GB(0.07, 0.15, 0.05, 1.45, 0, 0); t.rotateY((i / 96) * TAU); g.push(t); } yb.add(MG(g, 'steel', '96 teeth')); } A(yb, xt, -1.75, 0); for (let i = 0; i < 3; i++) { const a = [0.5, 2.4, 4.4][i], g = new THREE.Group(); g.name = 'yaw drive ' + (i + 1); g.add(put(cyl(0.2, 0.5, 'y', 'nacB', 'yaw motor', 20), 0, 1.1, 0), put(cyl(0.26, 0.7, 'y', 'nacB', 'yaw gearbox', 22), 0, 0.5, 0), put(cyl(0.16, 0.26, 'y', 'steel', 'yaw pinion', 14), 0, 0, 0)); A(g, xt + 1.58 * Math.cos(a), -1.75, 1.58 * Math.sin(a)); const pin = g.children[2]; K.anims.push(mover(pin, { clip: 'moving', axis: v3(0, 1, 0), rot: (u) => TAU * 3 * upDown(u) })); }
    A(put(box(0.8, 1.1, 0.9, 'nacB', 'nacelle control cabinet'), xt + 1.2, -0.12, -0.75), undefined); A(put(box(0.5, 0.7, 0.6, 'nacB', 'generator switch cabinet'), xt - 0.2, 0.35, -1.1)); { const P = [], n = 18, xa = xg + Lg / 2 + 0.12, xb = xt + 2.6, prof = [], pin = []; for (let i = 0; i <= n; i++) { const t = i / n, x = xa + (xb - xa) * t, r = 2.1 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, t - 0.12) / 0.88, 2.6))); prof.push([r, x]); pin.unshift([Math.max(0, r - 0.05), x - 0.02]); } A(revX(prof.concat(pin), 'gelW', 'nacelle cover', hf)); } A(put(cyl(0.035, 1.5, 'y', 'galv', 'sensor mast', 12), xt + 1.1, 2.4, 0)); A(put(cyl(0.02, 0.9, 'z', 'galv', 'mast arm', 10), xt + 1.1, 2.95, 0)); const an = new THREE.Group(); an.name = 'anemometer (turns)'; for (let i = 0; i < 3; i++) { const g = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), mat('dark')); g.position.set(0.16 * Math.cos((i / 3) * TAU), 0, 0.16 * Math.sin((i / 3) * TAU)); g.name = 'cup'; an.add(g); } A(an, xt + 1.1, 3.1, 0.42); K.turn(an, v3(0, 1, 0), 8); A(put(box(0.3, 0.14, 0.01, 'red', 'wind vane'), xt + 1.1, 3.1, -0.42));
    /* tower with converter at the bottom */
    const yTop = y0 - 1.85, rt = 1.35; if (full) { const rb = 2.1, nsq = 4; for (let i = 0; i < nsq; i++) { const a = (yTop * i) / nsq, b = (yTop * (i + 1)) / nsq, ra = rb + ((rt - rb) * i) / nsq, rc = rb + ((rt - rb) * (i + 1)) / nsq; K.add(revCut([[ra - 0.03, a], [ra, a], [rc, b], [rc - 0.03, b]], 'gelW', 'tower section ' + (i + 1), 'none', 44)); if (i) K.add(cyl(ra + 0.03, 0.14, 'y', 'galv', 'tower flange', 44), 0, a, 0); } K.S.children.forEach((o) => { if (/tower/.test(o.name)) o.position.x = xt; }); K.add(box(0.12, 2.2, 1.0, 'ral7035', 'tower door'), xt - 2.06, 1.5 + 0.6, 0); K.add(cyl(4.5, 0.6, 'y', 'concrete', 'foundation (top part)', 48), xt, -0.3 + 0.3, 0); K.add(box(1.8, 2.2, 3.2, 'ral7035', 'converter + low-voltage switchgear (690 V)'), xt + 4.0, 1.4, 0); K.add(box(2.3, 0.3, 3.6, 'concrete', 'converter base'), xt + 4.0, 0.15, 0); K.L(xt + 4, 3.2, 0, 'full-power converter: 690 V, 60 Hz'); K.L(xt, yTop * 0.5, 2, 'steel tower, hub height ' + Hh + ' m'); K.L(xh, y0 + D / 2 + 2, 0, 'rotor Ø' + D + ' m, 3 blades, ' + rpm + ' rpm'); K.port('cable', xt + 4.9, 0.5, 0, 1, 0, 0); } else { K.add(revCut(tube(rt - 0.04, rt, yTop - 1.6, yTop), 'gelW', 'tower top (cut off)', 'none', 44), xt, 0, 0); K.port('tower', xt, yTop - 1.6, 0, 0, -1, 0); }
    const wr = full ? 14 : 2.6; for (let i = 0; i < (full ? 5 : 3); i++) { const dy = full ? (i - 2) * 13 : (i - 1) * 2.2; K.dots([v3(xh - (full ? 24 : 5), y0 + dy, full ? ((i % 2) * 2 - 1) * 6 : 1.5), v3(xh - (full ? 3 : 2.6), y0 + dy, full ? ((i % 2) * 2 - 1) * 6 : 1.5)], '#cfe8ff', '#7fc2ff', 2, full ? 0.35 : 0.07, full ? 2.6 : 0.5, 'wind', 2); }
    const Z = 2.4, f = (rpm * np) / 120; K.L(xg, y0 + Rg + 0.35, 0, 'generator: magnets on the outer rotor, no gearbox'); if (!full) K.L(xg, y0 - Rg * 0.5, Z, np + ' magnet poles × ' + rpm + ' rpm → ' + f.toFixed(1) + ' Hz'); if (!full) { K.L(xh, y0, 1.6, 'cast hub'); K.L(xh - 0.9, y0 + 1.3, 1.2, 'pitch drives with toothed belts'); K.L(xt + 1.4, y0 - 1.3, 1.9, 'yaw drives: turn the nacelle into the wind'); K.L(xt + 1.2, y0 + 3.4, 0, 'wind sensors'); K.L(xt + 1.2, y0 + 0.7, 0.4, 'control cabinets'); } return K.out();
  };

  // ================= Electrical set, part 2: low-voltage breakers, instrument transformers, surge protection =================
  Object.assign(MDEF, { acbG: [0x4a5157, 0.1, 0.55], mccbG: [0x3d4246, 0.05, 0.6], mccbL: [0x8b9297, 0.05, 0.6], vtBr: [0x5b2e22, 0.05, 0.45], ctBk: [0x24272b, 0.05, 0.55], clearP: [0xdfeaf0, 0, 0.2], spdW: [0xeceeef, 0, 0.5], spdG: [0x4b5258, 0, 0.6], spark: [0xc9a25a, 0.6, 0.4], okG: [0x35c46a, 0, 0.4] });
  const PN = (np) => (np === 4 ? ['N', 'L1', 'L2', 'L3'] : np === 3 ? ['L1', 'L2', 'L3'] : ['L1', 'N'].slice(0, np)), phK = (n) => (n === 'N' ? 'wBlue' : PHK[+n[1] - 1]);
  // arc chute: n steel plates with a V slot, stacked along dir 'y' or along x; returns a merged mesh
  const chute = (n, w, d, h, kk, nm) => { const g = []; for (let i = 0; i < n; i++) { const y = -h / 2 + (h * (i + 0.5)) / n; g.push(GB(d * 0.6, 0.0012, w, d * 0.2, y, 0), GB(d * 0.4, 0.0012, w * 0.34, -d * 0.3, y, w * 0.33), GB(d * 0.4, 0.0012, w * 0.34, -d * 0.3, y, -w * 0.33)); } return MG(g, kk || 'steel', nm || 'arc chute, ' + n + ' steel plates'); };
  const LVO = (u) => seg01(u, 0.14, 0.2) - seg01(u, 0.72, 0.78);

  /* ---------- low-voltage air circuit breaker: front towards +z, poles along x, one pole cut open on the right side ---------- */
  B.acb = (p, s, q) => {
    const np = num(q.poles, 3) > 3 ? 4 : 3, A = num(q.amps, 1600), big = A > 2000 ? 1.28 : 1, pw = 0.09 * big, dr = q.drawout !== false && !/fix/i.test(q.mounting || ''), K = kit(1, 'air circuit breaker'), cut = q.cutaway !== false, names = PN(np), W = np * pw + 0.012, H = 0.3, D = 0.2, y0 = dr ? 0.07 : 0.03, xs = (i) => (i - (np - 1) / 2) * pw, cp = np - 1;
    const G = new THREE.Group(); G.name = 'breaker (draws out)'; K.add(G);
    const ad = (o, x, y, z) => { put(o, x, y, z); G.add(o); return o; }, t = 0.004;
    /* pole housing: partitions, back, one open side */
    ad(box(W, t, D, 'acbG', 'base plate'), 0, y0, -D / 2); ad(box(W, H * 0.72, t, 'acbG', 'pole housing back'), 0, y0 + H * 0.36, -D); for (let i = 0; i <= np; i++) if (!(cut && i === np)) ad(box(t, H * 0.72, D, 'acbG', i && i < np ? 'phase barrier' : 'pole housing side'), xs(0) - pw / 2 + i * pw, y0 + H * 0.36, -D / 2);
    const yA = y0 + H * 0.17, yB = y0 + H * 0.5, sw = [];
    for (let i = 0; i < np; i++) { const x = xs(i), P = new THREE.Group(); P.name = 'pole ' + names[i]; P.position.x = x; G.add(P); const put2 = (o, a, b, c) => { put(o, a, b, c); P.add(o); return o; }, w = pw * 0.6; put2(box(w, 0.015, 0.1, 'copper', 'lower terminal ' + names[i]), 0, yA, -D + 0.01); put2(box(w, 0.015, 0.11, 'copper', 'upper terminal ' + names[i]), 0, yB, -D + 0.015); put2(box(w, 0.05, 0.014, 'copper', 'fixed contact bar'), 0, yB + 0.018, -D + 0.07); put2(box(w * 0.94, 0.014, 0.005, 'silver', 'silver contact'), 0, yB + 0.006, -D + 0.079); { const a = box(w * 0.94, 0.02, 0.006, 'dark', 'arcing contact (fixed)'); a.rotation.x = -0.35; put2(a, 0, yB + 0.05, -D + 0.072); }
      const M = new THREE.Group(); M.name = 'moving contact ' + names[i]; M.position.set(0, yA + 0.02, -D + 0.1); P.add(M); const nf = 6, fg = []; for (let j = 0; j < nf; j++) fg.push(GB((w / nf) * 0.78, yB - yA + 0.02, 0.014, -w / 2 + (w * (j + 0.5)) / nf, (yB - yA) / 2 - 0.012, 0)); M.add(MG(fg, 'copper', nf + ' contact fingers'), put(box(w * 0.94, 0.014, 0.006, 'silver', 'silver contact (moving)'), 0, yB - yA - 0.014, -0.0095), put(box(w * 0.5, 0.034, 0.008, 'dark', 'arcing tip (moving)'), 0, yB - yA + 0.015, -0.004)); sw.push(M); K.anims.push(mover(M, { clip: 'moving', axis: v3(1, 0, 0), rot: (u) => 0.4 * LVO(u) }, 240)); { const z0 = -D + 0.052, br = []; for (let j = 0; j < 5; j++) br.push(sweep([v3(0, yA + 0.006, z0 - 0.004 + j * 0.002), v3(0, yA + 0.014 + j * 0.002, z0 + 0.022), v3(0, yA + 0.018, z0 + 0.044)], 0.003, 5)); P.add(MG(br, 'copper', 'flexible braid')); }
      put2(chute(11, w, 0.062, 0.085), 0, y0 + H * 0.82, -D + 0.085).rotation.y = Math.PI / 2; put2(revCut(tube(0.0, 0.0001, 0, 0.0001), 'dark', 'x', 'none', 3), 0, 0, 0).visible = false;
      ad(box(pw * 0.94, 0.005, 0.085, 'acbG', 'arc-chute cover ' + names[i]), x, y0 + H * 0.985, -D + 0.07); { const g = []; for (let j = 0; j < 5; j++) g.push(GB(pw * 0.7, 0.002, 0.006, x, y0 + H * 0.994, -D + 0.042 + j * 0.014)); G.add(MG(g, 'dark', 'gas outlet slots')); } [-1, 1].forEach((sg) => { if (cut && i === cp && sg > 0) return; ad(box(0.002, 0.105, 0.08, 'acbG', 'arc-chute side'), x + sg * pw * 0.45, y0 + H * 0.83, -D + 0.07); });
      put2(revCut(tube(0.016, 0.026, 0, 0.018), 'ctCore', 'current sensor', 'none', 24, 'copper'), 0, 0, 0).rotation.x = Math.PI / 2; P.children[P.children.length - 1].position.set(0, yA, -D + 0.02); P.children[P.children.length - 1].scale.set(w / 0.034, 1, 0.72);
      if (i === cp || !cut) { const arc = new THREE.Group(); arc.name = 'arc'; arc.position.set(0, yB + 0.052, -D + 0.076); arc.add(glow(merge([0, 1, 2, 3, 4].map((j) => GB(0.005, 0.016, 0.004, (j % 2 ? 1 : -1) * 0.003, j * 0.016, j * 0.004))), '#b9a2ff', 'arc driven into the chute', 1, 1)); arc.scale.setScalar(1e-3); P.add(arc); K.anims.push(mover(arc, { clip: 'moving', abs: true, scale: (u) => (u > 0.15 && u < 0.215 ? [1, 0.25 + 0.75 * seg01(u, 0.15, 0.2), 1] : 0) }, 480)); } }
    /* shared shaft and spring drive behind the front */
    ad(cylX(0.012, W * 0.98, 0, 'steel', 'main shaft'), 0, yA + 0.055, -0.055); for (let i = 0; i < np; i++) { const r = box(0.012, 0.012, 0.05, 'ral7035', 'insulating link ' + names[i]); ad(r, xs(i), yA + 0.06, -0.078); K.anims.push(mover(r, { clip: 'moving', pos: (u) => [0, 0, 0.028 * LVO(u)] }, 240)); }
    /* front */
    const fr = new THREE.Group(); fr.name = 'front cover'; G.add(fr); const f = (o, x, y, z) => { put(o, x, y, z); fr.add(o); return o; }, yf = y0 + H * 0.36; const fw = W; f(box(fw, H * 0.74, 0.035, 'mccbL', 'front cover'), 0, yf, 0.0175); const px = -fw / 2 + 0.05, qx = fw / 2 - 0.062; f(box(0.085, 0.15, 0.012, 'dark', 'trip unit'), qx, yf + 0.02, 0.041); f(box(0.055, 0.032, 0.002, 'lcd', 'trip-unit display'), qx, yf + 0.072, 0.048); f(digits((A * 0.62).toFixed(0), 0.018, 0.003), qx - 0.002, yf + 0.063, 0.05); for (let j = 0; j < 6; j++) { const a = -0.026 + (j % 2) * 0.04, b = yf + 0.034 - Math.floor(j / 2) * 0.028; f(cyl(0.009, 0.006, 'z', 'white', 'setting dial', 18), qx + a, b, 0.05); f(box(0.002, 0.014, 0.002, 'red', 'dial pointer'), qx + a, b, 0.054).rotation.z = j * 0.7; }
    f(cyl(0.011, 0.012, 'z', 'red', 'O push-button (open)', 20), px, yf + 0.03, 0.04); f(cyl(0.011, 0.012, 'z', 'green', 'I push-button (close)', 20), px, yf - 0.004, 0.04); f(box(0.034, 0.016, 0.003, 'white', 'I / O indicator window'), px, yf + 0.062, 0.036); { const fl = box(0.03, 0.012, 0.002, 'green', 'position flag'); f(fl, px, yf + 0.062, 0.0385); fl.scale.x = 1; const fr2 = box(0.03, 0.012, 0.002, 'red', 'closed flag'); f(fr2, px, yf + 0.062, 0.039); K.anims.push(mover(fr2, { clip: 'moving', scale: (u) => (LVO(u) > 0.5 ? 0 : 1) }, 240)); } { const h = new THREE.Group(); h.name = 'charging handle'; h.position.set((px + qx - 0.0425) / 2, yf - 0.06, 0.04); h.add(put(box(0.026, 0.14, 0.014, 'dark', 'spring charging handle'), 0, 0.06, 0)); fr.add(h); K.anims.push(mover(h, { clip: 'moving', axis: v3(1, 0, 0), rot: (u) => (u > 0.28 && u < 0.64 ? 0.9 * Math.abs(Math.sin(((u - 0.28) / 0.36) * Math.PI * 4)) : 0) }, 240)); } f(box(0.04, 0.014, 0.003, 'white', 'spring-charged indicator'), px, yf - 0.032, 0.036);
    ad(box(W * 0.94, 0.028, 0.035, 'white', 'secondary terminal blocks'), 0, y0 + H * 0.78, -0.02); { const g = []; for (let i = 0; i < Math.round(W / 0.009); i++) g.push(GB(0.004, 0.012, 0.002, -W * 0.45 + i * W * 0.9 / Math.round(W / 0.009), y0 + H * 0.78, -0.0015)); G.add(MG(g, 'steel', 'terminal screws')); }
    if (dr) { const C = (o, x, y, z) => K.add(o, x, y, z), w = W / 2 + 0.018; [-1, 1].forEach((sg) => { if (cut && sg > 0) { C(box(0.003, 0.07, D + 0.09, 'galv', 'cassette side plate (cut low)'), w, 0.035 + 0.01, -D / 2 - 0.02); } else C(box(0.003, H * 0.95, D + 0.09, 'galv', 'cassette side plate'), sg * w, H * 0.475 + 0.01, -D / 2 - 0.02); C(box(0.012, 0.014, D + 0.14, 'steel', 'draw-out rail'), sg * (w - 0.01), y0 - 0.012, -D / 2 + 0.01); }); C(box(2 * w, 0.004, D + 0.09, 'galv', 'cassette floor'), 0, 0.012, -D / 2 - 0.02); C(box(2 * w, H * 0.78, 0.012, 'whitePaint', 'cassette back (insulated)'), 0, H * 0.4 + 0.01, -D - 0.06); C(box(2 * w, 0.05, 0.02, 'dark', 'racking front with position window'), 0, 0.038, 0.03); C(cyl(0.008, 0.01, 'z', 'steel', 'racking socket', 6), 0, 0.038, 0.043); for (let i = 0; i < np; i++) [yA, yB].forEach((y, j) => { C(box(pw * 0.6, 0.015, 0.09, 'copper', 'rear busbar ' + names[i]), xs(i), y, -D - 0.1); const g = []; for (let k2 = 0; k2 < 5; k2++) [-1, 1].forEach((sg) => g.push(GB(pw * 0.09, 0.004, 0.05, xs(i) - pw * 0.24 + k2 * pw * 0.12, y + sg * 0.011, -D - 0.046))); K.S.add(MG(g, 'silver', 'isolating clusters ' + names[i])); K.port((j ? 'line_' : 'load_') + names[i], xs(i), y, -D - 0.145, 0, 0, -1); }); if (q.moving !== 'contacts') K.anims.push(mover(G, { clip: 'moving', pos: (u) => [0, 0, 0.14 * (seg01(u, 0.3, 0.42) - seg01(u, 0.56, 0.68))] }, 240)); } else for (let i = 0; i < np; i++) { K.port('load_' + names[i], xs(i), yA, -D - 0.04, 0, 0, -1); K.port('line_' + names[i], xs(i), yB, -D - 0.04, 0, 0, -1); }
    const X = xs(cp); K.dots([v3(X, yB, -D - 0.12), v3(X, yB, -D + 0.07), v3(X, yB, -D + 0.1), v3(X, yA + 0.02, -D + 0.1), v3(X, yA, -D + 0.05), v3(X, yA, -D - 0.12)].map((v) => (v.x += pw * 0.33, v)), AMP.ac, AMP.ac, 1, 0.0045, 0.028, 'current', 2); { const d = K.S.children[K.S.children.length - 1]; K.anims.push(mover(d, { clip: 'moving', scale: (u) => (LVO(u) > 0.2 ? 0 : 1) }, 240)); }
    K.L(0, y0 + H * 1.2, -0.05, 'air circuit breaker ' + A + ' A, ' + np + ' poles' + (dr ? ', draw-out' : '')); K.L(X + pw * 0.6, y0 + H * 0.84, -D + 0.09, 'arc chutes: steel plates split and cool the arc'); K.L(X + pw * 0.6, (yA + yB) / 2, -D + 0.11, 'contact fingers (one pole open)'); K.L(qx, yf + 0.11, 0.06, 'electronic trip unit'); K.L(px, yf - 0.02, 0.07, 'O / I buttons'); if (dr) K.L(0, 0.02, 0.08, 'cassette with racking drive'); return K.out();
  };

  /* ---------- moulded-case circuit breaker: front towards +z, line side up; cutaway opens the last pole, exploded lifts cover, mechanism and chutes ---------- */
  B.mccb = (p, s, q) => {
    const np = Math.max(1, Math.min(4, Math.round(num(q.poles, 3)))), A = num(q.amps, 250), f = A <= 125 ? 0.8 : A <= 250 ? 1 : A <= 400 ? 1.3 : 1.45, pw = 0.035 * f, W = np * pw, H = 0.165 * f, D = 0.086 * Math.pow(f, 0.6), ex = q.exploded === true || /expl/i.test(q.kind || ''), cut = q.cutaway !== false && !ex, K = kit(1, 'moulded-case circuit breaker'), names = PN(np), xs = (i) => (i - (np - 1) / 2) * pw, hy = H / 2, e = ex ? D * 2.6 : 0, t = 0.003 * f;
    K.add(box(W, H, t, 'mccbG', 'case back'), 0, hy, t / 2); for (let i = 0; i <= np; i++) if (!(cut && i === np)) K.add(box(t, H, D * 0.62, 'mccbG', i && i < np ? 'phase barrier' : 'case side'), -W / 2 + i * pw + (i === 0 ? t / 2 : i === np ? -t / 2 : 0), hy, D * 0.31);
    const zc = D * 0.3, piv = [H * 0.43, D * 0.42]; for (let i = 0; i < np; i++) { const P = new THREE.Group(), nm = names[i], w = pw * 0.56; P.name = 'pole ' + nm; K.add(P, xs(i), 0, 0); const a = (o, x, y, z) => { put(o, x, y, z); P.add(o); return o; };
      a(box(w, H * 0.14, 0.004 * f, 'copper', 'line terminal ' + nm), 0, H * 0.93, D * 0.2); a(cyl(0.005 * f, 0.008 * f, 'z', 'steel', 'terminal screw', 6), 0, H * 0.95, D * 0.2 + 0.005 * f); a(box(w, 0.004 * f, D * 0.1, 'copper', 'line conductor'), 0, H * 0.86, D * 0.16); a(box(w * 0.8, H * 0.2, 0.004 * f, 'copper', 'fixed contact arm'), 0, H * 0.765, D * 0.12); a(box(w * 0.7, H * 0.045, 0.003 * f, 'silver', 'fixed silver contact'), 0, H * 0.69, D * 0.12 + 0.0035 * f); { const r = box(w * 0.5, H * 0.11, 0.002 * f, 'steel', 'arc runner'); a(r, 0, H * 0.79, D * 0.2).rotation.x = 0.55; }
      const ch = chute(8, w * 1.2, D * 0.34, H * 0.15); a(ch, 0, H * 0.79, D * 0.34 + e * 0.8); ch.rotation.y = Math.PI / 2;
      const M = new THREE.Group(); M.name = 'moving contact ' + nm; M.position.set(0, piv[0], piv[1]); P.add(M); { const dy = H * 0.69 - piv[0], dz = D * 0.12 + 0.0075 * f - piv[1], l = Math.hypot(dy, dz), b = box(w * 0.5, l, 0.006 * f, 'copper', 'moving contact arm'); b.rotation.x = Math.atan2(dz, dy); M.add(put(b, 0, dy / 2, dz / 2), put(box(w * 0.6, H * 0.045, 0.004 * f, 'silver', 'moving silver contact'), 0, dy, dz + 0.0005)); } K.anims.push(mover(M, { clip: 'moving', axis: v3(1, 0, 0), rot: (u) => 0.75 * LVO(u) }, 240));
      const bz = []; for (let j = 0; j < 4; j++) bz.push(sweep([v3(0, piv[0] - 0.002, piv[1] - j * 0.001), v3(0, H * 0.37, D * 0.36), v3(0, H * 0.33, D * 0.2 + j * 0.001)], 0.0022 * f, 5)); P.add(MG(bz, 'copper', 'flexible braid'));
      /* thermal-magnetic trip: bimetal, magnet yoke, armature */
      const T = new THREE.Group(); T.name = 'thermal-magnetic trip ' + nm; T.position.z = e * 0.35; P.add(T); T.add(put(box(w * 0.5, H * 0.2, 0.004 * f, 'copper', 'heater strip'), 0, H * 0.24, D * 0.18)); const bi = new THREE.Group(); bi.name = 'bimetal strip'; bi.position.set(0, H * 0.15, D * 0.25); bi.add(put(box(w * 0.4, H * 0.2, 0.0012 * f, 'bronze', 'bimetal (bends when hot)'), 0, H * 0.1, 0), put(box(w * 0.4, H * 0.2, 0.0012 * f, 'steel', 'bimetal, second metal'), 0, H * 0.1, 0.0012 * f)); T.add(bi); K.anims.push(mover(bi, { clip: 'moving', axis: v3(1, 0, 0), rot: (u) => 0.16 * (seg01(u, 0.02, 0.13) - seg01(u, 0.3, 0.5)) }, 240)); [-1, 1].forEach((sg) => T.add(put(box(0.0025 * f, H * 0.1, D * 0.13, 'lam', 'magnet yoke'), sg * w * 0.42, H * 0.22, D * 0.22))); T.add(put(box(w * 0.86, H * 0.1, 0.0025 * f, 'lam', 'magnet yoke'), 0, H * 0.22, D * 0.155)); { const ar = box(w * 0.8, H * 0.1, 0.002 * f, 'steel', 'armature (magnetic trip)'); T.add(put(ar, 0, H * 0.22, D * 0.33)); ar.rotation.x = 0.12; }
      a(box(w, H * 0.14, 0.004 * f, 'copper', 'load terminal ' + nm), 0, H * 0.07, D * 0.2); a(cyl(0.005 * f, 0.008 * f, 'z', 'steel', 'terminal screw', 6), 0, H * 0.05, D * 0.2 + 0.005 * f); K.port('line_' + nm, xs(i), H, D * 0.2, 0, 1, 0); K.port('load_' + nm, xs(i), 0, D * 0.2, 0, -1, 0);
      if (i === np - 1) { const arc = new THREE.Group(); arc.name = 'arc'; arc.position.set(0, H * 0.7, D * 0.16); arc.add(glow(merge([0, 1, 2, 3].map((j) => GB(0.003 * f, 0.004 * f, D * 0.07, (j % 2 ? 1 : -1) * 0.0015, j * H * 0.022, D * 0.035 + j * D * 0.05))), '#b9a2ff', 'arc', 1, 1)); arc.scale.setScalar(1e-3); P.add(arc); K.anims.push(mover(arc, { clip: 'moving', abs: true, scale: (u) => (u > 0.145 && u < 0.21 ? 1 : 0) }, 480)); } }
    K.add(cylX(0.005 * f, W * 0.97, 0, 'dark', 'contact shaft (all poles move together)', 16), 0, piv[0], piv[1]); { const tb = box(W * 0.95, 0.006 * f, 0.006 * f, 'yellow', 'trip bar'); K.add(tb, 0, H * 0.35, D * 0.31 + e * 0.35); }
    /* operating mechanism in the middle */
    const xm = np % 2 ? 0 : np === 4 ? xs(1) + pw : 0, M2 = new THREE.Group(); M2.name = 'operating mechanism'; K.add(M2, np === 4 ? xs(2) : xm, 0, e * 0.8); const mw = pw * 0.36; [-1, 1].forEach((sg) => M2.add(put(box(0.002 * f, H * 0.2, D * 0.32, 'steel', 'mechanism side plate'), sg * mw, H * 0.5, D * 0.62), put(put(springCoil(H * 0.14, 0.0028 * f, 9, 0.0007 * f, 'toggle spring'), 0, 0, 0), sg * mw * 0.5, H * 0.44, D * 0.62)));
    const hd = new THREE.Group(); hd.name = 'toggle handle'; hd.position.set(0, H * 0.5, D * 0.62); M2.add(hd); hd.add(put(box(pw * 0.42, H * 0.075, D * 0.62, 'dark', 'toggle handle'), 0, 0, D * 0.31)); hd.rotation.x = -0.34; K.anims.push(mover(hd, { clip: 'moving', axis: v3(1, 0, 0), rot: (u) => 0.34 * LVO(u) + 0.34 * (seg01(u, 0.5, 0.58) - seg01(u, 0.72, 0.78)) }, 240));
    /* cover with toggle slot, over all poles (cut: not over the last pole) */
    const C = new THREE.Group(); C.name = 'front cover'; K.add(C, 0, 0, e * 1.7); const cw = cut ? W - pw : W, cx = cut ? -pw / 2 : 0, zf = D * 0.81, hx = np === 4 ? xs(2) : 0, sl = H * 0.17, sw = pw * 0.5, ch = cut && np < 3; if (!ch) { const L0 = cx - cw / 2, R0 = cx + cw / 2, a1 = hx - sw / 2, a2 = hx + sw / 2; C.add(put(box(cw, H * 0.76 * 0.5 - sl / 2, D * 0.38, 'mccbL', 'cover lower half'), cx, H * 0.5 - sl / 2 - (H * 0.38 - sl / 2) / 2, zf), put(box(cw, H * 0.38 - sl / 2, D * 0.38, 'mccbL', 'cover upper half'), cx, H * 0.5 + sl / 2 + (H * 0.38 - sl / 2) / 2, zf)); if (a1 > L0) C.add(put(box(a1 - L0, sl, D * 0.38, 'mccbL', 'cover'), (a1 + L0) / 2, H * 0.5, zf)); if (R0 > a2) C.add(put(box(R0 - a2, sl, D * 0.38, 'mccbL', 'cover'), (a2 + R0) / 2, H * 0.5, zf)); [0.06, 0.94].forEach((y) => C.add(put(box(cw, H * 0.12, D * 0.14, 'mccbL', 'terminal shroud'), cx, H * y, D * 0.69))); const zt = D + 0.0005; C.add(put(box(cw * 0.9, H * 0.1, 0.001, 'white', 'rating plate'), cx, H * 0.76, zt), put(box(cw * 0.9, H * 0.12, 0.001, 'mccbG', 'trip-unit settings panel'), cx, H * 0.24, zt)); for (let j = 0; j < Math.min(3, np); j++) C.add(put(cyl(0.005 * f, 0.004 * f, 'z', 'white', ['dial Ir (overload)', 'dial Ii (short circuit)', 'dial tr'][j], 18), cx + (j - (Math.min(3, np) - 1) / 2) * cw * 0.28, H * 0.24, zt + 0.002), put(box(0.0012, 0.008 * f, 0.001, 'red', 'pointer'), cx + (j - (Math.min(3, np) - 1) / 2) * cw * 0.28, H * 0.24, zt + 0.0048 * f)); C.add(put(box(pw * 0.2, H * 0.03, 0.001, 'green', 'test button'), cx + cw * 0.36, H * 0.36, zt)); C.add(boltHeads([[-1, 0.15], [1, 0.15], [-1, 0.85], [1, 0.85]].map(([a, b]) => v3(cx + a * (cw / 2 - 0.006), H * b, zt)), v3(0, 0, 1), 0.0028 * f, 'steel')); }
    const X = xs(np - 1) + pw * 0.3; K.dots([v3(X, H, D * 0.22), v3(X, H * 0.87, D * 0.2), v3(X, H * 0.69, D * 0.15), v3(X, piv[0], piv[1]), v3(X, H * 0.33, D * 0.22), v3(X, 0, D * 0.22)], AMP.ac, AMP.ac, 1, 0.0022 * f, 0.014 * f, 'current', 2); { const d = K.S.children[K.S.children.length - 1]; K.anims.push(mover(d, { clip: 'moving', scale: (u) => (LVO(u) > 0.2 ? 0 : 1) }, 240)); }
    const xl = W / 2 + 0.004; K.L(0, H * 1.12, D * 0.6, 'MCCB ' + A + ' A, ' + np + (np > 1 ? ' poles' : ' pole') + (np === 4 ? ' (N, L1, L2, L3)' : '')); K.L(xl, H * 0.8, D * 0.4 + e * 0.8, 'arc chute'); K.L(xl, H * 0.62, D * 0.2, 'silver contacts'); K.L(xl, H * 0.2, D * 0.3 + e * 0.35, 'bimetal = overload, magnet = short circuit'); K.L(xl, H * 0.37, D * 0.36 + e * 0.35, 'trip bar'); if (ex) { K.L(0, H * 0.72, e * 0.8 + D * 0.7, 'operating mechanism with springs'); K.L(0, H * 1.02, e * 1.7 + D * 0.8, 'front cover with dials'); } return K.out();
  };

  /* ---------- low-voltage current transformers: moulded ring on a cable, split core, small ring ---------- */
  B.current_transformer = (p, s, q) => {
    const kd = /split|open/i.test(q.kind || '') ? 'split' : /ring|small|toroid/i.test(q.kind || '') ? 'ring' : 'moulded', A = num(q.amps, kd === 'ring' ? 100 : kd === 'split' ? 600 : 200), K = kit(1, 'current transformer'), cut = q.cutaway !== false, sec = kd === 'ring' ? '0.333 V' : '5 A';
    if (kd === 'split') { const a = 0.05, b = 0.08, w = 0.026, d = 0.03, y0 = 0.006, W = a + 2 * w, H = b + 2 * w; const U = new THREE.Group(); U.name = 'lower core half'; K.add(U, 0, y0, 0); const j = new THREE.Group(); j.name = 'upper core half (opens)'; j.position.set(-W / 2, y0 + w + b, 0); K.S.add(j); U.add(put(box(W, w, d, 'ctBk', 'core housing'), 0, w / 2, 0), put(box(w, b, d, 'ctBk', 'core housing side'), -(a + w) / 2, w + b / 2, 0), put(box(w, b, d, cut ? 'clearP' : 'ctBk', 'core housing side' + (cut ? ' (clear: see inside)' : '')), (a + w) / 2, w + b / 2, 0)); if (cut) { U.remove(U.children[2]); U.add(put(box(w * 0.5, b, d * 0.5, 'lam', 'silicon-steel core'), (a + w) / 2, w + b / 2, 0)); const g = [], n = 26; for (let i = 0; i < n; i++) g.push(GB(w * 0.72, (b * 0.84) / n * 0.8, d * 0.74, (a + w) / 2, w + b * 0.08 + (b * 0.84 * (i + 0.5)) / n, 0)); U.add(MG(g, 'copper', 'secondary winding')); } j.add(put(box(W, w, d, 'ctBk', 'upper core housing'), W / 2, w / 2, 0), put(box(0.012, w * 0.8, d * 0.5, 'yellow', 'latch'), W + 0.005, w * 0.3, 0)); U.add(put(cyl(0.005, d, 'z', 'steel', 'hinge', 12), -W / 2, w + b, 0)); K.anims.push(mover(j, { clip: 'moving', axis: v3(0, 0, 1), rot: (u) => 1.25 * upDown(u) })); K.add(box(a * 0.36, b * 0.78, 0.26, 'copper', 'busbar (primary)'), 0, y0 + w + b / 2, 0); K.add(box(W * 0.5, 0.016, 0.022, 'green', 'secondary terminals S1 S2'), 0, y0 + 0.012, d / 2 + 0.011); K.dots([v3(0.012, y0 + w + b / 2, -0.13), v3(0.012, y0 + w + b / 2, 0.13)], AMP.ac, AMP.ac, 1, 0.004, 0.03, 'primary current', 2); K.port('s1', -0.012, y0 + 0.012, d / 2 + 0.024, 0, 0, 1); K.port('s2', 0.012, y0 + 0.012, d / 2 + 0.024, 0, 0, 1); K.L(0, H + 0.04, 0, 'split-core CT ' + A + '/5 A: opens, so no need to cut the busbar'); K.L(W / 2 + 0.01, H * 0.5, 0.02, 'core with ' + A / 5 + ' secondary turns'); return K.out(); }
    const rg = kd === 'ring', ri = rg ? 0.0115 : 0.0165, ro = rg ? 0.024 : 0.034, d = rg ? 0.016 : 0.034, yc = rg ? 0.026 : 0.043, N = rg ? 0 : A / 5, c = cut ? 'quarter' : 'none', R = new THREE.Group(); R.name = 'ring body'; K.add(R, 0, yc, 0); const X = new THREE.Group(); X.rotation.y = -Math.PI / 2; R.add(X); X.add(revXT(tube(ri, ro, -d / 2, d / 2), 'ctBk', 'moulded housing', c, 0, 0, 0, 'ctBk')); if (cut) { X.add(revXT(tube(ri + (ro - ri) * 0.3, ro - (ro - ri) * 0.3, -d * 0.28, d * 0.28), 'lam', 'wound silicon-steel core', 'none')); const g = [], n = 34; for (let i = 0; i < n; i++) { const a = (i / n) * (Math.PI / 2) * 0.96 + 0.02, m = (ri + ro) / 2, b = GB(d * 0.72, (ro - ri) * 0.62, (m * Math.PI) / 2 / n * 0.62); b.translate(0, m, 0); b.rotateX(a); g.push(b); } X.add(MG(g, 'copper', 'secondary winding (shown over one quarter)')); }
    const cond = K.add(cyl(ri * 0.62, 0.2, 'z', 'pvcB', 'cable through the ring (primary = 1 turn)', 24), 0, yc, 0); K.add(cyl(ri * 0.45, 0.24, 'z', 'copper', 'copper conductor', 20), 0, yc, 0); K.dots([v3(0, yc + ri * 0.75, -0.11), v3(0, yc + ri * 0.75, 0.11)], AMP.ac, AMP.ac, 1, 0.0026, 0.02, 'primary current', 2);
    if (rg) { [-1, 1].forEach((sg) => K.add(tubeAlong([v3(sg * 0.005, yc - ro + 0.001, 0), v3(sg * 0.006, 0.0018, 0.012), v3(sg * 0.02, 0.0018, 0.06), v3(sg * 0.012, 0.0018, 0.1)], 0.0012, sg > 0 ? 'white' : 'dark', 'secondary lead ' + (sg > 0 ? 'S1 (white)' : 'S2 (black)'), 0.01, 8))); K.port('s1', 0.012, 0.0018, 0.1, 0, 0, 1); K.port('s2', -0.012, 0.0018, 0.1, 0, 0, 1); K.L(0, yc + ro + 0.02, 0, 'small ring CT ' + A + ' A / ' + sec); return K.out(); }
    K.add(box(0.07, 0.014, d, 'ctBk', 'mounting foot'), 0, 0.007, 0); K.add(box(0.046, 0.026, d * 0.94, 'ctBk', 'terminal housing'), 0, yc + ro + 0.008, 0); K.S.add(glow(GB(0.048, 0.016, d * 0.98, 0, yc + ro + 0.029, 0), '#cfe6f2', 'clear terminal cover (sealed)', 0.3, 0)); [-1, 1].forEach((sg) => { K.add(cyl(0.0035, 0.008, 'y', 'brassM', sg < 0 ? 'terminal S1' : 'terminal S2', 12), sg * 0.013, yc + ro + 0.025, 0); K.port(sg < 0 ? 's1' : 's2', sg * 0.013, yc + ro + 0.03, 0, 0, 1, 0); }); K.add(box(0.03, 0.006, 0.006, 'yellow', 'DIN-rail clip'), 0, 0.003, -d / 2 - 0.003); K.dots([v3(-0.013, yc + ro + 0.034, 0.004), v3(-0.03, yc + ro + 0.05, 0.004)], AMP.dc, AMP.dc, 1, 0.0016, 0.012, 'secondary current', 1); K.L(0, yc + ro + 0.065, 0, 'moulded CT ' + A + '/5 A → ' + N + ' secondary turns'); K.L(ro + 0.012, yc + 0.01, 0.02, 'steel core + copper winding'); K.L(-0.05, yc + ro + 0.02, 0.02, 'never open S1–S2 under load: dangerous voltage'); return K.out();
  };

  /* ---------- cast-resin single-pole voltage transformer, medium voltage ---------- */
  B.voltage_transformer = (p, s, q) => {
    const kv = Math.max(3, Math.min(36, num(q.kv, 13.8))), v2 = num(q.secondary, 110), k = kv <= 12 ? 0.9 : kv <= 17.5 ? 1 : kv <= 24 ? 1.2 : 1.45, n = Math.max(2, Math.round(kv / 4.6)), K = kit(k, 'voltage transformer'), cut = q.cutaway !== false, c = cut ? 'half' : 'none', Rz = 0.074, yb = 0.05, hb = 0.15;
    K.add(box(0.35, 0.012, 0.15, 'galv', 'base plate'), 0, 0.006, 0); K.S.add(boltHeads([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => v3(a * 0.15, 0.012, b * 0.055)), v3(0, 1, 0), 0.014, 'steel')); K.add(put(box(0.17, yb - 0.01, 0.13, 'vtBr', 'resin foot'), 0, 0, 0), 0.02, 0.012 + (yb - 0.012) / 2, 0);
    const prof = [[0, yb], [Rz, yb], [Rz + 0.004, yb + 0.012], [Rz + 0.004, yb + hb], [0.045, yb + hb + 0.025]]; for (let i = 0; i < n; i++) { const y = yb + hb + 0.03 + i * 0.026; prof.push([0.034, y], [0.052 - i * 0.002, y + 0.007], [0.052 - i * 0.002, y + 0.01], [0.033, y + 0.02]); } const yt = yb + hb + 0.03 + n * 0.026 + 0.006; prof.push([0.028, yt], [0, yt]); K.add(revCut(prof, 'vtBr', 'cast-resin body with ' + n + ' sheds', c, 40, 'vtBr'), 0, 0, 0); K.add(cyl(0.011, 0.02, 'y', 'brassM', 'high-voltage terminal A', 18), 0, yt + 0.01, 0); K.add(mesh(hexGeo(0.022, 0.008).rotateX(0), 'brassM', 'terminal nut'), 0, yt + 0.012, 0);
    if (cut) { const ym = yb + hb * 0.52; K.add(box(0.034, 0.13, 0.034, 'lam', 'iron core (limb)'), 0, ym, 0); K.add(box(0.112, 0.022, 0.034, 'lam', 'iron core (yoke)'), 0, ym - 0.054, -0.0); K.add(box(0.112, 0.022, 0.034, 'lam', 'iron core (yoke)'), 0, ym + 0.054, 0); [-1, 1].forEach((sg) => K.add(box(0.012, 0.13, 0.034, 'lam', 'outer limb'), sg * 0.061, ym, 0)); K.add(revCut(tube(0.0255, 0.031, ym - 0.04, ym + 0.04), 'copper', 'secondary winding (few turns, thick wire)', c, 34, 'copper')); for (let i = 0; i < 5; i++) K.add(revCut(tube(0.0345 + i * 0.0038, 0.0372 + i * 0.0038, ym - 0.038 + i * 0.003, ym + 0.038 - i * 0.003), 'bronze', 'primary winding, layer ' + (i + 1), c, 34, 'copper')); K.add(tubeAlong([v3(0, yt, -0.0005), v3(0, yb + hb + 0.02, -0.0005), v3(0.02, yb + hb + 0.004, -0.0005), v3(0.046, ym + 0.036, -0.0005)], 0.0022, 'copper', 'lead from the terminal to the winding', 0.01, 8)); [-1, 1].forEach((sg) => K.dots([v3(0, ym - 0.05, 0.021), v3(0, ym + 0.054, 0.021), v3(sg * 0.061, ym + 0.054, 0.021), v3(sg * 0.061, ym - 0.054, 0.021), v3(sg * 0.004, ym - 0.054, 0.021)], '#8fd0ff', '#8fd0ff', 1, 0.0024, 0.018, 'magnetic flux in the core', 1)); K.L(0.07, ym, 0.05, 'primary: many thin turns, secondary: few thick turns'); }
    const bx = -0.115; K.add(box(0.075, 0.05, 0.1, 'vtBr', 'secondary terminal base'), bx, 0.037, 0); ['a', 'n', 'da', 'dn'].forEach((m, i) => { const z = -0.036 + i * 0.024; K.add(cyl(0.004, 0.014, 'y', 'brassM', 'secondary terminal ' + m, 10), bx, 0.069, z); K.port(m, bx, 0.078, z, 0, 1, 0); }); K.S.add(glow(GB(0.079, 0.032, 0.104, bx, 0.078, 0), '#cfe6f2', 'clear sealed cover', 0.28, 0)); K.add(cyl(0.006, 0.016, 'y', 'brassM', 'earth terminal', 14), 0.14, 0.02, -0.04); K.add(box(0.05, 0.035, 0.001, 'alu', 'rating plate'), 0.05, yb + 0.05 + 10, 0); K.S.children.pop();
    K.port('hv', 0, yt + 0.022, 0, 0, 1, 0); const ratio = kv * 1000 / v2; K.L(0, yt + 0.06, 0, 'voltage transformer ' + kv + ' kV/√3 : ' + v2 + ' V/√3 = ' + (ratio >= 10 ? ratio.toFixed(1) : ratio) + ' : 1'); K.L(bx, 0.125, 0.04, 'secondary terminals a, n + da, dn'); K.L(0.14, 0.05, -0.04, 'earth'); return K.out();
  };

  /* ---------- low-voltage surge protector on a DIN rail: T1 spark gap (2 modules) + T2 varistor (1 module) per phase, N–PE gap 3 modules ---------- */
  B.surge_protector = (p, s, q) => {
    const ph = num(q.phases, 3) === 1 ? 1 : 3, K = kit(1, 'surge protector'), cut = q.cutaway !== false, m = 0.0175, H = 0.09, D = 0.066, list = []; for (let i = 0; i < ph; i++) list.push(['T1', 'L' + (i + 1), 2], ['T2', 'L' + (i + 1), 1]); list.push(['NPE', 'N', 3]); const tot = list.reduce((a, e) => a + e[2], 0), W = tot * m; let x = -W / 2; const y0 = 0, cy = H / 2, g35 = 0.0035; K.add(box(W + 0.05, 0.035, 0.002, 'galv', 'DIN rail 35 mm'), 0, cy, -0.006); [-1, 1].forEach((sg) => { K.add(box(W + 0.05, 0.002, 0.0075, 'galv', 'DIN rail edge'), 0, cy + sg * 0.0135, -0.003); });
    const oc = cut ? list.findIndex((e) => e[0] === 'T1' && e[1] === 'L' + ph) : -1, flash = (u) => u > 0.3 && u < 0.42;
    const yTop = H * 0.94, zb = 0.012; list.forEach(([ty, nm, w], i) => { const X = x + (w * m) / 2, bw = w * m * 0.975, op = i === oc || (cut && i === oc + 1); x += w * m; const U = new THREE.Group(); U.name = (ty === 'NPE' ? 'N–PE spark gap' : ty + (ty === 'T1' ? ' spark gap ' : ' varistor ') + nm); U.position.x = X; K.S.add(U); const a = (o, b, c, d) => { put(o, b, c, d); U.add(o); return o; };
      a(box(bw, H, 0.004, 'spdW', 'module back'), 0, cy, 0.002); [-1, 1].forEach((sg) => a(box(bw, H * 0.2, D * 0.68, 'spdW', 'terminal block'), 0, cy + sg * H * 0.4, D * 0.34)); [-1, 1].forEach((sg) => { for (let j = 0; j < (w > 1 ? 2 : 1); j++) { const xx = w > 1 ? (j - 0.5) * bw * 0.5 : 0; a(cyl(0.0034, 0.002, 'z', 'steel', 'terminal screw', 14), xx, cy + sg * H * 0.4, D * 0.68 + 0.001); a(cyl(0.0042, 0.003, 'y', 'dark', 'cable entry', 14), xx, cy + sg * H * 0.5, D * 0.36); } }); if (!op) { a(box(bw, H * 0.6, D * 0.66, 'spdW', 'module body'), 0, cy, D * 0.33); a(box(bw * 0.92, H * 0.5, D * 0.33, ty === 'T2' ? 'ral7035' : 'spdG', 'plug-in cartridge'), 0, cy, D * 0.83); } else { [-1, 1].forEach((sg) => a(box(0.0012, H * 0.6, D * 0.3, 'spdW', 'module side (cut low)'), sg * bw * 0.49, cy, D * 0.15)); if (ty === 'T1') { a(cyl(bw * 0.34, 0.004, 'y', 'spark', 'upper electrode', 26), 0, cy + H * 0.17, D * 0.52); a(cyl(bw * 0.34, 0.004, 'y', 'spark', 'lower electrode', 26), 0, cy - H * 0.17, D * 0.52); const np2 = 7; for (let j = 0; j < np2; j++) a(cyl(bw * 0.36, 0.0022, 'y', 'dark', 'graphite disc', 26), 0, cy - H * 0.14 + (j * H * 0.28) / (np2 - 1), D * 0.52); const s2 = new THREE.Group(); s2.name = 'flash-over in the spark gap'; s2.position.set(0, cy, D * 0.52); s2.add(glow(GC(bw * 0.4, H * 0.33, 'y', 0, 0, 0, 24), '#b9a2ff', 'flash-over', 0.75, 1)); s2.scale.setScalar(1e-3); U.add(s2); K.anims.push(mover(s2, { clip: 'moving', abs: true, scale: (u) => (flash(u) ? [1, 1, 1] : 0) }, 480)); } else { a(box(bw * 0.28, H * 0.36, D * 0.42, 'wBlue', 'zinc-oxide varistor'), -bw * 0.12, cy, D * 0.52); a(box(bw * 0.1, H * 0.3, D * 0.34, 'copper', 'electrode'), bw * 0.08, cy, D * 0.52); a(box(bw * 0.26, 0.004, 0.012, 'bronze', 'thermal disconnector (solder joint)'), bw * 0.24, cy + H * 0.15, D * 0.6); } [-1, 1].forEach((sg) => a(box(0.004, H * 0.14, 0.0025, 'copper', 'connection strip'), 0, cy + sg * H * 0.25, D * 0.4)); }
      a(box(Math.min(0.012, bw * 0.6), 0.0045, 0.001, 'okG', 'status window: green = OK, red = replace'), 0, op ? cy - H * 0.36 : cy + H * 0.16, op ? D * 0.68 + 0.001 : D + 0.0005); if (!op) a(box(bw * 0.7, H * 0.13, 0.0008, 'white', 'label ' + (ty === 'NPE' ? 'T1 100 kA N–PE' : ty === 'T1' ? 'T1 25 kA' : 'T2 ' + nm)), 0, cy - H * 0.08, D + 0.0004); const lk = ty === 'NPE' ? 'wBlue' : phK(nm); a(box(bw * 0.8, 0.004, 0.001, lk, 'phase mark ' + nm), 0, cy + H * 0.475, D * 0.68 + 0.0006); if (ty === 'T1') K.port(nm, X, H + 0.002, D * 0.36, 0, 1, 0); if (ty === 'NPE') K.port('PE', X, H + 0.002, D * 0.36, 0, 1, 0); K.L(X, ty === 'T2' ? -0.012 : H + 0.014, D * 0.6, ty === 'NPE' ? 'N–PE: T1 100 kA' : ty === 'T1' ? nm + ': T1 25 kA' : 'T2'); });
    K.add(box(W * 0.96, 0.004, 0.0025, 'copper', 'comb busbar to N'), 0, 0.001, D * 0.5); K.port('N', -W / 2, 0.001, D * 0.5, -1, 0, 0);
    const x1 = -W / 2 + (oc < 0 ? m : (ph - 1) * 3 * m + m), xn = W / 2 - 1.5 * m, sp = new THREE.Group(); sp.name = 'surge current'; K.S.add(sp); { const d = flowDots(sp, [v3(x1, H + 0.05, D * 1.06), v3(x1, 0.004, D * 1.06), v3(xn, -0.002, D * 1.06), v3(xn, 0.01, D * 1.06), v3(xn, H + 0.05, D * 1.06)], LINC('#ffe27a'), LINC('#b9a2ff'), 6, 0.0016, 0.011, 'surge current', 4); K.anims.push(d); } sp.scale.setScalar(1e-3); K.anims.push(mover(sp, { clip: 'moving', abs: true, scale: (u) => (u > 0.28 && u < 0.46 ? 1 : 0) }, 480)); K.L(0, H + 0.045, D * 0.6, 'surge protector T1 + T2, ' + (ph === 3 ? '3 phases + N' : '1 phase + N') + ', ' + tot + ' modules = ' + Math.round(W * 1000) + ' mm'); return K.out();
  };

  // ================= Electrical set, part 3: high-voltage surge arrester, wall and ceiling devices =================
  Object.assign(MDEF, { moBlk: [0x3a3f52, 0.2, 0.55], moEnd: [0xd9dde0, 0.8, 0.35], devW: [0xf4f5f4, 0, 0.45], devG: [0xcfd4d6, 0, 0.5], callR: [0xd0202a, 0, 0.45] });
  /* metal-oxide surge arrester for outdoor networks: rated voltage Ur = 0.8 × Um (effectively earthed network), rounded up to 6 kV; one MO block for each 5 kV of Ur */
  B.surge_arrester = (p, s, q) => {
    const E = hvOf(Math.min(245, num(q.kv, 145))), f = E.h / 1.5, fr = Math.pow(f, 0.45), Ur = Math.ceil((0.8 * E.kv) / 6) * 6, nb = Math.ceil(Ur / 5), np = num(q.poles, 1) >= 3 ? 3 : 1, cut = q.cutaway !== false, K = kit(1, 'surge arrester'), ik = /porc/i.test(q.material || '') ? 'brownP' : 'silicone', hs = num(q.support, E.kv >= 72 ? 2.5 : 0), r = 0.085 * fr, ph = E.kv >= 200 ? 3.2 : E.kv >= 100 ? 1.75 : E.kv >= 60 ? 1.35 : 0.4;
    for (let i = 0; i < np; i++) {
      const z = (i - (np - 1) / 2) * ph, P = new THREE.Group(), nm = np > 1 ? ' L' + (i + 1) : '', c = cut && i === np - 1, cc = c ? 'half' : 'none', hf = 0.09 * fr, hb = 0.07 * fr, y0 = hs + hb + 0.012, H = E.h * 0.92; P.name = 'arrester' + nm; K.add(P, 0, 0, z); const a = (o, x, y, zz) => { put(o, x, y, zz); P.add(o); return o; };
      if (hs) { a(box(0.16 * fr, hs, 0.16 * fr, 'galv', 'support column'), 0, hs / 2, 0); a(box(0.42 * fr, 0.025, 0.42 * fr, 'galv', 'base plate'), 0, 0.0125, 0); P.add(boltHeads([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([m, n]) => v3(m * 0.16 * fr, 0.025, n * 0.16 * fr)), v3(0, 1, 0), 0.028, 'steel')); } a(box(0.34 * fr, 0.012, 0.34 * fr, 'galv', 'top plate (earthed)'), 0, hs + 0.006, 0); for (let j = 0; j < 3; j++) { const t = (j / 3) * TAU + 0.5; a(cyl(0.022 * fr, hb, 'y', 'epoxy', 'insulating foot (keeps the base off earth)', 14), 0.1 * fr * Math.cos(t), hs + 0.012 + hb / 2, 0.1 * fr * Math.sin(t)); }
      a(revCut([[0, 0], [r * 1.75, 0], [r * 1.75, hf * 0.25], [r * 1.25, hf * 0.4], [r * 1.25, hf], [0, hf]], 'alu', 'lower end fitting', cc, 30), 0, y0, 0); a(box(0.07 * fr, 0.05 * fr, 0.03 * fr, 'alu', 'pressure-relief vent'), r * 1.35, y0 + hf * 0.7, 0); const y1 = y0 + hf * 0.8, ins = hollowIns(H, r, r, 0.014 * fr, ik, cc, { name: 'housing', shed: 0.05 * fr, pitch: 0.038 }); a(ins, 0, y1, 0); const y2 = y1 + H; a(revCut([[0, 0], [r * 1.25, 0], [r * 1.25, hf * 0.6], [r * 1.7, hf * 0.75], [r * 1.7, hf], [0, hf]], 'alu', 'upper end fitting', cc, 30), 0, y2 - hf * 0.2, 0); a(cyl(0.02 * fr, 0.1 * fr, 'y', 'alu', 'line terminal', 16), 0, y2 + hf * 0.8 + 0.05 * fr, 0);
      if (E.kv >= 100) { const R = 0.3 * fr, yr = y2 - H * 0.1, ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.022 * fr, 12, 56), mat('alu')); ring.name = 'grading ring (evens out the voltage)'; ring.rotation.x = Math.PI / 2; a(ring, 0, yr, 0); for (let j = 0; j < 3; j++) { const t = (j / 3) * TAU + 0.6; P.add(tubeAlong([v3(R * Math.cos(t), yr, R * Math.sin(t)), v3(R * 0.9 * Math.cos(t), y2 + hf * 0.5, R * 0.9 * Math.sin(t)), v3(r * 1.3 * Math.cos(t), y2 + hf * 0.65, r * 1.3 * Math.sin(t))], 0.008 * fr, 'alu', 'ring arm', 0.06, 8)); } }
      if (c) { const hsp = H * 0.09, hc = H * 0.9, ht = hc / nb, rb = r * 0.56, A = [], Bn = []; for (let j = 0; j < nb; j++) { const y = y1 + ht * (j + 0.5); A.push(GC(rb, ht * 0.8, 'y', 0, y, 0, 26)); Bn.push(GC(rb * 0.94, ht * 0.2, 'y', 0, y + ht * 0.5, 0, 26)); } P.add(MG(A, 'moBlk', nb + ' metal-oxide (ZnO) blocks'), MG(Bn, 'moEnd', 'metallized contact faces')); for (let j = 0; j < 4; j++) { const t = ((j + 0.5) / 4) * TAU; a(cyl(0.006 * fr, hc, 'y', 'epoxy', 'glass-fibre rod (holds the stack)', 8), rb * 1.2 * Math.cos(t), y1 + hc / 2, rb * 1.2 * Math.sin(t)); } a(springCoil(hsp * 0.95, rb * 0.6, 5, 0.006 * fr, 'contact spring'), 0, y1 + hc + ht * 0.1, 0);
        const g = new THREE.Group(); g.name = 'blocks conducting the surge'; g.add(glow(GC(rb * 1.06, hc, 'y', 0, y1 + hc / 2, 0, 26), '#b9a2ff', 'surge through the blocks', 0.7, 1)); g.scale.setScalar(1e-3); P.add(g); K.anims.push(mover(g, { clip: 'moving', abs: true, scale: (u) => (u > 0.3 && u < 0.42 ? 1 : 0) }, 480)); K.L(r * 2.6, y1 + H * 0.5, z + r, nb + ' zinc-oxide blocks: insulate at normal voltage, conduct a surge'); K.L(r * 2.6, y1 + H * 0.93, z + r, 'spring'); }
      /* earth lead through the surge counter */
      const yc = hs ? hs * 0.62 : 0.02, xc = 0.08 * fr + 0.05; if (hs) { a(box(0.1, 0.13, 0.11, 'ral7035', 'surge counter'), xc, yc, 0); a(box(0.004, 0.045, 0.08, 'lcd', 'counter window'), xc + 0.051, yc + 0.02, 0); const d1 = digits('007', 0.026, 0.003), d2 = digits('008', 0.026, 0.003); [[d1, 0], [d2, 1]].forEach(([d, k]) => { const h = new THREE.Group(); h.name = k ? 'count after the surge' : 'count before'; d.rotation.y = Math.PI / 2; d.position.set(xc + 0.055, yc + 0.007, 0); h.add(d); P.add(h); K.anims.push(mover(h, { clip: 'moving', scale: (u) => ((u > 0.4 && u < 0.96) === !!k ? 1 : 0) }, 240)); }); P.add(tubeAlong([v3(r * 1.2, y0 + 0.012, 0), v3(xc + 0.06 * fr, y0 - 0.02, 0), v3(xc + 0.06 * fr, yc + 0.14, 0), v3(xc, yc + 0.065, 0)], 0.008, 'copper', 'lead to the counter (insulated)', 0.04, 8)); a(box(0.004, yc - 0.06, 0.03, 'copper', 'earth strip'), xc, (yc - 0.06) / 2, 0); if (i === np - 1) { K.L(xc + 0.2, yc + 0.05, z, 'surge counter'); } }
      { const S = new THREE.Group(); S.name = 'surge current'; P.add(S); const L = [v3(0.02, y2 + hf + 0.5 * f, 0), v3(0.02, y2, r * 1.3), v3(0.02, y1, r * 1.3), v3(hs ? xc + 0.07 : 0.02, hs ? yc : 0.01, 0.09), v3(hs ? xc + 0.02 : 0.02, 0, 0.09)]; K.anims.push(flowDots(S, L, LINC('#ffe27a'), LINC('#b9a2ff'), 5, 0.016 * fr, 0.09 * fr, 'surge current', 4)); S.scale.setScalar(1e-3); K.anims.push(mover(S, { clip: 'moving', abs: true, scale: (u) => (u > 0.28 && u < 0.44 ? 1 : 0) }, 480)); }
      K.port('line' + (np > 1 ? i + 1 : ''), 0, y2 + hf * 0.8 + 0.1 * fr, z, 0, 1, 0); K.port('earth' + (np > 1 ? i + 1 : ''), hs ? xc : 0, 0, z, 0, -1, 0); if (i === 0) K.L(0, y2 + hf + 0.3 * fr, z, 'surge arrester, ' + E.nom + ' kV network, rated ' + Ur + ' kV');
    }
    return K.out();
  };
  /* small devices of a building. Wall kinds: back at z = 0, front +z, pos = centre. smoke_detector: pos = ceiling. floor_box: pos = floor level */
  B.wiring_device = (p, s, q) => {
    const t0 = String(q.kind || 'socket').toLowerCase(), kd = /switch/.test(t0) ? 'switch' : /data|rj|tele/.test(t0) ? 'data' : /floor/.test(t0) ? 'floor_box' : /smoke|heat|detect/.test(t0) ? 'smoke_detector' : /call|break.?glass|mcp/.test(t0) ? 'call_point' : 'socket', K = kit(1, kd.replace('_', ' ')), g = Math.max(1, Math.min(4, Math.round(num(q.gangs, kd === 'socket' ? 2 : 1)))), H = 0.086;
    const face = (w, n) => { K.add(box(w, H, 0.009, 'devW', n), 0, 0, 0.0045); [-1, 1].forEach((sg) => K.add(cyl(0.0024, 0.001, 'z', 'steel', 'fixing screw', 10), sg * (w / 2 - 0.0135), 0, 0.0095)); };
    const bs = (x, y, z, up) => { const o = []; [[0, 0.011, 0.004, 0.008], [-0.011, -0.011, 0.0063, 0.004], [0.011, -0.011, 0.0063, 0.004]].forEach(([a, b, w, h]) => o.push(up ? GB(w, 0.001, h, x + a, z, y - b) : GB(w, h, 0.001, x + a, y + b, z))); return MG(o, 'dark', '13 A socket (three flat pins)'); };
    if (kd === 'socket') { const w = g > 1 ? 0.146 : 0.086; face(w, (g > 1 ? 'twin' : 'single') + ' 13 A socket outlet'); (g > 1 ? [-0.036, 0.036] : [0]).forEach((x) => { K.S.add(bs(x, -0.012, 0.0095)); const r = box(0.011, 0.018, 0.005, 'devG', 'rocker switch'); r.rotation.x = 0.16; K.add(r, x + (g > 1 ? 0 : 0), 0.026, 0.0105); K.add(box(0.005, 0.002, 0.0055, 'red', 'ON mark'), x, 0.032, 0.0112); }); }
    else if (kd === 'switch') { const w = g > 2 ? 0.146 : 0.086; face(w, g + '-gang light switch'); for (let i = 0; i < g; i++) { const r = box(Math.min(0.03, (w * 0.7) / g - 0.003), 0.044, 0.005, 'devW', 'rocker ' + (i + 1)), h = new THREE.Group(); h.name = 'rocker ' + (i + 1) + ' (moves)'; h.add(r); h.rotation.x = 0.12; K.add(h, (i - (g - 1) / 2) * ((w * 0.7) / g), 0, 0.011); K.anims.push(mover(h, { clip: 'moving', axis: v3(1, 0, 0), rot: (u) => -0.24 * (seg01(u, 0.1 + i * 0.1, 0.12 + i * 0.1) - seg01(u, 0.6 + i * 0.08, 0.62 + i * 0.08)) }, 240)); } }
    else if (kd === 'data') { face(0.086, 'data outlet'); [-0.014, 0.014].forEach((x) => { K.add(box(0.016, 0.014, 0.002, 'devG', 'shutter'), x, -0.004, 0.0095); K.add(box(0.0117, 0.0085, 0.001, 'dark', 'RJ45 port'), x, -0.005, 0.0108); }); K.add(box(0.05, 0.008, 0.0008, 'wBlue', 'label'), 0, 0.02, 0.0095); }
    else if (kd === 'call_point') { K.add(box(0.087, 0.087, 0.05, 'callR', 'manual call point'), 0, 0, 0.025); K.add(box(0.056, 0.056, 0.003, 'devW', 'press here'), 0, 0, 0.051); K.add(cyl(0.009, 0.002, 'z', 'dark', 'press point', 20), 0, 0, 0.053); }
    else if (kd === 'floor_box') { const w = 0.26; K.add(box(w, 0.006, w, 'steel', 'frame'), 0, -0.002, 0); K.add(box(w - 0.02, 0.07, w - 0.02, 'galv', 'box under the floor'), 0, -0.042, 0); K.add(box(w - 0.04, 0.001, w - 0.04, 'dark', 'opening'), 0, 0.0015, 0); [-0.065, 0, 0.065].forEach((z) => K.add(box(w - 0.07, 0.003, 0.055, 'devW', z ? 'socket plate' : 'data plate'), 0, 0.003, z)); [-0.065, 0.065].forEach((z) => [-0.05, 0.05].forEach((x) => K.S.add(bs(x, z, 0.005, true)))); [-0.03, 0.03].forEach((x) => K.add(box(0.013, 0.001, 0.01, 'dark', 'RJ45 port'), x, 0.005, 0)); const l = new THREE.Group(); l.name = 'lid (opens)'; l.add(put(box(w - 0.03, 0.004, w - 0.03, 'steel', 'lid with carpet insert'), 0, 0, (w - 0.03) / 2)); const op = q.open !== false; l.rotation.x = op ? -1.75 : 0; K.add(l, 0, 0.008, -(w - 0.03) / 2); if (op) K.anims.push(mover(l, { clip: 'moving', axis: v3(1, 0, 0), rot: (u) => 1.75 * upDown(u) })); }
    else { K.add(cyl(0.05, 0.018, 'y', 'devW', 'detector base', 28), 0, -0.009, 0); K.add(revCut([[0, -0.052], [0.026, -0.052], [0.04, -0.042], [0.046, -0.03], [0.046, -0.018], [0, -0.018]], 'devW', 'smoke chamber', 'none', 28)); const a = []; for (let i = 0; i < 12; i++) { const b = GB(0.016, 0.006, 0.001, 0, -0.027, 0.0465); b.rotateY((i / 12) * TAU); a.push(b); } K.S.add(MG(a, 'dark', 'smoke inlets')); const l = cyl(0.0028, 0.002, 'y', 'red', 'alarm light', 10); K.add(l, 0.03, -0.05, 0); K.anims.push(mover(l, { clip: 'moving', scale: (u) => (Math.floor(u * 12) % 2 ? 1.6 : 0.6) }, 240)); }
    K.L(0, kd === 'smoke_detector' ? -0.09 : 0.075, 0.02, { socket: g > 1 ? 'twin socket outlet 13 A' : 'socket outlet 13 A', switch: g + '-gang switch', data: 'data outlet, 2 × RJ45', call_point: 'fire alarm call point', floor_box: 'floor box: power + data', smoke_detector: 'smoke detector' }[kd]); K.port('supply', 0, kd === 'smoke_detector' ? 0 : 0, 0, 0, kd === 'smoke_detector' ? 1 : 0, kd === 'smoke_detector' ? 0 : -1); return K.out();
  };

  // <<< Electrical set
  // >>> Process set
  // ================= Process set (17 Dec 2026): columns, reactors, separators, filters, exchangers, storage, special pumps =================
  // Standard textbook construction and common proportions, not one maker's drawing. Parts are cut along the middle: the +z half is taken away.
  Object.assign(MDEF, { packM: [0x8fa9bd, 0.6, 0.4], sandM: [0xd2b271, 0, 1], gravelM: [0x8f8a80, 0, 1], carbonM: [0x24262a, 0, 1], filterM: [0xf3efe2, 0, 0.95], ptfe: [0xf4f4f2, 0, 0.5], rubberM: [0x222326, 0, 0.9], procBlue: [0x3a72a8, 0.3, 0.5], procGreen: [0x3f7f5c, 0.25, 0.55], tankW: [0xb9c8d4, 0.2, 0.5], gearS: [0x7f8b96, 0.7, 0.4], gearB: [0x5d87ad, 0.6, 0.4], cakeM: [0x8a5a32, 0, 0.95], wormBr: [0xc08a3e, 0.75, 0.35], redP: [0xb5342c, 0.2, 0.5] });
  const PC = { water: '#2a8cff', hot: '#ff6a3d', cold: '#38b6ff', steam: '#cfe4f5', vap: '#7ec8ff', oil: '#c88a12', gas: '#8fbf2f', prod: '#2f6fc4', air: '#7fbfff', hotair: '#ff8a2a', dust: '#8a5a32', wet: '#5aa9e6', clean: '#5fd0ff' };
  const rnd3 = (sd) => () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  // wall of a vessel with two elliptical heads, from a to b along its axis (tangent lines), closed (r, y) profile; and what fills it
  const vesP = (R, t, a, b, hd) => { const o = [], i2 = [], n = 10; for (let i = 0; i <= n; i++) { const c = (i / n) * Math.PI / 2; o.push([R * Math.sin(c), a - hd * Math.cos(c)]); i2.push([(R - t) * Math.sin(c), a - (hd - t) * Math.cos(c)]); } for (let i = n; i >= 0; i--) { const c = (i / n) * Math.PI / 2; o.push([R * Math.sin(c), b + hd * Math.cos(c)]); i2.push([(R - t) * Math.sin(c), b + (hd - t) * Math.cos(c)]); } return o.concat(i2.reverse()); };
  const fillP = (R, a, h, hd) => { const o = []; for (let i = 0; i <= 10; i++) { const c = (i / 10) * Math.PI / 2; o.push([R * Math.sin(c), a - hd * Math.cos(c)]); } return o.concat([[R, h], [0, h]]); };
  const noz = (K, nm, p, d, r, len, k) => { const P = v3(...p), D = v3(...d); nozzle(K.S, P, D, r, len, k || 'steel', nm + ' nozzle'); K.port(nm, p[0], p[1], p[2], d[0], d[1], d[2]); };
  // liquid layer between two heights in a horizontal half shell (z < 0), along x
  const band = (R, h0, h1, len, hex, op, name, xc, yc) => { const sh = new THREE.Shape(), n = 16; for (let i = 0; i <= n; i++) { const h = h0 + ((h1 - h0) * i) / n, w = Math.sqrt(Math.max(0, R * R - h * h)); if (i) sh.lineTo(w, h); else sh.moveTo(w, h); } sh.lineTo(0.0005, h1); sh.lineTo(0.0005, h0); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false }); g.translate(0, 0, -len / 2); g.rotateY(Math.PI / 2); const m = new THREE.Mesh(g, fluidMat(hex, op, 0.15, name)); m.name = name; m.position.set(xc, yc, 0); return m; };
  const saddle = (K, x, R, yc, k) => { const w = R * 0.86, sh = new THREE.Shape(), n = 14; sh.moveTo(-w, 0); sh.lineTo(w, 0); for (let i = 0; i <= n; i++) { const z = w - (2 * w * i) / n; sh.lineTo(z, yc - Math.sqrt(R * R - z * z)); } sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: false }); g.translate(0, 0, -0.01); g.rotateY(Math.PI / 2); g.translate(x, 0, 0); K.S.add(mesh(g, k || 'struct', 'saddle')); K.add(box(0.16, 0.02, 2 * w + 0.06, k || 'struct', 'saddle base plate'), x, 0.01, 0); [-0.7, -0.25, 0.25, 0.7].forEach((f) => { const z = f * w, h = yc - Math.sqrt(R * R - z * z); K.add(box(0.12, h, 0.014, k || 'struct', 'saddle rib'), x, h / 2, z); }); };
  const legs3 = (K, n, R, h, k, half) => { for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU; K.add(cyl(R * 0.045 + 0.012, h, 'y', k || 'struct', 'leg', 12), R * 0.92 * Math.cos(a), h / 2, R * 0.92 * Math.sin(a)); K.add(box(R * 0.2 + 0.03, 0.012, R * 0.2 + 0.03, k || 'struct', 'foot plate'), R * 0.92 * Math.cos(a), 0.006, R * 0.92 * Math.sin(a)); } };
  const vMotor = (K, R, L, x, y, z, k) => { const m = motorX(R, L, k); m.rotation.z = Math.PI / 2; K.add(m, x, y + L / 2, z); return m; };
  // plate or ring standing across a horizontal vessel, back half only, between two heights
  const crossPlate = (R, h0, h1, t, k, name) => { const sh = new THREE.Shape(), n = 16; for (let i = 0; i <= n; i++) { const h = h0 + ((h1 - h0) * i) / n, w = Math.sqrt(Math.max(0, R * R - h * h)); if (i) sh.lineTo(w, h); else sh.moveTo(w, h); } sh.lineTo(0, h1); sh.lineTo(0, h0); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }); g.translate(0, 0, -t / 2); g.rotateY(Math.PI / 2); return mesh(g, k, name); };

  /* ---------- packed column: beds of structured or random packing, distributor, support and hold-down grids. size [diameter, height]; pos = bottom of the skirt ---------- */
  B.packed_column = (p, s, q) => {
    const D = Math.max(0.3, num(s[0], 1.2)), k = D / 1.2, K = kit(k, 'packed column (scale)'), { S } = K, cut = cutOf(q.cutaway, 'half'), H = clampN(num(s[1], 8) / k, 5, 40), R = 0.6, t = 0.014, hd = 0.3, ys = 1.1, y1 = H - hd, rand = q.packing === 'random', nb = clampN(Math.round(num(q.beds, 2)), 1, 4), M = 'steel', Ri = R - t;
    S.add(revCut(vesP(R, t, ys, y1, hd), M, 'column shell', cut)); S.add(revCut([[R - 0.012, 0], [R, 0], [R, ys], [R - 0.012, ys]], 'struct', 'skirt', cut)); S.add(revCut([[R - 0.1, 0], [R + 0.12, 0], [R + 0.12, 0.03], [R - 0.1, 0.03]], 'struct', 'base ring', cut));
    S.add(fluidRev(fillP(Ri - 0.002, ys, ys + 0.45, hd - t), PC.prod, 0.55, 'bottom liquid', cut));
    const top = y1 - 0.95, bot = ys + 1.15, gap = 0.95, hb = (top - bot - (nb - 1) * gap) / nb, ok = (z, r) => cut === 'none' || z < -(r || 0), grid = (y, nm, bars) => { const gs = []; for (let x = -Ri + 0.03; x < Ri; x += bars) { const w = Math.sqrt(Ri * Ri - x * x); gs.push(cut === 'none' ? GB(0.01, 0.06, 2 * w, x, y, 0) : GB(0.01, 0.06, w, x, y, -w / 2)); } S.add(MG(gs, 'ss', nm)); };
    const bed = (ya, yb) => { if (!rand) { const n = Math.max(1, Math.round((yb - ya) / 0.21)), h = (yb - ya) / n, lam = 0.05, a = 0.011, P = [[], []]; for (let l = 0; l < n; l++) { const o = l % 2, ya1 = ya + l * h + 0.003, yb1 = ya + (l + 1) * h - 0.003; let sg = 1; for (let c = -Ri + 0.02; c < (o || cut === 'none' ? Ri : 0); c += 0.028, sg = -sg) { const w = Math.sqrt(Math.max(0, Ri * Ri - c * c)), u0 = -w, u1 = o && cut !== 'none' ? 0 : w, m = Math.ceil((u1 - u0) / (lam / 2)) + 8, pt = (i, top2) => { const u = clampN(u0 - 0.2 + (i * lam) / 2 + (sg > 0 ? 1 : -1) * (top2 ? h : 0) + (sg > 0 ? 0 : h), u0, u1), d = (i % 2 ? a : -a); return o ? [c + d, top2 ? yb1 : ya1, u] : [u, top2 ? yb1 : ya1, c + d]; }; for (let i = 0; i < m + 4; i++) { const A = pt(i, 0), B2 = pt(i + 1, 0), C = pt(i + 1, 1), D2 = pt(i, 1); if (Math.abs(A[o ? 2 : 0] - B2[o ? 2 : 0]) + Math.abs(C[o ? 2 : 0] - D2[o ? 2 : 0]) < 1e-5) continue; P[o].push(...A, ...B2, ...C, ...A, ...C, ...D2); } } }
        P.forEach((arr, i) => { if (!arr.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, matD(i ? 'packM' : 'ss')); m.name = 'structured packing, layers turned 90°'; S.add(m); }); }
      else { const rn = rnd3(7), gs = [], d = 0.075; for (let y = ya + d / 2; y < yb - d * 0.3; y += d * 0.9) for (let x = -Ri + d / 2; x < Ri - d * 0.4; x += d) for (let z = -Ri + d / 2; z < (cut === 'none' ? Ri : -0.01); z += d) { if (Math.hypot(x, z) > Ri - d * 0.55) continue; const c = new THREE.CylinderGeometry(d * 0.42, d * 0.42, d * 0.8, 8, 1, true); c.rotateX(rn() * 3); c.rotateZ(rn() * 3); c.translate(x + (rn() - 0.5) * 0.02, y + (rn() - 0.5) * 0.02, Math.min(z + (rn() - 0.5) * 0.02, cut === 'none' ? 9 : -d * 0.42)); gs.push(c); } const m = new THREE.Mesh(merge(gs), matD('packM')); m.name = 'random packing (Pall rings), ' + gs.length + ' drawn'; S.add(m); } };
    const distr = (y) => { S.add(box(2 * Ri - 0.06, 0.12, 0.1, 'ss', 'main trough').translateY(y + 0.12).translateZ(-0.05)); const gs = [], dr = []; for (let i = 0; i < 7; i++) { const x = -0.48 + i * 0.16, w = Math.sqrt(Math.max(0, (Ri - 0.04) ** 2 - x * x)), zz = cut === 'none' ? [-w, w] : [-w, 0]; gs.push(GB(0.05, 0.07, zz[1] - zz[0], x, y, (zz[0] + zz[1]) / 2)); for (let z = zz[0] + 0.05; z < zz[1]; z += 0.11) dr.push(GC(0.006, 0.07, 'y', x, y - 0.06, z, 6)); } S.add(MG(gs, 'ss', 'distributor arms'), MG(dr, 'ss', 'drip tubes')); };
    for (let b = 0; b < nb; b++) { const ya = bot + b * (hb + gap), yb = ya + hb; grid(ya - 0.04, 'support grid', 0.06); bed(ya, yb); grid(yb + 0.035, 'hold-down grid', 0.1); distr(yb + 0.24); K.L(0.25, (ya + yb) / 2, 0.05, rand ? 'random packing: Pall rings' : 'structured packing: layers turned 90°'); K.L(-0.35, yb + 0.28, 0.05, 'liquid distributor');
      if (b) { const yt = ya - 0.3, ch = [[-0.36, -0.2], [0, -0.2], [0.36, -0.2], [-0.18, -0.42], [0.18, -0.42]]; S.add(revCut([[0, yt], [Ri, yt], [Ri, yt + 0.012], [0, yt + 0.012]], 'ss', 'collector tray', cut)); ch.forEach(([x, z]) => { K.add(cyl(0.055, 0.18, 'y', 'ss', 'chimney', 18), x, yt + 0.1, z); K.add(cyl(0.085, 0.01, 'y', 'ss', 'chimney hat', 18), x, yt + 0.23, z); }); S.add(fluidRev([[0, yt + 0.012], [Ri - 0.002, yt + 0.012], [Ri - 0.002, yt + 0.09], [0, yt + 0.09]], PC.water, 0.5, 'collected liquid', cut)); K.L(0.42, yt + 0.12, 0.05, 'collector tray with chimneys'); }
      [-0.4, -0.15, 0.12, 0.38].forEach((x, i) => { const z = -0.12 - 0.07 * (i % 2); K.dots([v3(x, yb + 0.14, z), v3(x + 0.06, (ya + yb) / 2, z - 0.05), v3(x, ya - 0.2, z)], PC.water, PC.prod, 1, 0.016, 0.13, 'liquid', 2); }); }
    [-0.3, 0.02, 0.3].forEach((x) => K.dots([v3(x * 0.5, ys + 0.7, -0.1), v3(x, bot, -0.1), v3(x, top + 0.2, -0.1), v3(0, y1 + 0.1, -0.05), v3(0, H + 0.15, 0)], '#ffb07a', PC.vap, 4, 0.022, 0.3, 'vapour', 2));
    S.add(revCut([[0, y1 - 0.12], [Ri, y1 - 0.12], [Ri, y1 - 0.02], [0, y1 - 0.02]], 'grating', 'demister (wire mesh)', cut, 40, 'grating'));
    noz(K, 'vapour_out', [0, H + 0.2, 0], [0, 1, 0], 0.13, 0.22, M); noz(K, 'vapour_in', [-R - 0.2, ys + 0.75, 0], [-1, 0, 0], 0.13, 0.22, M); noz(K, 'reflux', [R + 0.2, top + 0.38, 0], [1, 0, 0], 0.05, 0.24, M); if (nb > 1) noz(K, 'feed', [-R - 0.2, bot + hb + 0.62, 0], [-1, 0, 0], 0.06, 0.24, M); S.add(tubeAlong([v3(0, ys - hd + 0.02, 0), v3(0, ys - hd - 0.25, 0), v3(R + 0.2, ys - hd - 0.25, 0)], 0.05, M, 'bottom outlet pipe', 0.12)); K.port('bottoms', R + 0.2, ys - hd - 0.25, 0, 1, 0, 0);
    S.add(tubeAlong([v3(R, top + 0.38, 0), v3(0, top + 0.38, 0), v3(0, top + 0.3, 0)], 0.035, 'ss', 'reflux pipe', 0.06)); K.L(0, y1 - 0.07, 0.05, 'demister'); K.L(0.1, ys + 0.2, 0.1, 'bottom liquid'); return K.out();
  };

  /* ---------- stirred tank reactor with jacket. size [diameter, straight height]; pos = floor centre ---------- */
  B.stirred_reactor = (p, s, q) => {
    const D = Math.max(0.2, num(s[0], 1.6)), k = D / 1.6, K = kit(k, 'stirred reactor (scale)'), { S } = K, cut = cutOf(q.cutaway, 'half'), R = 0.8, t = 0.016, hd = 0.38, y0 = 1.0, hs = clampN(num(s[1], 1.7) / k, 0.9, 4), y1 = y0 + hs, kind = ['pitched', 'rushton', 'anchor'].includes(q.impeller) ? q.impeller : 'pitched', pipeJ = q.jacket === 'half_pipe', M = 'ss', nBf = clampN(Math.round(num(q.baffles, kind === 'anchor' ? 0 : 4)), 0, 4), yl = y0 + hs * 0.8;
    S.add(revCut(vesP(R, t, y0, y1, hd), M, 'vessel wall', cut));
    if (pipeJ) { const gs = []; for (let y = y0 + 0.06; y < yl - 0.05; y += 0.115) { const tt = new THREE.TorusGeometry(R + 0.004, 0.042, 8, cut === 'half' ? 30 : 60, cut === 'half' ? Math.PI : TAU); tt.rotateX(-Math.PI / 2); tt.translate(0, y, 0); gs.push(tt); } S.add(MG(gs, 'steel', 'half-pipe coil jacket')); } else { const Rj = R + 0.07, o = [], i2 = []; for (let i = 2; i <= 10; i++) { const c = (i / 10) * Math.PI / 2; o.push([Rj * Math.sin(c), y0 - (hd + 0.07) * Math.cos(c)]); i2.push([(Rj - 0.01) * Math.sin(c), y0 - (hd + 0.06) * Math.cos(c)]); } S.add(revCut(o.concat([[Rj, yl], [R, yl + 0.06], [R, yl + 0.048], [Rj - 0.01, yl - 0.006]], i2.reverse()), 'steel', 'jacket', cut)); const w = []; for (let i = 2; i <= 10; i++) { const c = (i / 10) * Math.PI / 2; w.push([(Rj - 0.012) * Math.sin(c), y0 - (hd + 0.058) * Math.cos(c)]); } const wi = []; for (let i = 10; i >= 2; i--) { const c = (i / 10) * Math.PI / 2; wi.push([(R + 0.001) * Math.sin(c), y0 - (hd + 0.001) * Math.cos(c)]); } S.add(fluidRev(w.concat([[Rj - 0.012, yl - 0.02], [R + 0.001, yl - 0.02]], wi), PC.hot, 0.5, 'heating or cooling medium', cut)); }
    S.add(fluidRev(fillP(R - t - 0.002, y0, yl, hd - t), '#2f9ccc', 0.55, 'reaction mixture', cut));
    for (let i = 0; i < nBf; i++) { const a = -Math.PI * (nBf === 4 ? [0.02, 0.5, 0.98, 1.5][i] : (i + 0.5) / nBf), b = box(0.13, yl - y0 + 0.1, 0.012, M, 'baffle'); b.rotation.y = -a; if (cut === 'half' && Math.sin(a) > 0.2) continue; K.add(b, (R - 0.12) * Math.cos(a), (y0 + yl) / 2, (R - 0.12) * Math.sin(a)); }
    const rot = new THREE.Group(), yTop = y1 + hd; rot.name = 'agitator (turns)'; S.add(rot); const yi = kind === 'anchor' ? y0 - hd + 0.06 : y0 + 0.08; rot.add(put(cyl(0.032, yTop + 0.35 - yi, 'y', M, 'agitator shaft', 20), 0, (yTop + 0.35 + yi) / 2, 0));
    const Ri = kind === 'anchor' ? R - 0.06 : 0.28;
    if (kind === 'anchor') { const pts = [v3(-Ri, yl - 0.1, 0)]; for (let i = 0; i <= 16; i++) { const c = -Math.PI / 2 + (i / 16) * Math.PI; pts.push(v3(Ri * Math.sin(c), y0 - (hd - 0.07) * Math.cos(c), 0)); } pts.push(v3(Ri, yl - 0.1, 0)); rot.add(mesh(sweep(pts, 0.026, 10), M, 'anchor')); [0.3, 0.8].forEach((f) => rot.add(put(cyl(0.02, 2 * Ri, 'x', M, 'cross arm', 12), 0, y0 + (yl - y0) * f, 0))); }
    else [yi, yi + 0.62].filter((y) => y < yl - 0.2).forEach((y) => { rot.add(put(cyl(0.06, 0.1, 'y', M, 'impeller hub', 20), 0, y, 0)); if (kind === 'rushton') rot.add(put(cyl(0.2, 0.012, 'y', M, 'impeller disc', 36), 0, y, 0)); const n = kind === 'rushton' ? 6 : 4; for (let i = 0; i < n; i++) { const b = new THREE.Group(), bl = kind === 'rushton' ? put(box(0.14, 0.11, 0.01, M, 'flat blade'), Ri - 0.07, 0, 0) : put(box(Ri - 0.04, 0.012, 0.13, M, 'pitched blade (45°)'), Ri / 2 + 0.02, 0, 0); if (kind !== 'rushton') bl.rotation.x = Math.PI / 4; b.add(bl); b.rotation.y = (i / n) * TAU; b.position.y = y; rot.add(b); } });
    K.turn(rot, v3(0, 1, 0), kind === 'anchor' ? 2 : 6);
    K.add(cyl(0.2, 0.04, 'y', M, 'mounting flange', 32), 0, yTop + 0.02, 0); K.add(cyl(0.085, 0.16, 'y', 'dark', 'mechanical seal', 24), 0, yTop + 0.12, 0); [0, 1, 2, 3].forEach((i) => { const a = (i / 4) * TAU + 0.785; K.add(box(0.03, 0.34, 0.03, 'procBlue', 'lantern post'), 0.15 * Math.cos(a), yTop + 0.2, 0.15 * Math.sin(a)); }); K.add(box(0.36, 0.26, 0.34, 'procBlue', 'reduction gearbox'), 0, yTop + 0.5, 0); vMotor(K, 0.13, 0.34, 0, yTop + 0.63, 0, 'motor');
    if (kind !== 'anchor') [[1, -0.42], [-1, -0.42]].forEach(([sx]) => K.dots([v3(0.08 * sx, yl - 0.25, -0.12), v3(0.1 * sx, yi + 0.05, -0.12), v3(0.5 * sx, yi - 0.05, -0.18), v3(0.66 * sx, yi + 0.3, -0.18), v3(0.62 * sx, yl - 0.2, -0.16), v3(0.2 * sx, yl - 0.12, -0.12), v3(0.08 * sx, yl - 0.25, -0.12)], '#0f6fd0', '#0f6fd0', 1, 0.018, 0.13, 'mixing loop', 2));
    noz(K, 'feed', [-0.42, yTop + 0.18, -0.22], [0, 1, 0], 0.05, 0.4, M); noz(K, 'vent', [0.42, yTop + 0.16, -0.22], [0, 1, 0], 0.05, 0.4, M); K.add(cyl(0.2, 0.14, 'y', M, 'manhole', 28), 0.02, y1 + hd * 0.72, -0.46); K.add(cyl(0.24, 0.03, 'y', M, 'manhole cover', 28), 0.02, y1 + hd * 0.72 + 0.085, -0.46); noz(K, 'outlet', [0, y0 - hd - 0.24, 0], [0, -1, 0], 0.06, 0.26, M); K.add(cyl(0.09, 0.1, 'y', 'procGreen', 'bottom outlet valve', 20), 0, y0 - hd - 0.12, 0); noz(K, 'jacket_in', [R + 0.24, y0 + 0.1, 0], [1, 0, 0], 0.035, 0.2, 'steel'); noz(K, 'jacket_out', [-R - 0.24, yl - 0.1, 0], [-1, 0, 0], 0.035, 0.2, 'steel');
    S.add(tubeAlong([v3(0.5, y1 + hd * 0.6, -0.3), v3(0.5, y0 + 0.25, -0.3)], 0.016, M, 'thermowell')); for (const [x, z] of [[0.93, -0.35], [-0.93, -0.35], [0, -0.98]]) { K.add(box(0.1, y0 + 0.25, 0.1, 'struct', 'support leg'), x, (y0 + 0.25) / 2, z); K.add(box(0.22, 0.02, 0.22, 'struct', 'foot plate'), x, 0.01, z); const l = Math.hypot(x, z), lg = box(l - R + 0.06, 0.16, 0.07, 'struct', 'support lug'); lg.rotation.y = -Math.atan2(z, x); K.add(lg, (x / l) * (l + R) / 2, y0 + 0.16, (z / l) * (l + R) / 2); }
    K.L(0.3, yi, 0.2, { pitched: 'pitched-blade turbine: pushes liquid down', rushton: 'Rushton turbine: shears gas bubbles', anchor: 'anchor: sweeps the wall, for thick products' }[kind]); K.L(R + 0.05, y0 + hs * 0.4, 0.1, pipeJ ? 'half-pipe coil jacket' : 'jacket: heats or cools the wall'); if (nBf) K.L(-R + 0.12, yl - 0.1, 0.05, 'baffles stop the liquid from just turning round'); K.L(0.1, yTop + 0.12, 0.1, 'mechanical seal'); K.L(0.1, yTop + 0.5, 0.2, 'gearbox + motor'); return K.out();
  };

  /* ---------- oil / gas / water separator. size [diameter, length between tangent lines]; horizontal (3 or 2 phases) or vertical ---------- */
  B.separator = (p, s, q) => {
    const D = Math.max(0.3, num(s[0], 1.4)), k = D / 1.4, K = kit(k, 'separator (scale)'), { S } = K, cut = cutOf(q.cutaway, 'half'), R = 0.7, t = 0.018, hd = 0.35, Ri = R - t, M = 'procGreen', two = +q.phases === 2, vert = q.orientation === 'vertical';
    if (vert) {
      const y0 = 1.0, y1 = y0 + clampN(num(s[1], 3) / k, 2, 8), yl = y0 + 0.7, yi = y0 + (y1 - y0) * 0.52; S.add(revCut(vesP(R, t, y0, y1, hd), M, 'vessel wall', cut), revCut(tube(R - 0.012, R, 0, y0), 'struct', 'skirt', cut)); S.add(fluidRev(fillP(Ri - 0.002, y0, yl, hd - t), PC.oil, 0.6, 'liquid', cut));
      noz(K, 'in', [-R - 0.25, yi, 0], [-1, 0, 0], 0.12, 0.27, M); noz(K, 'gas_out', [0, y1 + hd + 0.22, 0], [0, 1, 0], 0.12, 0.24, M); K.add(box(0.02, 0.4, 0.34, 'ss', 'inlet deflector plate'), -R + 0.22, yi, -0.17); S.add(revCut([[0, y1 - 0.2], [Ri, y1 - 0.2], [Ri, y1 - 0.05], [0, y1 - 0.05]], 'grating', 'mist extractor (wire mesh)', cut, 40, 'grating')); S.add(tubeAlong([v3(0, y0 - hd + 0.02, 0), v3(0, y0 - hd - 0.2, 0), v3(R + 0.25, y0 - hd - 0.2, 0)], 0.06, M, 'liquid outlet pipe', 0.12)); K.port('liquid_out', R + 0.25, y0 - hd - 0.2, 0, 1, 0, 0); const vb = box(0.26, 0.12, 0.01, 'ss', 'vortex breaker'); K.add(vb, 0, y0 - hd + 0.13, -0.02);
      K.dots([v3(-R - 0.3, yi, -0.04), v3(-R + 0.18, yi, -0.04)], PC.gas, PC.gas, 1, 0.03, 0.12, 'gas with droplets', 2); [-0.25, 0.05, 0.3].forEach((x, i) => K.dots([v3(-R + 0.26, yi - 0.1 + i * 0.1, -0.1), v3(x, yi + 0.4, -0.12), v3(x, y1 - 0.2, -0.1), v3(0, y1 + hd, -0.02), v3(0, y1 + hd + 0.2, 0)], PC.gas, '#cfe88a', 2, 0.026, 0.2, 'gas', 2)); [-0.35, -0.2].forEach((x) => K.dots([v3(x - 0.08, yi - 0.2, -0.1), v3(x, yl, -0.1)], PC.oil, PC.oil, 1, 0.016, 0.09, 'droplets', 2)); [-0.2, 0.2].forEach((x) => K.dots([v3(x, y1 - 0.22, -0.2), v3(x, yl, -0.2)], PC.oil, PC.oil, 1, 0.012, 0.16, 'droplets from the mesh', 2)); K.L(-R + 0.22, yi, 0.1, 'deflector: the stream hits it, liquid falls'); K.L(0, y1 - 0.12, 0.1, 'mist extractor catches fine droplets'); K.L(0.1, yl, 0.1, 'liquid level'); return K.out();
    }
    const L = clampN(num(s[1], 4.6) / k, 3, 12), yc = 1.35, xw = L / 2 - 0.85, hw = -0.22, ho = 0.1, xi = -L / 2 + 0.25, x0 = -L / 2; const sh = revX(vesP(R, t, -L / 2, L / 2, hd), M, 'vessel wall', cut); sh.position.y = yc; S.add(sh); saddle(K, -L * 0.3, R, yc); saddle(K, L * 0.3, R, yc);
    const lenA = xw - x0 + hd * 0.4, xa = (xw + x0 - hd * 0.4) / 2; if (two) S.add(band(Ri - 0.002, -Ri + 0.004, ho, L + hd * 0.8, PC.oil, 0.55, 'liquid', 0, yc)); else { S.add(band(Ri - 0.002, -Ri + 0.004, hw, lenA, PC.water, 0.6, 'water', xa, yc)); S.add(band(Ri - 0.002, hw, ho, lenA, PC.oil, 0.65, 'oil', xa, yc)); S.add(band(Ri - 0.002, -Ri + 0.004, -0.12, L / 2 - xw + hd * 0.4, PC.oil, 0.65, 'oil behind the weir', (L / 2 + hd * 0.4 + xw) / 2, yc)); K.add(crossPlate(Ri, -Ri + 0.002, ho, 0.016, 'ss', 'weir'), xw, yc, 0); }
    noz(K, 'in', [xi, yc + R + 0.28, 0], [0, 1, 0], 0.13, 0.3, M); { const dv = new THREE.Group(); dv.name = 'inlet diverter'; const pl = box(0.5, 0.015, 0.5, 'ss', 'diverter plate'); pl.rotation.z = -0.5; dv.add(pl); K.add(dv, xi + 0.02, yc + R - 0.34, -0.26); } noz(K, 'gas_out', [L / 2 - 0.35, yc + R + 0.28, 0], [0, 1, 0], 0.12, 0.3, M);
    { const xp = -L / 2 + 0.75, g2 = new THREE.Group(); g2.name = 'calming baffle (perforated)'; const gs = []; for (let y = -Ri + 0.05; y < ho + 0.12; y += 0.06) { const w = Math.sqrt(Math.max(0, Ri * Ri - y * y)); gs.push(GB(0.01, 0.034, w, xp, yc + y, -w / 2)); } S.add(MG(gs, 'ss', 'calming baffle')); K.L(xp + 0.3, yc - 0.45, 0.1, 'calming baffle: slows the liquid'); } K.add(box(0.2, 0.34, 0.5, 'grating', 'mist extractor (wire mesh)'), L / 2 - 0.35, yc + R - 0.24, -0.27); K.add(box(0.24, 0.02, 0.54, 'ss', 'mist extractor frame'), L / 2 - 0.35, yc + R - 0.42, -0.27);
    const outl = two ? [['liquid_out', L / 2 - 0.5]] : [['water_out', xw - 0.35], ['oil_out', L / 2 - 0.25]]; outl.forEach(([n, x]) => { noz(K, n, [x, yc - R - 0.25, 0], [0, -1, 0], 0.07, 0.27, M); [0, 1].forEach((i) => { const b = box(0.22, 0.12, 0.008, 'ss', 'vortex breaker'); b.rotation.y = i * Math.PI / 2 - 0.4; K.add(b, x, yc - Ri + 0.08, -0.1); }); });
    const yw = yc - 0.4, yo = yc - 0.05, yg = yc + 0.38; K.dots([v3(xi, yc + R + 0.25, 0), v3(xi, yc + R - 0.3, -0.12)], '#7f8f3a', '#7f8f3a', 1, 0.034, 0.12, 'oil, gas and water', 2); [0, 1].forEach((i) => K.dots([v3(xi + 0.2, yg - i * 0.1, -0.15 - i * 0.2), v3(0, yg + i * 0.08, -0.15 - i * 0.2), v3(L / 2 - 0.5, yg, -0.15 - i * 0.1), v3(L / 2 - 0.35, yc + R, -0.06), v3(L / 2 - 0.35, yc + R + 0.25, 0)], PC.gas, '#cfe88a', 2, 0.028, 0.24, 'gas', 2));
    if (two) K.dots([v3(xi + 0.3, yo, -0.15), v3(L / 2 - 0.55, yo - 0.1, -0.15), v3(L / 2 - 0.5, yc - R - 0.2, 0)], PC.oil, PC.oil, 1, 0.024, 0.16, 'liquid', 2); else { K.dots([v3(xi + 0.6, yw + 0.15, -0.14), v3(0, yw, -0.14), v3(xw - 0.38, yw - 0.02, -0.12), v3(xw - 0.35, yc - R - 0.2, 0)], PC.water, '#0f5fc0', 2, 0.024, 0.17, 'water', 2); K.dots([v3(xi + 0.6, yo, -0.14), v3(xw - 0.1, yc + ho - 0.03, -0.14), v3(xw + 0.06, yc + ho + 0.02, -0.12), v3(xw + 0.12, yc - 0.1, -0.12), v3(L / 2 - 0.25, yc - 0.4, -0.08), v3(L / 2 - 0.25, yc - R - 0.2, 0)], PC.oil, '#8f5f08', 2, 0.022, 0.17, 'oil', 2); [-1, -0.2, 0.5].forEach((x) => K.dots([v3(x, yc + ho - 0.04, -0.25), v3(x + 0.12, yc + hw + 0.02, -0.25)], PC.water, PC.water, 1, 0.012, 0.09, 'water drops sink', 2)); K.L(xw, yc + ho + 0.1, 0.05, 'weir: only oil flows over'); K.L(-0.1, yc + hw - 0.15, 0.1, 'water layer'); K.L(0.2, yc - 0.05, 0.1, 'oil layer floats on water'); }
    K.L(xi, yc + R - 0.4, 0.05, 'inlet diverter'); K.L(L / 2 - 0.35, yc + R - 0.24, 0.1, 'mist extractor'); K.L(0, yc + 0.45, 0.1, 'gas space'); const lg = new THREE.Group(); lg.name = 'level gauge'; lg.add(cyl(0.016, 0.8, 'y', 'glass', 'gauge glass', 12)); [-0.36, 0.36].forEach((y) => lg.add(put(cyl(0.02, 0.08, 'y', 'dark', 'gauge cock', 12), 0, y, 0))); K.add(lg, L / 2 + hd + 0.06, yc, 0); return K.out();
  };

  /* ---------- gas cyclone, Stairmand high-efficiency proportions: inlet 0.5 D × 0.2 D, outlet 0.5 D, cylinder 1.5 D, total 4 D, dust outlet 0.375 D ---------- */
  B.cyclone = (p, s, q) => {
    const D = Math.max(0.05, num(s[0], 0.8)), k = D, K = kit(k, 'cyclone (scale)'), { S } = K, cut = cutOf(q.cutaway, 'half'), t = 0.012, yb = 1.0, y0 = yb, yc = y0 + 2.5, yt = y0 + 4, M = 'procBlue', Rb = 0.1875;
    S.add(revCut([[Rb, y0], [0.5, yc], [0.5, yt], [0.5 - t, yt], [0.5 - t, yc], [Rb - t, y0]], M, 'cylinder and cone', cut), revCut([[0.25, yt], [0.5, yt], [0.5, yt + t], [0.25, yt + t]], M, 'roof plate', cut), revCut(tube(0.25 - t, 0.25, yt - 0.5, yt + 0.55), 'ss', 'vortex finder (outlet pipe)', cut), revCut(tube(0.25, 0.32, yt + 0.53, yt + 0.55), 'ss', 'outlet flange', cut));
    const hz = -0.4; { const xL = -0.95, g2 = new THREE.Group(); g2.name = 'tangential inlet duct'; const y = yt - 0.26; g2.add(put(box(0.95, t, 0.2, M, 'inlet duct top'), xL / 2, y + 0.25, hz), put(box(0.95, t, 0.2, M, 'inlet duct bottom'), xL / 2, y - 0.25, hz), put(box(0.95, 0.5, t, M, 'inlet duct side'), xL / 2, y, hz - 0.1), put(box(0.6, 0.5, t, M, 'inlet duct side'), xL + 0.3, y, hz + 0.1)); g2.add(put(framePanel(0.3, 0.6, 0.02, 0, 0, 0.5, 0.2, M, 'inlet flange'), xL, y, hz)); S.add(g2); K.port('in', xL, y, hz, -1, 0, 0); }
    S.add(revCut([[Rb - t, y0 - 0.02], [Rb + 0.06, y0 - 0.02], [Rb + 0.06, y0], [Rb - t, y0]], M, 'dust outlet flange', cut)); S.add(revCut([[0.09, 0.42], [0.36, 0.72], [0.36, y0 - 0.02], [0.36 - t, y0 - 0.02], [0.36 - t, 0.725], [0.09 - t, 0.425]], M, 'dust hopper', cut), revCut([[Rb, y0 - 0.02], [0.36, y0 - 0.02], [0.36, y0 - 0.01], [Rb, y0 - 0.01]], M, 'hopper roof', cut)); S.add(revCut([[0, 0.44], [0.085, 0.44], [0.23, 0.6], [0.05, 0.68], [0, 0.69]], 'cakeM', 'collected dust', cut, 40, 'cakeM'));
    const rv = new THREE.Group(); rv.name = 'rotary valve rotor (turns)'; K.add(rv, 0, 0.31, 0); for (let i = 0; i < 6; i++) { const b = new THREE.Group(); b.add(put(box(0.085, 0.008, 0.17, 'ss', 'rotor vane'), 0.048, 0, 0)); b.rotation.z = (i / 6) * TAU; rv.add(b); } rv.add(cyl(0.02, 0.3, 'z', 'steel', 'rotor shaft', 14)); K.turn(rv, v3(0, 0, 1), -1); { const cs = revCut(tube(0.098, 0.112, -0.09, 0.09), 'dark', 'rotary valve housing', 'none'); cs.rotation.x = Math.PI / 2; S.add(put(cs, 0, 0.31, -0.0)); } K.port('dust', 0, 0.18, 0, 0, -1, 0); K.port('out', 0, yt + 0.55, 0, 0, 1, 0);
    const hel = (r0, r1, ya, yb2, n, a0, sg) => { const o = []; for (let i = 0; i <= n * 24; i++) { const u = i / (n * 24), a = a0 + sg * u * n * TAU, y = ya + (yb2 - ya) * u, r = r0 + (r1 - r0) * u; o.push(v3(r * Math.cos(a), y, r * Math.sin(a))); } return o; };   // the gas turns the same way going down and going up
    const rAt = (y) => (y > yc ? 0.44 : Rb - 0.03 + ((0.44 - Rb + 0.03) * (y - y0)) / (yc - y0)), down = [v3(-0.95, yt - 0.3, hz), v3(-0.1, yt - 0.3, hz)]; for (let i = 0; i <= 150; i++) { const u = i / 150, a = -Math.PI / 2 + u * 5.5 * TAU, y = yt - 0.32 - u * 3.2, r = rAt(y) - 0.03; down.push(v3(r * Math.cos(a), y, r * Math.sin(a))); } K.dots(down, PC.air, '#3f8fe0', 4, 0.024, 0.16, 'dusty gas spins down', 2); const up = hel(0.07, 0.15, y0 + 0.35, yt - 0.4, 6, 0, 1).concat([v3(0.1, yt + 0.1, 0.05), v3(0, yt + 0.6, 0)]); K.dots(up, '#9fe0ff', '#d8f4ff', 3, 0.02, 0.14, 'clean gas rises in the core', 2); const du = []; for (let i = 0; i <= 130; i++) { const u = i / 130, a = -Math.PI / 2 + 0.6 + u * 5 * TAU, y = yt - 0.3 - u * 3.65, r = Math.max(0.1, rAt(Math.max(y0, y)) - 0.004); du.push(v3(r * Math.cos(a), y, r * Math.sin(a))); } du.push(v3(0.05, 0.75, 0)); K.dots(du, PC.dust, '#5a3517', 2, 0.013, 0.085, 'dust on the wall', 2);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.785; if (cut === 'half' && Math.sin(a) > 0.1 && q.frame === false) continue; K.add(box(0.05, yc, 0.05, 'struct', 'support post'), 0.66 * Math.cos(a), yc / 2, 0.66 * Math.sin(a)); K.add(box(0.18, 0.05, 0.05, 'struct', 'bracket').rotateY(-a), 0.57 * Math.cos(a), yc - 0.025, 0.57 * Math.sin(a)); }
    K.L(-0.7, yt + 0.12, hz, 'tangential inlet: the gas starts to spin'); K.L(0.15, yt - 0.35, 0.05, 'vortex finder'); K.L(0.4, yc - 0.3, 0.05, 'outer vortex goes down, dust is thrown to the wall'); K.L(0.02, yc - 1, 0.05, 'inner vortex: clean gas goes up'); K.L(0.25, 0.6, 0.05, 'dust hopper'); K.L(0.1, 0.28, 0.1, 'rotary valve: lets dust out, keeps air out'); return K.out();
  };

  /* ---------- liquid filters: cartridge | bag | sand. size [diameter, height]; pos = floor centre ---------- */
  B.filter_vessel = (p, s, q) => {
    const kind = ['cartridge', 'bag', 'sand'].includes(q.kind) ? q.kind : 'cartridge', D0 = kind === 'sand' ? 1.2 : 0.5, D = Math.max(0.1, num(s[0], D0)), k = D / 0.5, K = kit(k, kind + ' filter (scale)'), { S } = K, cut = cutOf(q.cutaway, 'half'), R = 0.25, t = 0.007, M = kind === 'sand' ? 'procBlue' : 'ss', sand = kind === 'sand', hd = sand ? 0.12 : 0.1, y0 = sand ? 0.32 : 0.36, y1 = y0 + (sand ? 0.6 : 0.9), Ri = R - t; S.add(revCut(vesP(R, t, y0, y1, hd), M, 'vessel wall', cut)); legs3(K, sand ? 3 : 3, R, y0 + 0.04, 'struct');
    S.add(fluidRev(fillP(Ri - 0.001, y0, y1, hd - t).slice(0, -1).concat([[Ri * 0.75, y1 + hd * 0.62], [0, y1 + hd - t]]), PC.water, 0.16, 'water', cut));
    if (!sand) { [-1, 1].forEach((sg) => S.add(revCut([[R - t, y1 - 0.03 + sg * 0.014], [R + 0.05, y1 - 0.03 + sg * 0.014], [R + 0.05, y1 - 0.03 + sg * 0.002], [R - t, y1 - 0.03 + sg * 0.002]], M, 'cover flange', cut))); for (let i = 0; i < 10; i++) { const a = -(i + 0.5) / 10 * Math.PI; K.add(cyl(0.008, 0.07, 'y', 'dark', 'swing bolt', 8), (R + 0.028) * Math.cos(a), y1 - 0.03, (R + 0.028) * Math.sin(a)); } }
    const ok = (z) => cut === 'none' || z < -0.02;
    if (kind === 'cartridge') { const yp = y0 + 0.06; S.add(revCut([[0, yp], [Ri, yp], [Ri, yp + 0.016], [0, yp + 0.016]], 'steel', 'tube sheet', cut)); const C = [[0, 0]]; for (let i = 0; i < 6; i++) C.push([0.1 * Math.cos((i / 6) * TAU), 0.1 * Math.sin((i / 6) * TAU)]); for (let i = 0; i < 12; i++) C.push([0.193 * Math.cos(((i + 0.5) / 12) * TAU), 0.193 * Math.sin(((i + 0.5) / 12) * TAU)]); const hc = 0.68; let first = true; C.forEach(([x, z]) => { if (cut !== 'none' && z > 0.01) return; const open = Math.abs(z) < 0.02 && cut !== 'none', g2 = new THREE.Group(); g2.name = 'filter cartridge'; g2.add(revCut(tube(0.014, 0.036, yp + 0.03, yp + hc), 'filterM', 'pleated filter element', open ? 'half' : 'none', 24, 'filterM'), revCut(tube(0.012, 0.014, yp, yp + hc), 'grating', 'core tube', open ? 'half' : 'none', 16, 'grating')); g2.add(put(cyl(0.037, 0.02, 'y', 'ptfe', 'end cap', 20), 0, yp + hc + 0.01, open ? -0 : 0)); if (!open) { const rb = []; for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; rb.push(GB(0.003, hc - 0.05, 0.006, 0.037 * Math.cos(a), yp + hc / 2 + 0.015, 0.037 * Math.sin(a))); } g2.add(MG(rb, 'ptfe', 'pleats')); } S.add(put(g2, x, 0, z)); });
      noz(K, 'in', [-R - 0.12, y1 - 0.2, 0], [-1, 0, 0], 0.035, 0.13, M); noz(K, 'out', [0, y0 - hd - 0.12, 0], [0, -1, 0], 0.035, 0.13, M); K.dots([v3(-R - 0.15, y1 - 0.2, 0), v3(-R + 0.03, y1 - 0.2, 0), v3(-0.15, y1 - 0.25, 0.005), v3(-0.146, yp + 0.4, 0.01), v3(-0.1, yp + 0.38, 0.005), v3(-0.1, yp, 0.005), v3(-0.02, y0 - hd + 0.04, 0.005), v3(0, y0 - hd - 0.12, 0)], '#7a6a3a', PC.clean, 4, 0.0075, 0.034, 'water through the filter', 2); K.dots([v3(-R + 0.03, y1 - 0.2, 0.003), v3(0.0, y1 - 0.08, 0.004), v3(0.155, y1 - 0.25, 0.006), v3(0.146, yp + 0.3, 0.01), v3(0.1, yp + 0.28, 0.005), v3(0.1, yp, 0.005), v3(0.02, y0 - hd + 0.04, 0.005), v3(0, y0 - hd - 0.12, 0)], '#7a6a3a', PC.clean, 4, 0.0075, 0.034, 'water through the filter', 2); K.L(0.1, yp + 0.45, 0.06, 'cartridge: flow from outside to inside'); K.L(-0.12, yp, 0.05, 'tube sheet separates dirty from clean'); }
    else if (kind === 'bag') { const yr = y1 - 0.06, rb = 0.17, yb = y0 + 0.02; S.add(revCut([[rb, yr], [Ri, yr], [Ri, yr + 0.012], [rb, yr + 0.012]], 'steel', 'support ring', cut)); S.add(revCut([[0, yb], [rb, yb], [rb, yr], [rb - 0.003, yr], [rb - 0.003, yb + 0.003], [0, yb + 0.003]], 'grating', 'perforated basket', cut, 40, 'grating')); { const gs = []; for (let y = yb + 0.04; y < yr; y += 0.05) { const tt = new THREE.TorusGeometry(rb + 0.002, 0.0025, 5, 30, cut === 'half' ? Math.PI : TAU); tt.rotateX(-Math.PI / 2); gs.push(tt.translate(0, y, 0)); } S.add(MG(gs, 'ss', 'basket rings')); } S.add(revCut([[0, yb + 0.004], [rb - 0.012, yb + 0.012], [rb - 0.004, yb + 0.05], [rb - 0.004, yr + 0.02], [rb - 0.012, yr + 0.02], [rb - 0.012, yb + 0.05], [0, yb + 0.014]], 'filterM', 'filter bag', cut, 40, 'filterM')); S.add(revCut([[0, yb + 0.015], [rb - 0.013, yb + 0.05], [rb - 0.013, yb + 0.16], [rb - 0.03, yb + 0.12], [0, yb + 0.05]], 'cakeM', 'collected dirt', cut, 40, 'cakeM')); noz(K, 'in', [-R - 0.12, y1 - 0.002, 0], [-1, 0, 0], 0.035, 0.13, M); noz(K, 'out', [0, y0 - hd - 0.12, 0], [0, -1, 0], 0.035, 0.13, M); [-1, 1].forEach((g) => K.dots([v3(-R - 0.15, y1, 0), v3(g * 0.05, y1 + 0.02, 0.004), v3(g * 0.1, yr - 0.25, 0.004), v3(g * 0.2, yb + 0.35, 0.004), v3(g * 0.205, yb + 0.05, 0.004), v3(0, y0 - hd + 0.04, 0.004), v3(0, y0 - hd - 0.12, 0)], '#7a6a3a', PC.clean, 3, 0.0085, 0.045, 'water through the bag', 2)); K.L(0.15, (yb + yr) / 2, 0.05, 'filter bag: dirt stays inside'); K.L(-0.17, (yb + yr) / 2 - 0.1, 0.05, 'perforated basket carries the bag'); K.L(0, yb + 0.1, 0.1, 'collected dirt'); }
    else { const ly = [[y0 - 0.02, y0 + 0.05, 'gravelM', 'gravel'], [y0 + 0.05, y0 + 0.28, 'sandM', 'sand'], [y0 + 0.28, y0 + 0.39, 'carbonM', 'anthracite']]; ly.forEach(([a, b, m, n]) => { S.add(revCut([[0, a], [Ri - 0.001, a], [Ri - 0.001, b], [0, b]], m, n + ' layer', cut, 40, m)); K.L(0.12, (a + b) / 2, 0.06, n); }); { const rn = rnd3(11), gs = []; for (let i = 0; i < 150; i++) { const x = (rn() * 2 - 1) * Ri * 0.95, y = y0 - 0.015 + rn() * 0.06; gs.push(new THREE.SphereGeometry(0.007 + rn() * 0.004, 6, 5).translate(x, y, 0.002)); } S.add(MG(gs, 'gravelM', 'gravel stones')); } const yn = y0 - 0.025; S.add(revCut([[0, yn - 0.008], [Ri, yn - 0.008], [Ri, yn], [0, yn]], 'steel', 'nozzle plate', cut)); for (let x = -0.2; x <= 0.2; x += 0.05) for (let z = -0.2; z <= 0; z += 0.05) if (Math.hypot(x, z) < Ri - 0.03) K.add(cyl(0.009, 0.026, 'y', 'ptfe', 'strainer nozzle', 8), x, yn + 0.013, z); K.add(cyl(0.05, 0.012, 'y', 'ss', 'inlet distributor plate', 20), 0, y1 + hd * 0.45, -0.0); noz(K, 'in', [0, y1 + hd + 0.12, 0], [0, 1, 0], 0.03, 0.13, M); noz(K, 'out', [0, y0 - hd - 0.1, 0], [0, -1, 0], 0.03, 0.11, M); [-0.17, -0.08, 0.02, 0.1, 0.18].forEach((x) => K.dots([v3(0, y1 + hd + 0.12, 0), v3(0, y1 + hd * 0.6, 0.002), v3(x, y1 - 0.02, 0.008), v3(x, yn - 0.02, 0.008), v3(0, y0 - hd + 0.04, 0.004), v3(0, y0 - hd - 0.1, 0)], '#7a6a3a', PC.clean, 5, 0.007, 0.05, 'water through the bed', 2)); K.L(-0.1, yn, 0.06, 'nozzle plate holds the bed'); }
    const gg = new THREE.Group(); gg.name = 'pressure gauge'; gg.add(cyl(0.028, 0.018, 'z', 'dark', 'gauge case', 24), put(cyl(0.024, 0.002, 'z', 'white', 'dial', 24), 0, 0, 0.01), put(cyl(0.005, 0.07, 'y', 'steel', 'gauge pipe', 8), 0, -0.05, 0)); K.add(gg, 0.14, y1 + hd + 0.06, -0.06); return K.out();
  };

  /* ---------- air-cooled (fin-fan) heat exchanger. size [tube length, width]; pos = ground centre ---------- */
  B.fin_fan_cooler = (p, s, q) => {
    const L = Math.max(2, num(s[0], 7)), W = Math.max(1, num(s[1], 2.6)), K = kit(1, 'air-cooled heat exchanger'), { S } = K, ind = q.draft === 'induced', nf = clampN(Math.round(num(q.fans, 2)), 1, 4), rows = clampN(Math.round(num(q.rows, 4)), 2, 8), yb = 3.0, pit = 0.0635, rf = 0.0286, hB = rows * pit * 0.866, Rf = Math.min(L / nf, W) * 0.41, hp = 0.75;
    const nt = Math.floor((W - 0.12) / pit), full = [], bare = [], Lb = L * 0.0; const stripe = canvasMat('finned tube', 64, 16, (x, w, h) => { x.fillStyle = '#c9d4dd'; x.fillRect(0, 0, w, h); x.fillStyle = '#6f7f8d'; for (let i = 0; i < w; i += 8) x.fillRect(i, 0, 3, h); }, [1, 1], 0xb7c3cd, 0.5); let nT = 0;
    for (let r = 0; r < rows; r++) for (let i = 0; i < nt - (r % 2); i++) { const z = -((nt - 1) * pit) / 2 + i * pit + (r % 2 ? pit / 2 : 0), y = yb + 0.04 + (r + 0.5) * pit * 0.866; const cutT = z > W * 0.28 ? L * 0.3 : 0, c = new THREE.CylinderGeometry(rf, rf, L - 0.14 - cutT, 8, 1, true); c.rotateZ(Math.PI / 2); const uv = c.attributes.uv, po = c.attributes.position; for (let j = 0; j < uv.count; j++) uv.setXY(j, po.getX(j) * 9, uv.getY(j)); c.translate(-cutT / 2, y, z); full.push(c); bare.push(GC(0.0127, L, 'x', 0, y, z, 6)); nT++; } const fm = new THREE.Mesh(merge(full), stripe); fm.name = 'finned tubes (' + nT + ')'; S.add(fm, MG(bare, 'steel', 'bare tube ends'));
    [-1, 1].forEach((g) => { const x = g * (L / 2 + 0.08); K.add(box(0.16, hB + 0.16, W, 'procBlue', g < 0 ? 'header box (in / out)' : 'return header box'), x, yb + 0.04 + hB / 2, 0); const pl = []; for (let r = 0; r < rows; r++) for (let i = 0; i < nt; i += 2) pl.push(v3(x + g * 0.08, yb + 0.04 + (r + 0.5) * pit * 0.866, -((nt - 1) * pit) / 2 + i * pit)); S.add(boltHeads(pl, v3(g, 0, 0), 0.018, 'dark')); }); [-1, 1].forEach((g) => K.add(box(L, hB + 0.16, 0.03, 'struct', 'side frame'), 0, yb + 0.04 + hB / 2, g * (W / 2 + 0.015)));
    noz(K, 'in', [-L / 2 - 0.08, yb + hB + 0.36, W * 0.25], [0, 1, 0], 0.08, 0.26, 'procBlue'); noz(K, 'out', [-L / 2 - 0.08, yb - 0.24, W * 0.25], [0, -1, 0], 0.08, 0.26, 'procBlue'); const y0 = ind ? yb + hB + 0.12 : yb, yFan = ind ? y0 + hp + 0.12 : y0 - hp - 0.12, sg = ind ? 1 : -1;
    for (let f = 0; f < nf; f++) { const x = -L / 2 + (L / nf) * (f + 0.5), lx = L / nf, gs = [], n = 32, pos = []; for (let i = 0; i < n; i++) { const q0 = [i, i + 1].map((e) => { const a = (e / n) * TAU, c = Math.cos(a), z = Math.sin(a), m = Math.max(Math.abs(c) / (lx / 2), Math.abs(z) / (W / 2)); return [[c / m, y0, z / m], [Rf * 1.03 * c, y0 + sg * hp, Rf * 1.03 * z]]; }); if (q0[0][0][2] > W * 0.2 && q.cutaway !== false) continue; pos.push(...q0[0][0], ...q0[1][0], ...q0[1][1], ...q0[0][0], ...q0[1][1], ...q0[0][1]); } const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.computeVertexNormals(); const pm2 = new THREE.Mesh(ge, matD('galv')); pm2.name = 'plenum (air box)'; K.add(pm2, x, 0, 0); S.add(put(revCut(tube(Rf * 1.03, Rf * 1.05, y0 + sg * hp - (ind ? 0 : 0.3), y0 + sg * hp + (ind ? 0.3 : 0)), 'galv', 'fan ring', 'none', 48), x, 0, 0));
      const rot = new THREE.Group(); rot.name = 'axial fan (turns)'; K.add(rot, x, yFan, 0); rot.add(cyl(Rf * 0.16, 0.12, 'y', 'dark', 'fan hub', 24)); for (let i = 0; i < 5; i++) { const b = new THREE.Group(), bl = box(Rf * 0.82, 0.02, Rf * 0.2, 'yellow', 'fan blade'); bl.position.x = Rf * 0.57; bl.rotation.x = -0.35; b.add(bl); b.rotation.y = (i / 5) * TAU; rot.add(b); } K.turn(rot, v3(0, 1, 0), 5); const yd = yFan - 0.55; K.add(cyl(0.035, 0.75, 'y', 'steel', 'fan shaft', 14), x, yFan - 0.35, 0); if (!ind) { K.add(cyl(0.3, 0.08, 'y', 'dark', 'driven pulley', 32), x, yd, 0); vMotor(K, 0.14, 0.36, x, yd - 0.4, 0.62, 'motor'); K.add(cyl(0.1, 0.08, 'y', 'dark', 'motor pulley', 24), x, yd, 0.62); [-1, 1].forEach((g) => { const b = box(0.02, 0.07, 0.64, 'rubberM', 'V-belts'); b.rotation.y = g * 0.31; K.add(b, x + g * 0.2, yd, 0.31); }); K.add(box(0.12, 0.1, W, 'struct', 'drive beam'), x, yd - 0.46, 0); } else { vMotor(K, 0.14, 0.36, x, yFan - 1.05 + 0.25, 0, 'motor'); }
      [-0.6, -0.1, 0.45].forEach((z) => [-0.3, 0.3].forEach((dx) => K.dots([v3(x + dx * Rf, (ind ? yb : yFan) - 0.7, z * Rf), v3(x + dx * Rf, yb, z * Rf * 1.1), v3(x + dx * Rf, yb + hB + 0.1, z * Rf * 1.1), v3(x + dx * Rf, yb + hB + (ind ? 1.7 : 0.9), z * Rf * 0.9)], PC.air, PC.hotair, 4, 0.04, 0.26, 'cooling air', 2))); }
    const zz = W * 0.4; K.dots([v3(-L / 2 - 0.08, yb + hB + 0.36, W * 0.25), v3(-L / 2 - 0.08, yb + hB, zz), v3(L / 2 + 0.08, yb + hB, zz), v3(L / 2 + 0.08, yb + 0.08, zz), v3(-L / 2 - 0.08, yb + 0.08, zz), v3(-L / 2 - 0.08, yb - 0.24, W * 0.25)], '#ff3d1a', '#ffb04a', 5, 0.028, 0.2, 'hot process fluid', 2);
    for (const x of [-L / 2 + 0.1, ...(L > 5 ? [0] : []), L / 2 - 0.1]) for (const z of [-1, 1]) { K.add(box(0.14, yb, 0.14, 'struct', 'column'), x, yb / 2, z * (W / 2 - 0.07)); K.add(box(0.32, 0.02, 0.32, 'struct', 'base plate'), x, 0.01, z * (W / 2 - 0.07)); } K.L(0, yb + hB + 0.1, 0, nT + ' finned tubes, ' + rows + ' rows'); K.L(-L / 2 + L / nf / 2, yFan, Rf * 0.6, ind ? 'induced draught: fans pull the air up' : 'forced draught: fans push the air up'); K.L(-L / 2 - 0.1, yb + hB * 0.5, W / 2 + 0.05, 'header box with plugs for cleaning'); K.L(-L / 2 + L / nf / 2 + 0.5, y0 + sg * hp * 0.5, W / 2 * 0.5, 'plenum'); return K.out();
  };

  /* ---------- kettle reboiler (TEMA K): U-tube bundle under liquid, weir, big vapour space. size [bundle diameter, shell length] ---------- */
  B.kettle_reboiler = (p, s, q) => {
    const Db = Math.max(0.2, num(s[0], 0.7)), k = Db / 0.7, K = kit(k, 'kettle reboiler (scale)'), { S } = K, cut = cutOf(q.cutaway, 'half'), L = clampN(num(s[1], 4.2) / k, 3, 10), Rb = 0.38, Rk = 0.68, t = 0.014, yb = 0.95, yk = yb + (Rk - Rb), x0 = -L / 2, xn = x0 + 0.35, xc = xn + 0.55, x1 = L / 2, M = 'procBlue', half = cut === 'half', hd = 0.3;
    // shell: neck, oblique cone (flat along the bottom), kettle with elliptical end
    const st = [[x0, Rb, yb], [xn, Rb, yb], [xc, Rk, yk], [x1, Rk, yk]]; for (let i = 1; i <= 8; i++) { const c = (i / 8) * Math.PI / 2; st.push([x1 + hd * Math.sin(c), Math.max(0.001, Rk * Math.cos(c)), yk]); } const n = half ? 28 : 56, a0 = half ? Math.PI : 0, al = half ? Math.PI : TAU, P = (e, a, d) => [e[0], e[2] + (e[1] - d) * Math.cos(a), (e[1] - d) * Math.sin(a)], pos = [], sec = []; const quad = (A, a, b, c, d) => A.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 0; i + 1 < st.length; i++) { for (let j = 0; j < n; j++) { const a = a0 + (al * j) / n, b = a0 + (al * (j + 1)) / n; quad(pos, P(st[i], a, 0), P(st[i], b, 0), P(st[i + 1], b, 0), P(st[i + 1], a, 0)); } if (half) [0, Math.PI].forEach((a) => quad(sec, P(st[i], a, 0), P(st[i + 1], a, 0), P(st[i + 1], a, Math.min(t * 1.6, st[i + 1][1])), P(st[i], a, t * 1.6))); } const mk = (A, kk, nm) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, matD(kk)); m.name = nm; return m; }; S.add(mk(pos, M, 'kettle shell')); if (sec.length) S.add(mk(sec, 'section', 'kettle shell (cut face)'));
    const xw = x1 - 0.55, yl = yb + Rb + 0.05, hl = yl - yk; S.add(band(Rk - t - 0.002, -Rk + t + 0.004, hl, xw - xc, '#4f9fe0', 0.42, 'boiling liquid', (xw + xc) / 2, yk)); S.add(band(Rb - t, -Rb + t + 0.002, Rb - t - 0.01, xc - x0 - 0.2, '#4f9fe0', 0.42, 'boiling liquid', (xc + x0) / 2, yb)); S.add(band(Rk - t - 0.002, -Rk + t + 0.004, -0.28, x1 - xw + hd * 0.5, '#2f6fc4', 0.55, 'product behind the weir', (x1 + xw) / 2 + hd * 0.25, yk)); K.add(crossPlate(Rk - t, -Rk + t, hl, 0.014, 'ss', 'weir'), xw, yk, 0);
    const gs = [], bends = [], pt = 0.05, xT = xw - 0.35; let nU = 0; for (let y = pt / 2; y < Rb - 0.05; y += pt * 0.9) for (let z = -Rb; z < (half ? -0.01 : Rb); z += pt) { if (Math.hypot(y, z) > Rb - 0.06) continue; nU++; [-1, 1].forEach((g) => gs.push(GC(0.0125, xT - x0 + 0.05, 'x', (xT + x0) / 2, yb + g * y, z, 8))); const b = new THREE.TorusGeometry(y, 0.0125, 6, 12, Math.PI); b.rotateZ(-Math.PI / 2); bends.push(b.translate(xT + 0.025, yb, z)); } S.add(MG(gs, 'copper', 'U-tubes'), MG(bends, 'copper', 'U-bends')); for (let x = xn; x < xT; x += 0.55) K.add(crossPlate(Rb - 0.045, -Rb + 0.045, Rb - 0.045, 0.01, 'ss', 'support plate'), x, yb, 0);
    const xch = x0 - 0.5; S.add(put(revX([[Rb - t, -0.5], [Rb, -0.5], [Rb, 0], [Rb - t, 0]], M, 'channel', cut), x0 - 0.04, yb, 0)); S.add(put(revX([[0, 0], [Rb + 0.07, 0], [Rb + 0.07, 0.04], [0, 0.04]], 'steel', 'tube sheet', cut), x0 - 0.04, yb, 0)); S.add(put(revX([[Rb - t, 0], [Rb + 0.07, 0], [Rb + 0.07, 0.035], [Rb - t, 0.035]], M, 'shell flange', cut), x0, yb, 0), put(revX([[Rb - t, 0], [Rb + 0.07, 0], [Rb + 0.07, 0.035], [Rb - t, 0.035]], M, 'channel flange', cut), x0 - 0.077, yb, 0), put(revX([[0, 0], [Rb + 0.07, 0], [Rb + 0.07, 0.045], [0, 0.045]], M, 'channel cover', cut), x0 - 0.585, yb, 0)); K.add(box(0.5, 0.012, half ? Rb - t : 2 * Rb - 2 * t, 'ss', 'pass partition'), x0 - 0.29, yb, half ? -(Rb - t) / 2 : 0);
    noz(K, 'steam_in', [x0 - 0.3, yb + Rb + 0.25, 0], [0, 1, 0], 0.09, 0.27, M); noz(K, 'condensate', [x0 - 0.3, yb - Rb - 0.2, 0], [0, -1, 0], 0.05, 0.22, M); noz(K, 'feed', [0.1, yk - Rk - 0.2, 0], [0, -1, 0], 0.07, 0.22, M); noz(K, 'vapour_out', [0.25, yk + Rk + 0.28, 0], [0, 1, 0], 0.14, 0.3, M); noz(K, 'product_out', [x1 - 0.2, yk - Rk - 0.2, 0], [0, -1, 0], 0.06, 0.22, M); saddle(K, xc + 0.25, Rk, yk); saddle(K, x1 - 0.75, Rk, yk);
    const ya = yb + 0.2, yz = yb - 0.2, zf = -0.03; K.dots([v3(x0 - 0.3, yb + Rb + 0.25, 0), v3(x0 - 0.3, ya, zf), v3(xT, ya, zf), v3(xT + 0.2, yb, zf), v3(xT, yz, zf), v3(x0 - 0.3, yz, zf), v3(x0 - 0.3, yb - Rb - 0.2, 0)], '#ffd7b8', PC.hot, 5, 0.02, 0.15, 'steam condenses in the tubes', 2); for (let i = 0; i < 9; i++) { const x = xn + 0.15 + i * ((xT - xn - 0.2) / 8); K.dots([v3(x, yb - 0.2 + 0.1 * (i % 3), -0.12 - 0.05 * (i % 3)), v3(x + 0.04, yl, -0.1), v3(x + (0.25 - x) * 0.5, yk + 0.35, -0.08), v3(0.25, yk + Rk - 0.02, -0.02), v3(0.25, yk + Rk + 0.28, 0)], '#e8f6ff', PC.vap, 2, 0.02, 0.17, 'vapour', 2); } K.dots([v3(0.1, yk - Rk - 0.2, 0), v3(0.1, yk - Rk + 0.08, -0.04)], PC.prod, PC.prod, 1, 0.022, 0.09, 'feed', 2); K.dots([v3(xw - 0.2, yl - 0.02, -0.1), v3(xw + 0.05, yl + 0.02, -0.1), v3(xw + 0.12, yk - 0.3, -0.1), v3(x1 - 0.2, yk - Rk + 0.06, -0.03), v3(x1 - 0.2, yk - Rk - 0.2, 0)], PC.prod, PC.prod, 1, 0.018, 0.1, 'product over the weir', 2);
    K.L(0, yb, 0.1, 'U-tube bundle stays under liquid'); K.L(xw, yl + 0.08, 0.05, 'weir keeps the tubes covered'); K.L(-0.4, yk + 0.42, 0.1, 'vapour space: drops fall back'); K.L(x0 - 0.3, yb, 0.2, 'channel with pass partition'); return K.out();
  };

  /* ---------- storage tanks: cone_roof | floating_roof | sphere | bullet. size [diameter, height] (bullet: [diameter, length]) ---------- */
  B.storage_tank = (p, s, q) => {
    const kind = ['cone_roof', 'floating_roof', 'sphere', 'bullet'].includes(q.kind) ? q.kind : 'cone_roof', cut = cutOf(q.cutaway, 'half'), half = cut === 'half', lv = clampN(num(q.level, kind === 'floating_roof' ? 0.6 : 0.55), 0.1, 0.92);
    if (kind === 'bullet') { const D = Math.max(0.5, num(s[0], 2.6)), k = D / 2.6, K = kit(k, 'LPG bullet tank (scale)'), { S } = K, L = clampN(num(s[1], 10) / k, 5, 25), R = 1.3, t = 0.04, yc = 2.5, hd = 0.65; S.add(put(revX(vesP(R, t, -L / 2, L / 2, hd), 'tankW', 'pressure shell', cut), 0, yc, 0)); const h = (2 * lv - 1) * R; S.add(band(R - t - 0.004, -R + t + 0.01, h, L + hd, '#3f97dc', 0.65, 'liquefied gas', 0, yc)); saddle(K, -L * 0.32, R, yc, 'concrete'); saddle(K, L * 0.32, R, yc, 'concrete'); [[-0.25, 'relief_valve'], [0.25, 'relief_valve_2']].forEach(([x, n]) => { noz(K, n, [x, yc + R + 0.25, 0], [0, 1, 0], 0.06, 0.27, 'tankW'); K.add(cyl(0.07, 0.42, 'y', 'red', 'safety relief valve', 18), x, yc + R + 0.48, 0); K.add(cyl(0.035, 1.1, 'y', 'galv', 'vent stack', 12), x, yc + R + 1.2, 0); }); noz(K, 'liquid', [L * 0.2, yc - R - 0.3, 0], [0, -1, 0], 0.07, 0.32, 'tankW'); noz(K, 'vapour', [-L * 0.2, yc + R + 0.25, 0], [0, 1, 0], 0.06, 0.27, 'tankW'); K.add(cyl(0.3, 0.16, 'y', 'tankW', 'manhole', 30), L * 0.36, yc + R + 0.04, 0); K.add(cyl(0.38, 0.05, 'y', 'tankW', 'manhole cover', 30), L * 0.36, yc + R + 0.14, 0); S.add(mesh(sweep([v3(-L * 0.45, yc + R + 0.35, -0.02), v3(L * 0.45, yc + R + 0.35, -0.02)], 0.03, 8), 'red', 'water spray header')); for (let x = -L * 0.42; x < L * 0.43; x += L * 0.12) K.dots([v3(x, yc + R + 0.33, -0.05), v3(x, yc + R + 0.02, -0.3), v3(x, yc + 0.5, -R - 0.06)], PC.cold, PC.cold, 1, 0.022, 0.14, 'cooling water spray', 2); [[-1, 0.35], [0.4, 0.7], [1.6, 0.3]].forEach(([x, z]) => K.dots([v3(x, yc + h, -z), v3(x + 0.1, yc + h + 0.55, -z)], '#e6f5ff', '#e6f5ff', 1, 0.025, 0.14, 'vapour', 2)); K.L(0, yc + h - 0.3, 0.1, 'liquefied gas, filled to 85 % at most'); K.L(0, yc + R * 0.6, 0.1, 'vapour space'); K.L(-0.25, yc + R + 0.9, 0.1, 'relief valves'); K.L(L * 0.3, yc + R + 0.42, 0.1, 'water spray: cooling in a fire'); K.L(L / 2, yc, 0.3, 'round ends carry the pressure'); return K.out(); }
    if (kind === 'sphere') { const D = Math.max(2, num(s[0], 14)), k = D / 14, K = kit(k, 'sphere tank (scale)'), { S } = K, R = 7, t = 0.12, yc = 9, pr = [], pi2 = []; for (let i = 0; i <= 36; i++) { const a = (i / 36) * Math.PI; pr.push([R * Math.sin(a), yc - R * Math.cos(a)]); pi2.push([(R - t) * Math.sin(a), yc - (R - t) * Math.cos(a)]); } S.add(revCut(pr.concat(pi2.reverse()), 'tankW', 'spherical shell', cut, 60)); const h = (2 * lv - 1) * R, lq = []; for (let i = 0; i <= 24; i++) { const y = -(R - t) + ((h + R - t) * i) / 24; lq.push([Math.sqrt(Math.max(0, (R - t - 0.02) ** 2 - y * y)), yc + y]); } S.add(fluidRev(lq.concat([[0, yc + h]]), '#3f97dc', 0.62, 'liquefied gas', cut)); const n = 10, C = []; for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU; C.push([R * Math.cos(a), R * Math.sin(a)]); } C.forEach(([x, z], i) => { if (half && z > R * 0.7) return; K.add(cyl(0.3, yc + 0.6, 'y', 'tankW', 'support column', 18), x * 1.0, (yc + 0.6) / 2, z); K.add(box(1, 0.3, 1, 'concrete', 'foundation'), x, 0.15, z); const [x2, z2] = C[(i + 1) % n]; if (half && z2 > R * 0.7) return; [[1, 6], [6, 1]].forEach(([a, b]) => S.add(mesh(sweep([v3(x, a, z), v3(x2, b, z2)], 0.05, 6), 'steel', 'cross bracing'))); }); noz(K, 'liquid', [0, yc - R - 0.7, 0], [0, -1, 0], 0.22, 0.75, 'tankW'); noz(K, 'vapour', [1, yc + R + 0.6, 0], [0, 1, 0], 0.18, 0.75, 'tankW'); K.add(cyl(1.5, 0.12, 'y', 'grating', 'top platform', 28), 0, yc + R + 0.15, 0); [-0.7, 0, 0.7].forEach((x) => { K.add(cyl(0.16, 0.9, 'y', 'red', 'safety relief valve', 14), x, yc + R + 0.7, -0.6); }); const sp = []; for (let i = 0; i <= 60; i++) { const u = i / 60, a = -Math.PI * 0.96 + u * Math.PI * 0.8, y = u * (yc + R * 0.98), yy = clampN((y - yc) / R, -0.99, 0.99), r = y < yc ? R + 1.2 : Math.sqrt(1 - yy * yy) * R + 1.2 - 0.6 * u; sp.push(v3(r * Math.cos(a), y, r * Math.sin(a))); } { const gs = []; for (let i = 0; i < 60; i++) { const a = sp[i]; gs.push(new THREE.BoxGeometry(0.9, 0.05, 0.3).rotateY(-Math.atan2(a.z, a.x)).translate(a.x, a.y, a.z)); } S.add(MG(gs, 'grating', 'stair treads')); S.add(mesh(sweep(sp.map((v) => v.clone().multiply(v3(1.06, 1, 1.06)).add(v3(0, 1, 0))), 0.04, 6), 'rail', 'handrail')); } for (const y of [0.35, 0.75]) { const r = Math.sqrt(1 - y * y) * R + 0.25, tt = new THREE.TorusGeometry(r, 0.06, 6, 40, half ? Math.PI : TAU); tt.rotateX(-Math.PI / 2); S.add(mesh(tt.translate(0, yc + y * R, 0), 'red', 'water spray ring')); } K.L(1.5, yc + h - 1.5, 0.2, 'liquefied gas under pressure'); K.L(3, yc + R * 0.6, 0.2, 'a sphere needs the thinnest wall'); K.L(0, yc + R + 1.2, -0.6, 'relief valves'); K.L(-R, 4, 0, 'columns with cross bracing'); return K.out(); }
    // flat-bottom tanks
    const fl = kind === 'floating_roof', D = Math.max(1.5, num(s[0], 12)), k = D / 12, K = kit(k, (fl ? 'floating-roof' : 'cone-roof') + ' tank (scale)'), { S } = K, H = clampN(num(s[1], 9) / k, 4, 20), R = 6, t = 0.05, y0 = 0.4, nC = Math.max(3, Math.round(H / 2)), hc = H / nC; S.add(revCut([[0, 0], [R + 0.8, 0], [R + 0.8, y0 - 0.05], [0, y0 - 0.05]], 'concrete', 'ring foundation', cut, 60, 'concrete')); S.add(revCut([[0, y0 - 0.05], [R + 0.12, y0 - 0.05], [R + 0.12, y0], [0, y0]], 'steel', 'bottom plates', cut, 60)); for (let i = 0; i < nC; i++) { const tt = t * (1.5 - (0.9 * i) / nC); S.add(revCut(tube(R - tt, R, y0 + i * hc, y0 + (i + 1) * hc - 0.015), 'tankW', 'shell course ' + (i + 1), cut, 60)); }
    const yL = y0 + H * (fl ? lv * 0.95 : lv), Rr = R - 0.13; const nozs = [['in', -1], ['out', 1]]; nozs.forEach(([n, g]) => noz(K, n, [g * (R + 0.6), y0 + 0.55, 0], [g, 0, 0], 0.18, 0.66, 'tankW')); K.add(cyl(0.42, 0.3, 'z', 'tankW', 'shell manhole', 30), 2.2, y0 + 0.9, -Math.sqrt(R * R - 2.2 * 2.2) - 0.05); { const gs = [], rl = [], m = Math.round(H / 0.22), a1 = -Math.PI * 0.95, da = 0.55 / (R + 0.5); for (let i = 0; i <= m; i++) { const a = a1 + i * da * 0.62, y = y0 + (i / m) * H; gs.push(new THREE.BoxGeometry(0.8, 0.05, 0.3).rotateY(-a).translate((R + 0.45) * Math.cos(a), y, (R + 0.45) * Math.sin(a))); rl.push(v3((R + 0.85) * Math.cos(a), y + 1.05, (R + 0.85) * Math.sin(a))); if (i % 4 === 0) gs.push(GC(0.025, 1.05, 'y', (R + 0.85) * Math.cos(a), y + 0.52, (R + 0.85) * Math.sin(a), 6)); } S.add(MG(gs, 'grating', 'spiral stair'), mesh(sweep(rl, 0.03, 6), 'rail', 'handrail')); }
    if (!fl) { const hr = R * 0.09, yT = y0 + H; S.add(fluidRev([[0, y0 + 0.005], [R - t * 1.6, y0 + 0.005], [R - t * 1.6, yL], [0, yL]], '#b07d1c', 0.78, 'stored liquid', cut)); S.add(revCut([[0.02, yT + hr], [R + 0.06, yT], [R + 0.06, yT + 0.04], [0.02, yT + hr + 0.04]], 'tankW', 'cone roof', cut, 60)); K.add(cyl(0.16, H + hr, 'y', 'steel', 'centre column', 20), 0, y0 + (H + hr) / 2, -0.17); for (let i = 0; i <= 12; i++) { const a = -(i / 12) * Math.PI; S.add(mesh(sweep([v3(0.2 * Math.cos(a), yT + hr - 0.1, 0.2 * Math.sin(a) - 0.1), v3((R - 0.1) * Math.cos(a), yT - 0.08, (R - 0.1) * Math.sin(a) - 0.05)], 0.06, 6), 'steel', 'roof rafter')); } noz(K, 'vent', [1.6, yT + hr + 0.35, -1], [0, 1, 0], 0.12, 0.6, 'tankW'); K.add(cyl(0.3, 0.22, 'y', 'procGreen', 'breather valve (pressure / vacuum)', 24), 1.6, yT + hr + 0.46, -1); K.dots([v3(1.6, yL + 0.1, -0.8), v3(1.6, yT + 0.1, -1), v3(1.6, yT + hr + 1.2, -1)], '#c9d9a0', '#c9d9a0', 1, 0.08, 0.5, 'vapour breathes out', 2); K.L(1.6, yT + hr + 0.7, -1, 'breather valve: lets vapour out and air in'); K.L(0, yT + hr * 0.6, 0.1, 'cone roof on rafters'); K.L(-2, yL - 0.6, 0.1, 'stored liquid'); }
    else { const tr = new THREE.Group(); tr.name = 'floating roof (rises and falls)'; S.add(tr); const lq = new THREE.Group(); lq.name = 'stored liquid (level moves)'; lq.position.y = y0 + 0.005; S.add(lq); lq.add(fluidRev([[0, 0], [R - t * 1.6, 0], [R - t * 1.6, yL - y0], [0, yL - y0]], '#b07d1c', 0.78, 'stored liquid', cut)); const pw = 1.1, hp2 = 0.7; tr.add(revCut([[Rr - pw, yL - 0.2], [Rr, yL - 0.2], [Rr, yL - 0.2 + hp2], [Rr - pw, yL - 0.2 + hp2], [Rr - pw, yL - 0.2 + hp2 - 0.03], [Rr - 0.03, yL - 0.2 + hp2 - 0.03], [Rr - 0.03, yL - 0.17], [Rr - pw + 0.03, yL - 0.17], [Rr - pw + 0.03, yL - 0.2 + hp2 - 0.03], [Rr - pw, yL - 0.2 + hp2 - 0.03]], 'steel', 'ring pontoon (air-filled)', cut, 60), revCut([[0, yL], [Rr - pw, yL], [Rr - pw, yL + 0.03], [0, yL + 0.03]], 'steel', 'single deck', cut, 60)); tr.add(revCut([[Rr, yL - 0.1], [R - t * 1.55, yL - 0.02], [R - t * 1.55, yL + 0.3], [Rr, yL + 0.25]], 'rubberM', 'rim seal', cut, 60, 'rubberM')); for (let i = 0; i < 9; i++) { const a = -((i + 0.5) / 9) * Math.PI; tr.add(put(cyl(0.05, 1.9, 'y', 'galv', 'roof leg', 10), 3.4 * Math.cos(a), yL - 0.2, 3.4 * Math.sin(a))); } const A = H * 0.17, f = (u) => A * Math.sin(TAU * u), hL = yL - y0; K.anims.push(keyAnim([{ node: tr, y: f }, { node: lq, sy: (u) => (hL + f(u)) / hL }])); S.add(revCut([[R, y0 + H - 0.7], [R + 0.6, y0 + H - 0.7], [R + 0.6, y0 + H - 0.62], [R, y0 + H - 0.62]], 'tankW', 'wind girder', cut, 60));
      { const gp = new THREE.Vector3(-R + 0.55, 0, -0.35); K.add(cyl(0.09, H + 0.6, 'y', 'galv', 'guide pole', 14), gp.x, y0 + H / 2 + 0.3, gp.z); const tp = v3(R - 0.2, y0 + H + 0.1, -1.4), ll = 8.4, lad = new THREE.Group(); lad.name = 'rolling ladder (tilts)'; lad.position.copy(tp); S.add(lad); const gs = []; [-0.3, 0.3].forEach((z) => gs.push(GB(ll, 0.12, 0.05, -ll / 2, 0, z))); for (let x = 0.3; x < ll; x += 0.35) gs.push(GB(0.25, 0.03, 0.6, -x, 0, 0)); lad.add(MG(gs, 'galv', 'ladder'), put(cyl(0.18, 0.7, 'z', 'dark', 'ladder wheels', 18), -ll, -0.02, 0)); const ang = (u) => Math.asin(clampN((tp.y - (yL + 0.2 + f(u))) / ll, -0.95, 0.95)); lad.rotation.z = ang(0); K.anims.push(mover(lad, { axis: v3(0, 0, 1), rot: (u) => ang(u) - ang(0) })); } K.L(0, yL + 0.5, 0.1, 'roof floats on the liquid: no vapour space'); K.L(R - 0.1, yL + 0.5, 0.1, 'rim seal'); K.L(2.6, y0 + H - 0.6, -1.4, 'rolling ladder'); K.L(Rr - 1, yL - 0.4, 0.1, 'air-filled pontoon'); }
    K.L(-R - 0.3, y0 + H * 0.6, -0.2, 'spiral stair'); K.L(R, y0 + 0.4, 0.1, 'shell: thicker plates at the bottom'); return K.out();
  };

  // involute spur gear outline (pressure angle 20°), z teeth, module m; returns a THREE.Shape with a tooth centred on +x
  const gearShape = (z, m, o) => { o = o || {}; const al = 20 * Math.PI / 180, rp = (z * m) / 2, rb = rp * Math.cos(al), ra = rp + m * (o.add || 1), rf = Math.max(rp - 1.25 * m, m), inv = (a) => Math.tan(a) - a, th = Math.PI / (2 * z) * (o.back || 0.97), hAt = (r) => { const a = Math.acos(Math.min(1, rb / r)); return th + inv(al) - inv(a); }, sh = new THREE.Shape(), r0 = Math.max(rb, rf) + 1e-9; let first = true; const go = (r, a) => { const x = r * Math.cos(a), y = r * Math.sin(a); if (first) { sh.moveTo(x, y); first = false; } else sh.lineTo(x, y); }; for (let i = 0; i < z; i++) { const c = (i / z) * TAU, n = 6; go(rf, c - Math.PI / z); go(rf, c - hAt(r0) - 0.02 / z); for (let j = 0; j <= n; j++) { const r = r0 + ((ra - r0) * j) / n; go(r, c - Math.max(0.002, hAt(r))); } for (let j = n; j >= 0; j--) { const r = r0 + ((ra - r0) * j) / n; go(r, c + Math.max(0.002, hAt(r))); } go(rf, c + hAt(r0) + 0.02 / z); } sh.closePath(); return sh; };
  const holeP = (x, y, r) => { const c = new THREE.Path(); c.absarc(x, y, r, 0, TAU, true); return c; };
  // gear as a mesh about z, width b; helix = twist over the width (radians)
  const gearMesh = (z, m, b, k, name, o) => { o = o || {}; const sh = gearShape(z, m, o); if (o.bore) sh.holes.push(holeP(0, 0, o.bore)); (o.holes || []).forEach((h) => sh.holes.push(holeP(...h))); const n = o.twist ? 10 : 1, g = new THREE.ExtrudeGeometry(sh, { depth: b, steps: n, bevelEnabled: false, curveSegments: 20 }); g.translate(0, 0, -b / 2); if (o.twist) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const a = (P.getZ(i) / b) * o.twist, c = Math.cos(a), s = Math.sin(a), x = P.getX(i), y = P.getY(i); P.setXY(i, x * c - y * s, x * s + y * c); } g.computeVertexNormals(); } return mesh(g, k, name); };
  const ballCheck = (K, x, y, r, nm, phase) => { const { S } = K; S.add(put(revCut([[r * 1.7, -r * 2.4], [r * 2.2, -r * 2.4], [r * 2.2, r * 2.6], [r * 1.35, r * 2.6], [r * 1.35, -r * 0.2 + r * 2.1], [r * 1.45, 0], [r * 0.75, -r * 0.75], [r * 0.75, -r * 2.4]], 'ss', nm + ' body', 'half'), x, y, 0)); const b = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), mat('steel')); b.name = nm + ' ball (lifts)'; S.add(put(b, x, y, 0)); K.anims.push(keyAnim([{ node: b, y: (u) => r * 0.9 * Math.max(0, Math.sin(TAU * u + phase)) }])); };

  /* ---------- positive-displacement pumps: gear | lobe | progressive_cavity | diaphragm (metering). size [port diameter] ---------- */
  B.pd_pump = (p, s, q) => {
    const kind = { screw: 'progressive_cavity', mono: 'progressive_cavity', metering: 'diaphragm', dosing: 'diaphragm' }[q.kind] || (['gear', 'lobe', 'progressive_cavity', 'diaphragm'].includes(q.kind) ? q.kind : 'gear'), k = Math.max(0.008, num(s[0], 0.05)) / 0.05, K = kit(k, kind.replace('_', ' ') + ' pump (scale)'), { S } = K, yc = 0.2;
    if (kind === 'gear' || kind === 'lobe') {
      const gear = kind === 'gear', z = gear ? clampN(Math.round(num(q.teeth, 12)), 8, 24) : clampN(Math.round(num(q.lobes, 3)), 2, 4), rp = 0.05, w = 0.07, m = (2 * rp) / z, ra = gear ? rp + m : rp * (1 + 1 / z), c = 0.0012, Rc = ra + c, y1 = yc + rp, y2 = yc - rp, zf = w / 2;
      // housing with the figure-eight chamber, front cover taken off
      const sh = new THREE.Shape(), W = 0.1, Ho = 2 * rp + Rc + 0.028; sh.moveTo(-W, yc - Ho + rp); sh.lineTo(W, yc - Ho + rp); sh.lineTo(W, yc + Ho - rp); sh.lineTo(-W, yc + Ho - rp); sh.closePath(); const hb = new THREE.Path(), gp = 0.024, s0 = Math.asin((gp - rp) / Rc), pts = [[W - 0.001, yc + gp]]; for (let i = 0; i <= 48; i++) { const a = s0 + ((Math.PI - 2 * s0) * i) / 48; pts.push([Rc * Math.cos(a), y1 + Rc * Math.sin(a)]); } pts.push([-W + 0.001, yc + gp], [-W + 0.001, yc - gp]); for (let i = 0; i <= 48; i++) { const a = Math.PI + s0 + ((Math.PI - 2 * s0) * i) / 48; pts.push([Rc * Math.cos(a), y2 + Rc * Math.sin(a)]); } pts.push([W - 0.001, yc - gp]); pts.reverse().forEach(([x, y], i) => (i ? hb.lineTo(x, y) : hb.moveTo(x, y))); hb.closePath(); sh.holes.push(hb); const M = gear ? 'procBlue' : 'procGreen'; S.add(put(mesh(new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false }), M, 'pump housing (front cover removed)'), 0, 0, -w / 2)); K.add(box(2 * W, 2 * (Ho - rp), 0.02, M, 'back plate'), 0, yc, -w / 2 - 0.01); const bl = []; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => bl.push(v3(a * (W - 0.012), yc + b * (Ho - rp - 0.012), zf))); S.add(boltHeads(bl, v3(0, 0, 1), 0.007, 'dark'));
      const rotor = (cy, ph, nm, kc) => { const n = new THREE.Group(); n.name = nm + ' (turns)'; n.rotation.z = ph; K.add(n, 0, cy, 0); if (gear) n.add(gearMesh(z, m, w - 0.002, kc, nm)); else { const s2 = new THREE.Shape(), rg = rp / (2 * z), n2 = 24; let f = true; for (let i = 0; i < z; i++) for (const ep of [1, 0]) for (let j = 0; j < n2; j++) { const th = (ep ? i / z - 1 / (4 * z) : i / z + 1 / (4 * z)) * TAU + ((j / n2) * TAU) / (2 * z), th0 = (ep ? i / z - 1 / (4 * z) : i / z + 1 / (4 * z)) * TAU, d = th - th0, g = ep ? [(rp + rg) * Math.cos(th) - rg * Math.cos(th + (rp / rg) * d), (rp + rg) * Math.sin(th) - rg * Math.sin(th + (rp / rg) * d)] : [(rp - rg) * Math.cos(th) + rg * Math.cos(th - (rp / rg) * d), (rp - rg) * Math.sin(th) + rg * Math.sin(th - (rp / rg) * d)]; f ? s2.moveTo(...g) : s2.lineTo(...g); f = false; } s2.closePath(); n.add(put(mesh(new THREE.ExtrudeGeometry(s2, { depth: w - 0.002, bevelEnabled: false }), kc, nm), 0, 0, -w / 2 + 0.001)); n.add(cyl(rp * 0.42, w + 0.006, 'z', 'dark', 'rotor nut', 24)); } n.add(put(cyl(0.013, w + 0.05, 'z', 'steel', 'shaft', 18), 0, 0, gear ? 0.0 : -0.02)); return n; };
      // the upper rotor turns clockwise, the lower one against it; a tooth of one meets a gap of the other
      const A = rotor(y1, -Math.PI / 2, gear ? 'driving gear' : 'upper rotor', 'gearS'), Bx = rotor(y2, Math.PI / 2 + Math.PI / z, gear ? 'driven gear' : 'lower rotor', 'gearB'), N2 = 2; K.turn(A, v3(0, 0, 1), -N2); K.turn(Bx, v3(0, 0, 1), N2);
      [[-1, 'in'], [1, 'out']].forEach(([g, n]) => noz(K, n, [g * (W + 0.07), yc, 0], [g, 0, 0], 0.025, 0.07, M)); const loop = (cy, sg) => { const o = [v3(-W - 0.07, yc, 0.004), v3(-W + 0.01, yc, 0.02)], r = gear ? rp + m * 0.15 : rp * 0.98; for (let i = 0; i <= 18; i++) { const a = Math.PI - sg * 0.35 - sg * ((Math.PI - 0.7) * i) / 18; o.push(v3(r * Math.cos(a), cy + r * Math.sin(a), zf + 0.003)); } return o.concat([v3(W - 0.01, yc, 0.02), v3(W + 0.07, yc, 0.004)]); }; K.dots(loop(y1, 1), PC.oil, '#e8a41a', 1, 0.0052, 0.0155, 'liquid carried round the outside', 2); K.dots(loop(y2, -1), PC.oil, '#e8a41a', 1, 0.0052, 0.0155, 'liquid carried round the outside', 2);
      K.add(box(0.12, 0.14, 0.09, 'procBlue', gear ? 'bearing housing' : 'timing gearbox'), 0, yc, -w / 2 - 0.065); const mo = motorX(0.06, 0.15, 'motor'); mo.rotation.y = Math.PI / 2; K.add(mo, 0, y1, -w / 2 - 0.27); K.add(cyl(0.028, 0.07, 'z', 'yellow', 'coupling', 20), 0, y1, -w / 2 - 0.15); K.add(box(0.22, 0.02, 0.5, 'struct', 'base plate'), 0, 0.01, -0.17); K.add(box(0.12, yc - Ho + rp, 0.06, 'struct', 'pump foot'), 0, (yc - Ho + rp) / 2, -0.01); K.add(box(0.1, y1 - 0.06, 0.1, 'struct', 'motor foot'), 0, (y1 - 0.06) / 2, -w / 2 - 0.27);
      K.L(0, y1, 0.06, gear ? z + ' teeth: driving gear' : z + ' lobes, they do not touch'); K.L(0, yc, 0.06, gear ? 'teeth mesh here: no way back' : 'rotors seal here'); K.L(0, yc + Ho - rp - 0.01, 0.06, 'liquid travels round the outside, not between the ' + (gear ? 'gears' : 'rotors')); if (!gear) K.L(0, yc, -w / 2 - 0.11, 'timing gears keep the lobes apart'); return K.out();
    }
    if (kind === 'progressive_cavity') {
      const r = 0.026, e = 0.011, Pt = 0.12, nP = 4, L = Pt * nP, xs = 0.12, seg = 24, n = 24 * nP; const tw = (pts, nx, turnsPerL, k2, nm, x0, skip) => { const pos = [], idx = [], m = pts.length; for (let i = 0; i <= nx; i++) { const u = i / nx, a = u * turnsPerL * TAU, c = Math.cos(a), s2 = Math.sin(a); pts.forEach(([y, z2]) => pos.push(x0 + u * L, y * c - z2 * s2, y * s2 + z2 * c)); } for (let i = 0; i < nx; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + ((j + 1) % m), d = a + m, f = b + m; if (skip && skip(pos, [a, b, d, f])) continue; idx.push(a, b, f, a, f, d); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const me = new THREE.Mesh(g, matD(k2)); me.name = nm; return me; };
      // rotor: round section, off-centre by e, pitch P; stator: slot 4e long with round ends, pitch 2P
      const circ = []; for (let j = 0; j < seg; j++) { const a = (j / seg) * TAU; circ.push([e + r * Math.cos(a), r * Math.sin(a)]); } const slot = []; for (let j = 0; j <= 14; j++) { const a = -Math.PI / 2 + (j / 14) * Math.PI; slot.push([2 * e + (r + 0.0006) * Math.cos(a), (r + 0.0006) * Math.sin(a)]); } for (let j = 0; j <= 14; j++) { const a = Math.PI / 2 + (j / 14) * Math.PI; slot.push([-2 * e + (r + 0.0006) * Math.cos(a), (r + 0.0006) * Math.sin(a)]); } const sg = []; for (let j = 0; j < slot.length; j++) { const a = slot[j], b = slot[(j + 1) % slot.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]), c = d > 0.01 ? 6 : 1; for (let i = 0; i < c; i++) sg.push([a[0] + ((b[0] - a[0]) * i) / c, a[1] + ((b[1] - a[1]) * i) / c]); }
      const st = new THREE.Group(); st.name = 'stator (rubber)'; K.add(st, xs, yc, 0); st.add(tw(sg, n, nP / 2, 'rubberM', 'stator bore (double thread)', 0, (P, q4) => q4.every((i) => P[3 * i + 2] > 0.002))); S.add(put(revX(tube(0.062, 0.067, 0, L), 'ss', 'stator tube', 'half'), xs, yc, 0)); { const sf = []; for (let i = 0; i < n; i++) { const a = [0, 1].map((d) => { const u = ((i + d) / n) * (nP / 2) * TAU, c = Math.cos(u), s2 = Math.sin(u); let hi = -9, lo = 9; for (let y = -0.055; y <= 0.055; y += 0.0005) { const yy = y * c, zz = -y * s2, ins = Math.abs(yy) <= 2 * e ? Math.abs(zz) <= r : Math.hypot(Math.abs(yy) - 2 * e, zz) <= r; if (ins) { hi = Math.max(hi, y); lo = Math.min(lo, y); } } return [((i + d) / n) * L, lo, hi]; }); [[a[0][2], a[1][2], 0.062], [-0.062, -0.062, 0]].forEach((_, w2) => { const A = w2 ? [[a[0][0], -0.062], [a[1][0], -0.062], [a[1][0], a[1][1]], [a[0][0], a[0][1]]] : [[a[0][0], a[0][2]], [a[1][0], a[1][2]], [a[1][0], 0.062], [a[0][0], 0.062]]; [0, 1, 2, 0, 2, 3].forEach((i2) => sf.push(A[i2][0], A[i2][1], 0)); }); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(sf, 3)); g.computeVertexNormals(); const me = new THREE.Mesh(g, matD('section')); me.name = 'stator rubber (cut face)'; st.add(me); }
      // the rotor turns once about its own axis while its centre circles the other way on radius e
      const orb = new THREE.Group(), rt = new THREE.Group(); orb.name = 'rotor centre (circles)'; rt.name = 'rotor (turns)'; K.add(orb, xs, yc, 0); orb.add(rt); rt.add(tw(circ, n, nP, 'ss', 'single-thread rotor', 0)); orb.position.set(xs, yc + e, 0); const T0 = 3; K.anims.push(mover(orb, { pos: (u) => [0, e * Math.cos(-TAU * u * T0) - e, e * Math.sin(-TAU * u * T0)] }, 120)); K.turn(rt, v3(1, 0, 0), T0); rt.position.set(0, 0, 0);
      const cr = new THREE.Group(); cr.name = 'connecting rod (turns)'; K.add(cr, 0, yc, 0); cr.add(put(cyl(0.012, 0.24, 'x', 'steel', 'connecting rod', 14), -0.02, 0, 0)); [-0.14, 0.09].forEach((x) => cr.add(put(cyl(0.022, 0.035, 'x', 'dark', 'universal joint', 18), x, 0, 0))); K.turn(cr, v3(1, 0, 0), T0); S.add(put(revX([[0.06, -0.19], [0.066, -0.19], [0.066, 0.12], [0.06, 0.12]], 'ss', 'suction housing', 'half'), 0, yc, 0)); noz(K, 'in', [-0.06, yc + 0.14, 0], [0, 1, 0], 0.025, 0.08, 'ss'); S.add(put(revX([[0.06, 0], [0.067, 0], [0.032, 0.07], [0.025, 0.07]], 'ss', 'discharge cone', 'half'), xs + L, yc, 0)); noz(K, 'out', [xs + L + 0.14, yc, 0], [1, 0, 0], 0.025, 0.07, 'ss'); K.add(cyl(0.05, 0.05, 'x', 'dark', 'shaft seal', 24), -0.215, yc, 0); const mo = motorX(0.06, 0.2, 'motor'); mo.rotation.y = Math.PI; K.add(mo, -0.52, yc, 0); K.add(box(0.14, 0.15, 0.14, 'procBlue', 'gearbox'), -0.33, yc, 0); K.add(box(1.25, 0.02, 0.18, 'struct', 'base plate'), 0.03, 0.01, 0); [-0.5, -0.06, xs + L * 0.8].forEach((x) => K.add(box(0.05, yc - 0.065, 0.13, 'struct', 'support'), x, (yc - 0.065) / 2 + 0.01, 0));
      K.dots([v3(-0.06, yc + 0.14, 0), v3(-0.06, yc + 0.03, 0.01), v3(0.1, yc - 0.03, 0.01)], '#7a5a2a', '#7a5a2a', 1, 0.007, 0.025, 'thick product', 2); for (const g of [0, 1]) { const o = []; for (let i = 0; i <= 60; i++) { const u = i / 60, a = u * (nP / 2) * TAU + g * Math.PI; o.push(v3(xs + u * L, yc + (2 * e + r * 0.7) * Math.cos(a), Math.min(0.012, (2 * e + r * 0.7) * Math.sin(a)))); } K.dots(o, '#8a6a36', '#8a6a36', 1, 0.0065, 0.024, 'product in closed cavities', 2); } K.dots([v3(xs + L, yc, 0.004), v3(xs + L + 0.16, yc, 0)], '#8a6a36', '#8a6a36', 1, 0.008, 0.026, 'product', 2); K.L(xs + L * 0.5, yc + 0.05, 0.03, 'closed cavities move along without pulsing'); K.L(xs + L * 0.25, yc, 0.04, 'steel rotor, single thread'); K.L(xs + L * 0.8, yc - 0.06, 0.02, 'rubber stator, double thread'); K.L(-0.02, yc - 0.03, 0.03, 'connecting rod with two joints'); return K.out();
    }
    // hydraulic diaphragm metering pump, cut along the middle
    const stroke = 0.03, w = TAU, x0 = 0.02; S.add(put(revX([[0.018, -0.16], [0.045, -0.16], [0.045, -0.02], [0.085, -0.02], [0.085, 0.012], [0.05, 0.012], [0.018, -0.012]], 'procGreen', 'plunger housing', 'half'), x0, yc, 0)); S.add(put(revX([[0.05, 0.014], [0.085, 0.014], [0.085, 0.06], [0, 0.06], [0, 0.034], [0.03, 0.034]], 'ss', 'liquid head', 'half'), x0, yc, 0)); S.add(boltRing('x', v3(x0 + 0.02, yc, 0), 0.072, 8, 0.008, 0.1, true)); const pl = new THREE.Group(); pl.name = 'plunger (moves)'; K.add(pl, 0, yc, 0); pl.add(cylX(0.0172, 0.15, -0.11, 'steel', 'plunger', 22), cylX(0.024, 0.02, -0.19, 'dark', 'crosshead', 20)); const ps = (u) => (stroke / 2) * (1 - Math.cos(w * u)); K.anims.push(mover(pl, { pos: (u) => [ps(u), 0, 0] }));
    const ds = new THREE.Group(); ds.name = 'diaphragm (bends)'; ds.position.set(x0 + 0.013, yc, 0); S.add(ds); const prf = [], pr2 = []; for (let i = 0; i <= 14; i++) { const a = i / 14, rr = 0.05 * a, b = 0.012 * (1 - a * a) ** 2; prf.push([rr, b]); pr2.push([rr, b + 0.0022]); } ds.add(revX(prf.concat(pr2.reverse()), 'ptfe', 'PTFE diaphragm', 'half', 0, 0, 'ptfe')); K.anims.push(mover(ds, { scale: (u) => [-0.5 + 1.5 * (0.5 - 0.5 * Math.cos(w * u)) || 0.01, 1, 1].map((v, i) => (i ? v : Math.max(0.05, v))) })); { const oil = fluidRev([[0, -0.03], [0.0175, -0.03], [0.018, -0.01], [0.048, 0.011], [0, 0.011]], PC.oil, 0.6, 'hydraulic oil', 'half'); oil.rotation.z = -Math.PI / 2; S.add(put(oil, x0, yc, 0)); const li = fluidRev([[0, 0.016], [0.049, 0.016], [0.03, 0.033], [0, 0.033]], '#3f9fe8', 0.45, 'dosed liquid', 'half'); li.rotation.z = -Math.PI / 2; S.add(put(li, x0, yc, 0)); }
    const xv = x0 + 0.045; ballCheck(K, xv, yc - 0.12, 0.011, 'suction valve', Math.PI); ballCheck(K, xv, yc + 0.11, 0.011, 'discharge valve', 0); S.add(tubeAlong([v3(xv, yc - 0.09, -0.004), v3(xv, yc - 0.05, -0.004)], 0.011, 'ss', 'head bore'), tubeAlong([v3(xv, yc + 0.05, -0.004), v3(xv, yc + 0.086, -0.004)], 0.011, 'ss', 'head bore')); noz(K, 'in', [xv, yc - 0.185, 0], [0, -1, 0], 0.012, 0.045, 'ss'); noz(K, 'out', [xv, yc + 0.185, 0], [0, 1, 0], 0.012, 0.05, 'ss'); const mk = (pts, hex, nm, on) => { const d = K.dots(pts, hex, hex, 1, 0.0048, 0.017, nm, 1); K.anims.push(keyAnim([{ node: d, s: on }])); }; void mk; K.dots([v3(xv, yc - 0.19, 0.0), v3(xv, yc - 0.06, 0.004), v3(xv - 0.012, yc, 0.012), v3(xv, yc + 0.06, 0.004), v3(xv, yc + 0.19, 0)], '#3f9fe8', '#0f5fc0', 1, 0.0048, 0.018, 'dosed liquid', 1);
    const gbx = -0.27; K.add(box(0.16, 0.17, 0.15, 'procGreen', 'drive housing'), gbx, yc, -0.0); const ec = new THREE.Group(); ec.name = 'eccentric (turns)'; K.add(ec, gbx, yc, 0.085); ec.add(cyl(0.012, 0.03, 'z', 'steel', 'drive shaft', 16), put(cyl(0.032, 0.012, 'z', 'bronze', 'eccentric disc', 30), -stroke / 2, 0, 0.008)); K.turn(ec, v3(0, 0, 1), 1); vMotor(K, 0.055, 0.14, gbx, yc + 0.085, 0, 'motor'); { const kn = new THREE.Group(); kn.name = 'stroke adjustment'; kn.add(cylX(0.026, 0.05, 0, 'dark', 'stroke knob', 24), cylX(0.029, 0.012, 0.016, 'yellow', 'scale ring 0–100 %', 28)); K.add(kn, gbx - 0.105, yc, 0); } K.add(box(0.3, 0.02, 0.18, 'struct', 'base plate'), gbx + 0.06, 0.01, 0); K.add(box(0.12, yc - 0.09, 0.12, 'struct', 'foot'), gbx, (yc - 0.09) / 2, 0);
    K.L(x0 + 0.01, yc + 0.06, 0.05, 'diaphragm: oil on one side, chemical on the other'); K.L(-0.1, yc - 0.03, 0.04, 'plunger pushes oil, not the chemical'); K.L(xv + 0.02, yc - 0.12, 0.03, 'suction ball valve'); K.L(xv + 0.02, yc + 0.12, 0.03, 'discharge ball valve'); K.L(gbx - 0.11, yc + 0.03, 0.05, 'stroke knob sets the dose'); return K.out();
  };

  /* ---------- steam jet ejector: converging-diverging nozzle, suction chamber, mixing throat, diffuser. size [length] ---------- */
  B.steam_ejector = (p, s, q) => {
    const k = Math.max(0.1, num(s[0], 1.4)) / 1.4, K = kit(k, 'steam ejector (scale)'), { S } = K, cut = cutOf(q.cutaway, 'half'), M = 'procBlue', y = 0.3, t = 0.012, add = (pr, kk, nm) => S.add(put(revX(pr, kk, nm, cut), 0, y, 0)); const thr = 0.036;
    add([[0.075, -0.55], [0.087, -0.55], [0.087, -0.28], [thr + t, -0.02], [thr + t, 0.2], [0.06 + t, 0.62], [0.06, 0.62], [thr, 0.2], [thr, -0.02], [0.075, -0.28]], M, 'body: suction chamber, throat, diffuser'); add([[0.02, -0.64], [0.034, -0.64], [0.034, -0.4], [0.02, -0.3], [0.017, -0.3], [0.0065, -0.365], [0.02, -0.44]], 'bronze', 'steam nozzle'); add([[0.034, -0.57], [0.12, -0.57], [0.12, -0.55], [0.034, -0.55]], M, 'nozzle flange'); add([[0.075, -0.55], [0.12, -0.55], [0.12, -0.53], [0.075, -0.53]], M, 'chamber flange'); S.add(boltRing('x', v3(-0.55, y, 0), 0.105, 8, 0.01, 0.07, true)); add([[0.06, 0.6], [0.115, 0.6], [0.115, 0.62], [0.06, 0.62]], M, 'outlet flange');
    noz(K, 'steam', [-0.72, y, 0], [-1, 0, 0], 0.024, 0.09, 'bronze'); noz(K, 'suction', [-0.42, y + 0.23, 0], [0, 1, 0], 0.055, 0.16, M); K.port('out', 0.62, y, 0, 1, 0, 0); for (const z of [0, 0.006, -0.006]) K.dots([v3(-0.72, y + z * 0.6, 0.003), v3(-0.44, y + z * 0.8, 0.003), v3(-0.365, y + z * 0.4, 0.003), v3(-0.3, y + z * 1.6, 0.003), v3(-0.02, y + z * 2.6, 0.003), v3(0.2, y + z * 3.5, 0.003), v3(0.62, y + z * 6, 0.003)], '#ff5a2a', '#ffb27a', 4, 0.0055, 0.032, 'motive steam', 3); for (const g of [-1, 1]) K.dots([v3(-0.42 + g * 0.02, y + 0.23, 0.003), v3(-0.42 + g * 0.02, y + 0.07, 0.003), v3(-0.36, y + g * 0.05, 0.003), v3(-0.2, y + g * 0.045, 0.003), v3(-0.02, y + g * 0.026, 0.003), v3(0.2, y + g * 0.026, 0.003), v3(0.62, y + g * 0.045, 0.003)], PC.air, '#ffc59a', 4, 0.0065, 0.034, 'suction gas', 2); [-0.42, 0.45].forEach((x) => { K.add(box(0.05, y - 0.08, 0.1, 'struct', 'support'), x, (y - 0.08) / 2, 0); K.add(box(0.12, 0.012, 0.16, 'struct', 'foot'), x, 0.006, 0); });
    K.L(-0.365, y - 0.03, 0.05, 'nozzle: steam becomes faster than sound, pressure falls'); K.L(-0.42, y + 0.1, 0.05, 'suction chamber: gas is pulled in'); K.L(0.08, y + 0.07, 0.02, 'throat: steam and gas mix'); K.L(0.42, y + 0.09, 0.02, 'diffuser: speed becomes pressure'); return K.out();
  };

  /* ---------- decanter centrifuge: see-through bowl, screw conveyor, gearbox. size [bowl diameter, bowl length] ---------- */
  B.decanter = (p, s, q) => {
    const k = Math.max(0.1, num(s[0], 0.4)) / 0.4, K = kit(k, 'decanter (scale)'), { S } = K, R = 0.2, L = clampN(num(s[1], 1.5) / k, 1, 2.6), y = 0.62, x0 = -L / 2, xc = x0 + L * 0.66, x1 = L / 2, Rs = 0.115, t = 0.01, M = 'ss', rw = 0.135; const bowl = new THREE.Group(); bowl.name = 'bowl (turns fast)'; K.add(bowl, 0, y, 0); { const g0 = revX([[R - t, x0], [R, x0], [R, xc], [Rs + t, x1], [Rs, x1], [R - t, xc]], 'glass', 'bowl wall (see-through)', 'none'); bowl.add(g0); } const ring = []; for (let i = 0; i < 4; i++) ring.push(new THREE.TorusGeometry(R, 0.006, 6, 48).rotateY(Math.PI / 2).translate(x0 + ((xc - x0) * i) / 3, 0, 0)); ring.push(new THREE.TorusGeometry(Rs + t, 0.008, 6, 40).rotateY(Math.PI / 2).translate(x1, 0, 0)); bowl.add(MG(ring, M, 'bowl rings'));
    { const ph = new THREE.Shape(); ph.absarc(0, 0, R, 0, TAU, false); ph.holes.push(holeP(0, 0, 0.05)); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; ph.holes.push(holeP((rw + 0.017) * Math.cos(a), (rw + 0.017) * Math.sin(a), 0.017)); } bowl.add(put(mesh(new THREE.ExtrudeGeometry(ph, { depth: 0.016, bevelEnabled: false, curveSegments: 40 }).rotateY(Math.PI / 2), M, 'liquid end plate with weir holes'), x0 - 0.016, 0, 0)); const oh = []; for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; oh.push(GB(0.05, 0.012, 0.03, x1 + 0.025, 0, 0).translate(0, Rs, 0).rotateX(a)); } bowl.add(MG(oh, M, 'solids outlet ports')); bowl.add(cylX(Rs, 0.014, x1 + 0.055, M, 'solids end plate', 36), cylX(0.045, 0.2, x1 + 0.15, 'steel', 'hollow shaft', 24), cylX(0.045, 0.2, x0 - 0.11, 'steel', 'hollow shaft', 24)); }
    K.turn(bowl, v3(1, 0, 0), 9); const scr = new THREE.Group(); scr.name = 'screw conveyor (turns a little slower)'; K.add(scr, 0, y, 0); scr.add(cylX(0.065, L * 0.97, 0, 'struct', 'conveyor hub', 28)); { const pos = [], n = 260, pit = 0.16, Rof = (x) => (x < xc ? R - t - 0.003 : R - t - 0.003 - ((R - Rs - t) * (x - xc)) / (x1 - xc)); for (let i = 0; i < n; i++) { const q2 = [i, i + 1].map((e) => { const x = x0 + 0.03 + (L - 0.06) * (e / n), a = (x / pit) * TAU, r = Rof(x); return [[x, 0.064 * Math.cos(a), 0.064 * Math.sin(a)], [x, r * Math.cos(a), r * Math.sin(a)]]; }); pos.push(...q2[0][0], ...q2[1][0], ...q2[1][1], ...q2[0][0], ...q2[1][1], ...q2[0][1]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, matD('yellow')); m.name = 'screw flight'; scr.add(m); } K.turn(scr, v3(1, 0, 0), 8);
    S.add(put(fluidXh(xc - x0 + 0.1, R - t - 0.002, '#4f9fe0', 0.28, 'liquid ring'), (xc + x0) / 2 + 0.05, y, 0)); const cs = (xa, xb, nm, hex) => { S.add(put(revX(tube(R + 0.07, R + 0.08, xa, xb), 'procGreen', nm, 'half'), 0, y, 0)); [xa, xb].forEach((x) => S.add(put(revX(tube(R + 0.015, R + 0.08, x - 0.005, x + 0.005), 'procGreen', 'casing wall', 'half'), 0, y, 0))); }; cs(x0 - 0.14, x0 + 0.02, 'liquid casing'); cs(x0 + 0.03, x1 - 0.06, 'casing'); cs(x1 - 0.05, x1 + 0.1, 'solids casing'); [[x0 - 0.06, 'liquid_out', PC.clean], [x1 + 0.025, 'solids_out', PC.dust]].forEach(([x, n]) => { K.add(box(0.1, 0.24, 0.2, 'procGreen', n.replace('_', ' ') + ' chute'), x, y - R - 0.16, -0.1); K.port(n, x, y - R - 0.28, -0.1, 0, -1, 0); });
    const fx = x1 + 0.5; K.add(cylX(0.022, fx - 0.0 + 0.0 - (xc - 0.25), (fx + xc - 0.25) / 2, 'bronze', 'feed pipe', 16), (fx + xc - 0.25) / 2, y, 0); K.port('feed', fx, y, 0, 1, 0, 0); const xf = xc - 0.25; K.dots([v3(fx, y + 0.03, 0.03), v3(xf, y + 0.03, 0.03), v3(xf - 0.03, y + 0.16, 0.05)], '#7a5a36', '#7a5a36', 1, 0.011, 0.04, 'sludge in', 2); for (const g of [1, -1]) { K.dots([v3(xf - 0.05, y + g * 0.15, 0.07), v3(x0 + 0.02, y + g * 0.15, 0.06), v3(x0 - 0.03, y + g * 0.152, 0.02), v3(x0 - 0.07, y + g * 0.25, 0), v3(x0 - 0.06, y - R - 0.28, 0.01)], '#4f9fe0', PC.clean, 2, 0.0095, 0.045, 'clear liquid', 2); K.dots([v3(x0 + 0.15, y + g * 0.183, 0.03), v3(xc, y + g * 0.183, 0.03), v3(x1, y + g * 0.1, 0.03), v3(x1 + 0.03, y + g * 0.2, 0.02), v3(x1 + 0.025, y - R - 0.28, 0.01)], PC.dust, '#5a3517', 2, 0.011, 0.04, 'solids pushed by the screw', 2); }
    [[x1 + 0.2, 0], [x0 - 0.17, 0]].forEach(([x]) => { K.add(box(0.09, 0.16, 0.2, 'procBlue', 'main bearing housing'), x, y, 0); K.add(box(0.09, y - 0.14, 0.16, 'struct', 'bearing pedestal'), x, (y - 0.08) / 2 + 0.03, 0); }); K.add(cylX(0.11, 0.16, 0, 'procBlue', 'gearbox (makes the speed difference)', 32), x0 - 0.32, y, 0); K.add(cylX(0.09, 0.05, 0, 'dark', 'bowl pulley', 32), x1 + 0.29, y, 0); K.add(motorX(0.11, 0.3, 'motor').rotateY(Math.PI), x1 + 0.05, 0.24, -0.42); K.add(cylX(0.07, 0.05, 0, 'dark', 'motor pulley', 28), x1 + 0.29, 0.24, -0.42); { const a = v3(x1 + 0.29, y, 0), b = v3(x1 + 0.29, 0.24, -0.42), d = b.clone().sub(a), l = d.length(), n = v3(0, -d.z, d.y).normalize(); [[0.09, 0.07, 1], [0.09, 0.07, -1]].forEach(([r1, r2, g]) => S.add(mesh(sweep([a.clone().addScaledVector(n, g * r1), b.clone().addScaledVector(n, g * r2)], 0.012, 6), 'rubberM', 'V-belt'))); } K.add(box(L + 1.0, 0.08, 0.5, 'struct', 'base frame'), 0, 0.04, -0.12);
    K.L(-L * 0.25, y + 0.3, 0.12, 'bowl turns fast: solids are thrown to the wall'); K.L(-L * 0.25, y - 0.1, 0.15, 'screw turns a little slower and pushes solids out'); K.L(x0 - 0.06, y + R + 0.1, 0, 'clear liquid flows over the weir holes'); K.L((xc + x1) / 2, y - 0.2, 0.12, 'cone (beach): solids leave the water'); K.L(x0 - 0.32, y + 0.14, 0, 'gearbox'); return K.out();
  };

  /* ---------- spray dryer with rotary atomizer. size [chamber diameter]; pos = ground centre ---------- */
  B.spray_dryer = (p, s, q) => {
    const k = Math.max(0.3, num(s[0], 3)) / 3, K = kit(k, 'spray dryer (scale)'), { S } = K, cut = cutOf(q.cutaway, 'half'), R = 1.5, t = 0.02, y0 = 1.0, yc = y0 + 2.2, y1 = yc + 2.0, M = 'ss'; S.add(revCut([[0.15, y0], [R, yc], [R, y1], [R - t, y1], [R - t, yc], [0.15 - t, y0]], M, 'drying chamber', cut, 56), revCut([[0.35, y1 + 0.25], [R, y1], [R, y1 + t], [0.35, y1 + 0.25 + t]], M, 'chamber roof', cut, 56)); S.add(revCut([[0.35, y1 + 0.25], [0.62, y1 + 0.27], [0.62, y1 + 0.72], [0.14, y1 + 0.72], [0.14, y1 + 0.7], [0.6, y1 + 0.7], [0.6, y1 + 0.29], [0.35, y1 + 0.27]], 'procBlue', 'hot-air distributor', cut, 48)); const ya = y1 + 0.16; for (let i = 0; i < 12; i++) { const a = -((i + 0.5) / 12) * Math.PI, b = box(0.17, 0.2, 0.006, M, 'swirl vane'); b.rotation.y = -a + 0.6; K.add(b, 0.24 * Math.cos(a), y1 + 0.34, 0.24 * Math.sin(a)); }
    const at = new THREE.Group(); at.name = 'atomizer wheel (turns very fast)'; K.add(at, 0, ya, 0); at.add(cyl(0.11, 0.012, 'y', 'steel', 'wheel top', 36), put(cyl(0.11, 0.012, 'y', 'steel', 'wheel bottom', 36), 0, -0.05, 0), put(cyl(0.05, 0.05, 'y', 'dark', 'wheel hub', 24), 0, -0.025, 0)); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, b = box(0.04, 0.04, 0.006, 'steel', 'wheel vane'); b.rotation.y = -a; at.add(put(b, 0.09 * Math.cos(a), -0.025, 0.09 * Math.sin(a))); } K.turn(at, v3(0, 1, 0), 12); K.add(cyl(0.07, 0.55, 'y', 'procBlue', 'atomizer drive housing', 24), 0, ya + 0.32, 0); vMotor(K, 0.12, 0.32, 0, y1 + 0.74, 0, 'motor'); S.add(tubeAlong([v3(-0.9, y1 + 0.95, 0.06), v3(-0.09, y1 + 0.95, 0.06), v3(-0.085, ya + 0.02, 0.05)], 0.018, 'bronze', 'feed pipe', 0.06)); K.port('feed', -0.9, y1 + 0.95, 0.06, -1, 0, 0); K.add(cyl(0.2, 0.9, 'x', 'procBlue', 'hot-air duct', 28), 1.0, y1 + 0.5, -0.2); K.port('air_in', 1.45, y1 + 0.5, -0.2, 1, 0, 0);
    K.dots([v3(-0.9, y1 + 0.95, 0.06), v3(-0.09, y1 + 0.95, 0.06), v3(-0.085, ya + 0.02, 0.05)], '#3f8fd0', '#3f8fd0', 1, 0.02, 0.07, 'liquid feed', 2); for (let i = 0; i < 9; i++) { const a = -0.12 - (i / 8) * (Math.PI - 0.24), c = Math.cos(a), z = Math.sin(a), r = 1.05 + 0.2 * (i % 3) * 0.5; K.dots([v3(0.12 * c, ya - 0.03, 0.12 * z), v3(r * 0.6 * c, ya - 0.16, r * 0.6 * z), v3(r * c, y1 - 0.6, r * z), v3(r * 1.0 * c, yc, r * z), v3(0.14 * c, y0 + 0.1, 0.14 * z)], '#3f9fe8', '#f4efe0', 5, 0.02, 0.11, 'drops dry to powder', 2); } for (const g of [-0.6, 0, 0.6]) K.dots([v3(1.45, y1 + 0.5, -0.2), v3(0.45, y1 + 0.5, -0.3 + g * 0.1), v3(0.22 * Math.sign(g || 1), y1 + 0.2, -0.16), v3(g, y1 - 0.4, -0.35), v3(g * 0.9, yc + 0.2, -0.3), v3(0.3, yc - 0.5, -0.15), v3(1.5, yc - 1.0, -0.02), v3(2.1, yc - 0.1, 0)], '#ff4a1a', '#ffd0a0', 5, 0.035, 0.24, 'hot air cools down', 2);
    S.add(tubeAlong([v3(0.2, yc - 0.55, -0.12), v3(0.95, yc - 1.0, -0.12), v3(2.1, yc - 0.1, -0.12), v3(2.7, yc - 0.1, -0.12)], 0.15, M, 'exhaust air duct to the cyclone', 0.4, 20)); { const c = new THREE.Group(), y3 = yc - 0.1; c.name = 'cyclone'; c.add(revCut([[0.09, 0.9], [0.42, 2.0], [0.42, y3 + 0.3], [0.4, y3 + 0.3], [0.4, 2.0], [0.075, 0.9]], M, 'cyclone', 'none', 32), revCut([[0.18, y3 + 0.3], [0.42, y3 + 0.3], [0.42, y3 + 0.32], [0.18, y3 + 0.32]], M, 'cyclone roof', 'none', 32), put(cyl(0.18, 0.7, 'y', M, 'clean-air outlet', 24), 0, y3 + 0.55, 0)); K.add(c, 2.95, 0, -0.4); K.port('air_out', 2.95, y3 + 0.9, -0.4, 0, 1, 0); K.add(cyl(0.22, 0.6, 'y', 'procGreen', 'powder drum', 28), 2.95, 0.3, -0.4); K.add(cyl(0.1, 0.3, 'y', 'dark', 'rotary valve', 20), 2.95, 0.75, -0.4); } K.add(cyl(0.17, 0.2, 'y', 'dark', 'powder valve', 24), 0, y0 - 0.1, 0); K.add(cyl(0.34, 0.75, 'y', 'procGreen', 'powder drum', 32), 0, 0.375, 0); K.port('powder', 0, y0 - 0.2, 0, 0, -1, 0); for (const a of [-0.35, -1.2, -1.95, -2.8]) K.add(box(0.1, yc, 0.1, 'struct', 'column'), (R + 0.06) * Math.cos(a), yc / 2, (R + 0.06) * Math.sin(a));
    K.L(0.1, ya - 0.03, 0.1, 'atomizer wheel: makes a fog of fine drops'); K.L(0.5, y1 + 0.6, 0.1, 'hot-air distributor gives swirl'); K.L(-0.8, yc + 0.5, 0.1, 'drops dry in seconds'); K.L(0, y0 + 0.5, 0.2, 'powder slides down the cone'); K.L(2.95, yc + 0.35, 0.1, 'cyclone catches the fine powder'); return K.out();
  };
  // pulse-jet bag filter. size [length, total height, width]; pos = floor centre. Gas goes through the bags from outside to inside
  B.baghouse = (p, s, q) => {
    const K = kit(1, 'bag filter'), { S } = K, L = Math.max(0.6, num(s[0], 2.4)), H = Math.max(1.2, num(s[1], 4.2)), W = Math.max(0.5, num(s[2], 1.8)), cut = cutOf(q.cutaway, 'half') !== 'none', M = 'galv', yc = H * 0.36, yt = H * 0.84, y2 = H * 0.96, yh = H * 0.12, tw = Math.max(0.006, H * 0.0025), u = Math.min(L, W), nx = clampN(Math.round(num(q.rows, Math.min(10, L / 0.3))), 2, 16), nz = clampN(Math.round(num(q.bags, Math.min(7, W / 0.3))), 2, 12), px = (L - 0.06 * L) / nx, pz = (W - 0.06 * W) / nz, rb = Math.min(px, pz) * 0.31, lb = (yt - yc) * 0.9;
    const pan = (w, h, d, x, y, z, nm) => K.add(box(w, h, d, M, nm || 'casing wall'), x, y, z);
    pan(L, y2 - yc, tw, 0, (yc + y2) / 2, -W / 2, 'casing back wall'); [-1, 1].forEach((k) => pan(tw, y2 - yc, W, (k * L) / 2, (yc + y2) / 2, 0, 'casing end wall')); pan(L * 1.03, tw * 2, W * 1.03, 0, y2, 0, 'roof with access doors'); if (!cut) pan(L, y2 - yc, tw, 0, (yc + y2) / 2, W / 2, 'casing front wall'); else pan(L, H * 0.03, tw, 0, yc + H * 0.015, W / 2, 'casing edge');
    const rib = []; for (let i = 0; i <= Math.round(L / (u * 0.5)); i++) rib.push(GB(u * 0.03, y2 - yc, u * 0.035, -L / 2 + (L * i) / Math.round(L / (u * 0.5)), (yc + y2) / 2, -W / 2 - u * 0.02)); S.add(MG(rib, 'struct', 'wall stiffeners'));
    // hopper: four sloping plates, open to the front when cut
    const ho = u * 0.1, P = (x, y, z) => [x, y, z], qd = (A, B2, C, E, nm) => { const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute([A, B2, C, A, C, E].flat(), 3)); ge.computeVertexNormals(); const m = new THREE.Mesh(ge, matD(M)); m.name = nm || 'dust hopper'; S.add(m); }; const a = [P(-L / 2, yc, -W / 2), P(L / 2, yc, -W / 2), P(L / 2, yc, W / 2), P(-L / 2, yc, W / 2)], b = [P(-ho, yh, -ho), P(ho, yh, -ho), P(ho, yh, ho), P(-ho, yh, ho)]; [0, 1, 3].concat(cut ? [] : [2]).forEach((i) => qd(a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]));
    { const rv = new THREE.Group(); rv.name = 'rotary valve'; rv.add(cyl(ho * 1.15, ho * 2.2, 'z', 'procBlue', 'rotary valve body', 28), put(box(ho * 2.6, ho * 0.2, ho * 2.6, 'steel', 'valve flange'), 0, ho * 1.05, 0), put(box(ho * 2.6, ho * 0.2, ho * 2.6, 'steel', 'valve flange'), 0, -ho * 1.05, 0)); K.add(rv, 0, yh - ho * 1.1, 0); K.port('dust_out', 0, yh - ho * 2.2, 0, 0, -1, 0); const mo = motorX(ho * 0.6, ho * 1.6, 'motor'); mo.rotation.y = Math.PI / 2; K.add(mo, 0, yh - ho * 1.1, -ho * 2.2); }
    [-1, 1].forEach((k) => [-1, 1].forEach((m) => { K.add(box(u * 0.06, yc, u * 0.06, 'struct', 'leg'), k * (L / 2 - u * 0.03), yc / 2, m * (W / 2 - u * 0.03)); K.add(box(u * 0.15, 0.02, u * 0.15, 'struct', 'foot plate'), k * (L / 2 - u * 0.03), 0.01, m * (W / 2 - u * 0.03)); }));
    // tube sheet, bags on cages, venturis, blow pipes
    K.add(box(L - 2 * tw, tw * 2.5, W - 2 * tw, 'steel', 'tube sheet'), 0, yt, 0); const X = (i) => -L / 2 + 0.03 * L + px * (i + 0.5), Z = (j) => -W / 2 + 0.03 * W + pz * (j + 0.5), yb = yt - lb, hy = yt + (y2 - yt) * 0.42, hz2 = -W / 2 - u * 0.12;
    for (let i = 0; i < nx; i++) { const row = new THREE.Group(); row.name = 'bag row ' + (i + 1) + ' (swells when pulsed)'; row.position.set(X(i), 0, 0); S.add(row); const gs = [], cg = [], vt = [];
      for (let j = 0; j < nz; j++) { const z = Z(j), c = new THREE.CylinderGeometry(rb, rb, lb, 18); c.translate(0, yt - lb / 2, z); gs.push(c); for (const f of [0.2, 0.4, 0.6, 0.8]) { const r2 = new THREE.TorusGeometry(rb * 1.005, rb * 0.03, 5, 18); r2.rotateX(Math.PI / 2); r2.translate(0, yt - lb * f, z); cg.push(r2); } const v = new THREE.CylinderGeometry(rb * 0.95, rb * 0.62, rb * 0.5, 18, 1, true); v.translate(0, yt + rb * 0.28, z); vt.push(v); }
      row.add(MG(gs, 'filterM', 'filter bags'), MG(cg, 'filterM', 'cage rings under the cloth')); const vv = new THREE.Mesh(merge(vt), matD('steel')); vv.name = 'venturis'; S.add(put(vv, X(i), 0, 0)); S.add(tubeAlong([v3(X(i), hy, hz2), v3(X(i), hy, W / 2 - 0.06 * W)], rb * 0.16, 'steel', 'blow pipe')); const jt = []; for (let j = 0; j < nz; j++) jt.push(GC(rb * 0.1, rb * 0.4, 'y', X(i), hy - rb * 0.25, Z(j), 8)); S.add(MG(jt, 'steel', 'blow-pipe nozzles')); K.add(cyl(rb * 0.42, rb * 0.6, 'z', 'dark', 'diaphragm valve', 18), X(i), hy, hz2 - u * 0.02);
      // one row after another is pulsed: the bags swell and the dust cake drops
      const c0 = (i + 0.5) / nx, pk = (v) => Math.max(0, 1 - Math.abs(v - c0) * nx * 2.2); K.anims.push(mover(row, { scale: (v) => [1 + 0.16 * pk(v), 1, 1] }, 96)); const dg = []; const rr = rnd3(31 + i); for (let k = 0; k < 14; k++) dg.push(new THREE.SphereGeometry(rb * (0.09 + 0.08 * rr()), 6, 5).translate((rr() - 0.5) * px * 0.8, rr() * lb * 0.35, (rr() - 0.5) * (W * 0.85))); const du = MG(dg, 'cakeM', 'dust falling'); const dn = new THREE.Group(); dn.name = 'dust falling'; dn.add(du); dn.position.set(X(i), yb, 0); S.add(dn); const f = (v) => { let d = v - c0; if (d < 0) d += 1; return d / 0.16; }; K.anims.push(mover(dn, { pos: (v) => { const w = Math.min(1, f(v)); return [-X(i) * 0.6 * w, -(yb - yc * 0.62) * w * w, 0]; }, scale: (v) => (f(v) < 1 ? 1 : 0.001) }, 96)); }
    { const hp = cyl(u * 0.05, L * 1.02, 'x', 'procBlue', 'compressed-air header', 24); K.add(hp, 0, hy, hz2 - u * 0.09); K.port('air', -L * 0.51, hy, hz2 - u * 0.09, -1, 0, 0); }
    { const f = 0.3, tt = 0.985, X1 = (ho + (L / 2 - ho) * f) * tt, Z1 = (ho + (W / 2 - ho) * f) * tt, Y1 = yh + (yc - yh) * f, A = [[-X1, Y1, -Z1], [X1, Y1, -Z1], [X1, Y1, cut ? 0 : Z1], [-X1, Y1, cut ? 0 : Z1]], B3 = [[-ho, yh, -ho], [ho, yh, -ho], [ho, yh, cut ? 0 : ho], [-ho, yh, cut ? 0 : ho]], top = [0, Y1 + (yc - yh) * 0.1, cut ? 0 : 0], pos = []; [0, 1, 2, 3].forEach((i) => { const j = (i + 1) % 4; pos.push(...A[i], ...A[j], ...B3[j], ...A[i], ...B3[j], ...B3[i], ...A[i], ...A[j], ...top); }); const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.computeVertexNormals(); const m = new THREE.Mesh(ge, matD('cakeM')); m.name = 'dust in the hopper'; S.add(m); }
    const rg = num(q.duct, u * 0.22) / 2, yin = num(q.inletY, yc + rg * 1.3); noz(K, 'gas_in', [-L / 2 - rg * 0.9, yin, 0], [-1, 0, 0], rg, rg * 0.95, M); noz(K, 'gas_out', [L / 2 + rg * 0.9, (yt + y2) / 2, 0], [1, 0, 0], Math.min(rg, (y2 - yt) * 0.4), rg * 0.95, M); K.add(box(tw * 2, rg * 2.6, rg * 2.6, 'steel', 'inlet baffle plate'), -L / 2 + rg * 0.7, yin, 0);
    const zf = W / 2 - 0.03 * W, rd = rb * 0.17; [0.2, 0.5, 0.8].forEach((f, i) => { const x0 = X(Math.min(nx - 2, Math.floor(f * nx))), xg = x0 + px / 2, yy = yb + lb * (0.2 + 0.2 * i); K.dots([v3(-L / 2 - rg, yin, 0), v3(-L / 2 + rg * 0.4, yin, W * 0.1), v3(-L / 2 + rg * 1.2, yb - H * 0.04, W * 0.3), v3(xg, yb - H * 0.03, zf * 0.96), v3(xg, yy, zf * 0.96), v3(x0 + rb * 1.1, yy + 0.02 * H, zf * 0.96)], PC.dust, PC.dust, 1, rd, rd * 6, 'dusty gas', 2); K.dots([v3(x0, yt + rb * 0.5, Z(nz - 1)), v3(x0, (yt + y2) / 2, Z(nz - 1) * 0.6), v3(L / 2 - 0.05, (yt + y2) / 2, 0), v3(L / 2 + rg, (yt + y2) / 2, 0)], PC.clean, PC.clean, 1, rd, rd * 6, 'clean gas', 2); });
    K.L(X(1), yt - lb * 0.5, W / 2, 'filter bags on wire cages: dust stays outside'); K.L(0, yt, W / 2, 'tube sheet: dirty side below, clean side above'); K.L(X(nx - 2), hy, W / 3, 'blow pipes: a short air pulse cleans one row'); K.L(0, yc * 0.6, 0.1, 'hopper and rotary valve'); return K.out();
  };
  // <<< Process set
  // >>> Utilities and mechanical set
  // ================= Utilities (steam cycle, air, heat) and machine elements (17 Dec 2026) =================
  Object.assign(MDEF, { absorb: [0x16233f, 0.4, 0.35], mirrorM: [0xcfe0ee, 0.95, 0.06], beadM: [0xf0e6cf, 0, 0.7], sealM: [0x2f7d4a, 0, 0.7], cageM: [0xb8873c, 0.7, 0.35], raceM: [0x8d99a4, 0.85, 0.22] });

  /* ---------- steam surface condenser, two water passes, cut along the middle. size [shell length]; pos = floor centre, turbine exhaust on top ---------- */
  B.surface_condenser = (p, s, q) => {
    const k = Math.max(0.5, num(s[0], 6)) / 6, K = kit(k, 'surface condenser (scale)'), { S } = K, L = 6, R = 1.15, yc = 2.3, t = 0.03, M = 'procBlue', holes = [{ x: 0, th: 0, r: 0.85 }]; S.add(put(shellX(-L / 2, L / 2, R, t, holes, M, 'condenser shell', true), 0, yc, 0)); [-1, 1].forEach((g) => S.add(put(revX(tube(0, R + 0.12, 0, 0.05), 'steel', 'tube sheet', 'half'), g * L / 2 - (g < 0 ? 0.05 : 0), yc, 0)));
    // exhaust neck: rectangle above the opening
    { const gs = []; [[-1.0, 0.03, 1.1, 0], [1.0, 0.03, 1.1, 0]].forEach(([x]) => gs.push(GB(0.03, 1.15, 0.95, x, yc + R + 0.28, -0.475))); gs.push(GB(2.03, 1.15, 0.03, 0, yc + R + 0.28, -0.95)); S.add(MG(gs, M, 'exhaust neck')); K.add(box(2.2, 0.05, 0.12, M, 'neck flange'), 0, yc + R + 0.86, -1.0); [-1.06, 1.06].forEach((x) => K.add(box(0.12, 0.05, 1.05, M, 'neck flange'), x, yc + R + 0.86, -0.5)); K.port('steam', 0, yc + R + 0.88, -0.4, 0, 1, 0); }
    const nest = (y, z) => { const r = Math.hypot(y, z); return z < -0.02 && r < R - 0.1 && y < R * 0.42 && Math.abs(y - 0.02) > 0.045 && !(Math.abs(z + 0.16) < 0.05 && y > -0.75 && y < 0.1) && y > -0.82; }; S.add(put(tubeBundle(R - 0.08, L, 0.0127, 0.048, 'copper', 'condenser tubes', nest), 0, yc, 0)); for (let x = -L / 2 + 1; x < L / 2 - 0.5; x += 1) K.add(crossPlate(R - 0.02, -R + 0.25, R * 0.45, 0.014, 'steel', 'tube support plate'), x, yc, 0);
    const wb = (g, nm) => { const x0 = g * (L / 2 + 0.05), o = []; for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI / 2; o.push([(R + 0.02) * Math.cos(a), 0.45 + 0.3 * Math.sin(a)]); } const i2 = o.map(([r, y]) => [Math.max(0, r - 0.03), y - 0.03]).reverse(), b = revX([[R + 0.02, 0]].concat(o, i2, [[R - 0.01, 0]]), 'procGreen', nm, 'half'); if (g < 0) b.scale.x = -1; void 0; S.add(put(b, x0, yc, 0)); const w = fluidRev([[0, 0.01]].concat([[R - 0.02, 0.01]], o.map(([r, y]) => [Math.max(0, r - 0.035), y - 0.035])), PC.cold, 0.35, 'cooling water', 'half'); w.rotation.z = -Math.PI / 2 * g; if (g < 0) w.rotation.z = Math.PI / 2; S.add(put(w, x0, yc, 0)); }; { const o = []; for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI / 2; o.push([(R + 0.02) * Math.cos(a), 0.45 + 0.3 * Math.sin(a)]); } [-1, 1].forEach((g) => { const pr = [[R + 0.02, 0]].concat(o, o.map(([r, y]) => [Math.max(0, r - 0.03), y - 0.03]).reverse(), [[R - 0.01, 0]]).map(([r, y]) => [r, g * y]); S.add(put(revX(g < 0 ? pr.reverse() : pr, 'procGreen', g < 0 ? 'inlet / outlet water box' : 'return water box', 'half'), g * (L / 2 + 0.05), yc, 0)); }); } K.add(box(0.72, 0.03, R - 0.03, 'steel', 'pass partition'), -L / 2 - 0.4, yc + 0.02, -(R - 0.03) / 2); void wb;
    // hotwell
    { const gs = [GB(L * 0.7, 0.03, 0.9, 0, 0.62, -0.45), GB(L * 0.7, 0.62, 0.03, 0, 0.93, -0.9), GB(0.03, 0.62, 0.9, -L * 0.35, 0.93, -0.45), GB(0.03, 0.62, 0.9, L * 0.35, 0.93, -0.45)]; S.add(MG(gs, M, 'hotwell')); const w = new THREE.Mesh(new THREE.BoxGeometry(L * 0.7 - 0.06, 0.4, 0.86), fluidMat(PC.water, 0.6, 0.15, 'condensate')); w.name = 'condensate'; K.add(w, 0, 0.84, -0.45); noz(K, 'condensate', [0, 0.35, -0.45], [0, -1, 0], 0.11, 0.28, M); } K.port('water_in', -L / 2 - 0.4, yc - R - 0.35, -0.2, 0, -1, 0); nozzle(S, v3(-L / 2 - 0.4, yc - R - 0.3, -0.2), v3(0, -1, 0), 0.24, 0.5, 'procGreen', 'cooling water in'); nozzle(S, v3(-L / 2 - 0.4, yc + R + 0.3, -0.2), v3(0, 1, 0), 0.24, 0.5, 'procGreen', 'cooling water out'); K.port('water_out', -L / 2 - 0.4, yc + R + 0.3, -0.2, 0, 1, 0); noz(K, 'air_out', [L / 2 - 0.5, yc + 0.35, -R - 0.25], [0, 0, -1], 0.06, 0.3, 'bronze'); S.add(tubeAlong([v3(-L / 2 + 0.3, yc - 0.3, -0.16), v3(L / 2 - 0.5, yc - 0.3, -0.16), v3(L / 2 - 0.5, yc + 0.35, -0.4), v3(L / 2 - 0.5, yc + 0.35, -R - 0.1)], 0.045, 'bronze', 'air extraction pipe', 0.1));
    [-L * 0.36, L * 0.36].forEach((x) => [-0.8, -0.08].forEach((z) => K.add(box(0.2, 1.35, 0.16, 'concrete', 'foundation block'), x * 1.12, 0.67, z)));
    for (const x of [-1.9, -0.9, -0.2, 0.5, 1.2, 2.1]) { const z = -0.14 - 0.1 * Math.abs(x % 0.7); K.dots([v3(x * 0.45, yc + R + 0.85, z), v3(x * 0.45, yc + R * 0.8, z), v3(x, yc + R * 0.5, z), v3(x, yc - 0.1, z)], '#ffffff', '#9fd3ff', 3, 0.04, 0.2, 'exhaust steam', 2); K.dots([v3(x, yc - 0.35, z), v3(x, yc - R * 0.9, z * 0.7), v3(x * 0.9, 1.05, -0.3)], PC.water, PC.water, 1, 0.022, 0.16, 'condensate drops', 2); } K.dots([v3(0, 0.9, -0.4), v3(0, 0.35, -0.45)], PC.water, PC.water, 1, 0.04, 0.16, 'condensate', 2); [-0.05].forEach((z) => K.dots([v3(-L / 2 - 0.4, yc - R - 0.3, -0.2), v3(-L / 2 - 0.4, yc - 0.45, z), v3(L / 2 + 0.3, yc - 0.45, z), v3(L / 2 + 0.45, yc, z), v3(L / 2 + 0.3, yc + 0.3, z), v3(-L / 2 - 0.4, yc + 0.3, z), v3(-L / 2 - 0.4, yc + R + 0.3, -0.2)], '#1f7fe8', '#ff8a4a', 6, 0.045, 0.27, 'cooling water, two passes', 2));
    K.L(0, yc + R + 0.5, 0, 'exhaust steam from the turbine, under vacuum'); K.L(-1.4, yc - 0.15, 0.05, 'steam condenses on the cold tubes'); K.L(1.2, 0.85, 0.05, 'hotwell: condensate goes back to the boiler'); K.L(L / 2 - 0.4, yc + 0.5, -0.2, 'air is sucked out to keep the vacuum'); K.L(-L / 2 - 0.5, yc + 0.5, 0.1, 'water box: cold in below, warm out above'); return K.out();
  };

  /* ---------- deaerator: spray + tray dome on a storage tank. size [storage diameter, length] ---------- */
  B.deaerator = (p, s, q) => {
    const k = Math.max(0.3, num(s[0], 2)) / 2, K = kit(k, 'deaerator (scale)'), { S } = K, L = clampN(num(s[1], 5.5) / k, 4, 12), R = 1, t = 0.025, yc = 2.2, hd = 0.5, Rd = 0.72, yd = yc + 0.86, yT = yd + 1.75, M = 'procBlue'; S.add(put(shellX(-L / 2, L / 2, R - t, t, [{ x: 0, th: 0, r: 0.5 }], M, 'storage tank shell', true), 0, yc, 0)); [-1, 1].forEach((g) => { const o = [], i2 = []; for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI / 2; o.push([R * Math.cos(a), g * hd * Math.sin(a)]); i2.push([(R - t) * Math.cos(a), g * (hd - t) * Math.sin(a)]); } const pr = o.concat(i2.reverse()); S.add(put(revX(g < 0 ? pr.reverse() : pr, M, 'dished end', 'half'), g * L / 2, yc, 0)); }); S.add(band(R - t - 0.002, -R + t + 0.01, 0.28, L + hd * 0.8, '#f0642f', 0.72, 'deaerated hot water', 0, yc)); saddle(K, -L * 0.32, R, yc); saddle(K, L * 0.32, R, yc);
    S.add(revCut([[Rd - 0.02, yd], [Rd, yd], [Rd, yT], [Rd * 0.93, yT + 0.16], [Rd * 0.6, yT + 0.3], [0, yT + 0.35], [0, yT + 0.33], [Rd * 0.6, yT + 0.28], [Rd * 0.91, yT + 0.15], [Rd - 0.02, yT]], M, 'deaerating head', 'half')); const yb = yT - 0.42; S.add(revCut([[0, yT - 0.1], [Rd - 0.02, yT - 0.1], [Rd - 0.02, yT - 0.085], [0, yT - 0.085]], 'ss', 'water box plate', 'half')); for (const [x, z] of [[-0.42, -0.12], [-0.14, -0.12], [0.14, -0.12], [0.42, -0.12], [-0.28, -0.38], [0.28, -0.38], [0, -0.45]]) { K.add(cyl(0.04, 0.1, 'y', 'bronze', 'spray valve', 16), x, yT - 0.14, z); K.add(new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.18, 18, 1, true), fluidMat(PC.cold, 0.35, 0.3, 'spray')), x, yT - 0.28, z); }
    const tr = []; for (let r = 0; r < 5; r++) for (let i = 0; i < 5; i++) { const x = -0.46 + i * 0.23 + (r % 2 ? 0.115 : 0); if (Math.abs(x) > 0.55) continue; const y = yb - 0.16 - r * 0.17, w = Math.min(0.5, Math.sqrt((Rd - 0.06) ** 2 - x * x)); tr.push(GB(0.12, 0.008, w, x, y, -w / 2), GB(0.008, 0.045, w, x - 0.06, y + 0.02, -w / 2), GB(0.008, 0.045, w, x + 0.06, y + 0.02, -w / 2)); } S.add(MG(tr, 'ss', 'trays'));
    noz(K, 'water_in', [0.45, yT + 0.48, -0.1], [0, 1, 0], 0.08, 0.34, M); noz(K, 'vent', [-0.3, yT + 0.5, -0.1], [0, 1, 0], 0.03, 0.3, M); noz(K, 'steam_in', [-Rd - 0.3, yd + 0.22, 0], [-1, 0, 0], 0.12, 0.32, M); noz(K, 'feedwater', [L * 0.2, yc - R - 0.3, 0], [0, -1, 0], 0.12, 0.32, M); S.add(tubeAlong([v3(-Rd, yd + 0.22, 0), v3(-0.2, yd + 0.22, -0.02)], 0.1, 'ss', 'steam distributor')); { const vb = box(0.36, 0.14, 0.01, 'ss', 'vortex breaker'); K.add(vb, L * 0.2, yc - R + 0.12, -0.08); } K.add(cyl(0.08, 0.5, 'y', 'red', 'safety relief valve', 16), -L * 0.3, yc + R + 0.28, -0.1);
    for (const x of [-0.42, -0.14, 0.14, 0.42]) K.dots([v3(0.45, yT + 0.45, -0.05), v3(0.45, yT + 0.1, -0.05), v3(x, yT - 0.06, -0.06), v3(x, yb, -0.1), v3(x + 0.1, yb - 0.3, -0.1), v3(x - 0.05, yb - 0.6, -0.1), v3(x, yd, -0.1), v3(x * 1.2, yc + 0.3, -0.1)], PC.cold, '#ff6a3d', 5, 0.02, 0.11, 'water falls and heats up', 2); for (const g of [-0.35, 0.05, 0.4]) K.dots([v3(-Rd - 0.3, yd + 0.22, 0), v3(-0.3, yd + 0.22, -0.04), v3(g, yd + 0.4, -0.04), v3(g, yb - 0.1, -0.04), v3(-0.3, yT - 0.2, -0.06), v3(-0.3, yT + 0.5, -0.1)], '#ffffff', '#ffe0d0', 2, 0.024, 0.17, 'steam', 2); [-0.3, -0.26].forEach((x, i) => K.dots([v3(x, yT - 0.2, -0.06), v3(x, yT + 0.75, -0.1)], '#c0392b', '#c0392b', 1, 0.012, 0.12 + i * 0.03, 'oxygen leaves', 2)); K.dots([v3(L * 0.2, yc - 0.3, -0.05), v3(L * 0.2, yc - R - 0.3, 0)], '#ff6a3d', '#ff6a3d', 1, 0.04, 0.17, 'feedwater', 2);
    K.L(0.3, yT - 0.25, 0.1, 'spray valves: water becomes fine drops'); K.L(0.3, yb - 0.4, 0.1, 'trays: thin films let the gas out'); K.L(-0.3, yT + 0.72, 0, 'vent: oxygen and CO₂ leave'); K.L(-Rd - 0.2, yd + 0.45, 0, 'heating steam'); K.L(-L * 0.25, yc, 0.1, 'stored feedwater, no oxygen'); return K.out();
  };

  /* ---------- high-pressure feedwater heater: U tubes, desuperheating, condensing and drain-cooling zones. size [shell length] ---------- */
  B.feedwater_heater = (p, s, q) => {
    const k = Math.max(0.5, num(s[0], 6)) / 6, K = kit(k, 'feedwater heater (scale)'), { S } = K, L = 6, R = 0.55, t = 0.03, yc = 1.2, x0 = -L / 2 + 0.9, x1 = L / 2 - 0.3, M = 'procBlue', hd = 0.28; { const pr = [[R, x0], [R, x1]], i2 = [[R - t, x0], [R - t, x1]]; for (let i = 1; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; pr.push([R * Math.cos(a), x1 + hd * Math.sin(a)]); i2.push([(R - t) * Math.cos(a), x1 + (hd - t) * Math.sin(a)]); } S.add(put(revX(pr.concat(i2.reverse()), M, 'shell', 'half'), 0, yc, 0)); } S.add(put(revX([[0, x0 - 0.14], [R + 0.02, x0 - 0.14], [R + 0.02, x0], [0, x0]], 'steel', 'thick tube sheet', 'half'), 0, yc, 0)); { const o = [[R + 0.02, 0]], i2 = [[R - 0.09, 0]]; for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI / 2; o.push([(R + 0.02) * Math.cos(a), -0.2 - (R + 0.02) * Math.sin(a)]); i2.push([(R - 0.09) * Math.cos(a), -0.2 - (R - 0.09) * Math.sin(a)]); } S.add(put(revX(o.concat(i2.reverse()).reverse(), 'steel', 'high-pressure channel head', 'half'), x0 - 0.14, yc, 0)); } K.add(box(0.66, 0.02, R - 0.1, 'ss', 'pass partition'), x0 - 0.47, yc, -(R - 0.1) / 2);
    const gs = [], bn = [], xT = x1 - 0.35, pt = 0.045; for (let y = 0.05; y < R - 0.08; y += pt * 0.9) for (let z = -R; z < -0.01; z += pt) { if (Math.hypot(y, z) > R - 0.085) continue; [-1, 1].forEach((g) => gs.push(GC(0.0095, xT - x0, 'x', (xT + x0) / 2, yc + g * y, z, 6))); const b = new THREE.TorusGeometry(y, 0.0095, 5, 12, Math.PI); b.rotateZ(-Math.PI / 2); bn.push(b.translate(xT, yc, z)); } S.add(MG(gs, 'copper', 'U-tubes'), MG(bn, 'copper', 'U-bends')); for (let x = x0 + 0.5; x < xT; x += 0.55) K.add(crossPlate(R - t - 0.02, -R + t + 0.1, R - t - 0.04, 0.012, 'ss', 'support plate'), x, yc, 0);
    const xd = x0 + 1.25; S.add(put(revX([[R - 0.07, 0.02], [R - 0.06, 0.02], [R - 0.06, 1.25], [R - 0.07, 1.25]], 'section', 'x', 'half'), 99, 99, 99)); S.children.pop(); K.add(box(1.22, 0.012, 0.42, 'yellow', 'desuperheating zone shroud'), x0 + 0.62, yc + 0.03, -0.22); K.add(crossPlate(R - 0.06, 0.03, R - 0.06, 0.016, 'yellow', 'shroud end plate'), xd, yc, 0); K.add(box(1.6, 0.012, 0.42, 'procGreen', 'drain cooler shroud'), x0 + 0.82, yc - 0.03, -0.22); K.add(crossPlate(R - 0.06, -R + 0.17, -0.03, 0.016, 'procGreen', 'shroud end plate'), x0 + 1.62, yc, 0); S.add(band(R - t - 0.003, -R + t + 0.005, -R + 0.2, x1 - x0 + 0.1, '#ff7a4a', 0.65, 'condensate level', (x0 + x1) / 2 + 0.05, yc));
    noz(K, 'steam_in', [x0 + 0.35, yc + R + 0.3, 0], [0, 1, 0], 0.12, 0.32, M); noz(K, 'drain_out', [x0 + 0.3, yc - R - 0.22, 0], [0, -1, 0], 0.07, 0.24, M); noz(K, 'drains_in', [x1 - 0.1, yc + R * 0.8 + 0.3, 0], [0, 1, 0], 0.06, 0.34, M); noz(K, 'water_in', [x0 - 0.42, yc - R - 0.28, 0], [0, -1, 0], 0.11, 0.3, 'steel'); noz(K, 'water_out', [x0 - 0.42, yc + R + 0.28, 0], [0, 1, 0], 0.11, 0.3, 'steel'); saddle(K, x0 + 0.95, R, yc); saddle(K, x1 - 0.6, R, yc);
    const zf = -0.012; K.dots([v3(x0 - 0.42, yc - R - 0.28, 0), v3(x0 - 0.4, yc - 0.25, zf), v3(xT, yc - 0.25, zf), v3(xT + 0.25, yc, zf), v3(xT, yc + 0.25, zf), v3(x0 - 0.4, yc + 0.25, zf), v3(x0 - 0.42, yc + R + 0.28, 0)], '#2f8fff', '#ff4a1a', 7, 0.026, 0.17, 'feedwater heats up', 2); K.dots([v3(x0 + 0.35, yc + R + 0.3, 0), v3(x0 + 0.35, yc + R - 0.1, -0.03), v3(x0 + 0.1, yc + 0.35, -0.03), v3(x0 + 0.7, yc + 0.12, -0.03), v3(xd + 0.1, yc + 0.4, -0.03), v3(1.4, yc + 0.35, -0.03)], '#ff3d1a', '#ffd0b0', 4, 0.026, 0.15, 'extraction steam', 2); for (const x of [0.2, 0.8, 1.4, 2.0]) K.dots([v3(x, yc + 0.3, -0.04), v3(x + 0.05, yc - 0.1, -0.04), v3(x, yc - R + 0.2, -0.04)], '#ffe6d8', '#ff7a4a', 3, 0.017, 0.11, 'steam condenses', 2); K.dots([v3(2.0, yc - R + 0.12, -0.03), v3(x0 + 1.7, yc - R + 0.12, -0.03), v3(x0 + 1.1, yc - 0.15, -0.03), v3(x0 + 0.6, yc - 0.4, -0.03), v3(x0 + 0.3, yc - 0.2, -0.03), v3(x0 + 0.3, yc - R - 0.22, 0)], '#ff7a4a', '#7ea8ff', 3, 0.021, 0.12, 'drain is cooled', 2);
    K.L(x0 + 0.6, yc + 0.3, 0.1, '1 desuperheating: hottest steam, hottest water'); K.L(1, yc + 0.12, 0.1, '2 condensing: most of the heat'); K.L(x0 + 1.0, yc - 0.28, 0.1, '3 drain cooling'); K.L(x0 - 0.6, yc + 0.28, 0.1, 'channel for full boiler pressure'); K.L(1.8, yc - R + 0.1, 0.1, 'level must be held'); return K.out();
  };

  /* ---------- heat recovery steam generator behind a gas turbine: superheater, evaporator with drum, economizer, stack. size [length] ---------- */
  B.hrsg = (p, s, q) => {
    const k = Math.max(2, num(s[0], 18)) / 18, K = kit(k, 'heat recovery steam generator (scale)'), { S } = K, W = 4, H = 8, y0 = 1.2, x0 = -9, xa = -5, xs = 6.6, t = 0.12, M = 'tankW', zb = -W / 2; const ym = y0 + H / 2, hs2 = 2.6;
    // casing: back wall, floor, roof; the front wall is taken away
    { const sh = new THREE.Shape(); sh.moveTo(x0, ym - hs2 / 2); sh.lineTo(xa, y0); sh.lineTo(xs + 1.2, y0); sh.lineTo(xs + 1.2, y0 + H); sh.lineTo(xa, y0 + H); sh.lineTo(x0, ym + hs2 / 2); sh.closePath(); S.add(put(mesh(new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }), M, 'insulated casing, back wall'), 0, 0, zb - t)); const pl = (x1, y1, x2, y2, nm) => { const l = Math.hypot(x2 - x1, y2 - y1), b = box(l, t, W, M, nm); b.rotation.z = Math.atan2(y2 - y1, x2 - x1); K.add(b, (x1 + x2) / 2, (y1 + y2) / 2, 0); const c = box(l, t * 1.3, 0.05, 'section', nm + ' (cut face)'); c.rotation.z = b.rotation.z; K.add(c, (x1 + x2) / 2, (y1 + y2) / 2, W / 2); }; pl(x0, ym - hs2 / 2, xa, y0, 'inlet duct'); pl(xa, y0, xs + 1.2, y0, 'casing floor'); pl(x0, ym + hs2 / 2, xa, y0 + H, 'inlet duct'); pl(xa, y0 + H, xs - 1.2, y0 + H, 'casing roof'); K.add(box(t, H, W, M, 'end wall'), xs + 1.2, ym, 0); const rb = []; for (let x = xa; x < xs + 1; x += 1.45) rb.push(GB(0.2, H, 0.2, x, ym, zb - 0.22)); S.add(MG(rb, 'struct', 'buckstays')); } S.add(revCut(tube(1.1, 1.2, y0 + H, y0 + H + 9), 'procBlue', 'stack', 'half', 40)); S.children[S.children.length - 1].position.set(xs, 0, 0); K.port('gas_in', x0, ym, 0, -1, 0, 0); K.port('gas_out', xs, y0 + H + 9, 0, 0, 1, 0);
    const mod = (x, rows, col, nm, n2) => { const gs = [], hdr = [], yT = y0 + H + 0.35, yB = y0 - 0.15, n = n2 || 13; for (let r = 0; r < rows; r++) { const xx = x + r * 0.3; for (let i = 0; i < n; i++) gs.push(GC(0.055, H + 0.2, 'y', xx, ym, -W / 2 + 0.22 + (i + (r % 2 ? 0.5 : 0)) * ((W - 0.5) / n), 7)); hdr.push(GC(0.13, W * 0.95, 'z', xx, yT, 0, 14), GC(0.13, W * 0.95, 'z', xx, yB, 0, 14)); } S.add(MG(gs, col, nm + ': finned tubes'), MG(hdr, col, nm + ': headers')); return [x, x + (rows - 1) * 0.3, yT, yB]; }; Object.assign(MDEF, { tSH: [0xc8432a, 0.35, 0.5], tEV: [0xd08a2a, 0.35, 0.5], tEC: [0x2f78b8, 0.35, 0.5] });
    const sh1 = mod(-4.2, 4, 'tSH', 'superheater'), ev = mod(-2.1, 7, 'tEV', 'evaporator'), ec = mod(1.2, 8, 'tEC', 'economizer'); const xD = -1.2, yD = y0 + H + 2.3, Rd = 0.75; S.add(put(shellX(-0, 0.01, 0.01, 0.01, [], 'steel', 'x', true), 0, -99, 0)); S.children.pop(); { const d = new THREE.Group(); d.name = 'steam drum (across the unit)'; d.position.set(xD, yD, 0); S.add(d); const c1 = revCut(vesP(Rd, 0.06, -W / 2 + 0.2, W / 2 - 0.2, 0.35), 'procBlue', 'steam drum', 'none', 36); c1.rotation.x = Math.PI / 2; d.add(c1); const fc = new THREE.Shape(); } noz(K, 'steam_out', [sh1[0] - 0.0, y0 + H + 1.9, 1.0], [0, 1, 0], 0.16, 1.4, 'tSH'); noz(K, 'feedwater', [ec[1] + 0.0, y0 + H + 1.7, 1.0], [0, 1, 0], 0.12, 1.2, 'tEC'); const pi = (pts, r, c, nm) => S.add(tubeAlong(pts, r, c, nm, 0.35)); pi([v3(ec[0], ec[2], 0.5), v3(ec[0], yD, 0.5), v3(xD + Rd * 0.9, yD, 0.5)], 0.12, 'tEC', 'hot water to the drum'); pi([v3(xD - 0.2, yD + Rd * 0.9, 0.5), v3(xD - 0.2, yD + Rd + 0.6, 0.5), v3(sh1[1], yD + Rd + 0.6, 0.5), v3(sh1[1], sh1[2], 0.5)], 0.14, 'tSH', 'saturated steam to the superheater'); pi([v3(xD, yD - Rd * 0.5, W / 2 + 0.25), v3(xD, y0 - 0.75, W / 2 + 0.25), v3(xD, y0 - 0.75, 0.9), v3(xD, ev[3], 0.9)], 0.16, 'tEV', 'downcomer'); pi([v3(xD, yD, W / 2 - 0.1), v3(xD, yD, W / 2 + 0.25), v3(xD, yD - 1, W / 2 + 0.25)], 0.16, 'tEV', 'downcomer'); for (let i = 0; i < 7; i++) { const xx = ev[0] + i * 0.3; pi([v3(xx, ev[2], -0.7), v3(xx, ev[2] + 0.5, -0.7), v3(xD + (xx - xD) * 0.45, yD - Rd * 0.85, -0.7)], 0.07, 'tEV', 'riser to the drum'); }
    for (const x of [xa, -1.5, 2, xs]) for (const z of [-1, 1]) { K.add(box(0.35, y0, 0.35, 'concrete', 'foundation'), x, y0 / 2, z * (W / 2 - 0.2)); } K.add(box(5, 0.1, 1.2, 'grating', 'drum platform'), xD, y0 + H + 1.2, -W / 2 + 0.2); for (const [g, z] of [[-1, 1.2], [0, 1.4], [1, 1.2], [0.45, 1.9], [-0.5, 1.9]]) K.dots([v3(x0, ym + g * 0.9, z * 0.8), v3(xa, ym + g * 3, z), v3(1, ym + g * 3.1, z), v3(xs - 1, ym + g * 2.4, z), v3(xs, y0 + H, z * 0.35), v3(xs + g * 0.3, y0 + H + 9, 0.2)], '#ff3000', '#8fa3b5', 8, 0.15, 0.95, 'turbine exhaust gas cools down', 2); K.dots([v3(ec[1], ec[2] + 1.2, 1.0), v3(ec[1], ec[3], 1.9), v3(ec[1] - 0.6, ec[3], 1.9), v3(ec[1] - 0.6, ec[2], 1.9), v3(ec[1] - 1.2, ec[2], 1.9), v3(ec[1] - 1.2, ec[3], 1.9), v3(ec[0], ec[3], 1.9), v3(ec[0], yD, 0.6), v3(xD + 0.7, yD, 0.6)], '#2a8cff', '#ff8a2a', 6, 0.09, 0.5, 'feedwater warms up', 2); K.dots([v3(xD, yD - 0.4, W / 2 + 0.45), v3(xD, y0 - 0.75, W / 2 + 0.45), v3(xD, ev[3], 1.9), v3(xD + 0.3, ev[3], 1.9), v3(xD + 0.3, ev[2], 1.9), v3(xD + 0.3, yD - 0.5, 1.5)], '#ff9a3a', '#ffe0b0', 4, 0.09, 0.5, 'natural circulation', 2); K.dots([v3(xD - 0.2, yD + Rd, 0.7), v3(xD - 0.2, yD + Rd + 0.6, 0.7), v3(sh1[1], yD + Rd + 0.6, 0.7), v3(sh1[1], sh1[3], 1.9), v3(sh1[0], sh1[3], 1.9), v3(sh1[0], sh1[2], 1.9), v3(sh1[0], y0 + H + 1.9, 1.1)], '#ffffff', '#ff5a3a', 5, 0.085, 0.5, 'steam to the turbine', 2);
    K.L(-3.7, ym + 1, W / 2, 'superheater: dries and heats the steam'); K.L(-1.2, ym - 1, W / 2, 'evaporator: water boils'); K.L(2.2, ym + 1, W / 2, 'economizer: warms the feedwater'); K.L(xD, yD, W / 2 + 0.3, 'steam drum separates steam and water'); K.L(x0 + 0.5, ym + 1.6, 1, 'gas turbine exhaust, about 600 °C'); K.L(xs, y0 + H + 7, 1, 'stack, about 100 °C'); return K.out();
  };

  /* ---------- compressed-air dryers: desiccant (two towers change over) | refrigerated. size [height] ---------- */
  B.air_dryer = (p, s, q) => {
    const ref = q.kind === 'refrigerated'; if (!ref) {
      const k = Math.max(0.3, num(s[0], 2.2)) / 2.2, K = kit(k, 'desiccant dryer (scale)'), { S } = K, R = 0.24, t = 0.01, y0 = 0.55, y1 = 1.75, hd = 0.12, M = 'procBlue', X = [-0.42, 0.42]; X.forEach((x, i) => { const g2 = new THREE.Group(); g2.name = 'tower ' + 'AB'[i]; K.add(g2, x, 0, 0); g2.add(revCut(vesP(R, t, y0, y1, hd), M, 'pressure vessel', 'half'), revCut([[0, y0 + 0.02], [R - t, y0 + 0.02], [R - t, y0 + 0.032], [0, y0 + 0.032]], 'ss', 'support screen', 'half'), revCut([[0, y0 + 0.035], [R - t - 0.002, y0 + 0.035], [R - t - 0.002, y1 - 0.08], [0, y1 - 0.08]], 'beadM', 'desiccant bed', 'half', 40, 'beadM')); const rn = rnd3(5 + i), gs = []; for (let n = 0; n < 700; n++) gs.push(new THREE.SphereGeometry(0.009, 5, 4).translate((rn() * 2 - 1) * (R - t - 0.012), y0 + 0.045 + rn() * (y1 - y0 - 0.135), 0.001)); g2.add(MG(gs, 'beadM', 'desiccant beads')); [[-0.15, -0.12], [0.15, -0.12], [0, 0.0]].forEach(([a, z]) => g2.add(put(cyl(0.018, y0, 'y', 'struct', 'leg', 10), a, y0 / 2 - 0.02, z - 0.06)));
        // the wet front moves up while the tower dries, and goes back while it is regenerated
        const wet = new THREE.Group(); wet.name = 'moisture in the bed (moves)'; wet.position.set(0, y0 + 0.036, 0.004); g2.add(wet); const f = new THREE.Mesh(new THREE.PlaneGeometry(2 * (R - t) - 0.012, y1 - y0 - 0.13).translate(0, (y1 - y0 - 0.13) / 2, 0), fluidMat('#2a7fff', 0.5, 0.2, 'moisture')); f.name = 'moisture'; wet.add(f); const lv = (u) => { const v = (u + (i ? 0.5 : 0)) % 1; return v < 0.5 ? 0.12 + 1.36 * v : 0.8 - 1.36 * (v - 0.5); }; wet.scale.y = lv(0); K.anims.push(keyAnim([{ node: wet, sy: lv }])); });
      const yb = 0.22, yt = y1 + hd + 0.2, P2 = (pts, nm) => S.add(tubeAlong(pts, 0.03, 'steel', nm, 0.08)); P2([v3(-0.42, y0 - hd + 0.01, 0), v3(-0.42, yb, 0), v3(0.42, yb, 0), v3(0.42, y0 - hd + 0.01, 0)], 'lower pipework'); P2([v3(-0.42, y1 + hd - 0.01, 0), v3(-0.42, yt, 0), v3(0.42, yt, 0), v3(0.42, y1 + hd - 0.01, 0)], 'upper pipework'); noz(K, 'in', [0, yb, 0.22], [0, 0, 1], 0.03, 0.22, 'steel'); noz(K, 'out', [0, yt + 0.22, 0], [0, 1, 0], 0.03, 0.22, 'steel'); [[-0.2, yb], [0.2, yb]].forEach(([x, y]) => { const v = ctrlValve(0.018, 'procGreen'); v.rotation.x = -0.0; K.add(v, x, y, 0); }); [[-0.2, yt], [0.2, yt]].forEach(([x, y]) => { K.add(cyl(0.045, 0.08, 'x', 'bronze', 'check valve', 20), x, y, 0); }); X.forEach((x) => { const sg = Math.sign(x); P2([v3(x, 0.36, 0), v3(x + sg * 0.24, 0.36, 0), v3(x + sg * 0.24, 0.2, 0)], 'purge pipe'); K.add(cyl(0.05, 0.16, 'y', 'dark', 'exhaust silencer', 18), x + sg * 0.24, 0.12, 0); }); K.add(box(1.25, 0.06, 0.5, 'struct', 'base frame'), 0, 0.03, -0.05); K.add(put(ctrlBox(0.26, 0.34, 0.12), 0, 0, 0), 0, 1.2, 0.02); K.L(0, 1.45, 0.1, 'controller changes the towers every few minutes');
      const on = (i) => (u) => { const v = (u + (i ? 0.5 : 0)) % 1; return v < 0.47 ? 1 : 1e-3; }; [0, 1].forEach((i) => { const x = X[i], o = X[1 - i], so = Math.sign(o), d1 = K.dots([v3(0, yb, 0.24), v3(0, yb, 0.036), v3(x, yb, 0.036), v3(x, y0 - 0.06, 0.02), v3(x, y1 + 0.06, 0.02), v3(x, yt, 0.036), v3(0, yt, 0.036), v3(0, yt + 0.24, 0)], '#2a7fff', '#bfeaff', 6, 0.014, 0.06, 'air is dried', 4), d2 = K.dots([v3(0.0, yt, 0.036), v3(o, yt, 0.036), v3(o, y1 + 0.06, 0.02), v3(o, y0 - 0.06, 0.02), v3(o, 0.36, 0.036), v3(o + so * 0.24, 0.36, 0.036), v3(o + so * 0.24, 0.02, 0)], '#bfeaff', '#4f7fb8', 4, 0.009, 0.075, 'purge air takes the water out', 4); K.anims.push(keyAnim([{ node: d1, s: on(i) }, { node: d2, s: on(i) }])); }); K.L(X[0], y0 + 0.4, 0.1, 'one tower dries the air …'); K.L(X[1], y0 + 0.7, 0.1, '… the other one is regenerated'); K.L(X[1] + 0.24, 0.28, 0.05, 'purge air + water out'); K.L(0, yt + 0.12, 0.05, 'dry air, dew point −40 °C'); return K.out();
    }
    const k = Math.max(0.2, num(s[0], 1)) / 1, K = kit(k, 'refrigerated air dryer (scale)'), { S } = K, w = 1.3, d = 0.6, h = 1.0; [[0, 0.04, 0, w, 0.04, d], [0, h, 0, w, 0.03, d], [0, h / 2, -d / 2, w, h, 0.02], [-w / 2, h / 2, 0, 0.02, h, d]].forEach(([x, y, z, a, b, c]) => K.add(box(a, b, c, 'cubicle', 'cabinet'), x, y, z)); [[w / 2 - 0.02, d / 2 - 0.02], [-w / 2 + 0.02, d / 2 - 0.02]].forEach(([x, z]) => K.add(box(0.04, h, 0.04, 'cubicle', 'cabinet post'), x, h / 2, z)); const hx = (x, y, l, a, b, nm) => { const g = new THREE.Group(); g.name = nm; S.add(g); const pl = []; for (let i = 0; i < 9; i++) pl.push(GB(l, 0.17, 0.006, x, y, -0.16 + i * 0.026)); g.add(MG(pl, 'alu', nm + ' plates')); const e = [GB(l + 0.02, 0.012, 0.26, x, y + 0.092, -0.055), GB(l + 0.02, 0.012, 0.26, x, y - 0.092, -0.055), GB(0.03, 0.196, 0.26, x - l / 2, y, -0.055), GB(0.03, 0.196, 0.26, x + l / 2, y, -0.055)]; g.add(MG(e, 'castBlue', nm + ' frame')); }; hx(-0.2, 0.8, 0.62, 0, 0, 'air-to-air exchanger'); hx(-0.2, 0.55, 0.62, 0, 0, 'evaporator (air to refrigerant)');
    const P3 = (pts, r, c, nm) => S.add(tubeAlong(pts, r, c, nm, 0.05)); noz(K, 'in', [-w / 2 - 0.12, 0.84, 0], [-1, 0, 0], 0.028, 0.14, 'steel'); noz(K, 'out', [-w / 2 - 0.12, 0.74, -0.16], [-1, 0, 0], 0.028, 0.14, 'steel'); P3([v3(-w / 2 - 0.1, 0.84, 0), v3(-0.5, 0.84, 0)], 0.026, 'steel', 'wet air in'); P3([v3(-w / 2 - 0.1, 0.74, -0.16), v3(-0.5, 0.74, -0.16)], 0.026, 'steel', 'dry air out'); P3([v3(0.11, 0.84, 0), v3(0.2, 0.84, 0), v3(0.2, 0.58, 0), v3(0.11, 0.58, 0)], 0.024, 'steel', 'pre-cooled air'); S.add(put(revCut(vesP(0.07, 0.005, 0.2, 0.36, 0.03), 'ss', 'water separator', 'half'), -0.42, 0, 0.05)); P3([v3(-0.5, 0.52, 0.05), v3(-0.56, 0.52, 0.05), v3(-0.56, 0.32, 0.05), v3(-0.48, 0.32, 0.05)], 0.022, 'steel', 'cold air to the separator'); P3([v3(-0.42, 0.38, 0.05), v3(-0.42, 0.44, 0.12), v3(0.26, 0.44, 0.12), v3(0.26, 0.74, 0.1), v3(0.11, 0.74, 0.02)], 0.022, 'steel', 'cold dry air back'); K.add(cyl(0.02, 0.05, 'y', 'bronze', 'automatic drain', 14), -0.42, 0.13, 0.05); K.port('drain', -0.42, 0.06, 0.05, 0, -1, 0); K.dots([v3(-0.42, 0.22, 0.06), v3(-0.42, 0.04, 0.06)], PC.water, PC.water, 1, 0.008, 0.035, 'water out', 2);
    const cx = 0.14; K.add(cyl(0.1, 0.24, 'y', 'compBlack', 'refrigerant compressor', 28), cx, 0.2, -0.05); K.add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 10, 0, TAU, 0, Math.PI / 2).scale(1, 0.4, 1), mat('compBlack')), cx, 0.32, -0.05); { const c = finCoil(0.5, 0.4, 3, 'copper', { px: 0.025, py: 0.03, rh: 0.008 }); K.add(c.g, w / 2 - 0.06, 0.3, -0.02); const rot = new THREE.Group(); rot.name = 'condenser fan (turns)'; K.add(rot, w / 2 - 0.18, 0.3, -0.02); rot.add(cyl(0.035, 0.04, 'x', 'dark', 'fan hub', 18)); for (let i = 0; i < 5; i++) { const b = new THREE.Group(), bl = put(box(0.008, 0.12, 0.07, 'fanp', 'fan blade'), 0, 0.085, 0); bl.rotation.y = 0.5; b.add(bl); b.rotation.x = (i / 5) * TAU; rot.add(b); } K.turn(rot, v3(1, 0, 0), 6); for (const y of [-0.12, 0, 0.12]) K.dots([v3(w / 2 - 0.35, 0.3 + y, 0.06), v3(w / 2 + 0.3, 0.3 + y, 0.06)], PC.air, PC.hotair, 3, 0.014, 0.07, 'room air cools the condenser', 2); } const rf = [[v3(cx, 0.36, -0.05), v3(cx, 0.46, -0.05), v3(0.4, 0.46, -0.05), v3(w / 2 - 0.06, 0.49, -0.05)], [v3(w / 2 - 0.06, 0.1, 0.1), v3(0.34, 0.1, 0.16), v3(0.3, 0.49, 0.06), v3(0.1, 0.49, 0.04)], [v3(-0.5, 0.6, -0.14), v3(-0.6, 0.6, -0.14), v3(-0.6, 0.08, -0.14), v3(cx, 0.08, -0.14)]]; rf.forEach((pp, i) => { P3(pp, 0.009, 'copper', ['hot gas line', 'liquid line', 'suction line'][i]); K.dots(pp.map((v) => v.clone().add(v3(0, 0, 0.012))), ['#ff5a2a', '#ffb02e', '#4aa8ff'][i], ['#ff5a2a', '#ffb02e', '#4aa8ff'][i], 1, 0.0075, 0.04, 'refrigerant', 2); }); K.add(cyl(0.018, 0.05, 'y', 'brassM', 'expansion valve', 14), 0.3, 0.4, 0.07);
    K.dots([v3(-w / 2 - 0.12, 0.84, 0.03), v3(-0.5, 0.84, 0.06), v3(0.2, 0.84, 0.06), v3(0.2, 0.58, 0.06), v3(-0.56, 0.56, 0.08), v3(-0.56, 0.32, 0.08), v3(-0.42, 0.3, 0.07), v3(-0.42, 0.44, 0.15), v3(0.26, 0.44, 0.15), v3(0.26, 0.74, 0.13), v3(-0.5, 0.74, 0.08), v3(-w / 2 - 0.12, 0.74, -0.13)], '#ff8a4a', '#9fe0ff', 8, 0.011, 0.055, 'compressed air', 2); K.add(box(0.2, 0.09, 0.01, 'lcd', 'dew point display'), 0.4, 0.9, d / 2 - 0.02); K.add(box(0.26, 0.13, 0.015, 'dark', 'display frame'), 0.4, 0.9, d / 2 - 0.035); K.L(-0.2, 0.88, 0.1, 'outgoing cold air pre-cools the warm air'); K.L(-0.2, 0.58, 0.12, 'evaporator: air down to 3 °C, water condenses'); K.L(-0.42, 0.27, 0.12, 'separator + automatic drain'); K.L(cx, 0.25, 0.1, 'refrigerant compressor'); K.L(w / 2 - 0.1, 0.55, 0.1, 'condenser and fan'); return K.out();
  };

  /* ---------- air-to-water heat pump (monobloc), front taken away. size [width] ---------- */
  B.heat_pump = (p, s, q) => {
    const k = Math.max(0.3, num(s[0], 1.2)) / 1.2, K = kit(k, 'air-to-water heat pump (scale)'), { S } = K, w = 1.2, h = 1.3, d = 0.45, xm = 0.2, cool = q.mode === 'cooling'; [[0, 0.06, 0, w, 0.04, d], [0, h + 0.05, 0, w + 0.02, 0.03, d + 0.02], [w / 2, h / 2 + 0.06, 0, 0.02, h, d], [(w / 2 + xm) / 2, h / 2 + 0.06, -d / 2, w / 2 - xm, h, 0.02], [xm, h / 2 + 0.06, 0, 0.012, h, d]].forEach(([x, y, z, a, b, c]) => K.add(box(a, b, c, 'cubicle', 'cabinet'), x, y, z)); [-w / 2 + 0.02].forEach((x) => K.add(box(0.03, h, 0.03, 'cubicle', 'cabinet post'), x, h / 2 + 0.06, d / 2 - 0.02)); [[-0.45, 0], [0.45, 0]].forEach(([x]) => K.add(box(0.1, 0.06, d, 'dark', 'foot'), x, 0.02, 0));
    const lx = w / 2 + xm, c = finCoil(lx - 0.06, h - 0.1, 2, 'copper', { px: 0.03, py: 0.035, rh: 0.009 }); c.g.rotation.y = Math.PI / 2; c.g.name = 'evaporator coil'; K.add(c.g, -w / 2 + lx / 2, h / 2 + 0.06, -d / 2 + 0.05); for (const y of [0.4, 1.0]) { const rot = new THREE.Group(), xf = -w / 2 + lx / 2; rot.name = 'fan (turns)'; K.add(rot, xf, y, 0.1); rot.add(cyl(0.05, 0.07, 'z', 'dark', 'fan hub', 22)); for (let i = 0; i < 3; i++) { const b = new THREE.Group(), bl = put(box(0.2, 0.15, 0.008, 'fanp', 'fan blade'), 0.14, 0, 0); bl.rotation.x = 0.5; b.add(bl); b.rotation.z = (i / 3) * TAU; rot.add(b); } K.turn(rot, v3(0, 0, 1), 5); const tt = new THREE.TorusGeometry(0.265, 0.012, 8, 48); S.add(put(mesh(tt, 'cubicle', 'fan ring'), xf, y, d / 2 - 0.02)); for (const r of [0.07, 0.13, 0.19, 0.25]) S.add(put(mesh(new THREE.TorusGeometry(r, 0.0025, 4, 40), 'dark', 'fan guard'), xf, y, d / 2)); K.add(box(0.04, 0.6, 0.03, 'galv', 'fan bracket'), xf, y, 0.02); [-0.15, 0, 0.15].forEach((x) => K.dots([v3(xf + x, y, -0.6), v3(xf + x, y, -0.15), v3(xf + x, y, 0.2), v3(xf + x, y, 0.75)], cool ? '#7fbfff' : '#ffb27a', cool ? '#ff8a2a' : '#5fb8ff', 4, 0.018, 0.09, 'outdoor air', 2)); }
    const xc = 0.36, zc = -0.04; K.add(cyl(0.085, 0.36, 'y', 'compBlack', 'scroll compressor (variable speed)', 30), xc, 0.3, zc); K.add(new THREE.Mesh(new THREE.SphereGeometry(0.085, 24, 10, 0, TAU, 0, Math.PI / 2).scale(1, 0.5, 1), mat('compBlack')), xc, 0.48, zc); { const gs = [], cp = []; for (let i = 0; i < 16; i++) (i % 2 ? gs : cp).push(GB(0.006, 0.36, 0.14, 0.45 + i * 0.0065, 0.88, -0.1)); S.add(MG(gs, 'ss', 'plate heat exchanger'), MG(cp, 'copper', 'brazed copper seams')); K.add(box(0.012, 0.38, 0.155, 'ss', 'end plate'), 0.558, 0.88, -0.1); K.add(box(0.012, 0.38, 0.155, 'ss', 'end plate'), 0.44, 0.88, -0.1); } K.add(cyl(0.025, 0.13, 'x', 'brassM', 'four-way valve', 18), xc - 0.02, 0.66, 0.05); K.add(cyl(0.018, 0.04, 'y', 'dark', 'valve coil', 14), xc - 0.02, 0.7, 0.05); K.add(cyl(0.016, 0.07, 'y', 'brassM', 'electronic expansion valve', 14), 0.28, 0.95, 0.05); const R4 = (pts, hex, nm) => { S.add(tubeAlong(pts, 0.009, 'copper', nm, 0.03)); K.dots(pts.map((v) => v.clone().add(v3(0, 0, 0.011))), hex, hex, 1, 0.0075, 0.035, 'refrigerant', 2); };
    R4([v3(xc, 0.52, zc), v3(xc, 0.6, 0.0), v3(xc, 0.65, 0.05)], '#ff3d1a', 'discharge line'); R4(cool ? [v3(xc - 0.07, 0.66, 0.05), v3(0.24, 0.66, 0.05), v3(0.24, 0.2, 0.0), v3(0.1, 0.2, -0.14)] : [v3(xc + 0.04, 0.66, 0.05), v3(0.5, 0.7, 0.04), v3(0.5, 1.02, 0.0), v3(0.48, 1.02, -0.06)], '#ff5a2a', 'hot gas'); R4(cool ? [v3(0.1, 1.2, -0.14), v3(0.28, 1.2, 0.0), v3(0.28, 1.0, 0.05)] : [v3(0.48, 0.74, -0.02), v3(0.4, 0.74, 0.08), v3(0.4, 1.12, 0.08), v3(0.28, 1.12, 0.05), v3(0.28, 1.0, 0.05)], '#ffb02e', 'liquid line'); R4(cool ? [v3(0.28, 0.92, 0.05), v3(0.28, 0.76, 0.08), v3(0.48, 0.74, 0.02)] : [v3(0.28, 0.91, 0.05), v3(0.28, 0.82, 0.06), v3(0.1, 0.82, -0.14)], '#3fa0ff', 'after the expansion valve'); R4(cool ? [v3(0.48, 1.02, -0.02), v3(0.5, 0.6, 0.06), v3(xc + 0.02, 0.63, 0.06), v3(xc + 0.11, 0.5, 0.06), v3(xc + 0.11, 0.16, 0.02), v3(xc + 0.07, 0.16, 0)] : [v3(0.1, 0.2, -0.14), v3(0.24, 0.2, 0.02), v3(0.24, 0.6, 0.06), v3(xc, 0.63, 0.07), v3(xc + 0.11, 0.5, 0.06), v3(xc + 0.11, 0.16, 0.02), v3(xc + 0.07, 0.16, 0)], '#6fc4ff', 'suction line'); noz(K, 'water_in', [w / 2 + 0.12, 0.74, -0.1], [1, 0, 0], 0.016, 0.14, 'copper'); noz(K, 'water_out', [w / 2 + 0.12, 1.02, -0.1], [1, 0, 0], 0.016, 0.14, 'copper'); K.dots([v3(w / 2 + 0.14, 0.74, -0.08), v3(0.5, 0.74, -0.02), v3(0.5, 1.02, -0.02), v3(w / 2 + 0.14, 1.02, -0.08)], cool ? '#7fb8ff' : '#ffb27a', cool ? '#1f6fe8' : '#ff3d1a', 4, 0.011, 0.045, cool ? 'chilled water' : 'heating water', 2);
    K.L(-w / 2 + lx / 2, 1.3, 0.2, cool ? 'coil gives heat to the outdoor air' : 'coil takes heat from the outdoor air'); K.L(xc, 0.3, 0.1, 'compressor lifts the temperature'); K.L(0.5, 1.12, 0.05, cool ? 'plate exchanger cools the water' : 'plate exchanger heats the water'); K.L(xc - 0.02, 0.62, 0.12, 'four-way valve: heating or cooling'); K.L(0.26, 0.98, 0.12, 'expansion valve'); return K.out();
  };

  /* ---------- solar thermal: flat_plate | evacuated (tube collector with heat pipes) | trough (parabolic, follows the sun) ---------- */
  B.solar_thermal = (p, s, q) => {
    const kind = ['flat_plate', 'evacuated', 'trough'].includes(q.kind) ? q.kind : 'flat_plate';
    if (kind === 'trough') { const k = Math.max(1, num(s[0], 5.8)) / 5.8, K = kit(k, 'parabolic trough (scale)'), { S } = K, A = 5.8, f = 1.71, L = 8, yp = 3.0, rot = new THREE.Group(); rot.name = 'trough (follows the sun)'; K.add(rot, 0, yp, 0); const n = 48, pos = [], bk = []; const prf = []; for (let i = 0; i <= n; i++) { const x = -A / 2 + (A * i) / n; prf.push([x, (x * x) / (4 * f) - f]); } const strip = (z0, z1) => { for (let i = 0; i < n; i++) { const [a, b] = prf[i], [c, d2] = prf[i + 1]; pos.push(a, b, z0, c, d2, z0, c, d2, z1, a, b, z0, c, d2, z1, a, b, z1); } }; for (let j = 0; j < 5; j++) strip(-L / 2 + j * (L / 5) + 0.02, -L / 2 + (j + 1) * (L / 5) - 0.02); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, matD('mirrorM')); m.name = 'parabolic mirrors'; rot.add(m); void bk; for (let j = 0; j <= 5; j++) { const z = -L / 2 + j * (L / 5), pts = prf.filter((_, i) => i % 4 === 0).map(([x, y]) => v3(x, y - 0.06, z)); rot.add(mesh(sweep(pts, 0.035, 6), 'galv', 'mirror rib')); [-1.6, 1.6].forEach((x) => rot.add(mesh(sweep([v3(0, -f - 0.45, z), v3(x, (x * x) / (4 * f) - f - 0.06, z)], 0.025, 6), 'galv', 'strut'))); } rot.add(put(cyl(0.22, L, 'z', 'galv', 'torque tube', 24), 0, -f - 0.35, 0)); [-L / 2 + 0.3, 0, L / 2 - 0.3].forEach((z) => rot.add(mesh(sweep([v3(0, -f, z), v3(0, -0.07, z)], 0.02, 6), 'steel', 'receiver support'))); rot.add(put(cyl(0.035, L + 0.6, 'z', 'absorb', 'absorber pipe', 20), 0, 0, 0)); const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.0625, 0.0625, L, 24, 1, true).rotateX(Math.PI / 2), mat('glass')); gl.name = 'glass tube (vacuum)'; rot.add(gl); const sn = []; const rg = new THREE.Group(); rg.name = 'sun rays'; rot.add(rg); for (const z of [-2.4, 0.8]) for (const x of [-2.5, -1.5, -0.6, 0.6, 1.5, 2.5]) { const yy = (x * x) / (4 * f) - f; sn.push(sweep([v3(x, 2.6, z), v3(x, yy, z), v3(0, 0, z)], 0.012, 5)); } rg.add(new THREE.Mesh(merge(sn), fluidMat('#ffc400', 0.75, 0.9, 'sun rays'))); const w = (u) => 0.85 * Math.cos(TAU * u); rot.rotation.z = w(0); K.anims.push(mover(rot, { axis: v3(0, 0, 1), rot: (u) => w(u) - w(0) })); [-L / 2 - 0.25, L / 2 + 0.25].forEach((z) => { [[-0.7], [0.7]].forEach(([x]) => S.add(mesh(sweep([v3(x, 0, z), v3(0, yp, z)], 0.07, 8), 'galv', 'pylon'))); K.add(box(2, 0.15, 0.7, 'concrete', 'foundation'), 0, 0.075, z); K.add(cyl(0.16, 0.18, 'z', 'dark', 'pivot bearing', 22), 0, yp, z); }); K.port('in', 0, yp, -L / 2 - 0.5, 0, 0, -1); K.port('out', 0, yp, L / 2 + 0.5, 0, 0, 1); K.dots([v3(0, yp, -L / 2 - 0.6), v3(0, yp, L / 2 + 0.6)], '#3f8fff', '#ff3d1a', 6, 0.05, 0.28, 'heat-transfer oil', 2); K.L(0, yp + 0.25, 1.5, 'receiver: all rays meet here'); K.L(-2, yp - 0.3, L / 2, 'parabolic mirror'); K.L(0.3, yp, L / 2 + 0.5, 'turns east to west with the sun'); K.L(0, yp, -L / 2 - 0.4, 'oil in, about 290 °C; out about 390 °C'); return K.out(); }
    const k = Math.max(0.3, num(s[0], 2)) / 2, K = kit(k, 'solar collector (scale)'), { S } = K, T = new THREE.Group(), tilt = num(q.tilt, 35) * deg; T.name = 'collector'; T.rotation.x = tilt; S.add(T); const H = 2, W = kind === 'evacuated' ? 1.7 : 1.15, yb = 0.25, at = (x, y, z) => v3(x, y, z).applyAxisAngle(v3(1, 0, 0), tilt).add(v3(0, yb, 0)); T.position.y = yb; const add = (o, x, y, z) => { if (x !== undefined) put(o, x, y, z); T.add(o); return o; };   // collector plane: x across, y up the slope, z towards the sun
    T.rotation.x = -(Math.PI / 2 - tilt); const AT = (x, y, z) => v3(x, y, z).applyAxisAngle(v3(1, 0, 0), T.rotation.x).add(v3(0, yb, 0)), run = (pts, a, b, n, r, sp, nm) => { const g = new THREE.Group(); g.name = nm + ' flow'; S.add(g); K.anims.push(flowDots(g, pts.map((v) => AT(...v)), a, b, n, r, sp, nm, 2)); };
    if (kind === 'flat_plate') { const n = clampN(Math.round(num(q.risers, 9)), 4, 14); [[0, 0.02, W, 0.04], [0, H - 0.02, W, 0.04]].forEach(([x, y, a, b]) => add(box(a, b, 0.09, 'dark', 'aluminium frame'), x, y, 0)); [-1, 1].forEach((g) => add(box(0.03, H, 0.09, 'dark', 'aluminium frame'), g * (W / 2 - 0.015), H / 2, 0)); add(box(W - 0.06, H - 0.08, 0.003, 'galv', 'back sheet'), 0, H / 2, -0.043); add(box(W - 0.06, H - 0.08, 0.04, 'sandM', 'mineral wool insulation'), 0, H / 2, -0.02); const hp = H * 0.62; add(box(W - 0.07, hp - 0.04, 0.0015, 'absorb', 'absorber plate (selective coating)'), 0, hp / 2 + 0.04, 0.0165); const xs = Array.from({ length: n }, (_, i) => -W / 2 + 0.08 + (i * (W - 0.16)) / (n - 1)); T.add(MG(xs.map((x) => GC(0.005, H - 0.16, 'y', x, H / 2, 0.011, 8)), 'copper', n + ' riser tubes')); [0.07, H - 0.07].forEach((y) => add(cyl(0.011, W + 0.16, 'x', 'copper', 'header pipe', 16), 0, y, 0.011)); const gl = box(W - 0.02, H * 0.46, 0.004, 'glass', 'solar glass'); add(gl, 0, H * 0.24, 0.044); K.port('in', ...AT(-W / 2 - 0.08, 0.07, 0.011).toArray(), -1, 0, 0); K.port('out', ...AT(W / 2 + 0.08, H - 0.07, 0.011).toArray(), 1, 0, 0); xs.forEach((x, i) => { if (i % 2 === 0) run([[-W / 2 - 0.1, 0.07, 0.026], [x, 0.07, 0.026], [x, H - 0.07, 0.026], [W / 2 + 0.1, H - 0.07, 0.026]], '#2f8fff', '#ff3d1a', 6, 0.0085, 0.06, 'water heats up'); }); const L3 = (a, t2) => { const v = AT(...a); K.L(v.x, v.y, v.z, t2); }; L3([-0.2, 0.5, 0.07], 'glass keeps the heat in'); L3([0.25, 1.0, 0.05], 'dark absorber plate'); L3([-0.3, H * 0.78, 0.05], 'copper risers carry the water'); L3([0.3, H * 0.9, 0.03], 'insulation behind'); }
    else { const n = clampN(Math.round(num(q.tubes, 20)), 8, 30), pit = (W - 0.1) / n; add(box(W, 0.14, 0.14, 'dark', 'manifold housing'), 0, H + 0.02, 0.0); add(box(W - 0.04, 0.05, 0.012, 'galv', 'bottom tube holder'), 0, 0.06, -0.03); const ab = [], hp = [], tp = []; const gs = []; for (let i = 0; i < n; i++) { const x = -W / 2 + 0.05 + pit * (i + 0.5); gs.push(new THREE.CylinderGeometry(0.029, 0.029, H - 0.14, 14, 1, true).translate(x, H / 2, 0), new THREE.SphereGeometry(0.029, 12, 6, 0, TAU, Math.PI / 2, Math.PI / 2).translate(x, 0.07, 0)); ab.push(GC(0.0235, H - 0.18, 'y', x, H / 2 + 0.01, 0, 12)); } T.add(MG(gs, 'glass', n + ' evacuated glass tubes'), MG(ab, 'absorb', 'inner tubes with absorber coating')); const xo = -W / 2 + 0.05 + pit * (n - 1.5); void hp; void tp; add(cyl(0.004, H - 0.1, 'y', 'copper', 'heat pipe (one shown pulled forward)', 8), xo, H / 2 - 0.05, 0.09); add(cyl(0.009, 0.06, 'y', 'copper', 'heat pipe condenser bulb', 14), xo, H - 0.07, 0.09); add(box(0.04, H - 0.25, 0.002, 'alu', 'heat transfer fin'), xo, H / 2 - 0.08, 0.086); add(cyl(0.014, W + 0.2, 'x', 'copper', 'manifold pipe', 16), 0, H + 0.03, 0.085); K.port('in', ...AT(-W / 2 - 0.1, H + 0.03, 0.085).toArray(), -1, 0, 0); K.port('out', ...AT(W / 2 + 0.1, H + 0.03, 0.085).toArray(), 1, 0, 0); run([[-W / 2 - 0.12, H + 0.03, 0.1], [W / 2 + 0.12, H + 0.03, 0.1]], '#2f8fff', '#ff3d1a', 6, 0.013, 0.06, 'water heats up'); run([[xo + 0.008, 0.2, 0.094], [xo + 0.008, H - 0.06, 0.094]], '#ffe0c0', '#ff8a4a', 2, 0.006, 0.07, 'vapour rises'); run([[xo - 0.008, H - 0.06, 0.094], [xo - 0.008, 0.2, 0.094]], '#3fa0ff', '#3fa0ff', 1, 0.005, 0.09, 'liquid runs back'); const L3 = (a, t2) => { const v = AT(...a); K.L(v.x, v.y, v.z, t2); }; L3([-0.3, 0.7, 0.05], 'double glass with vacuum: almost no heat loss'); L3([xo, 1.1, 0.13], 'heat pipe: liquid boils, vapour carries the heat up'); L3([0, H + 0.12, 0.1], 'manifold'); }
    [-1, 1].forEach((g) => { const x = g * (W / 2 - 0.12), a = AT(x, H * 0.85, -0.07), b = AT(x, 0.0, -0.07); S.add(mesh(sweep([v3(x, 0.02, b.z), v3(b.x, b.y, b.z), v3(a.x, a.y, a.z), v3(x, 0.02, a.z)], 0.018, 6), 'galv', 'support frame')); S.add(mesh(sweep([v3(x, 0.02, b.z), v3(x, 0.02, a.z)], 0.018, 6), 'galv', 'support frame')); }); return K.out();
  };

  /* ---------- rolling bearings: ball | roller (cylindrical) | pillow_block. size [bore, outside diameter, width]; axis x, quarter cut ---------- */
  B.bearing = (p, s, q) => {
    const kind = ['ball', 'roller', 'pillow_block'].includes(q.kind) ? q.kind : 'ball', d = Math.max(0.005, num(s[0], 0.05)), k = d / 0.05, K = kit(k, kind.replace('_', ' ') + ' bearing (scale)'), { S } = K, Di = 0.05, Do = clampN(num(s[1], 0.09 * k) / k, 0.07, 0.14), w = clampN(num(s[2], 0.02 * k) / k, 0.01, 0.06), dm = (Di + Do) / 2, roll = kind === 'roller', rb = (Do - Di) * (roll ? 0.14 : 0.15), nMax = Math.floor((Math.PI / Math.asin(rb / (dm / 2))) * (roll ? 0.86 : 0.62)), Z = clampN(Math.round(num(q.balls || q.rollers, nMax)), 5, nMax), pb = kind === 'pillow_block', yc = pb ? 0.0572 : Do / 2, cut = cutOf(q.cutaway, 'quarter'), h = w / 2, gr = rb * 1.04, lip = rb * 0.62;
    const inr = new THREE.Group(), cg = new THREE.Group(); inr.name = 'inner ring (turns)'; cg.name = 'cage with ' + (roll ? 'rollers' : 'balls') + ' (turns slower)'; S.add(put(inr, 0, yc, 0), put(cg, 0, yc, 0)); const arc = (c0, sg) => { const o = [], m = 14, a0 = Math.acos(Math.min(1, (rb - 0 - (lip > 0 ? rb - lip * 0.75 : 0)) / gr)); for (let i = 0; i <= m; i++) { const a = -a0 + (2 * a0 * i) / m; o.push([c0 + sg * gr * Math.cos(a), gr * Math.sin(a)]); } return o; }; const ro = roll ? null : arc(dm / 2, 1), ri = roll ? null : arc(dm / 2, -1), b2 = 0.001; const wi = pb ? w * 1.35 : w;
    const inP = roll ? [[Di / 2, -h], [dm / 2 - rb, -h], [dm / 2 - rb, h], [Di / 2, h]] : [[Di / 2, -wi / 2], [ri[0][0] - 0.0, -wi / 2]].concat(ri, [[ri[ri.length - 1][0], wi / 2], [Di / 2, wi / 2]]), outP = roll ? [[dm / 2 + rb, -h * 0.72], [dm / 2 + rb * 0.45, -h * 0.72], [dm / 2 + rb * 0.45, -h], [Do / 2, -h], [Do / 2, h], [dm / 2 + rb * 0.45, h], [dm / 2 + rb * 0.45, h * 0.72], [dm / 2 + rb, h * 0.72]] : [[Do / 2, -h]].concat([[ro[0][0], -h]], ro, [[ro[ro.length - 1][0], h], [Do / 2, h]]); inr.add(revX(inP, 'raceM', 'inner ring', 'none', 0, 0)); S.add(put(revXT(outP, 'raceM', 'outer ring', cut), 0, yc, 0)); void b2;
    for (let i = 0; i < Z; i++) { const a = (i / Z) * TAU, b = roll ? cyl(rb * 0.985, w * 0.68, 'x', 'steel', 'roller ' + (i + 1), 22) : mesh(new THREE.SphereGeometry(rb, 24, 16), 'steel', 'ball ' + (i + 1)); cg.add(put(b, 0, (dm / 2) * Math.cos(a), (dm / 2) * Math.sin(a))); const a2 = a + Math.PI / Z, br = box(w * (roll ? 0.8 : 0.5), rb * 0.45, Math.max(0.001, (dm / 2) * (TAU / Z) - 2 * rb * 1.06), 'cageM', 'cage bar'); br.rotation.x = a2; br.position.set(0, (dm / 2) * Math.cos(a2), (dm / 2) * Math.sin(a2)); cg.add(br); } [-1, 1].forEach((g) => cg.add(revX(tube(dm / 2 - rb * 0.25, dm / 2 + rb * 0.25, g * (roll ? h * 0.8 : rb * 0.78) - 0.0005, g * (roll ? h * 0.8 : rb * 0.78) + 0.0005), 'cageM', 'cage ring', 'none')));
    // cage speed = half of (1 − ball Ø / pitch Ø) × shaft speed, rounded to whole ball steps so the loop has no jump
    const N = 2, tc = Math.round(((N * (1 - (2 * rb) / dm)) / 2) * Z) / Z; K.turn(inr, v3(1, 0, 0), N); K.turn(cg, v3(1, 0, 0), tc); if (q.shaft !== false) { const sh = new THREE.Group(); sh.name = 'shaft (turns)'; S.add(put(sh, 0, yc, 0)); sh.add(cyl(Di / 2 - 0.0002, pb ? 0.16 : 0.09, 'x', 'steel', 'shaft', 36)); sh.add(put(box(pb ? 0.162 : 0.092, 0.004, 0.006, 'yellow', 'mark'), 0, Di / 2 - 0.0012, 0)); K.turn(sh, v3(1, 0, 0), N); }
    if (pb) { const W2 = 0.206, hh = 0.02, Ro = Do / 2 + 0.013, M = 'procGreen'; { const sh = new THREE.Shape(), a0 = Math.asin((hh - yc) / Ro) ; sh.moveTo(-W2 / 2, 0); sh.lineTo(W2 / 2, 0); sh.lineTo(W2 / 2, hh * 0.8); sh.lineTo(Ro * 0.98, hh); for (let i = 0; i <= 30; i++) { const a = a0 + ((Math.PI - 2 * a0) * i) / 30; if (Math.sin(a) * Ro + yc < hh) continue; sh.lineTo(Ro * Math.cos(a), yc + Ro * Math.sin(a)); } sh.lineTo(-Ro * 0.98, hh); sh.lineTo(-W2 / 2, hh * 0.8); sh.closePath(); sh.holes.push(holeP(0, yc, Do / 2)); const g = new THREE.ExtrudeGeometry(sh, { depth: w * 0.8, bevelEnabled: false, curveSegments: 40 }); g.translate(0, 0, -w * 0.4); g.rotateY(Math.PI / 2); const m = mesh(g, M, 'cast housing'); S.add(cut === 'none' ? m : m); } K.add(box(0.05, hh * 0.8, W2, M, 'housing foot'), 0, hh * 0.4, 0); [-1, 1].forEach((g) => { K.add(cyl(0.007, 0.05, 'y', 'dark', 'foundation bolt', 12), 0, 0.02, g * 0.078); S.add(boltHeads([v3(0, hh * 0.8, g * 0.078)], v3(0, 1, 0), 0.014, 'dark')); }); K.add(cyl(0.004, 0.014, 'y', 'bronze', 'grease nipple', 10), 0, yc + Ro + 0.006, 0); [-1, 1].forEach((g) => S.add(put(revXT(tube(dm / 2 - rb * 1.05, Do / 2, g * h * 0.8 - 0.0006, g * h * 0.8 + 0.0006), 'sealM', 'rubber seal', 'quarter', 0, 0, 0, 'sealM'), g < 0 ? 0 : 0, yc, 0))); inr.add(put(cyl(0.0035, 0.008, 'y', 'dark', 'set screw', 10), wi / 2 - 0.004, Di / 2 + 0.005, 0)); K.L(0, yc + Ro + 0.02, 0, 'grease nipple'); K.L(0, hh, 0.09, 'cast housing, two bolts'); K.L(0.02, yc, 0.045, 'insert bearing with seals'); } else { K.L(h, yc + Do / 2 - 0.002, 0.0, 'outer ring stands still'); K.L(h, yc + dm / 2 * 0.7, dm / 2 * 0.7, Z + (roll ? ' rollers: line contact, carry more' : ' balls')); K.L(h, yc - Di / 2 - 0.004, 0.02, 'inner ring turns with the shaft'); K.L(h, yc - dm / 2 * 0.7, dm / 2 * 0.75, 'cage keeps the distance'); } return K.out();
  };

  /* ---------- helical gearbox, cover taken away: 1 or 2 stages, exact tooth numbers. size [centre distance of the last stage] ---------- */
  B.gearbox = (p, s, q) => {
    const k = Math.max(0.02, num(s[0], 0.16)) / 0.16, K = kit(k, 'helical gearbox (scale)'), { S } = K, two = +q.stages !== 1, Z = (Array.isArray(q.teeth) && q.teeth.length >= (two ? 4 : 2) ? q.teeth : two ? [17, 51, 18, 72] : [18, 72]).map((z) => clampN(Math.round(+z) || 20, 10, 160)), n = Z.length, a2 = 0.16, zL = [Z[n - 2], Z[n - 1]], m2 = (2 * a2) / (zL[0] + zL[1]), y = 0.2, b2 = 0.05, hx = 0.35; const gears = [], a1 = two ? 0.115 : 0, m1 = two ? (2 * a1) / (Z[0] + Z[1]) : 0, b1 = 0.034; const X = two ? [-a2 / 2 - a1, -a2 / 2, a2 / 2].map((x) => x + 0.055) : [-a2 / 2, a2 / 2];
    const sh = (x, r, z0, z1, nm) => { const g = new THREE.Group(); g.name = nm + ' (turns)'; K.add(g, x, y, 0); g.add(put(cyl(r, z1 - z0, 'z', 'steel', nm, 28), 0, 0, (z0 + z1) / 2)); return g; }, zt1 = two ? 0.045 : 0, zt2 = two ? -0.03 : 0, W = 0.16; const S1 = sh(X[0], 0.014, -W / 2 - 0.012, W / 2 + 0.09, 'input shaft'), S2 = two ? sh(X[1], 0.018, -W / 2 - 0.012, W / 2 + 0.012, 'intermediate shaft') : null, S3 = sh(X[n / 2], 0.026, -W / 2 - 0.1, W / 2 + 0.012, 'output shaft');
    const tw = (z, m, b, sg) => sg * (b * Math.tan(hx * 0.75)) / ((z * m) / 2), gm = (shf, z, m, b, zz, sg, kc, nm) => { const g = gearMesh(z, m, b, kc, nm + ': ' + z + ' teeth', { twist: tw(z, m, b, sg) }); g.position.z = zz; shf.add(g); shf.add(put(cyl(Math.min(0.034, z * m * 0.3), b + 0.012, 'z', 'dark', 'gear hub', 24), 0, 0, zz)); return g; };
    // a tooth of the pinion (pointing at the wheel) meets a gap of the wheel
    if (two) { gm(S1, Z[0], m1, b1, zt1, 1, 'gearS', 'input pinion'); const w = gm(S2, Z[1], m1, b1, zt1, -1, 'gearB', 'first wheel'); w.rotation.z = Math.PI + Math.PI / Z[1]; gm(S2, Z[2], m2, b2, zt2, -1, 'gearS', 'second pinion'); const w2 = gm(S3, Z[3], m2, b2, zt2, 1, 'gearB', 'output wheel'); w2.rotation.z = Math.PI + Math.PI / Z[3]; } else { gm(S1, Z[0], m2, b2, 0, 1, 'gearS', 'pinion'); const w = gm(S3, Z[1], m2, b2, 0, -1, 'gearB', 'output wheel'); w.rotation.z = Math.PI + Math.PI / Z[1]; }
    const i1 = two ? Z[1] / Z[0] : 1, i2 = zL[1] / zL[0], N = Math.max(1, Math.round(num(q.turns, 4))); K.turn(S1, v3(0, 0, 1), N); if (two) { K.turn(S2, v3(0, 0, 1), -N / i1); K.turn(S3, v3(0, 0, 1), N / i1 / i2); } else K.turn(S3, v3(0, 0, 1), -N / i2);
    // housing: lower half with bearing seats, and oil
    const xL = X[0] - (two ? (Z[0] * m1) / 2 : (Z[0] * m2) / 2) - 0.045, xR = X[n / 2] + (zL[1] * m2) / 2 + 0.03, xm = (xL + xR) / 2, wd = xR - xL, M = 'procBlue', yb = y - Math.max((zL[1] * m2) / 2, 0.05) - 0.035; K.add(box(wd, 0.014, W, M, 'housing floor'), xm, yb, 0); [xL, xR].forEach((x) => K.add(box(0.014, y - yb, W, M, 'housing end wall'), x, (y + yb) / 2, 0)); const wall = (z) => { const s2 = new THREE.Shape(); s2.moveTo(xL, yb); s2.lineTo(xR, yb); s2.lineTo(xR, y); [...X].reverse().forEach((x, i) => { const r = [0.044, 0.036, 0.032][two ? i : i * 2]; for (let j = 0; j <= 16; j++) { const a = -(j / 16) * Math.PI; s2.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); } }); s2.lineTo(xL, y); s2.closePath(); S.add(put(mesh(new THREE.ExtrudeGeometry(s2, { depth: 0.016, bevelEnabled: false }), M, 'housing side wall'), 0, 0, z - 0.008)); }; wall(-W / 2); wall(W / 2); X.forEach((x, i) => { const r = [0.032, two ? 0.036 : 0.044, 0.044][i], sr = [0.014, two ? 0.018 : 0.026, 0.026][i]; [-1, 1].forEach((g) => { const br = revCut(tube(sr + 0.001, r - 0.001, -0.008, 0.008), 'raceM', 'bearing', 'none', 36); br.rotation.x = Math.PI / 2; K.add(br, x, y, g * W / 2); }); }); [-1, 1].forEach((g) => { const z = g * (W / 2 + 0.016); K.add(box(wd + 0.04, 0.012, 0.02, M, 'split flange'), xm, y - 0.0065 - 0.04, z); K.add(box(wd + 0.06, 0.016, 0.035, M, 'foot'), xm, yb - 0.002, z); [xL, xR].forEach((x) => S.add(boltHeads([v3(x, yb + 0.006, z)], v3(0, 1, 0), 0.012, 'dark'))); }); const oil = new THREE.Mesh(new THREE.BoxGeometry(wd - 0.016, 0.055, W - 0.02), fluidMat(PC.oil, 0.55, 0.15, 'oil')); oil.name = 'oil bath'; K.add(oil, xm, yb + 0.036, 0); K.add(cyl(0.01, 0.008, 'x', 'glass', 'oil level glass', 16), xR + 0.008, yb + 0.06, 0.03);
    K.port('input', X[0], y, W / 2 + 0.09, 0, 0, 1); K.port('output', X[n / 2], y, -W / 2 - 0.1, 0, 0, -1); const f1 = (v) => (Math.abs(v - Math.round(v)) < 0.005 ? String(Math.round(v)) : v.toFixed(2)); K.L(X[0], y + 0.03, W / 2 + 0.07, 'input: fast, low torque'); K.L(X[n / 2], y + (zL[1] * m2) / 2 + 0.015, zt2, 'ratio ' + f1(i1 * i2) + ' : 1 (' + (two ? Z[1] + '/' + Z[0] + ' × ' : '') + zL[1] + '/' + zL[0] + ')'); K.L(X[n / 2], y - 0.03, -W / 2 - 0.08, 'output: slow, high torque'); K.L(xm, yb + 0.05, W / 2, 'oil bath: the wheel carries oil up'); if (two) K.L(X[1], y + 0.1, zt1, 'helical teeth: quiet'); return K.out();
  };

  /* ---------- worm gear or bevel gear pair. size [wheel diameter] ---------- */
  B.gear_pair = (p, s, q) => {
    const worm = q.kind !== 'bevel', k = Math.max(0.01, num(s[0], 0.16)) / 0.16, K = kit(k, (worm ? 'worm gear' : 'bevel gears') + ' (scale)'), { S } = K;
    if (worm) { const z2 = clampN(Math.round(num(q.teeth, 40)), 20, 80), z1 = clampN(Math.round(num(q.starts, 1)), 1, 4), m = 0.16 / z2, r2 = 0.08, r1 = Math.max(0.014, m * 4.5), y2 = 0.1 + 2 * r1 + 0, b = r1 * 1.25, pit = Math.PI * m, yw = 0.045 + r1, yg = yw + r1 + r2; const wh = new THREE.Group(); wh.name = 'worm wheel (turns slowly)'; K.add(wh, 0, yg, 0); const lead = Math.atan((z1 * pit) / (TAU * r1)); const g = gearMesh(z2, m, b, 'wormBr', 'bronze worm wheel, ' + z2 + ' teeth', { bore: 0.05, twist: (-b * Math.tan(lead)) / r2 }); wh.add(g); wh.add(put(cyl(0.052, b * 0.9, 'z', 'dark', 'cast-iron centre', 36), 0, 0, 0)); wh.add(put(cyl(0.018, b + 0.09, 'z', 'steel', 'output shaft', 24), 0, 0, 0)); { const hb = []; for (let i = 0; i < 6; i++) hb.push(v3(0.038 * Math.cos((i / 6) * TAU), 0.038 * Math.sin((i / 6) * TAU), b * 0.45)); wh.add(boltHeads(hb, v3(0, 0, 1), 0.007, 'steel')); }
      const wo = new THREE.Group(); wo.name = 'worm (turns fast)'; K.add(wo, 0, yw, 0); const Lw = 0.11; wo.add(cylX(r1 - 1.2 * m, Lw + 0.012, 0, 'gearS', 'worm core', 28), cylX(0.011, 0.26, 0, 'steel', 'worm shaft', 22)); const pos = [], nT = Math.round((Lw / (z1 * pit)) * 36); for (let st2 = 0; st2 < z1; st2++) for (let i = 0; i < nT; i++) { const c = [0, 1].map((e) => { const u = (i + e) / nT, x = -Lw / 2 + Lw * u, a = (x / (z1 * pit)) * TAU + (st2 / z1) * TAU, P = (dx, r) => [x + dx, r * Math.sin(a), r * Math.cos(a)]; return [P(-m * 1.25, r1 - 1.2 * m), P(-m * 0.42, r1 + m * 0.95), P(m * 0.42, r1 + m * 0.95), P(m * 1.25, r1 - 1.2 * m)]; }); for (let j = 0; j < 3; j++) pos.push(...c[0][j], ...c[1][j], ...c[1][j + 1], ...c[0][j], ...c[1][j + 1], ...c[0][j + 1]); } const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.computeVertexNormals(); const th = new THREE.Mesh(ge, matD('gearS')); th.name = z1 + '-start worm thread'; wo.add(th);
      // worm turned by a moves the thread by a/2π × lead along x; the wheel follows. At rest the thread crest above the worm must meet a wheel gap
      const x0 = ((Math.PI / 2) / TAU) * z1 * pit, off = x0 - Math.round(x0 / pit) * pit; g.rotation.z = -Math.PI / 2 + Math.PI / z2 + off / r2 + (off >= 0 ? 0 : 0); const N = 8; K.turn(wo, v3(1, 0, 0), N); K.turn(wh, v3(0, 0, 1), (N * z1) / z2); [-1, 1].forEach((sg) => { K.add(box(0.016, yw + 0.02, 0.05, 'procBlue', 'bearing pedestal'), sg * 0.1, (yw + 0.02) / 2, 0); K.add(cylX(0.02, 0.02, 0, 'raceM', 'bearing', 28), sg * 0.1, yw, 0); }); [-1].forEach((sg) => K.add(box(0.06, yg + 0.02, 0.014, 'procBlue', 'output bearing plate'), 0, (yg + 0.02) / 2, sg * (b / 2 + 0.026))); K.add(box(0.26, 0.012, 0.13, 'procBlue', 'base plate'), 0, 0.006, -0.01); K.port('input', 0.13, yw, 0, 1, 0, 0); K.port('output', 0, yg, b / 2 + 0.045, 0, 0, 1); K.L(0.05, yw - 0.005, 0.03, 'steel worm, ' + z1 + (z1 > 1 ? ' starts' : ' start')); K.L(0, yg + 0.06, 0.03, 'bronze wheel, ' + z2 + ' teeth'); K.L(-0.08, yg, 0.03, 'ratio ' + (z2 / z1).toFixed(z2 % z1 ? 1 : 0) + ' : 1 in one step'); K.L(-0.1, yw + 0.03, 0.03, z1 === 1 ? 'usually self-locking: the wheel cannot drive the worm' : 'more starts: better efficiency'); return K.out(); }
    const z1 = clampN(Math.round(num(q.pinion, 18)), 10, 60), z2 = clampN(Math.round(num(q.teeth, 36)), 10, 90), m = 0.16 / z2, d1 = Math.atan(z1 / z2), d2 = Math.PI / 2 - d1, R = (z2 * m) / 2 / Math.sin(d2), b = R * 0.3, ya = 0.11; // cone distance R; teeth shrink towards the apex at the crossing point of the shafts
    const bev = (z, dl, kc, nm) => { const g = new THREE.Group(), pos = [], sh = gearShape(z, m / Math.cos(0)).getPoints(), big = sh.map((v) => { const r = Math.hypot(v.x, v.y), a = Math.atan2(v.y, v.x), rp = (z * m) / 2, h = r - rp; return [a, h]; }), P = (a, h, t2) => { const rr = R * t2, hh = h * t2, rad = rr * Math.sin(dl) + hh * Math.cos(dl), ax = rr * Math.cos(dl) - hh * Math.sin(dl); return [rad * Math.cos(a), rad * Math.sin(a), ax]; }, t1 = 1 - b / R; for (let i = 0; i < big.length; i++) { const [a, h] = big[i], [c, e] = big[(i + 1) % big.length], A = P(a, h, 1), Bq = P(c, e, 1), C = P(c, e, t1), D = P(a, h, t1); pos.push(...A, ...Bq, ...C, ...A, ...C, ...D); const ax1 = R * Math.cos(dl) + 1.25 * m * Math.sin(dl), ax0 = t1 * (R * Math.cos(dl)) + 1.25 * m * Math.sin(dl); pos.push(...A, 0, 0, ax1, ...Bq, ...D, ...C, 0, 0, ax0); } const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.computeVertexNormals(); const me = new THREE.Mesh(ge, matD(kc)); me.name = nm + ', ' + z + ' teeth'; g.add(me); return g; };
    const A = new THREE.Group(), Bg = new THREE.Group(), ia = new THREE.Group(), ib = new THREE.Group(); A.name = 'bevel pinion (turns)'; Bg.name = 'bevel wheel (turns)'; const y0 = 0.045 + R * Math.cos(d2); // pinion axis along +x, wheel axis along −y
    ia.rotation.y = Math.PI / 2; ib.rotation.x = Math.PI / 2; K.add(ia, 0, y0 + 0.0, 0); K.add(ib, 0, y0, 0); ia.add(A); ib.add(Bg); const pg = bev(z1, d1, 'gearS', 'pinion'), wg = bev(z2, d2, 'gearB', 'wheel'); A.add(pg); Bg.add(wg); const xp = R * Math.cos(d1), yw = R * Math.cos(d2); A.add(put(cyl(0.012, 0.12, 'z', 'steel', 'pinion shaft', 22), 0, 0, xp + 0.05)); Bg.add(put(cyl(0.016, yw + 0.06, 'z', 'steel', 'wheel shaft', 22), 0, 0, (yw + 0.0) / 2 + 0.005)); A.add(put(cyl((z1 * m) / 2 * 0.6, 0.02, 'z', 'dark', 'hub', 26), 0, 0, xp + 0.008)); Bg.add(put(cyl((z2 * m) / 2 * 0.45, 0.016, 'z', 'dark', 'hub', 30), 0, 0, yw + 0.008));
    // contact line: from the apex towards (+x, −y). In the pinion frame this is local −y·…; a pinion tooth points there, the wheel shows a gap
    ia.updateMatrixWorld(true); const dirA = v3(0, -1, 0).applyQuaternion(ia.quaternion.clone().invert()), dirB = v3(1, 0, 0).applyQuaternion(ib.quaternion.clone().invert()); pg.rotation.z = Math.atan2(dirA.y, dirA.x); wg.rotation.z = Math.atan2(dirB.y, dirB.x) + Math.PI / z2; const N = 4; K.turn(A, v3(0, 0, 1), N); K.turn(Bg, v3(0, 0, 1), (-N * z1) / z2); K.add(box(0.016, y0 + 0.02, 0.06, 'procBlue', 'pinion bearing pedestal'), xp + 0.06, (y0 + 0.02) / 2, 0); K.add(cylX(0.022, 0.022, 0, 'raceM', 'bearing', 28), xp + 0.06, y0, 0); K.add(cyl(0.032, 0.03, 'y', 'procBlue', 'wheel bearing housing', 30), 0, 0.02, 0); K.add(box(0.32, 0.012, 0.2, 'procBlue', 'base plate'), 0.04, 0.006, 0); K.port('input', xp + 0.11, y0, 0, 1, 0, 0); K.port('output', 0, y0 + 0.03, 0, 0, 1, 0); K.L(xp, y0 + (z1 * m) / 2 + 0.01, 0, 'pinion, ' + z1 + ' teeth'); K.L(-(z2 * m) / 2.6, y0 - yw + 0.02, 0.06, 'wheel, ' + z2 + ' teeth'); K.L(0, y0 + 0.05, 0, 'turns the motion by 90°, ratio ' + (z2 / z1).toFixed(2).replace(/\.?0+$/, '') + ' : 1'); return K.out();
  };

  /* ---------- hydraulic or pneumatic cylinder, half section. size [bore, stroke]; along x ---------- */
  B.cylinder = (p, s, q) => {
    const pn = q.kind === 'pneumatic', k = Math.max(0.005, num(s[0], 0.08)) / 0.08, K = kit(k, (pn ? 'pneumatic' : 'hydraulic') + ' cylinder (scale)'), { S } = K, st = clampN(num(s[1], 0.35 * k) / k, 0.05, 2), R = 0.04, t = pn ? 0.004 : 0.01, rr = pn ? 0.0125 : 0.0225, y = 0.09, Lp = 0.04, M = pn ? 'alu' : 'procBlue', x0 = -st / 2 - 0.06, x1 = x0 + st + Lp, add = (pr, kk, nm, sk) => { const o = put(revX(pr, kk, nm, 'half', 0, 0, sk), 0, y, 0); S.add(o); return o; }; const Rc = pn ? 0.052 : 0.056; add(tube(R, R + t, x0, x1), M, 'cylinder barrel'); add([[0, x0 - 0.04], [Rc, x0 - 0.04], [Rc, x0], [R, x0], [R, x0 + 0.004], [0, x0 + 0.004]], M, 'end cap'); add([[rr + 0.0006, x1 - 0.004], [R, x1 - 0.004], [R, x1], [Rc, x1], [Rc, x1 + 0.05], [rr + 0.0006, x1 + 0.05]], M, 'rod-end cap (gland)'); [[x1 + 0.006, 'ptfe', 'rod guide ring'], [x1 + 0.02, 'sealM', 'rod seal'], [x1 + 0.042, 'rubberM', 'wiper ring']].forEach(([x, kk, nm]) => add([[rr, x], [rr + 0.005, x], [rr + 0.005, x + 0.006], [rr, x + 0.006]], kk, nm, kk));
    const pi = new THREE.Group(); pi.name = 'piston and rod (move)'; S.add(put(pi, x0 + 0.004, y, 0)); pi.add(revX([[0, 0], [R - 0.0006, 0], [R - 0.0006, Lp], [0, Lp]], 'steel', 'piston', 'half')); [[0.006, 'ptfe', 'guide ring'], [0.017, 'sealM', 'piston seal'], [0.029, 'ptfe', 'guide ring']].forEach(([x, kk, nm]) => pi.add(revX([[R - 0.005, x], [R, x], [R, x + 0.006], [R - 0.005, x + 0.006]], kk, nm, 'half', 0, 0, kk))); const Lr = st + 0.13; pi.add(cylX(rr, Lr, Lp + Lr / 2, 'raceM', 'chromed piston rod', 30)); { const ey = new THREE.Shape(); ey.absarc(0, 0, 0.03, 0, TAU, false); ey.holes.push(holeP(0, 0, 0.013)); pi.add(put(mesh(new THREE.ExtrudeGeometry(ey, { depth: 0.03, bevelEnabled: false, curveSegments: 28 }), M, 'rod eye'), Lp + Lr + 0.024, 0, -0.015)); }
    const f = (u) => (u < 0.5 ? ez(u / 0.5) : ez((1 - u) / 0.5)), S0 = st - 0.008; K.anims.push(mover(pi, { pos: (u) => [S0 * f(u), 0, 0] })); const ch = (side) => { const g = new THREE.Group(); g.name = side ? 'fluid on the rod side' : 'fluid on the piston side'; const xF = side ? x1 - 0.004 : x0 + 0.004; S.add(put(g, xF, y, 0)); const fl = fluidRev(side ? [[rr, -1], [R - 0.0004, -1], [R - 0.0004, 0], [rr, 0]] : [[0, 0], [R - 0.0004, 0], [R - 0.0004, 1], [0, 1]], pn ? (side ? '#9fd8ff' : '#4fa8ff') : side ? '#e8b04a' : '#d8741a', 0.62, side ? 'return fluid' : 'pressure fluid', 'half'); fl.rotation.z = -Math.PI / 2; g.add(fl); const len = (u) => (side ? Math.max(0.002, st - S0 * f(u) - 0.004) : Math.max(0.002, S0 * f(u))); g.scale.x = len(0); K.anims.push(mover(g, { scale: (u) => [len(u) / g.scale.x, 1, 1].map((v) => v) })); }; ch(0); ch(1);
    const pA = x0 + 0.018, pB = x1 - 0.018; noz(K, 'port_a', [pA, y + Rc + 0.035, 0], [0, 1, 0], 0.009, 0.04, 'steel'); noz(K, 'port_b', [pB, y + Rc + 0.035, 0], [0, 1, 0], 0.009, 0.04, 'steel'); K.port('rod', x0 + Lp + Lr + 0.05, y, 0, 1, 0, 0); const dA = K.dots([v3(pA, y + Rc + 0.07, 0.0), v3(pA, y + R * 0.6, 0.004)], pn ? '#4fa8ff' : '#d8741a', pn ? '#4fa8ff' : '#d8741a', 1, 0.0055, 0.018, 'in', 2), dB = K.dots([v3(pB, y + R * 0.75, 0.004), v3(pB, y + Rc + 0.07, 0.0)], pn ? '#9fd8ff' : '#e8b04a', pn ? '#9fd8ff' : '#e8b04a', 1, 0.0055, 0.018, 'out', 2), dA2 = K.dots([v3(pA, y + R * 0.6, 0.004), v3(pA, y + Rc + 0.07, 0)], '#e8b04a', '#e8b04a', 1, 0.0055, 0.018, 'out', 2), dB2 = K.dots([v3(pB, y + Rc + 0.07, 0), v3(pB, y + R * 0.75, 0.004)], '#d8741a', '#d8741a', 1, 0.0055, 0.018, 'in', 2), go = (u) => (u > 0.03 && u < 0.47 ? 1 : 1e-3), bk = (u) => (u > 0.53 && u < 0.97 ? 1 : 1e-3); K.anims.push(keyAnim([{ node: dA, s: go }, { node: dB, s: go }, { node: dA2, s: bk }, { node: dB2, s: bk }]));
    if (pn) [[-1, 0.04], [1, 0.04]].forEach(() => { [-1, 1].forEach((a) => K.add(cylX(0.004, x1 - x0 + 0.12, 0, 'steel', 'tie rod', 10), (x0 + x1) / 2 + 0.005, y + a * 0.042, -0.034)); }); { const ey = new THREE.Shape(); ey.absarc(0, 0, 0.03, 0, TAU, false); ey.holes.push(holeP(0, 0, 0.013)); S.add(put(mesh(new THREE.ExtrudeGeometry(ey, { depth: 0.03, bevelEnabled: false, curveSegments: 28 }), M, 'clevis eye'), x0 - 0.064, y, -0.015)); } [x0 - 0.02, x1 + 0.025].forEach((x) => K.add(box(0.03, y - Rc + 0.012, 0.09, 'struct', 'foot'), x, (y - Rc + 0.01) / 2, -0.0));
    K.L(x0 + 0.02 + st * 0.15, y - 0.02, 0.02, (pn ? 'air' : 'oil') + ' pressure on the full piston: pushes out'); K.L(x1 - 0.04, y + 0.02, 0.03, 'rod side: smaller area, less force, faster'); K.L(x1 + 0.03, y - 0.03, 0.03, 'guide ring, seal and wiper'); K.L(pA, y + Rc + 0.06, 0, 'port A'); K.L(pB, y + Rc + 0.06, 0, 'port B'); return K.out();
  };

  /* ---------- springs: compression | extension | torsion | disc. size [outside diameter, free length, wire diameter] ---------- */
  B.spring = (p, s, q) => {
    const kind = ['compression', 'extension', 'torsion', 'disc'].includes(q.kind) ? q.kind : 'compression', k = Math.max(0.003, num(s[0], 0.05)) / 0.05, K = kit(k, kind + ' spring (scale)'), { S } = K, D = 0.05, w = clampN(num(s[2], 0.006 * k) / k, 0.001, 0.015), rm = (D - w) / 2, n = clampN(Math.round(num(q.coils, kind === 'compression' ? 7 : kind === 'extension' ? 14 : 6)), 2, 40), sq = (u) => 0.5 - 0.5 * Math.cos(TAU * u), LB = (y, t) => K.L(rm, y, rm, t);
    if (kind === 'disc') { const nd = clampN(Math.round(num(q.discs, 8)), 2, 30), h = 0.004, t = 0.0025, G = []; for (let i = 0; i < nd; i++) { const g = new THREE.Group(), up = i % 2; g.name = 'disc spring ' + (i + 1); const pr = up ? [[0.013, h], [D / 2, 0], [D / 2, t], [0.013, h + t]] : [[0.013, 0], [D / 2, h], [D / 2, h + t], [0.013, t]]; g.add(revCut(pr, 'spring', 'disc spring', 'half', 44)); S.add(put(g, 0, 0.012 + i * (h + t), 0)); G.push(g); } const L0 = nd * (h + t); K.add(cyl(0.012, L0 + 0.03, 'y', 'steel', 'guide pin', 24), 0, (L0 + 0.03) / 2 + 0.012, 0); K.add(cyl(D / 2 + 0.004, 0.012, 'y', 'struct', 'base', 36), 0, 0.006, 0); const top = put(cyl(D / 2 + 0.002, 0.008, 'y', 'procBlue', 'load plate', 36), 0, 0.012 + L0 + 0.004, 0); S.add(top); K.anims.push(keyAnim(G.map((g, i) => ({ node: g, y: (u) => -0.5 * h * sq(u) * i, sy: (u) => 1 - (0.5 * h * sq(u)) / (h + t) })).concat([{ node: top, y: (u) => -0.5 * h * sq(u) * nd }]))); LB(0.012 + L0 / 2, nd + ' disc springs in series: high force, short travel'); return K.out(); }
    const wire = (o) => { const sg = 12, P = [], N = [], ix = []; o.forEach(([c, a], i) => { const T = o[Math.min(o.length - 1, i + 1)][0].clone().sub(o[Math.max(0, i - 1)][0]).normalize(), R = v3(Math.cos(a), 0, Math.sin(a)); R.addScaledVector(T, -R.dot(T)).normalize(); const Bn = T.clone().cross(R); for (let j = 0; j < sg; j++) { const b = (j / sg) * TAU, d = R.clone().multiplyScalar(Math.cos(b)).addScaledVector(Bn, Math.sin(b)); P.push(c.x + (d.x * w) / 2, c.y + (d.y * w) / 2, c.z + (d.z * w) / 2); N.push(d.x, d.y, d.z); } }); const m = o.length; for (let i = 0; i + 1 < m; i++) for (let j = 0; j < sg; j++) { const a = i * sg + j, b = i * sg + ((j + 1) % sg); ix.push(a, b, b + sg, a, b + sg, a + sg); } [0, m - 1].forEach((e) => { for (let j = 1; j + 1 < sg; j++) { const a = e * sg; e ? ix.push(a, a + j, a + j + 1) : ix.push(a, a + j + 1, a + j); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(ix); return g; };
    const helix = (n2, y0, y1, pts0) => { const o = pts0 || [], m = Math.round(n2 * 28); for (let i = 0; i <= m; i++) { const u = i / m, a = u * n2 * TAU; o.push([v3(rm * Math.cos(a), y0 + (y1 - y0) * u, rm * Math.sin(a)), a]); } return o; };
    // moving coils: the wire stays round because only the centre line is re-drawn (a few morph steps)
    const L = clampN(num(s[1], (kind === 'compression' ? 0.1 : n * w) * k) / k, n * w * 1.02, 1), yb = 0.012;
    if (kind === 'compression') { const tot = n + 2, yOf = (u, Lx) => { const c = u * tot, p2 = (Lx - 3 * w) / n; return yb + w / 2 + (c < 1 ? c * w : c > n + 1 ? w + n * p2 + (c - n - 1) * w : w + (c - 1) * p2); }, mk = (Lx) => { const o = [], m = Math.round(tot * 26); for (let i = 0; i <= m; i++) { const u = i / m, a = u * tot * TAU; o.push([v3(rm * Math.cos(a), yOf(u, Lx), rm * Math.sin(a)), a]); } return wire(o); }; const L2 = Math.max(L * 0.62, (tot + 1) * w * 1.1), g0 = mk(L), g1 = mk(L2); g0.morphAttributes = { position: [g1.attributes.position.clone(), ] }; if (g1.attributes.normal) g0.morphAttributes.normal = [g1.attributes.normal.clone()]; const m = mesh(g0, 'spring', n + ' working coils + 2 end coils'); m.updateMorphTargets(); S.add(m); K.add(cyl(D / 2 + 0.006, 0.012, 'y', 'struct', 'base', 36), 0, 0.006, 0); const top = put(cyl(D / 2 + 0.004, 0.01, 'y', 'procBlue', 'load plate', 36), 0, yb + L + 0.005, 0); S.add(top); K.anims.push({ clip: 'run', make: (T) => { const N2 = 48, ts = [], v = []; for (let i = 0; i <= N2; i++) { ts.push((i / N2) * T); v.push(sq(i / N2)); } return [new THREE.NumberKeyframeTrack(m.uuid + '.morphTargetInfluences', ts, v)]; } }, keyAnim([{ node: top, y: (u) => -(L - L2) * sq(u) }])); LB(yb + L * 0.5, n + ' working coils'); LB(yb + w, 'closed end coil, ground flat'); K.L(0, yb + L + 0.015, 0, 'load: force = stiffness × travel'); return K.out(); }
    if (kind === 'extension') { const Lb = n * w, hk = (y, sg) => { const o = [v3(rm, y, 0), v3(rm, y + sg * rm * 0.45, 0)]; for (let i = 0; i <= 26; i++) { const a = -0.25 + (i / 26) * (Math.PI + 1.35); o.push(v3(rm * Math.cos(a), y + sg * (rm * 1.15 + rm * Math.sin(a)), 0)); } return o; }, y0 = 0.07; const bd = new THREE.Group(); bd.name = 'spring body (stretches)'; S.add(put(bd, 0, y0, 0)); const mk = (x) => wire(helix(n, 0, Lb * x)), g0 = mk(1.002), g1 = mk(1.7); g0.morphAttributes = { position: [g1.attributes.position.clone()] }; if (g1.attributes.normal) g0.morphAttributes.normal = [g1.attributes.normal.clone()]; const m = mesh(g0, 'spring', n + ' coils, wound tight'); m.updateMorphTargets(); bd.add(m); const top = new THREE.Group(); top.name = 'upper hook (moves)'; S.add(put(top, 0, y0 + Lb, 0)); top.add(mesh(sweep(hk(0, 1), w / 2, 10), 'spring', 'hook')); S.add(put(mesh(sweep(hk(0, -1), w / 2, 10), 'spring', 'hook'), 0, y0, 0)); top.add(put(cyl(0.006, 0.05, 'z', 'procBlue', 'pulling pin', 16), 0, rm * 2.15 - w / 2 - 0.006, 0)); K.add(cyl(0.006, 0.05, 'z', 'struct', 'fixed pin', 16), 0, y0 - rm * 2.15 + w / 2 + 0.006, 0); K.anims.push({ clip: 'run', make: (T) => { const N2 = 48, ts = [], v = []; for (let i = 0; i <= N2; i++) { ts.push((i / N2) * T); v.push(sq(i / N2)); } return [new THREE.NumberKeyframeTrack(m.uuid + '.morphTargetInfluences', ts, v)]; } }, keyAnim([{ node: top, y: (u) => Lb * 0.698 * sq(u) }])); LB(y0 + Lb / 2, n + ' coils touch when there is no load'); return K.out(); }
    const Lb = n * w * 1.08, y0 = 0.03, mk = (da) => { const o = [[v3(rm, y0, -0.055), 0]], m = Math.round(n * 28); for (let i = 0; i <= m; i++) { const u = i / m, a = u * (n * TAU + da), r = rm * (1 - (da / TAU / n) * 0.9); o.push([v3(r * Math.cos(a), y0 + Lb * u, r * Math.sin(a)), a]); } const a = n * TAU + da, r = rm * (1 - (da / TAU / n) * 0.9), e = v3(r * Math.cos(a), y0 + Lb, r * Math.sin(a)), tg = v3(-Math.sin(a), 0, Math.cos(a)); o.push([e.clone().addScaledVector(tg, 0.055), a]); return [wire(o), a, r]; }, dA = 1.0, A0 = mk(0), g0 = A0[0], g1 = mk(dA * 0.5)[0], g2 = mk(dA)[0]; g0.morphAttributes = { position: [g1.attributes.position.clone(), g2.attributes.position.clone()] }; if (g1.attributes.normal) g0.morphAttributes.normal = [g1.attributes.normal.clone(), g2.attributes.normal.clone()]; const m = mesh(g0, 'spring', n + ' coils'); m.updateMorphTargets(); S.add(m); K.add(cyl(rm * 0.62, Lb + 0.05, 'y', 'steel', 'mandrel', 28), 0, y0 + Lb / 2, 0); K.add(box(0.09, 0.012, 0.12, 'struct', 'base'), 0, 0.006, -0.015); K.add(cyl(0.005, 0.04, 'y', 'struct', 'stop pin', 14), rm + w * 0.5 + 0.005, 0.025, -0.048); K.anims.push({ clip: 'run', make: (T) => { const N2 = 60, ts = [], v = []; for (let i = 0; i <= N2; i++) { const x = sq(i / N2) * 2; ts.push((i / N2) * T); v.push(x <= 1 ? x : 2 - x, x <= 1 ? 0 : x - 1); } return [new THREE.NumberKeyframeTrack(m.uuid + '.morphTargetInfluences', ts, v)]; } }); LB(y0 + Lb / 2, 'the legs turn, the coils get tighter'); return K.out();
  };

  /* ---------- roller-chain sprocket with hub and keyway (ISO 606 tooth form, simplified). size [chain pitch]; axis z ---------- */
  B.sprocket = (p, s, q) => {
    const P = Math.max(0.004, num(s[0], 0.0127)), k = P / 0.0127, K = kit(k, 'sprocket (scale)'), { S } = K, z = clampN(Math.round(num(q.teeth, 19)), 9, 120), rows = clampN(Math.round(num(q.rows, 1)), 1, 3), pt = 0.0127, dr = 0.00851, b = 0.0072, pr = 0.01392, rp = pt / 2 / Math.sin(Math.PI / z), ra = rp + pt * 0.3, rs = dr / 2 * 1.01, bore = clampN(num(q.bore, rp * 0.5 * k) / k, 0.004, rp * 1.1) / 2, rh = Math.max(bore * 1.6, Math.min(rp - pt, bore * 1.9)), rot = new THREE.Group(); rot.name = 'sprocket (turns)'; K.add(rot, 0, 0, 0); const sh = new THREE.Shape(); let first = true; const go = (x, y) => { first ? sh.moveTo(x, y) : sh.lineTo(x, y); first = false; };
    for (let i = 0; i < z; i++) { const c = (i / z) * TAU, cx2 = rp * Math.cos(c), cy2 = rp * Math.sin(c), half = (140 - 90 / z) * deg / 2; for (let j = 0; j <= 10; j++) { const a = c + Math.PI + half - (2 * half * j) / 10 * -1 * -1; go(cx2 + rs * Math.cos(a) * 1, cy2 + rs * Math.sin(a) * 1); } const t0 = c + Math.PI / z; void t0; const tipA = 0.2 * Math.PI / z; go(ra * Math.cos(c + Math.PI / z - tipA), ra * Math.sin(c + Math.PI / z - tipA)); go(ra * Math.cos(c + Math.PI / z + tipA), ra * Math.sin(c + Math.PI / z + tipA)); } sh.closePath(); if (rp - rh > pt * 2.2) { const rr = (rh + rp - pt * 0.7) / 2, hr = (rp - pt * 0.7 - rh) * 0.34; for (let i = 0; i < 5; i++) sh.holes.push(holeP(rr * Math.cos((i / 5) * TAU + 0.3), rr * Math.sin((i / 5) * TAU + 0.3), hr)); } sh.holes.push(holeP(0, 0, rh * 0.98)); for (let r = 0; r < rows; r++) rot.add(put(mesh(new THREE.ExtrudeGeometry(sh, { depth: b, bevelEnabled: false, curveSegments: 20 }), 'gearS', z + ' teeth'), 0, 0, r * pr - b / 2)); const Lh = (rows - 1) * pr + b + pt * 0.9, hb = new THREE.Shape(); hb.absarc(0, 0, rh, 0, TAU, false); const bo = new THREE.Path(), ky = 0.28; bo.absarc(0, 0, bore, ky, TAU - ky, false); bo.lineTo(bore * 1.22, -bore * Math.sin(ky)); bo.lineTo(bore * 1.22, bore * Math.sin(ky)); bo.closePath(); hb.holes.push(bo); rot.add(put(mesh(new THREE.ExtrudeGeometry(hb, { depth: Lh, bevelEnabled: false, curveSegments: 36 }), 'dark', 'hub with keyway'), 0, 0, -b / 2)); K.turn(rot, v3(0, 0, 1), 1); const rl = new THREE.Group(); rl.name = 'chain rollers in the teeth'; rot.add(rl); if (q.chain !== false) { const gs = [], pl = [], nR = Math.min(z, Math.max(3, Math.round(z * 0.4))); for (let i = 0; i < nR; i++) { const a = (i / z) * TAU, x = rp * Math.cos(a), y = rp * Math.sin(a); gs.push(GC(dr / 2, b * 1.06, 'z', x, y, 0, 16)); if (i + 1 < nR) { const a2 = ((i + 1) / z) * TAU, x2 = rp * Math.cos(a2), y2 = rp * Math.sin(a2), an = Math.atan2(y2 - y, x2 - x); [-1, 1].forEach((g) => { const c = new THREE.BoxGeometry(pt * 1.5, pt * 0.78, 0.0014); c.rotateZ(an); c.translate((x + x2) / 2, (y + y2) / 2, g * (b * 0.62 + (i % 2 ? 0.0016 : 0))); pl.push(c); }); } } rl.add(MG(gs, 'raceM', 'rollers'), MG(pl, 'procBlue', 'link plates')); }
    K.port('hub', 0, 0, Lh, 0, 0, 1); K.L(ra * 0.75, ra * 0.8, b, z + ' teeth, chain pitch ' + pFmt(P) + ' mm'); K.L(0, -rh, Lh, 'hub with keyway'); if (q.chain !== false) K.L(rp * 0.9, rp * 0.2, b, 'rollers sit in the tooth gaps'); return K.out();
  };
  // <<< Utilities and mechanical set

  // >>> Hydraulic directional valve
  /* ---------- 4/3 directional control valve, tandem centre, spring centred, two solenoids; half section. size [body length]
     params {circuit:true (with cylinder, power unit and live symbol) | false (valve alone)}. All motion comes from ONE spool curve:
     spool -> openings -> piston speed -> oil in the pipes, so nothing can run out of step. Plays in "Operation" (clip 'cycle').
     Spool (unit u, centre position): grooves T1 -4, A -2, P 0, B +2, T2 +4, each 1 u wide; necks A [-3.4,-0.6], B [0.6,3.4]; the
     centre land covers P and has a cross hole into the drilled spool, so P runs to T only in the centre position. ---------- */
  P2G.DCV = { grooves: { T1: -4, A: -2, P: 0, B: 2, T2: 4 }, gw: 0.5, necks: { A: [-3.4, -0.6], B: [0.6, 3.4] }, holes: [-4, 0, 4], hr: 0.25, shift: 0.9, T: 16,
    // spool position −1 (retract) … 0 (centre) … +1 (extend), t in seconds
    keys: [[0, 0], [1.8, 0], [2.2, 1], [4.4, 1], [4.8, 0], [6.6, 0], [7, 1], [9.2, 1], [9.6, 0], [11.4, 0], [11.8, -1], [14.976, -1], [15.376, 0], [16, 0]],
    spool(t) { const k = this.keys; for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const u = (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]); return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * u * u * (3 - 2 * u); } return 0; },
    // share of the pump flow that goes to the cylinder: opens as the drilled centre hole closes
    share(s) { const a = Math.abs(s); return Math.max(0, Math.min(1, (a - 0.12) / 0.7)); } };
  // cut faces are pale steel-blue here, not the usual red: red means pressure in this model
  Object.assign(MDEF, { cutPale: [0xa9bccd, 0.1, 0.6], panelG: [0xd3dae0, 0.05, 0.7] });
  B.directional_valve = (p, s, q) => {
    const C = P2G.DCV, k = Math.max(0.02, num(s[0], 0.27)) / 0.27, full = q.circuit !== false, K = kit(k, '4/3 directional valve (scale)'), { S } = K, u = 0.024, yv = full ? 0.47 : 0.125, T0 = C.T;
    const rs = 0.024, rn = 0.013, rh = 0.0065, rg = 0.036, Xb = 5.6 * u, yT = yv + 0.066, yB = yv - 0.1, zb = -0.062, yc2 = yv - 0.07, rc = 0.011, rp = 0.0095;
    const RED = '#e5322d', BLUE = '#2f86ff', AMB = '#f4a91f', HX = { P: RED, R: BLUE, H: AMB };
    // ---- one time table for everything ----
    const N = 1600, dt = T0 / N, Rb = 0.05, rr = 0.028, ratio = 1 - (rr * rr) / (Rb * Rb), stroke = 0.34, sp = [], ex = [0], by = [0], tr = [0];
    for (let i = 0; i <= N; i++) sp.push(C.spool(i * dt));
    let se = 0, sr = 0; for (let i = 0; i < N; i++) { const a = sp[i], f = C.share(a); if (a > 0) se += f; else sr += f; }
    // the same pump flow fills the smaller rod side faster: the retract time in the keys is shorter by the area ratio (checked in tools/tests/catalogue/dcv_check.js)
    const ve = stroke / se; let x = 0; const X = [0];
    for (let i = 0; i < N; i++) { const a = sp[i], f = C.share(a), x0 = x; x = clampN(x + (a > 0 ? f * ve : a < 0 ? -f * (stroke / sr) : 0), 0, stroke); X.push(x); ex.push(x); by.push(by[i] + (1 - f)); const dx = x - x0; tr.push(tr[i] + (1 - f) + (dx > 0 ? (dx * ratio) / ve : -dx / ve)); }
    X[N] = 0; P2G.DCV.last = { X, sp, ratio, stroke, se, sr };
    const tab = (A) => (t) => { const c = clampN(t / dt, 0, N), i = Math.min(N - 1, Math.floor(c)); return A[i] + (A[i + 1] - A[i]) * (c - i); }, xAt = tab(X), sAt = tab(sp);
    const ts0 = []; for (let i = 0; i <= 200; i++) ts0.push((i / 200) * T0);
    const track = (cls, node, prop, ts, v) => new THREE[cls](node.uuid + prop, ts, v), cyc = (make) => K.anims.push({ clip: 'cycle', T: T0, make: (T) => make(T / T0) });
    const slide = (node, fx) => { const b = node.position.clone(); K.solid.push(node); cyc((m) => [track('VectorKeyframeTrack', node, '.position', ts0.map((t) => t * m), [].concat(...ts0.map((t) => [b.x + fx(t), b.y, b.z])))]); };
    const stretch = (node, f) => { node.scale.x = f(0); cyc((m) => [track('VectorKeyframeTrack', node, '.scale', ts0.map((t) => t * m), [].concat(...ts0.map((t) => [Math.max(1e-3, f(t)), 1, 1])))]); };
    // show a node only while on(spool) is true (glTF cannot change colours, so each colour is its own copy)
    const show = (node, on) => { const kt = [0], v = [on(sp[0]) ? 1 : 1e-4]; for (let i = 1; i <= N; i++) { const w = on(sp[i]) ? 1 : 1e-4; if (w !== v[v.length - 1]) { kt.push(i * dt - 0.004, i * dt + 0.004); v.push(v[v.length - 1], w); } } kt.push(T0); v.push(v[v.length - 1]); node.scale.setScalar(v[0]); cyc((m) => [track('VectorKeyframeTrack', node, '.scale', kt.map((t) => t * m), [].concat(...v.map((w) => [w, w, w])))]); };
    const ON = { A: { P: (a) => a > 0.3, R: (a) => a < -0.3, H: (a) => Math.abs(a) <= 0.3 }, B: { P: (a) => a < -0.3, R: (a) => a > 0.3, H: (a) => Math.abs(a) <= 0.3 }, P: { P: (a) => Math.abs(a) > 0.3, R: (a) => Math.abs(a) <= 0.3 }, T: { R: null } };
    const NM = { P: 'oil under pressure', R: 'oil at low pressure (to tank)', H: 'oil held (no flow)' };
    const oil = (parent, line, build) => Object.keys(ON[line]).forEach((c) => { const g = new THREE.Group(); g.name = 'line ' + line + ': ' + NM[c]; parent.add(g); build(g, HX[c], NM[c]); if (ON[line][c]) show(g, ON[line][c]); });
    const OP = 0.8, core = (g, pts, r, hex, nm) => { const m = new THREE.Mesh(sweep(roundPath(pts, 0.022), r, 16), fluidMat(hex, OP, 0.18, nm)); m.name = nm; g.add(m); };
    const ring = (g, r0, r1, a, b, hex, nm, y) => { const o = fluidRev(tube(r0, r1, a, b), hex, OP, nm, 'half'); o.rotation.z = -Math.PI / 2; o.position.y = y === undefined ? yv : y; g.add(o); return o; };
    const vert = (g, r, x, y0, y1, hex, nm) => { const o = fluidRev([[0, y0], [r, y0], [r, y1], [0, y1]], hex, OP, nm, 'half'); o.position.x = x; g.add(o); };
    // ---- valve body: section face with the cavities left out, cavity walls behind it ----
    const G = C.grooves, gx = (n) => G[n] * u, h = C.gw * u, body = new THREE.Group(); body.name = 'valve body (cut open)'; S.add(body);
    { const sh = new THREE.Shape(); sh.moveTo(-Xb, yB); sh.lineTo(Xb, yB); sh.lineTo(Xb, yv - rs); const P0 = [];
      // lower edge of the bore, right to left, with P and T drillings and the T channel under it (drawn as separate holes)
      ['T2', 'B', 'P', 'A', 'T1'].forEach((n) => P0.push([gx(n) + h, yv - rs], [gx(n) + h, yv - rg], [gx(n) - h, yv - rg], [gx(n) - h, yv - rs])); P0.forEach(([a, b]) => sh.lineTo(a, b)); sh.lineTo(-Xb, yv - rs); sh.closePath();
            // holes: T1 drop + channel + T2 drop (one shape), then the P drilling through the web
      const ch = new THREE.Path(), y1 = yv - rg - 0.0002, c0 = yc2 + rc, c1 = yc2 - rc, xl = gx('T1'), xr = gx('T2'); [[xl - rp, y1], [xl + rp, y1], [xl + rp, c0], [xr - rp, c0], [xr - rp, y1], [xr + rp, y1], [xr + rp, yB + 0.0002], [xr - rp, yB + 0.0002], [xr - rp, c1], [xl - rp, c1]].forEach(([a, b], i) => (i ? ch.lineTo(a, b) : ch.moveTo(a, b))); ch.closePath(); sh.holes.push(ch); [[yB + 0.0002, c1 - 0.0002], [c0 + 0.0002, y1]].forEach(([a, b]) => { const c = new THREE.Path(), w = rp + 0.0035; c.moveTo(-w, a); c.lineTo(-w, b); c.lineTo(w, b); c.lineTo(w, a); c.closePath(); sh.holes.push(c); });
      const f1 = new THREE.Mesh(new THREE.ShapeGeometry(sh), matD('cutPale')); f1.name = 'valve body (cut face)'; body.add(f1);
      const s2 = new THREE.Shape(); s2.moveTo(-Xb, yT); s2.lineTo(-Xb, yv + rs); ['T1', 'A', 'P', 'B', 'T2'].forEach((n) => { [[gx(n) - h, yv + rs], [gx(n) - h, yv + rg]].forEach(([a, b]) => s2.lineTo(a, b)); if (n === 'A' || n === 'B') [[gx(n) - rp, yv + rg], [gx(n) - rp, yT - 0.0002], [gx(n) + rp, yT - 0.0002], [gx(n) + rp, yv + rg]].forEach(([a, b]) => s2.lineTo(a, b)); [[gx(n) + h, yv + rg], [gx(n) + h, yv + rs]].forEach(([a, b]) => s2.lineTo(a, b)); }); s2.lineTo(Xb, yv + rs); s2.lineTo(Xb, yT); s2.closePath(); const f2 = new THREE.Mesh(new THREE.ShapeGeometry(s2), matD('cutPale')); f2.name = 'valve body (cut face)'; body.add(f2);
      const open = (pts, k2, nm, ax, x, y) => { const g = new THREE.LatheGeometry(pts.map(([r, y2]) => new THREE.Vector2(r, y2)), 24, Math.PI / 2, Math.PI), m = new THREE.Mesh(g, matD(k2)); m.name = nm; if (ax === 'x') m.rotation.z = -Math.PI / 2; m.position.set(x || 0, y || 0, 0); body.add(m); };
      const pr = [[rs, -Xb]]; ['T1', 'A', 'P', 'B', 'T2'].forEach((n) => pr.push([rs, gx(n) - h], [rg, gx(n) - h], [rg, gx(n) + h], [rs, gx(n) + h])); pr.push([rs, Xb]); for (let i = 0; i + 1 < pr.length; i++) open([pr[i], pr[i + 1]], 'steel', 'spool bore and ring grooves', 'x', 0, yv);
      [['A', yv + rg, yT], ['B', yv + rg, yT], ['T1', yc2, yv - rg], ['T2', yB, yv - rg]].forEach(([n, a, b]) => open([[rp, a], [rp, b]], 'steel', 'drilled port ' + n, 'y', gx(n), 0)); open([[rc, gx('T1') - rp], [rc, gx('T2') + rp]], 'steel', 'tank channel inside the body', 'x', 0, yc2);
      const M = 'procBlue', bx = (w, hh, d, x, y, z, nm) => { const m = box(w, hh, d, M, nm); m.position.set(x, y, z); body.add(m); }, t = 0.004; bx(2 * Xb, yT - yB, t, 0, (yT + yB) / 2, zb + t / 2, 'valve body'); [-1, 1].forEach((sg) => { [[yv + rs, yT], [yB, yv - rs]].forEach(([a, b]) => bx(t, b - a, -zb, sg * (Xb - t / 2), (a + b) / 2, zb / 2 - 0.0002, 'valve body')); }); bx(2 * Xb, t, -zb - 0.0004, 0, yT - t / 2, zb / 2 - 0.0002, 'valve body'); bx(2 * Xb, t, -zb - 0.0004, 0, yB + t / 2, zb / 2 - 0.0002, 'valve body'); }
    // P drilling: a sleeve through the tank channel (the channel passes behind it)
    S.add(revCut(tube(rp, rp + 0.0035, yB, yv - rg), 'steel', 'pressure port P', 'half', 40, 'cutPale')); 
    // ---- spool: drilled, two necks; pushed by the solenoid pins ----
    const sg0 = new THREE.Group(); sg0.name = 'spool (slides)'; S.add(put(sg0, 0, yv, 0)); const sh = C.shift * u; slide(sg0, (t) => sAt(t) * sh);
    { const e = 5.5 * u, r = rs - 0.0004, seg = (a, b, ro, ri) => { const o = revX(tube(ri, ro, a, b), 'raceM', ro > rn ? 'spool land' : 'spool neck', 'half', 0, 0, 'steel'); sg0.add(o); }, hr = C.hr * u, nk = C.necks, hl = 4.6 * u;
      seg(-e, -hl, r, 0); seg(hl, e, r, 0); // solid ends
      // lands with a cross hole are drawn as two pieces with the hole between them in the cut plane
      [[-hl, nk.A[0] * u, -4 * u], [nk.A[1] * u, nk.B[0] * u, 0], [nk.B[1] * u, hl, 4 * u]].forEach(([a, b, c]) => { seg(a, c - hr, r, rh); seg(c + hr, b, r, rh); const back = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(r, c - hr), new THREE.Vector2(r, c + hr)], 20, Math.PI * 0.72, Math.PI * 0.56), matD('raceM')); back.rotation.z = -Math.PI / 2; back.name = 'spool land'; sg0.add(back); });
      seg(nk.A[0] * u, nk.A[1] * u, rn, rh); seg(nk.B[0] * u, nk.B[1] * u, rn, rh);
      const g = new THREE.Group(); g.name = 'oil in the drilled spool'; sg0.add(g); ring(g, 0, rh - 0.0003, -hl, hl, BLUE, 'oil in the drilled spool', 0); C.holes.forEach((c) => { const o = fluidRev([[0, -r], [hr * 0.98, -r], [hr * 0.98, -rh], [0, -rh]], BLUE, OP, 'oil in the cross hole', 'half'); o.position.x = c * u; g.add(o); const o2 = fluidRev([[0, rh], [hr * 0.98, rh], [hr * 0.98, r], [0, r]], BLUE, OP, 'oil in the cross hole', 'half'); o2.position.x = c * u; g.add(o2); });
      ['A', 'B'].forEach((n) => oil(sg0, n, (g2, hex, nm) => ring(g2, rn + 0.0002, rs - 0.0006, nk[n][0] * u, nk[n][1] * u, hex, nm, 0)));
      [-1, 1].forEach((d) => sg0.add(cylX(0.005, 0.085, d * (e + 0.0425), 'ss', 'push pin', 14), cylX(0.0195, 0.075, d * (e + 0.085 + 0.0375), 'gearS', 'armature (moves)', 28))); }
    // ---- grooves, ports ----
    [['A', 1], ['B', 1]].forEach(([n]) => oil(S, n, (g, hex, nm) => { ring(g, rs, rg - 0.0003, gx(n) - h + 0.0003, gx(n) + h - 0.0003, hex, nm); vert(g, rp - 0.0003, gx(n), yv + rg, yT, hex, nm); }));
    oil(S, 'P', (g, hex, nm) => { ring(g, rs, rg - 0.0003, gx('P') - h + 0.0003, gx('P') + h - 0.0003, hex, nm); vert(g, rp - 0.0003, 0, yB, yv - rg, hex, nm); });
    oil(S, 'T', (g, hex, nm) => { ['T1', 'T2'].forEach((n) => ring(g, rs, rg - 0.0003, gx(n) - h + 0.0003, gx(n) + h - 0.0003, hex, nm)); vert(g, rp - 0.0003, gx('T1'), yc2 + rc, yv - rg, hex, nm); vert(g, rp - 0.0003, gx('T2'), yc2 + rc, yv - rg, hex, nm); vert(g, rp - 0.0003, gx('T2'), yB, yc2 - rc, hex, nm); [[gx('T1') - rp, -rp - 0.0037], [rp + 0.0037, gx('T2') + rp]].forEach(([a, b]) => ring(g, 0, rc - 0.0003, a, b, hex, nm, yc2)); });
    // ---- spring chambers and solenoids ----
    [-1, 1].forEach((d) => { const side = d < 0 ? 'left' : 'right', H = new THREE.Group(); H.name = side + ' solenoid'; S.add(put(H, 0, yv, 0)); const add = (pr, kk, nm, sk) => H.add(revX(pr.map(([r, a]) => [r, d * a]), kk, nm, 'half', 0, 0, sk));
      add([[0.033, Xb], [0.045, Xb], [0.045, Xb + 0.052], [0.007, Xb + 0.052], [0.007, Xb + 0.046], [0.033, Xb + 0.046]], 'dark', 'spring chamber', 'cutPale');
      const Lsp = 0.038, spr = new THREE.Group(); spr.name = side + ' centring spring'; S.add(put(spr, d * (Xb + 0.046), yv, 0)); const cp = [], n = 5.5; for (let i = 0; i <= n * 22; i++) { const a = (i / 22) * TAU; cp.push(v3((-d * Lsp * i) / (n * 22), 0.0235 * Math.cos(a), 0.0235 * Math.sin(a))); } spr.add(mesh(sweep(cp, 0.0028, 8), 'spring', side + ' centring spring'));
      const wa = new THREE.Group(); wa.name = side + ' spring washer'; S.add(put(wa, d * (Xb + 0.0055), yv, 0)); wa.add(revX(tube(0.0065, 0.0315, -0.0025, 0.0025), 'steel', 'spring washer', 'half', 0, 0, 'steel')); const push = (t) => Math.max(0, d * sAt(t) * sh); stretch(spr, (t) => (Lsp - push(t)) / Lsp); slide(wa, (t) => d * push(t));
      const a0 = Xb + 0.054, a1 = a0 + 0.132, cu = tube(0.0245, 0.0445, a0 + 0.008, a1 - 0.012); add(tube(0.0205, 0.0235, a0 - 0.002, a1), 'ss', 'armature tube', 'steel'); add([[0.0445, a0], [0.05, a0], [0.05, a1], [0.0205, a1], [0.0205, a1 - 0.006], [0.0445, a1 - 0.006]], 'dark', 'solenoid housing', 'dark'); add(cu, 'copper', 'coil', 'copper');
      const nT = 11, wd = []; for (let i = 0; i < nT; i++) for (let j = 0; j < 3; j++) [-1, 1].forEach((sy) => { const c = new THREE.CircleGeometry(0.0026, 10); c.translate(d * (a0 + 0.0135 + (i * (a1 - a0 - 0.031)) / (nT - 1)), sy * (0.0285 + j * 0.006), 0.0006); wd.push(c); }); H.add(MG(wd, 'dark', 'coil wires in section'));
      const gl = new THREE.Group(); gl.name = side + ' coil energised'; H.add(gl); const o = fluidRev(cu.map(([r, a]) => [r === 0.0245 ? r : r + 0.0008, d * a]), '#ffd21f', 0.55, 'coil energised', 'half'); o.rotation.z = -Math.PI / 2; o.position.z = 0.0012; gl.add(o); show(gl, (a) => -d * a > 0.05);
      H.add(put(cylX(0.012, 0.012, 0, 'red', 'hand override button', 20), d * (a1 + 0.004), 0, 0), put(box(0.05, 0.03, 0.036, 'dark', 'electric plug'), d * (a0 + 0.055), 0.063, -0.024)); const lp = new THREE.Group(); lp.name = side + ' lamp'; H.add(put(lp, d * (a0 + 0.055), 0.08, -0.024)); { const m = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 16, 10), fluidMat('#ffd21f', 1, 1, 'lamp on')); m.name = 'lamp on'; lp.add(m); } show(lp, (a) => -d * a > 0.05); H.add(put(cyl(0.006, 0.004, 'y', 'white', 'lamp', 14), d * (a0 + 0.055), 0.079, -0.024)); K.L(d * (a0 + 0.06), yv + 0.09, 0, d < 0 ? 'left solenoid ON: extend' : 'right solenoid ON: retract'); });
    // ---- letters and symbols drawn with thin bars, so they are in the file even without labels ----
    const bars = (g, pl, r, kk, nm) => pl.forEach((l) => g.add(mesh(sweep(l.map(([a, b]) => v3(a, b, 0)), r, 8), kk, nm))), GL = { A: [[[-0.4, -0.5], [0, 0.5], [0.4, -0.5]], [[-0.25, -0.12], [0.25, -0.12]]], P: [[[-0.3, -0.5], [-0.3, 0.5], [0.1, 0.5], [0.3, 0.38], [0.3, 0.12], [0.1, 0], [-0.3, 0]]], T: [[[-0.4, 0.5], [0.4, 0.5]], [[0, 0.5], [0, -0.5]]], B: [[[-0.3, -0.5], [-0.3, 0.5], [0.08, 0.5], [0.24, 0.38], [0.24, 0.14], [0.08, 0.03], [-0.3, 0.03]], [[0.08, 0.03], [0.3, -0.1], [0.3, -0.38], [0.1, -0.5], [-0.3, -0.5]]] };
    const letter = (c, x, y, z, sz, kk) => { const g = new THREE.Group(); g.name = 'letter ' + c; S.add(put(g, x, y, z)); bars(g, GL[c].map((l) => l.map(([a, b]) => [a * sz, b * sz])), sz * 0.085, kk || 'dark', 'letter ' + c); };
    letter('A', gx('A') - 0.034, yT + 0.022, 0.002, 0.026); letter('B', gx('B') + 0.034, yT + 0.022, 0.002, 0.026); letter('P', -0.032, yB - 0.022, 0.002, 0.026); letter('T', gx('T2') + 0.032, yB - 0.022, 0.002, 0.026);
    // ---- moving oil dots: position along a path = oil volume passed so far, so they stop, turn round and change speed with the piston ----
    const dg = new THREE.SphereGeometry(0.0042, 10, 8), dm = fluidMat('#fff6d8', 1, 0.75, 'oil flow'), VV = 1.25 / stroke; // metres of pipe per metre of piston
    const dots = (nm, pts, A, on, z) => { const P = polyPath(roundPath(pts.map(([a, b, c]) => v3(a, b, c === undefined ? (z === undefined ? 0.0045 : z) : c)), 0.014)), n = Math.max(2, Math.round(P.L / 0.034)), s1 = P.L / n, tot = A[N] - A[0], w = Math.abs(tot) < 1e-6 ? 1 : (Math.max(1, Math.round((tot * ve * VV) / s1)) * s1) / (tot * ve * VV), D = (t) => tab(A)(t) * ve * VV * w, g = new THREE.Group(); g.name = nm; S.add(g); const fd = Math.min(0.012, P.L / 5);
      for (let j = 0; j < n; j++) { const o = new THREE.Mesh(dg, dm); o.name = nm + ' ' + (j + 1); g.add(o); const kt = [], pv = [], sv = [], at = (t, d) => { const e = clampN(d, 0, P.L), r = P.at(e).p, f = Math.max(1e-3, Math.min(1, e / fd, (P.L - e) / fd)); kt.push(t); pv.push(r.x, r.y, r.z); sv.push(f, f, f); }; let last = null; const M2 = 320; for (let i = 0; i <= M2; i++) { const t = (i / M2) * T0, raw = (j + 0.5) * s1 + D(t), lap = Math.floor(raw / P.L), d = raw - lap * P.L; if (last !== null && lap !== last) { const up = lap > last, tm = t - T0 / M2 / 2; at(tm - 0.003, up ? P.L : 0); at(tm + 0.003, up ? 0 : P.L); } last = lap; at(t, d); } o.position.set(pv[0], pv[1], pv[2]); o.scale.setScalar(sv[0]); cyc((m) => [track('VectorKeyframeTrack', o, '.position', kt.map((t) => t * m), pv), track('VectorKeyframeTrack', o, '.scale', kt.map((t) => t * m), sv)]); }
      if (on) show(g, on); };
    const lin = X.map((_, i) => i), xe = X.map((v) => v / ve), xb = X.map((v) => (-v * ratio) / ve), ym = (rs + rn) / 2, ext = (a) => a > 0.3, ret = (a) => a < -0.3, mid = (a) => Math.abs(a) <= 0.3;
    [1, -1].forEach((d) => { const y0 = yv + d * ym, y1 = yv + d * (rg - 0.004), nm = d > 0 ? ' (above)' : ' (below)'; dots('flow P to A' + nm, [[-0.1 * u, y1], [-0.1 * u, y0], [-2 * u, y0], [-2 * u, y1]], xe, ext); dots('flow B to T' + nm, [[2 * u, y1], [2 * u, y0], [3.9 * u, y0], [3.9 * u, y1]], X.map((v) => (v * ratio) / ve), ext); const rx = X.map((v) => -v / ve); dots('flow A to T' + nm, [[-2 * u, y1], [-2 * u, y0], [-3.9 * u, y0], [-3.9 * u, y1]], rx, ret); dots('flow P to B' + nm, [[0.1 * u, y1], [0.1 * u, y0], [2 * u, y0], [2 * u, y1]], rx.map((v) => v * ratio), ret); dots('unloading flow P to T ' + (d < 0 ? 'left' : 'right'), [[0, yv - rg + 0.004], [0, yv], [d * 4 * u, yv], [d * 4 * u, yv - rg + 0.004]], by, mid); });
    dots('flow in the tank channel', [[gx('T1'), yv - rg], [gx('T1'), yc2], [-0.02, yc2]], tr, (a) => a <= 0.3); dots('flow in the tank channel ', [[0.02, yc2], [gx('T2'), yc2]], tr, (a) => a <= 0.3); dots('flow T2 to tank port', [[gx('T2'), yv - rg], [gx('T2'), yB]], tr);
    K.port('A', gx('A'), yT, 0, 0, 1, 0); K.port('B', gx('B'), yT, 0, 0, 1, 0); K.port('P', 0, yB, 0, 0, -1, 0); K.port('T', gx('T2'), yB, 0, 0, -1, 0);
    K.L(0.6 * u, yv + 0.012, 0.012, 'spool: slides left or right'); K.L(0, yv - 0.004, 0.012, 'centre: P flows to T through the drilled spool'); K.L(Xb + 0.03, yv - 0.045, 0.012, 'spring brings the spool to the centre');
    dots('flow in port P', [[0, yB], [0, yv - rg]], lin);
    if (!full) { [-1, 1].forEach((d) => K.add(box(0.03, yB, 0.05, 'struct', 'stand'), d * 0.1, yB / 2, -0.034)); return K.out(); }

    // ================= the circuit of the sketch: cylinder above, supply below =================
    const yc = 0.9, x0 = -0.285, xR = x0 + 0.03, Lp = 0.045, x1 = xR + stroke + Lp + 0.03, Rc = Rb + 0.01, Ch = new THREE.Group(); Ch.name = 'cylinder'; S.add(Ch); const cx = (pr, kk, nm, sk) => Ch.add(revX(pr, kk, nm, 'half', 0, yc, sk || 'cutPale'));
    cx([[0, x0 - 0.035], [Rc + 0.004, x0 - 0.035], [Rc + 0.004, x0], [0, x0]], 'procBlue', 'end cap'); cx(tube(Rb, Rc, x0, x1), 'procBlue', 'cylinder barrel'); cx([[rr + 0.0005, x1], [Rc + 0.004, x1], [Rc + 0.004, x1 + 0.045], [rr + 0.0005, x1 + 0.045]], 'procBlue', 'rod-end cap'); [[x1 + 0.01, 'ptfe', 'rod guide ring'], [x1 + 0.022, 'sealM', 'rod seal'], [x1 + 0.036, 'rubberM', 'wiper ring']].forEach(([a, kk, nm]) => cx(tube(rr, rr + 0.006, a, a + 0.006), kk, nm, kk));
    const pi = new THREE.Group(); pi.name = 'piston and rod (move)'; S.add(put(pi, xR, yc, 0)); pi.add(revX([[0, 0], [Rb - 0.0005, 0], [Rb - 0.0005, Lp], [0, Lp]], 'steel', 'piston', 'half', 0, 0, 'gearS')); [[0.007, 'ptfe', 'guide ring'], [0.0195, 'sealM', 'piston seal'], [0.032, 'ptfe', 'guide ring']].forEach(([a, kk, nm]) => pi.add(put(revX(tube(Rb - 0.006, Rb, a, a + 0.006), kk, nm, 'half', 0, 0, kk), 0, 0, 0.0004))); const Lr = stroke + 0.15; pi.add(cylX(rr, Lr, Lp + Lr / 2, 'steel', 'piston rod', 36), cylX(rr * 0.72, 0.03, Lp + Lr + 0.015, 'dark', 'rod end', 24)); slide(pi, xAt);
    const pxA = x0 + 0.015, pxB = x1 - 0.015;
    oil(S, 'A', (g, hex, nm) => { const c = new THREE.Group(); c.name = 'piston side'; g.add(put(c, x0, yc, 0)); ring(c, 0, Rb - 0.0004, 0, 1, hex, nm, 0); stretch(c, (t) => 0.03 + xAt(t)); });
    oil(S, 'B', (g, hex, nm) => { const c = new THREE.Group(); c.name = 'rod side'; g.add(put(c, x1, yc, 0)); ring(c, rr + 0.0003, Rb - 0.0004, -1, 0, hex, nm, 0); stretch(c, (t) => x1 - (xR + Lp) - xAt(t)); });
    const yk = 0.68, PA = [[gx('A'), yT], [gx('A'), yk], [pxA, yk], [pxA, yc - Rb + 0.002]], PB = [[gx('B'), yT], [gx('B'), yk], [pxB, yk], [pxB, yc - Rb + 0.002]], v = (l) => l.map(([a, b]) => v3(a, b, 0));
    const lid = 0.19, yp = 0.075, xm = -0.235, PP = [[xm + 0.045, yp], [0, yp], [0, yB]], PT = [[gx('T2'), yB], [gx('T2'), 0.06]]; oil(S, 'A', (g, hex, nm) => core(g, v(PA), 0.009, hex, nm)); oil(S, 'B', (g, hex, nm) => core(g, v(PB), 0.009, hex, nm)); oil(S, 'P', (g, hex, nm) => core(g, v(PP), 0.009, hex, nm)); oil(S, 'T', (g, hex, nm) => core(g, v(PT), 0.009, hex, nm));
    const glass = fluidMat('#dfe9f2', 0.2, 0, 'see-through pipe'); [[PA, 'pipe A'], [PB, 'pipe B'], [PP, 'pressure pipe P'], [PT, 'tank pipe T']].forEach(([l, nm]) => { const m = new THREE.Mesh(sweep(roundPath(v(l), 0.024), 0.0125, 18, false), glass); m.name = nm; S.add(m); });
    [[gx('A'), yT + 0.008], [gx('B'), yT + 0.008], [0, yB - 0.008], [gx('T2'), yB - 0.008], [pxA, yc - Rc - 0.008], [pxB, yc - Rc - 0.008]].forEach(([a, b]) => { const n = mesh(hexGeo(0.034, 0.014), 'brass' in MDEF ? 'brass' : 'bronze', 'pipe fitting'); n.rotation.x = 0; S.add(put(n, a, b, 0)); });
    dots('oil in pipe A', PA, xe, null, 0.0095); dots('oil in pipe B', PB, xb, null, 0.0095); dots('oil in pipe P', PP, lin, null, 0.0095); dots('oil in pipe T', PT, tr, null, 0.0095);
    // power unit: tank (front see-through), pump in the oil, motor on the lid
    { const w = 0.62, d = 0.2, cxT = -0.06, gT = new THREE.Group(); gT.name = 'oil tank'; S.add(gT); const b2 = (a, b, c, x, y, z, kk, nm) => gT.add(put(box(a, b, c, kk, nm), x, y, z)); b2(w, 0.006, d, cxT, 0.013, 0, 'struct', 'tank floor'); b2(w, lid - 0.02, 0.005, cxT, lid / 2, -d / 2, 'struct', 'tank wall'); [-1, 1].forEach((e) => b2(0.005, lid - 0.02, d, cxT + e * w / 2, lid / 2, 0, 'struct', 'tank wall')); [[-0.0675, 0.065], [0.0675, 0.065]].forEach(([z, dz]) => b2(w + 0.014, 0.008, dz, cxT, lid, z, 'struct', 'tank lid')); b2(w + 0.014, 0.008, 0.07, cxT, lid, 0, 'struct', 'tank lid'); const ol = new THREE.Mesh(new THREE.BoxGeometry(w - 0.012, 0.115, d - 0.012), fluidMat(BLUE, 0.22, 0.1, 'oil in the tank')); ol.name = 'oil in the tank'; gT.add(put(ol, cxT, 0.0745, 0)); const fr = new THREE.Mesh(new THREE.PlaneGeometry(w, lid - 0.02), fluidMat('#dfe9f2', 0.12, 0, 'see-through front')); fr.name = 'see-through front'; gT.add(put(fr, cxT, lid / 2, d / 2)); [-1, 1].forEach((e) => b2(0.03, 0.01, d, cxT + e * 0.25, 0.005, 0, 'dark', 'tank foot'));
      K.add(box(0.085, 0.075, 0.06, 'procBlue', 'pump (gear type)'), xm, yp, 0); K.add(cyl(0.02, 0.03, 'y', 'grating', 'suction strainer', 18), xm, 0.032, 0); const tri = new THREE.Shape(); tri.moveTo(-0.018, -0.014); tri.lineTo(0.018, -0.014); tri.lineTo(0, 0.018); K.add(mesh(new THREE.ExtrudeGeometry(tri, { depth: 0.003, bevelEnabled: false }), 'white', 'pressure source sign'), xm, yp, 0.03);
      K.add(cyl(0.05, 0.008, 'y', 'dark', 'motor flange', 28), xm, lid + 0.008, 0); K.add(cyl(0.041, 0.12, 'y', 'motor', 'electric motor', 30), xm, lid + 0.072, 0); const f = []; for (let i = 0; i < 20; i++) { const g = new THREE.BoxGeometry(0.0022, 0.1, 0.009); g.translate(0, 0, 0.0445); g.rotateY((i / 20) * TAU); f.push(g); } K.add(MG(f, 'motor', 'cooling fins'), xm, lid + 0.07, 0); K.add(cyl(0.043, 0.018, 'y', 'dark', 'fan cover', 30), xm, lid + 0.14, 0); K.add(cyl(0.008, 0.08, 'y', 'steel', 'pump shaft', 12), xm, lid - 0.04, 0); }
    // panel, brackets, and the live symbol of the sketch
    const xp0 = -0.42, xp1 = 0.96, yp0 = 0.32, yp1 = 1.02, zp = -0.092; K.add(box(xp1 - xp0, yp1 - yp0, 0.008, 'panelG', 'mounting panel'), (xp0 + xp1) / 2, (yp0 + yp1) / 2, zp); [xp0 + 0.03, xp1 - 0.03].forEach((a) => { K.add(box(0.035, yp1, 0.03, 'struct', 'panel post'), a, yp1 / 2, zp - 0.019); K.add(box(0.05, 0.012, 0.26, 'struct', 'panel foot'), a, 0.006, zp + 0.05); }); [x0 - 0.018, x1 + 0.022].forEach((a) => K.add(box(0.028, 0.05, 0.034, 'struct', 'cylinder bracket'), a, yc, zp + 0.02)); [-0.08, 0.08].forEach((a) => K.add(box(0.03, 0.05, 0.028, 'struct', 'valve bracket'), a, yv, zp + 0.017));
    { const bx = 0.625, by2 = 0.54, w = 0.1, zz = zp + 0.012, r = 0.0018, mv = new THREE.Group(); mv.name = 'symbol (the box in use stands under A and B)'; S.add(put(mv, bx, by2, zz)); slide(mv, (t) => sAt(t) * w); const ln = (l) => bars(mv, l, r, 'dark', 'symbol line'), hd = (x, y, ax, ay) => { const c = mesh(new THREE.ConeGeometry(0.006, 0.016, 12), 'dark', 'symbol arrow'); c.quaternion.setFromUnitVectors(v3(0, 1, 0), v3(ax, ay, 0).normalize()); const n = Math.hypot(ax, ay); mv.add(put(c, x - (ax / n) * 0.009, y - (ay / n) * 0.009, 0)); }, e = 0.025, H2 = w / 2;
      ln([[[-1.5 * w, -H2], [1.5 * w, -H2], [1.5 * w, H2], [-1.5 * w, H2], [-1.5 * w, -H2]], [[-H2, -H2], [-H2, H2]], [[H2, -H2], [H2, H2]], [[-w - e, -H2], [-w - e, H2 - 0.006]], [[-w + e, H2], [-w + e, -H2 + 0.006]], [[w - e, -H2], [w + e, H2]], [[w - e, H2], [w + e, -H2]], [[-e, -H2], [-e, -0.02], [e, -0.02], [e, -H2]], [[-e, H2], [-e, H2 - 0.02]], [[-e - 0.009, H2 - 0.02], [-e + 0.009, H2 - 0.02]], [[e, H2], [e, H2 - 0.02]], [[e - 0.009, H2 - 0.02], [e + 0.009, H2 - 0.02]]]); hd(-w - e, H2, 0, 1); hd(-w + e, -H2, 0, -1); hd(w + e, H2, 2 * e, w); hd(w + e, -H2, 2 * e, -w);
      [-1, 1].forEach((d) => { const a = d * 1.5 * w, z = [[a, -0.03]]; for (let i = 1; i <= 5; i++) z.push([a + d * i * 0.006, i % 2 ? -0.02 : -0.04]); ln([[[a, 0.004], [a + d * 0.036, 0.004], [a + d * 0.036, 0.032], [a, 0.032]], [[a + d * 0.012, 0.004], [a + d * 0.024, 0.032]], z]); });
      const fx = new THREE.Group(); fx.name = 'symbol: fixed lines'; S.add(put(fx, bx, by2, zz)); bars(fx, [[[-e, H2 + 0.003], [-e, H2 + 0.045]], [[e, H2 + 0.003], [e, H2 + 0.045]], [[-e, -H2 - 0.003], [-e, -H2 - 0.045]], [[e, -H2 - 0.003], [e, -H2 - 0.045]]], 0.0022, 'procBlue', 'symbol line'); const fm = fluidMat('#ffb000', 1, 0.4, 'box in use'); [[0, H2, w + 0.01, 0.005], [0, -H2, w + 0.01, 0.005], [-H2, 0, 0.005, w + 0.01], [H2, 0, 0.005, w + 0.01]].forEach(([a, b, c, dd]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(c, dd, 0.004), fm); m.name = 'box in use'; fx.add(put(m, a, b, 0.004)); });
      letter('A', bx - e - 0.02, by2 + H2 + 0.032, zz, 0.022); letter('B', bx + e + 0.02, by2 + H2 + 0.032, zz, 0.022); letter('P', bx - e - 0.02, by2 - H2 - 0.032, zz, 0.022); letter('T', bx + e + 0.02, by2 - H2 - 0.032, zz, 0.022); K.L(bx, by2 + 0.13, zz, 'symbol: the box in the yellow frame is in use'); }
    K.L(x0 + 0.05, yc + 0.075, 0, 'full piston area: more force, slower'); K.L(x1 - 0.03, yc + 0.075, 0, 'rod side: smaller area, faster return'); K.L(xm, lid + 0.17, 0, 'motor and pump'); K.L(0.2, 0.15, 0.1, 'oil tank'); K.L(gx('A') - 0.1, yk + 0.025, 0, 'line A'); K.L(gx('B') + 0.06, yk + 0.025, 0, 'line B'); K.port('rod', xR + Lp + Lr + 0.03, yc, 0, 1, 0, 0);
    return K.out();
  };
  // <<< Hydraulic directional valve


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
    const L = num(s[0], 1), r = num(s[1], 0.02) / 2, ax = dirVec(q.axis || 'x'), g = new THREE.Group(), o = new THREE.Group(); alignY(o, ax); g.add(o);
    o.add(cyl(r, L, 'y', 'yellow', 'averaging thermocouple element'), put(new THREE.Mesh(new THREE.SphereGeometry(r, 14, 8), mat('yellow')), 0, -L / 2, 0));
    if (q.head !== false) { const h = new THREE.Group(); h.name = 'terminal head'; h.position.y = L / 2; o.add(h); h.add(put(cyl(Math.max(0.018, r * 1.5), 0.02, 'y', 'steel', 'hexagon fitting', 6), 0, -0.01, 0), put(cyl(Math.max(0.011, r), 0.03, 'y', 'steel', 'neck', 16), 0, 0.012, 0), put(cyl(0.042, 0.05, 'y', 'dark', 'connection head', 28), 0, 0.052, 0), put(cyl(0.046, 0.018, 'y', 'dark', 'screwed cover', 28), 0, 0.086, 0), put(cyl(0.013, 0.04, 'x', 'steel', 'cable gland', 6), 0.055, 0.05, 0)); }
    return { g };
  };
  // upright tank or pressure vessel. size [diameter, straight height]; pos = middle of the straight part
  B.tank = (p, s, q) => {
    const D = num(s[0], 0.6), h = num(s[1], 0.8), g = new THREE.Group(), R = D / 2, hd = R * 0.5, t = Math.max(0.003, D * 0.008), cut = cutOf(q.cutaway, 'none'), M = 'tank', mports = {}, K = { S: g, add: (o, x, y, z) => { put(o, x, y, z); g.add(o); return o; }, port: (n, x, y, z, a, b, c) => { mports[n] = { pos: v3(x, y, z), dir: v3(a, b, c).normalize() }; } };
    g.add(revCut(vesP(R, t, -h / 2, h / 2, hd), M, 'tank shell', cut, 56));
    const seam = []; const ns = Math.max(2, Math.min(6, Math.round(h / Math.max(D * 0.9, 0.4)) + 1)); for (let i = 0; i < ns; i++) { const tt = new THREE.TorusGeometry(R, Math.max(0.0015, D * 0.004), 6, 56, cut === 'half' ? Math.PI : TAU); tt.rotateX(-Math.PI / 2); tt.translate(0, -h / 2 + (h * i) / (ns - 1), 0); seam.push(tt); } g.add(MG(seam, M, 'weld seams'));
    const rn = clampN(D * 0.05, 0.008, 0.2), len = rn * 2.6, top = h / 2 + hd, bot = -h / 2 - hd, out = (Array.isArray(q.nozzles) ? q.nozzles : null);
    noz(K, 'top', [0, top + len * 0.6, 0], [0, 1, 0], rn, len, M); noz(K, 'drain', [0, bot - len * 0.6, 0], [0, -1, 0], rn * 0.8, len, M);
    if (out) out.forEach((n, i) => { const y = num(n.y, 0) * h / 2, a = (num(n.angle, 0) * Math.PI) / 180, d = [Math.cos(a), 0, -Math.sin(a)], r = num(n.d, rn * 2) / 2; noz(K, n.name || 'nozzle' + (i + 1), [d[0] * (R + r * 2.4), y, d[2] * (R + r * 2.4)], d, r, r * 2.8, M); });
    // manhole with cover and bolts, name plate
    if (q.manhole !== false && D >= 0.35) { const a = ((q.manhole === undefined || q.manhole === true ? (cut === 'half' ? 140 : -62) : num(q.manhole, -62)) * Math.PI) / 180, rm = Math.min(0.25, D * 0.11), mh = new THREE.Group(); mh.name = 'manhole'; nozzle(mh, v3(0, 0, 0), v3(0, 1, 0), rm, rm * 0.9, M, 'manhole neck'); mh.add(put(cyl(rm * 1.62, Math.max(0.01, rm * 0.2), 'y', M, 'manhole cover', 32), 0, Math.max(0.006, rm * 0.1), 0)); const d = v3(Math.cos(a), 0, -Math.sin(a)); alignY(mh, d); mh.position.copy(d).multiplyScalar(R + rm * 0.6); mh.position.y = -h * 0.22; g.add(mh); }
    if (cut === 'none' && q.plate !== false) { const pl = box(Math.min(0.3, D * 0.28), Math.min(0.2, D * 0.18), 0.004, 'white', 'name plate'); pl.position.set(0, h * 0.12, R + 0.004); g.add(pl); }
    if (q.kind === 'receiver') { const y0 = top; [[-0.32, 'sv'], [0.32, 'pg']].forEach(([f, k]) => { const x = f * D, yy = h / 2 + hd * Math.sqrt(1 - (x / R) ** 2); if (k === 'sv') { const v = new THREE.Group(); v.name = 'safety valve'; v.add(put(cyl(D * 0.018, D * 0.1, 'y', 'steel', 'neck', 14), 0, D * 0.04, 0), put(cyl(D * 0.035, D * 0.06, 'y', 'steel', 'valve body', 20), 0, D * 0.1, 0), put(cyl(D * 0.026, D * 0.11, 'y', 'redP', 'spring bonnet', 20), 0, D * 0.18, 0), put(cyl(D * 0.02, D * 0.07, 'x', 'steel', 'discharge', 14), -D * 0.05, D * 0.1, 0)); K.add(v, x, yy, 0); } else { const v = new THREE.Group(); v.name = 'pressure gauge'; v.add(put(cyl(D * 0.01, D * 0.1, 'y', 'steel', 'gauge pipe', 10), 0, D * 0.04, 0), put(cyl(D * 0.055, D * 0.03, 'z', 'dark', 'gauge case', 28), 0, D * 0.14, 0), put(cyl(D * 0.049, 0.003, 'z', 'white', 'dial', 28), 0, D * 0.14, D * 0.016)); const hnd = box(D * 0.006, D * 0.042, 0.002, 'redP', 'pointer'); hnd.rotation.z = -0.7; hnd.position.set(D * 0.013, D * 0.155, D * 0.019); v.add(hnd); K.add(v, x, yy, 0); } }); }
    const lv = num(q.level, 0); if (cut !== 'none' && lv > 0) g.add(fluidRev(fillP(R - t - 0.001, -h / 2, -h / 2 + h * Math.min(0.98, lv), hd - t), P2G.fluid(q.content || 'water', 'water').color, 0.5, 'contents', cut));
    // legs down to the floor: params.legs = height of the floor below the straight part
    const lg = num(q.legs, 0); if (lg > hd) for (let i = 0; i < (D > 2.5 ? 6 : 4); i++) { const nn = D > 2.5 ? 6 : 4, a = ((i + 0.5) / nn) * TAU, c = Math.cos(a), z = Math.sin(a); if (cut === 'half' && z > 0.1) continue; const ov = Math.min(h * 0.18, D * 0.25), l = box(D * 0.07, lg + ov, D * 0.05, 'struct', 'leg'); l.rotation.y = -a; K.add(l, (R + D * 0.03) * c, -h / 2 - lg + (lg + ov) / 2, (R + D * 0.03) * z); const f = box(D * 0.15, D * 0.015, D * 0.13, 'struct', 'foot plate'); f.rotation.y = -a; K.add(f, (R + D * 0.03) * c, -h / 2 - lg + D * 0.0075, (R + D * 0.03) * z); }
    return { g, mports };
  };
  // lying drum. size [diameter, overall length]; pos = centre. kind: shell (plain boiler shell with burner) | drum (steam drum) | accumulator (Ruths steam accumulator)
  B.boiler = (p, s, q) => {
    const D = num(s[0], 1.2), L = num(s[1], 2), ax = dirVec(q.axis || 'x'), g = new THREE.Group(), R = D / 2, mports = {}, kd = /drum/.test(q.kind || '') ? 'drum' : /acc|ruths/.test(q.kind || '') ? 'acc' : 'shell';
    if (kd === 'shell') {
      const o = new THREE.Group(); alignY(o, ax); g.add(o); const M = 'boiler';
      o.add(cyl(R, L, 'y', M, 'shell', 56)); const bs = []; for (let i = 1; i < 5; i++) { const tt = new THREE.TorusGeometry(R, D * 0.006, 6, 56); tt.rotateX(Math.PI / 2); tt.translate(0, -L / 2 + (L * i) / 5, 0); bs.push(tt); } o.add(MG(bs, 'steel', 'cladding bands'));
      [-1, 1].forEach((k) => { const e = k * L / 2; o.add(put(cyl(R * 1.04, D * 0.03, 'y', 'dark', 'end plate', 56), 0, e, 0)); const pts = []; for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; pts.push(v3(R * 0.95 * Math.cos(a), e + k * D * 0.015, R * 0.95 * Math.sin(a))); } o.add(boltHeads(pts, v3(0, k, 0), D * 0.014)); });
      const b = new THREE.Group(); b.name = 'burner'; b.position.y = -L / 2 - D * 0.015; o.add(b); b.add(put(cyl(D * 0.22, D * 0.04, 'y', 'dark', 'burner door', 36), 0, -D * 0.02, 0), put(cyl(D * 0.13, D * 0.1, 'y', 'steel', 'burner flange', 32), 0, -D * 0.08, 0)); if (q.burner !== false) { b.add(put(cyl(D * 0.16, D * 0.2, 'y', 'redP', 'burner fan casing', 32), 0, -D * 0.22, 0), put(cyl(D * 0.075, D * 0.16, 'y', 'dark', 'burner motor', 24), 0, -D * 0.39, 0)); }
      return { g };
    }
    const K = kit(1, 'steam drum'), cut = cutOf(q.cutaway, 'none'), hd = R * 0.5, t = Math.max(0.008, D * 0.018), x1 = L / 2 - hd, M = 'boiler', S = K.S, half = cut === 'half', Ri = R - t; g.add(K.g); if (Math.abs(ax.z) > 0.5) K.g.rotation.y = -Math.PI / 2; else if (Math.abs(ax.y) > 0.5) K.g.rotation.z = Math.PI / 2;
    S.add(revX(vesP(R, t, -x1, x1, hd), M, 'drum wall', cut)); const sm = []; const ns = Math.max(2, Math.round(2 * x1 / 2.4) + 1); for (let i = 0; i < ns; i++) { const tt = new THREE.TorusGeometry(R, D * 0.004, 6, 56, half ? Math.PI : TAU); tt.rotateX(-Math.PI / 2); tt.rotateZ(-Math.PI / 2); tt.translate(-x1 + (2 * x1 * i) / (ns - 1), 0, 0); sm.push(tt); } S.add(MG(sm, M, 'weld seams'));
    const rn = D * 0.06, Y = R + D * 0.1; if (q.manway !== false) [-1, 1].forEach((k) => { if (k > 0 && kd === 'acc') return; S.add(put(cyl(D * 0.15, D * 0.03, 'x', 'dark', 'manway cover', 32), k * (L / 2 + D * 0.005), 0, half ? -D * 0.16 : 0)); });
    const nz = (nm, x, up, r) => noz(K, nm, [x, up * Y, half ? -D * 0.1 : 0], [0, up, 0], r || rn, D * 0.16, M), lh = num(q.level, kd === 'acc' ? 0.6 : 0.5), yl = -Ri + 2 * Ri * lh;
    if (kd === 'drum') { nz('steam_out', x1 * 0.7, 1); nz('safety', -x1 * 0.7, 1, rn * 0.7); nz('feedwater', 0.02 * L, 1, rn * 0.5); nz('downcomer1', -x1 * 0.8, -1); nz('downcomer2', x1 * 0.8, -1); } else { nz('steam_in', -x1 * 0.75, 1); nz('steam_out', x1 * 0.75, 1); nz('safety', 0, 1, rn * 0.7); nz('drain', 0, -1, rn * 0.6); }
    const sv = new THREE.Group(); sv.name = 'safety valve'; sv.add(put(cyl(D * 0.04, D * 0.07, 'y', 'steel', 'valve body', 20), 0, D * 0.035, 0), put(cyl(D * 0.03, D * 0.13, 'y', 'redP', 'spring bonnet', 20), 0, D * 0.13, 0), put(cyl(D * 0.025, D * 0.09, 'x', 'steel', 'discharge', 14), D * 0.06, D * 0.04, 0)); K.add(sv, kd === 'drum' ? -x1 * 0.7 : 0, Y, half ? -D * 0.1 : 0);
    if (half) { const band2 = band(Ri - 0.002, -Ri + 0.004, yl, 2 * x1 + hd * 1.1, '#2a8cff', 0.5, 'boiling water', 0, 0); S.add(band2); K.L(-x1 * 0.3, yl + D * 0.04, 0.05, kd === 'acc' ? 'hot water at saturation: it stores the heat' : 'water level'); K.L(x1 * 0.2, Ri * 0.7, 0.05, 'steam space');
      if (kd === 'acc') { const yh = -Ri * 0.55, n = Math.max(4, Math.round(x1 * 1.2)); S.add(tubeAlong([v3(-x1 * 0.75, R, -D * 0.1), v3(-x1 * 0.75, yh, -D * 0.1), v3(x1 * 0.85, yh, -D * 0.1)], D * 0.03, 'ss', 'steam charging pipe', D * 0.1)); for (let i = 0; i < n; i++) { const x = -x1 * 0.6 + (1.4 * x1 * i) / (n - 1); K.add(cyl(D * 0.013, D * 0.1, 'y', 'ss', 'steam nozzle', 10), x, yh + D * 0.05, -D * 0.1); S.add(put(revCut(tube(D * 0.028, D * 0.034, 0, D * 0.2), 'ss', 'circulation pipe', 'none', 18), x, yh + D * 0.09, -D * 0.1)); K.dots([v3(x, yh + D * 0.1, -D * 0.1), v3(x + D * 0.03, yl, -D * 0.12), v3(x + D * 0.05, Ri * 0.8, -D * 0.1)], PC.steam, '#ffffff', 2, D * 0.011, D * 0.07, 'steam condensing and rising', 2); } K.L(-x1 * 0.1, yh, 0.05, 'steam goes in through nozzles below the water'); K.add(tubeAlong([v3(x1 * 0.55, 0, 0), v3(x1 * 0.95, 0, 0)], D * 0.025, 'ss', 'dry pipe (steam out)'), 0, Ri * 0.82, -D * 0.1); }
      else { const n = Math.max(4, Math.round(L / (D * 0.5))); for (let i = 0; i < n; i++) { const x = -x1 * 0.85 + (1.7 * x1 * i) / (n - 1); S.add(put(revCut([[D * 0.055, 0], [D * 0.06, 0], [D * 0.07, D * 0.16], [D * 0.04, D * 0.2], [D * 0.036, D * 0.2], [D * 0.064, D * 0.16]], 'ss', 'cyclone separator', 'none', 20), x, yl - D * 0.06, -D * 0.26)); } K.add(box(1.7 * x1, D * 0.07, D * 0.3, 'grating', 'steam dryer (chevron)'), 0, Ri * 0.74, -D * 0.17); S.add(tubeAlong([v3(0.02 * L, R, -D * 0.1), v3(0.02 * L, yl - D * 0.12, -D * 0.1), v3(x1 * 0.8, yl - D * 0.12, -D * 0.1)], D * 0.02, 'ss', 'feedwater pipe', D * 0.06)); K.L(-x1 * 0.4, yl + D * 0.12, -D * 0.2, 'cyclones split steam from water'); K.L(0, Ri * 0.74, 0.02, 'dryer: the last drops stay here'); for (let i = 0; i < 4; i++) { const x = -x1 * 0.6 + i * x1 * 0.4; K.dots([v3(x, yl + D * 0.12, -D * 0.2), v3(x, Ri * 0.8, -D * 0.15), v3(x1 * 0.7, Ri * 0.9, -D * 0.1), v3(x1 * 0.7, Y, -D * 0.1)], PC.steam, '#ffffff', 2, D * 0.013, D * 0.12, 'steam', 2); } } }
    // level gauge at the end
    const lg = new THREE.Group(); lg.name = 'level gauge'; lg.add(cyl(D * 0.013, D * 0.5, 'y', 'glass', 'gauge glass', 12)); [-1, 1].forEach((k) => lg.add(put(cyl(D * 0.016, D * 0.05, 'y', 'dark', 'gauge cock', 12), 0, k * D * 0.25, 0), put(cyl(D * 0.01, D * 0.14, 'x', 'steel', 'gauge pipe', 8), -D * 0.06, k * D * 0.22, 0))); K.add(lg, L / 2 + D * 0.02, -Ri + 2 * Ri * lh, -D * 0.24);
    return K.out({ g });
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
  if ((data.parts || []).some((p) => p && p.type === 'prop')) root.userData.credit = 'Some objects: NVIDIA SimReady Assets, CC BY 4.0, changed';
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
  // prop: a ready-made real object (src/props.js, props/*.glb), loaded on demand; until then a plain box of the same size stands there
  B.prop = (p, s, q) => {
    const D = P2G.PROPDEF || {}, it = D[q.item] ? q.item : 'traffic_cone', d = D[it], g = new THREE.Group(); if (!d) return { g: box(0.4, 0.8, 0.4, 'painted_orange', 'object') };
    if (q.item !== it) warn(p.id, 'unknown object "' + (q.item || '') + '", a traffic cone stands there instead');
    const turn = d.turn ? Math.PI / 2 : 0, w = turn ? d.size[2] : d.size[0], h = d.size[1], t = turn ? d.size[0] : d.size[2], k = num(s[0], 0) > 0 ? num(s[0]) / h : 1;
    let o = P2G.propGroup && P2G.propGroup(THREE, it, { color: q.color }), waiting = false;
    if (o) { o.rotation.y = -turn; } else { waiting = true; o = box(w, h, t, 'painted_grey', d.name + ' (loading)'); o.position.y = h / 2; }
    const f = new THREE.Group(); f.add(o); if (d.wall) f.position.set(0, -h / 2, t / 2); const z = new THREE.Group(); z.add(f); z.scale.setScalar(k); z.name = d.name; g.add(z);
    if (waiting && P2G.loadProp && !P2G.workerQuiet && typeof document !== 'undefined') P2G.loadProp(it).then(() => { clearTimeout(P2G._propT); P2G._propT = setTimeout(() => P2G.onProp && P2G.onProp(), 60); }).catch((e) => console.warn('Object could not be loaded:', e.message));
    return { g, waiting };
  };
  // worker: a person who moves (src/worker.js; body and face are loaded on demand, until then a simple figure stands there)
  B.worker = (p, s, q) => {
    if (!P2G.workerPart) return { g: box(0.45, 1.75, 0.3, 'yellow', 'worker (place holder)') };
    const r = P2G.workerPart(THREE, p, s, q);
    if (r.waiting && !P2G.workerQuiet && typeof document !== 'undefined') P2G.loadWorker().then(() => P2G.onWorker && P2G.onWorker()).catch((e) => console.warn('Worker could not be loaded:', e.message));
    return r;
  };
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

  root.traverse((o) => { if (typeof o.name !== 'string') o.name = ''; });   // the iPhone (USDZ) writer stops on an object without a name
  // ---------- looks: finish, colour, opacity, x-ray ----------
  const style = data.style || {};
  {
    const ACCENT = new Set(['yellow', 'panel', 'signal', 'section', 'cakeM', 'filterM', 'grating', 'redP', 'glass']), XRAY = new Set(['casing', 'duct', 'box', 'tank', 'boiler', 'blower', 'header', 'valve3', 'fan', 'louver', 'pipe', 'pump', 'turbine', 'motor', 'valve', 'switch', 'contactor', 'switchgear', 'heat_exchanger', 'steam_trap', 'transformer', 'capacitor_bank', 'screw_compressor']), MACH = new Set(['pump', 'turbine', 'motor', 'blower', 'fan']);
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
    (p.params && p.params.labels === false ? [] : it.subLabels || []).forEach((sl) => labels.push({ obj: sl.obj || it.g, local: sl.local, text: sl.text, id, sub: true }));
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
    else { g = new THREE.SphereGeometry(r, 10, 8); if (shape === 'puff') g.P2GPUFF = r; }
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
      const grp = new THREE.Group(); grp.name = name + ' ' + (b + 1); grp.P2GPATH = pts; grp.scale.setScalar(tiny); grp.position.copy(pts[0]); (o.parent || flows).add(grp);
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
      const geo = fluidGeo(F.shape === 'streak' || F.shape === 'puff' ? F.shape : 'drop', r), loops = Math.max(1, Math.round(num(stm.speed, 1)));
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
      (it.anims || []).forEach((a) => { if (a.clip !== 'moving' && a.clip !== 'cycle' && a.clip !== 'tour') tracks.push(...a.make(T)); });   // builders' own running animations (pistons, belts, sparks)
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
      const shape = F.shape === 'streak' || F.shape === 'puff' ? F.shape : 'drop';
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
    const kit = Object.values(info).filter((it) => it.keys), own = [].concat(...Object.values(info).map((it) => (it.anims || []).filter((a) => a.clip === 'cycle')));   // own: builders' timed sequences (directional valve)
    if (kit.length || own.length) {
      const last = Math.max(0, ...own.map((a) => a.T || 0), ...kit.map((it) => Math.max(...it.keys.map((m) => Math.max(...m.keys.map((x) => num(x[0], 0)))))));
      const Ts = Math.max(1, num(style.cycle, last || (own.some((a) => a.flex) ? 24 : 0))), T = Ts / speed, tracks = [];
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
      own.forEach((a) => tracks.push(...a.make(T)));
      if (tracks.length) clips.push(new THREE.AnimationClip('Operation', T, tracks));
    }
  }
    // 6 Guide: a person who walks to the parts and explains them; its length is a whole number of Operation cycles
  Object.values(info).forEach((it) => (it.anims || []).forEach((a) => { if (a.clip !== 'tour') return; const oc = clips.find((c) => c.name === 'Operation'), r = a.make(oc ? oc.duration : 0, { root, info }); if (r.tracks.length) clips.push(new THREE.AnimationClip('Guide', r.T, r.tracks)); }));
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
  const opc = built.clips.find((c) => c.name === 'Guide') || built.clips.find((c) => c.name === 'Operation'), DR = opc ? Math.max(D, opc.duration) : D;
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
      if (DR > 60) {   // a long guide repeats the flows many times: keep only the keys that a straight line cannot replace (small phone files)
        const T2 = [], V2 = [], tol = n === 3 ? 0.0025 : 0.0012, m = times.length, put = (i) => { T2.push(times[i]); for (let j = 0; j < n; j++) V2.push(vals[i * n + j]); }; let i = 0; put(0);
        while (i < m - 1) { let e = i + 1; for (let c = i + 2; c < m && c - i < 90; c++) { let ok = true; for (let q = i + 1; q < c && ok; q++) { const u = (times[q] - times[i]) / (times[c] - times[i]); for (let j = 0; j < n; j++) if (Math.abs(vals[i * n + j] + (vals[c * n + j] - vals[i * n + j]) * u - vals[q * n + j]) > tol) { ok = false; break; } } if (!ok) break; e = c; } put(e); i = e; }
        tracks.push(new tr.constructor(tr.name, T2, V2)); return;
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
      const m = new THREE.Mesh(geo, tagMat); m.name = k ? 'label back' : 'label front'; m.rotation.y = ry; m.position.z = (k ? -1 : 1) * H * 0.06; g.add(m);   // in front of the leader line of a tag above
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
    built.labels.forEach((l) => { const it = built.info[l.id]; if (!it || (o.onlyRefs && l.sub)) return; const ref = l.sub ? l.text : it.p.ref; if (!ref || seen.has(ref)) return; seen.add(ref); rows.push([String(ref), l.sub ? (it.p.label || it.p.type) + ' — port' : String(it.p.label || it.p.type)]); });
    rows.sort((a, b) => (parseFloat(a[0]) || 1e9) - (parseFloat(b[0]) || 1e9) || a[0].localeCompare(b[0]));
    if (rows.length) {
      const cols = rows.length > (o.short ? 22 : 14) ? 2 : 1, per = Math.ceil(rows.length / cols), lh = 64, colW = 820, c = mk();
      // text that is too long is never cut: the title takes a second line, then letters get smaller
      const F = 'Arial, Helvetica, "Noto Naskh Arabic", sans-serif', rtl = !!o.rtl, W = cols * colW + 48, x = c.getContext('2d');
      const fitFont = (t, weight, px, max) => { do { x.font = weight + ' ' + px + 'px ' + F; } while (x.measureText(t).width > max && --px > 16); };
      const title = String(o.title || built.root.name || 'Legend'); let tl = [title]; x.font = '700 52px ' + F;
      if (x.measureText(title).width > W - 60) { const ws = title.split(' '); let best = Infinity;   // most even split into two lines
        for (let i = 1; i < ws.length; i++) { const a = ws.slice(0, i).join(' '), d = ws.slice(i).join(' '), m = Math.max(x.measureText(a).width, x.measureText(d).width); if (m < best) { best = m; tl = [a, d]; } } }
      const top = tl.length > 1 ? 156 : 96;
      c.width = W; c.height = top + 32 + per * lh + 28;
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height); x.strokeStyle = '#14181c'; x.lineWidth = 10; x.strokeRect(5, 5, c.width - 10, c.height - 10);
      x.fillStyle = '#14181c'; x.textBaseline = 'middle';
      // o.rtl: Arabic board, read from the right; o.short: name only (text before "(" or ":"), so the board stays light
      const sh = (t) => o.short ? t.replace(/\s*[(:].*$/, '').trim() || t : t;
      x.direction = rtl ? 'rtl' : 'ltr'; x.textAlign = rtl ? 'right' : 'left';
      tl.forEach((t, i) => { fitFont(t, 700, 52, W - 60); x.fillText(t, rtl ? W - 30 : 30, 64 + i * 60); });
      rows.forEach(([r, t], i) => {
        const col = Math.floor(i / per), cx = rtl ? W - 30 - col * colW - 68 : 30 + col * colW, cy = top + 32 + (i % per) * lh + lh / 2;
        x.fillStyle = '#ffb000'; x.beginPath(); x.arc(cx + 34, cy, 28, 0, Math.PI * 2); x.fill(); x.fillStyle = '#14181c';
        x.direction = 'ltr'; x.font = '700 ' + (r.length > 2 ? 26 : 34) + 'px ' + F; x.textAlign = 'center'; x.fillText(r, cx + 34, cy + 2);
        x.direction = rtl ? 'rtl' : 'ltr'; x.textAlign = rtl ? 'right' : 'left';
        fitFont(sh(t), 600, 40, colW - 100); x.fillText(sh(t), rtl ? cx - 14 : cx + 82, cy + 2);
      });
      const bh = o.short ? Math.max(size.y * 0.7, L * 0.2) : Math.max(size.y * 0.55, H * 7), board = plate(c, bh, 'legend board'), bw = board.userData.w;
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
    if (!o.isMesh || !o.material || o.userData.keep || o.material.side !== THREE.DoubleSide) return;
    const g = o.geometry, idx = g.index ? Array.from(g.index.array) : Array.from({ length: g.attributes.position.count }, (_, i) => i), n = g.attributes.position.count;
    const pos = g.attributes.position.array, nor = g.attributes.normal ? g.attributes.normal.array : null;
    const P = new Float32Array(n * 6), N = new Float32Array(n * 6); P.set(pos); P.set(pos, n * 3);
    if (nor) { N.set(nor); for (let i = 0; i < n * 3; i++) N[n * 3 + i] = -nor[i]; }
    const I = idx.slice(); for (let i = 0; i < idx.length; i += 3) I.push(idx[i] + n, idx[i + 2] + n, idx[i + 1] + n);
    const ng = new THREE.BufferGeometry(); ng.setAttribute('position', new THREE.BufferAttribute(P, 3)); if (nor) ng.setAttribute('normal', new THREE.BufferAttribute(N, 3)); if (g.attributes.uv) { const u = g.attributes.uv, V2 = new Float32Array(n * 4); for (let i = 0; i < n; i++) { V2[i * 2] = V2[(n + i) * 2] = u.getX(i); V2[i * 2 + 1] = V2[(n + i) * 2 + 1] = u.getY(i); } ng.setAttribute('uv', new THREE.BufferAttribute(V2, 2)); }   // keep the picture coordinates
    ng.setIndex(I);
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
      if (head === 'cone') st.push([H - 0.3, R * 0.35, R * 0.35 - 0.08], [H, R * 0.35, R * 0.35 - 0.08]); else if (head === 'dome') { for (let i = 1; i <= 9; i++) { const c = (i / 9) * Math.acos(0.35), rr = R * Math.cos(c); st.push([H - R * 0.6 + R * 0.52 * Math.sin(c), rr, rr - 0.08]); } st.push([H, R * 0.35, R * 0.35 - 0.08]); }
      sub('', 'revolve', lab, [], [0, y0, 0], { axis: 'y', cutaway: cut, segments: 48, stations: st }, { finish: p.finish || 'stainless' });
      if (q.packing) sub('packing', 'revolve', 'Packed bed / trays (water washes the gas)', [], [0, y0 + H * 0.35, 0], { axis: 'y', cutaway: cut ? cut + 6 : 0, closed: true, segments: 40, profile: [[0, 0], [R - 0.1, 0], [R - 0.1, H * 0.3], [0, H * 0.3]] }, { color: '#b9a37a', explode: [0, 1, 0] });
      if (q.legs) sub('legs', 'array', 'Legs', [], [0, 0, 0], { of: { type: 'box', size: [0.3, y0 + hb * 0.5, 0.3], params: { plain: true }, pos: [0, (y0 + hb * 0.5) / 2, 0] }, count: 4, radius: R * 0.82, start: 45, axis: 'y', faceOut: true }, { finish: 'painted_grey' });
      sub('in', 'pipe', 'Inlet nozzle', [Math.max(0.3, R * 0.45)], [0, 0, 0], { points: [[-R + 0.05, y0 + hb + Math.max(1, H * 0.12), 0], [-R - 1.2, y0 + hb + Math.max(1, H * 0.12), 0]], material: 'steel' }, { finish: p.finish || 'stainless' });
      sub('out', 'pipe', 'Outlet nozzle', [Math.max(0.3, R * 0.45)], [0, 0, 0], { points: [[0, y0 + H - 0.05, 0], [0, y0 + H + 1.2, 0]], material: 'steel' }, { finish: p.finish || 'stainless' });
      if (q.content) route('inside', q.content, [[-R + 0.4, y0 + hb + Math.max(1, H * 0.12), 0], [-R * 0.3, y0 + H * 0.4, R * 0.4], [0, y0 + H * 0.8, R * 0.3], [0, y0 + H + 1.2, 0]], { radius: Math.min(0.35, R * 0.15), spacing: 1.2 });
    } else if (T === 'stack') {
      const H = num(q.height, 45), Rb = num(q.diameter, 2.3) / 2, Rt = num(q.top, 1.6) / 2;
      sub('', 'revolve', lab, [], [0, 0, 0], { axis: 'y', segments: 40, stations: [[0, Rb, Rb - 0.3], [H, Rt, Rt - 0.25]] }, { finish: p.finish || 'galvanized' });
      sub('base', 'box', 'Stack foundation', [Rb * 3, 0.6, Rb * 3], [0, 0.3, 0], { plain: true }, { finish: 'concrete' });
      sub('platform', 'revolve', 'Sampling platform', [], [0, H * 0.6, 0], { axis: 'y', segments: 40, stations: [[0, Rb + 1.0, Rb * 0.9], [0.15, Rb + 1.0, Rb * 0.9]] }, { finish: 'painted_grey' });
      { const hl = H * 0.6 - 0.2, rl = Rb + 0.2; sub('ladder', 'structure', 'Ladder with safety cage', [hl, 0.45], [0, hl / 2 + 0.2, rl], { kind: 'ladder', cage: true, facing: '+z' }); }
      sub('rail', 'array', 'Platform handrail', [], [0, H * 0.6 + 0.15, 0], { of: { type: 'box', size: [0.05, 1.1, 0.05], params: { plain: true }, pos: [0, 0.55, 0] }, count: 12, radius: Rb + 0.95, axis: 'y' }, { finish: 'safety_yellow' });
      sub('toprail', 'revolve', '', [], [0, H * 0.6 + 1.2, 0], { axis: 'y', segments: 40, stations: [[0, Rb + 0.98, Rb + 0.92], [0.05, Rb + 0.98, Rb + 0.92]] }, { finish: 'safety_yellow' });
      [0.2, 0.4, 0.8, 1].forEach((f, i) => { const y = H * f - (f === 1 ? 0.35 : 0), rr = Rb + (Rt - Rb) * f; sub('ring' + (i + 1), 'revolve', i ? '' : 'Section flanges', [], [0, y, 0], { axis: 'y', segments: 40, stations: [[0, rr + 0.1, rr * 0.97], [0.12, rr + 0.1, rr * 0.97]] }, { finish: p.finish || 'galvanized' }); });
      if (q.plume !== false) route('plume', q.plume || 'exhaust', [[0, H - 2, 0], [0, H + 2, 0], [0.8, H + 8, 0.4]], { radius: Rt * 0.5, spacing: 1.4 });
    } else if (T === 'compressor_group') {
      const n = Math.max(1, Math.round(num(q.count, 3))), w = num(q.wheel, 2.6), sp = num(q.spacing, w + 1.0), x0 = -((n - 1) * sp) / 2;
      sub('', 'box', lab, [n * sp + 1, 0.4, w + 3.2], [0, 0.2, 0], { plain: true }, { finish: 'concrete' });
      sub('units', 'array', 'Compressors', [], [x0, w / 2 + 0.4, -0.4], { of: { type: 'blower', size: [w, w * 0.45], params: { axis: 'z', base: w / 2 } }, count: n, step: [sp, 0, 0] }, { finish: 'painted_grey' });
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
