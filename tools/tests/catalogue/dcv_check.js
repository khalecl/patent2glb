// 4/3 directional valve: which ports are joined in each spool position, and does the piston follow the pump flow?
// node tools/tests/catalogue/dcv_check.js   (THREE: npm i three@0.147 in the repo)
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '../../..'), vm = require('vm');
const ctx = vm.createContext({ console }); ctx.window = ctx; ctx.self = ctx; const run = (f) => vm.runInContext(fs.readFileSync(f, 'utf8'), ctx); run((process.env.THREE || R + '/node_modules/three') + '/build/three.js'); vm.runInContext('THREE.ColorManagement.legacyMode=false', ctx); run(R + '/src/model.js'); const { THREE, P2G } = vm.runInContext('({THREE,P2G})', ctx);
const D = JSON.parse(fs.readFileSync(R + '/examples/directional-valve.json')), b = P2G.build(THREE, D), C = P2G.DCV; let bad = 0; const ok = (n, v) => { console.log(v ? 'ok ' : 'BAD', n); if (!v) bad++; };
const meet = (a, c) => Math.min(a[1], c[1]) - Math.max(a[0], c[0]) > 1e-6;
function joined(s) { const d = s * C.shift, set = new Set(), gr = (n) => [C.grooves[n] - C.gw, C.grooves[n] + C.gw]; for (const n in C.necks) { const r = C.necks[n].map((e) => e + d), hit = Object.keys(C.grooves).filter((g) => meet(r, gr(g))); hit.forEach((a) => hit.forEach((c) => a < c && set.add(a[0] + '-' + c[0]))); }
  const bore = Object.keys(C.grooves).filter((g) => C.holes.some((h) => meet([h + d - C.hr, h + d + C.hr], gr(g)))); bore.forEach((a) => bore.forEach((c) => a[0] < c[0] && set.add(a[0] + '-' + c[0]))); return [...set].sort().join(' '); }
ok('centre: only P-T  (' + joined(0) + ')', joined(0) === 'P-T'); ok('left solenoid: P-A, B-T  (' + joined(1) + ')', joined(1) === 'A-P B-T'); ok('right solenoid: P-B, A-T  (' + joined(-1) + ')', joined(-1) === 'A-T B-P');
const L = C.last, X = L.X; ok('piston reaches the full stroke ' + Math.max(...X).toFixed(4), Math.abs(Math.max(...X) - L.stroke) < 1e-4); ok('piston is home at the end', X[X.length - 2] < 1e-4);
ok('return is faster by the area ratio: ' + (L.sr / L.se).toFixed(3) + ' = ' + L.ratio.toFixed(3), Math.abs(L.sr / L.se - L.ratio) < 0.003);
ok('piston stands still in the centre position', X.every((x, i) => !i || L.sp[i] !== 0 || Math.abs(x - X[i - 1]) < 1e-9));
const ends = {}; b.clips.forEach((c) => c.tracks.forEach((t) => { const m = t.times.length; for (let i = 1; i < m; i++) if (!(t.times[i] > t.times[i - 1])) { ok('times rise ' + t.name, false); break; } if (t.values.some((v) => !isFinite(v))) ok('numbers ' + t.name, false);
  if (/position/.test(t.name)) { const o = b.root.getObjectByProperty('uuid', t.name.split('.')[0]), k = o.name.replace(/ \d+$/, ''); (ends[k] = ends[k] || []).push([[...t.values.slice(0, 3)], [...t.values.slice(-3)]]); } }));
// the loop closes: at the end every dot stands where a dot of the same row stood at the start
ok('loop closes without a jump', Object.entries(ends).every(([k, l]) => { const g = l.every(([, e]) => l.some(([a]) => Math.hypot(a[0] - e[0], a[1] - e[1], a[2] - e[2]) < 0.003)); if (!g) console.log('   jump in', k); return g; }));
ok('no builder warnings ' + JSON.stringify(b.warnings), !b.warnings.length); process.exit(bad ? 1 : 0);
