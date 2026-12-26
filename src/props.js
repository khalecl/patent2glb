/* Ready-made real objects (props/*.glb), loaded only when a model uses one.
   Shapes from the NVIDIA SimReady dataset, CC BY 4.0, converted and simplified: see props/README.md */
P2G.PROPDEF = P2G.PROPDEF || {/*PROPDEF*/};
P2G.PROPS = P2G.PROPS || {};
P2G.propBase = P2G.propBase || (typeof location !== 'undefined' && /\/(ae|course|valve|worker)\/(index\.html)?$/.test(location.pathname) ? '../props/' : 'props/');
(function () {
  const wait = {};
  // small GLB reader: triangles, normals, picture positions, colour, picture. Everything becomes plain 32-bit numbers, so the .glb download works too.
  async function read(buf) {
    const dv = new DataView(buf); if (dv.getUint32(0, true) !== 0x46546C67) throw new Error('not a GLB file');
    const n = dv.getUint32(12, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, n))), base = 20 + n + 8;
    const TY = { 5120: [Int8Array, 'getInt8', 127], 5121: [Uint8Array, 'getUint8', 255], 5122: [Int16Array, 'getInt16', 32767], 5123: [Uint16Array, 'getUint16', 65535], 5125: [Uint32Array, 'getUint32', 1], 5126: [Float32Array, 'getFloat32', 1] }, NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
    const acc = (i, idx) => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], [T, fn, mx] = TY[a.componentType], c = NC[a.type], bs = T.BYTES_PER_ELEMENT, st = v.byteStride || bs * c, o0 = base + (v.byteOffset || 0) + (a.byteOffset || 0), out = idx ? new Uint32Array(a.count * c) : new Float32Array(a.count * c), k = a.normalized ? 1 / mx : 1; for (let q = 0; q < a.count; q++) for (let w = 0; w < c; w++) { let x = dv[fn](o0 + q * st + w * bs, true) * k; out[q * c + w] = a.normalized ? Math.max(x, -1) : x; } return out; };
    const pics = await Promise.all((J.images || []).map((im) => { const v = J.bufferViews[im.bufferView], url = URL.createObjectURL(new Blob([new Uint8Array(buf, base + (v.byteOffset || 0), v.byteLength)], { type: im.mimeType })); return new Promise((r, j) => { const g = new Image(); g.onload = () => { const c = document.createElement('canvas'); c.width = g.naturalWidth; c.height = g.naturalHeight; c.getContext('2d').drawImage(g, 0, 0); URL.revokeObjectURL(url); r(c); }; g.onerror = () => j(new Error('picture')); g.src = url; }); }));
    const mats = (J.materials || []).map((m) => { const p = m.pbrMetallicRoughness || {}, t = p.baseColorTexture && J.textures[p.baseColorTexture.index]; const src = t && ((t.extensions && t.extensions.EXT_texture_webp && t.extensions.EXT_texture_webp.source) ?? t.source); return { name: m.name || 'part', color: p.baseColorFactor || [1, 1, 1, 1], metal: p.metallicFactor ?? 1, rough: p.roughnessFactor ?? 1, clear: m.alphaMode === 'BLEND', pic: t ? pics[src] : null }; });
    const out = [];
    const mul = (a, b) => { const r = new Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; r[i * 4 + j] = s; } return r; };
    const trs = (d) => { if (d.matrix) return d.matrix; const [x, y, z, w] = d.rotation || [0, 0, 0, 1], s = d.scale || [1, 1, 1], t = d.translation || [0, 0, 0]; return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0, 2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0, 2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, t[0], t[1], t[2], 1]; };
    const walk = (i, M) => {
      const d = J.nodes[i], W = mul(M, trs(d));
      if (d.mesh !== undefined) for (const p of J.meshes[d.mesh].primitives) {
        const P = acc(p.attributes.POSITION), N = p.attributes.NORMAL !== undefined ? acc(p.attributes.NORMAL) : null, m = mats[p.material] || { name: 'part', color: [.6, .6, .6, 1], metal: 0, rough: .6 };
        const sq = [0, 1, 2].map((c) => W[c * 4] ** 2 + W[c * 4 + 1] ** 2 + W[c * 4 + 2] ** 2);
        for (let q = 0; q < P.length; q += 3) {
          const x = P[q], y = P[q + 1], z = P[q + 2]; for (let k = 0; k < 3; k++) P[q + k] = W[k] * x + W[4 + k] * y + W[8 + k] * z + W[12 + k];
          if (N) { const a = N[q] / sq[0], b = N[q + 1] / sq[1], c = N[q + 2] / sq[2]; let v = [0, 1, 2].map((k) => W[k] * a + W[4 + k] * b + W[8 + k] * c); const l = Math.hypot(...v) || 1; N[q] = v[0] / l; N[q + 1] = v[1] / l; N[q + 2] = v[2] / l; }
        }
        out.push({ P, N, U: m.pic && p.attributes.TEXCOORD_0 !== undefined ? acc(p.attributes.TEXCOORD_0) : null, I: acc(p.indices, true), m });
      }
      (d.children || []).forEach((c) => walk(c, W));
    };
    J.scenes[J.scene || 0].nodes.forEach((i) => walk(i, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]));
    return out;
  }
  P2G.loadProp = function (item) {
    if (P2G.PROPS[item]) return Promise.resolve(P2G.PROPS[item]); if (wait[item]) return wait[item];
    const d = P2G.PROPDEF[item], get = (b) => fetch(b + item + '.glb' + (d && d.v ? '?v=' + d.v : '')).then((r) => { if (!r.ok) throw new Error(item + ': ' + r.status); return r.arrayBuffer(); }).then(read);
    return (wait[item] = get(P2G.propBase).catch(() => get('https://khalecl.github.io/patent2glb/props/')).then((x) => (P2G.PROPS[item] = x)).catch((e) => { delete wait[item]; throw e; }));
  };
  P2G.propsOf = (data) => [...new Set(((data && data.parts) || []).filter((p) => p && p.type === 'prop').map((p) => (p.params || {}).item))].filter((i) => P2G.PROPDEF[i]);
  // the object as a THREE group, or null while it is not loaded. o.color paints the parts whose material name fits the item's "paint"
  P2G.propGroup = function (THREE, item, o) {
    const L = P2G.PROPS[item], d = P2G.PROPDEF[item] || {}; if (!L) return null; o = o || {};
    const g = new THREE.Group(), C = (L.cache = L.cache || {}), R = (C[THREE.REVISION] = C[THREE.REVISION] || {}), key = o.color ? String(o.color) : ''; g.name = d.name || item;
    const set = (R[key] = R[key] || L.map((q) => {
      const ge = R.geo && R.geo.get(q) || new THREE.BufferGeometry(); if (!R.geo) R.geo = new Map(); if (!R.geo.has(q)) { ge.setAttribute('position', new THREE.BufferAttribute(q.P, 3)); if (q.N) ge.setAttribute('normal', new THREE.BufferAttribute(q.N, 3)); else ge.computeVertexNormals(); if (q.U) ge.setAttribute('uv', new THREE.BufferAttribute(q.U, 2)); ge.setIndex(new THREE.BufferAttribute(q.I, 1)); R.geo.set(q, ge); }
      const c = q.m.color, m = new THREE.MeshStandardMaterial({ name: q.m.name, metalness: q.m.metal, roughness: q.m.rough, transparent: !!q.m.clear, opacity: q.m.clear ? c[3] : 1, depthWrite: !q.m.clear, side: THREE.DoubleSide }); m.color.setRGB(c[0], c[1], c[2]);
      if (q.m.pic) { const t = new THREE.Texture(q.m.pic); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace; else t.encoding = THREE.sRGBEncoding; t.needsUpdate = true; m.map = t; }
      if (key && d.paint && new RegExp(d.paint, 'i').test(q.m.name)) { m.color.set(o.color); m.map = null; }
      return [ge, m];
    }));
    set.forEach(([ge, m]) => { const e = new THREE.Mesh(ge, m); e.name = m.name; e.castShadow = !m.transparent; e.receiveShadow = true; g.add(e); });
    return g;
  };
})();
