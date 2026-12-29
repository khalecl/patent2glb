/* Living fire, gas and liquids in the normal 3D view of the AR pages (Google's model-viewer). Hand-written file (make_ar.py does not write it).
   The files for the phone camera cannot hold them: they keep the simple shapes. live(mv, real metres of one metre in the viewer) after the viewer's 'load' event -> {flames, puffs, stop} or null. */
const ROOT = new URL('../', import.meta.url).href, V3 = 'https://cdn.jsdelivr.net/npm/three@0.174.0/build/three.module.min.js', LAYER = 7;   // the same three.js version as inside model-viewer 4.1.0
export async function live(mv, unit) {
  const key = Object.getOwnPropertySymbols(mv).find((s) => s.description === 'scene'), S = key && mv[key]; if (!S || !S.camera || !S.queueRender) return null;
  const P2G = (window.P2G = window.P2G || {}); P2G.propBase = P2G.propBase || ROOT + 'props/';
  const [THREE] = await Promise.all([import(V3), P2G.fxTag ? 0 : new Promise((ok, no) => { const s = document.createElement('script'); s.src = ROOT + 'src/fx.js'; s.onload = ok; s.onerror = () => no(new Error('fx.js')); document.head.append(s); })]);
  const n = P2G.fxTag(THREE, S, S.animations || (S.animationsByName && [...S.animationsByName.values()]) || []); let liquid = 0; S.traverse((o) => { if (o.isMesh && o.material && !Array.isArray(o.material) && P2G.fxLiquidKind(o)) liquid++; });
  if (!n.flames && !n.puffs && !liquid) return null;
  P2G.fxOn(THREE, S, { keep: true, layer: LAYER, unit: unit || 1, gain: 1.45, order: 1000 }); S.camera.layers.enable(LAYER);   // 1000 = the order the viewer gives to see-through parts; own layer: the pictures throw no square shadows
  // the viewer draws only when something changes, so ask for up to 30 pictures a second while it can be seen; a slow phone gets fewer, so it stays easy to use
  const E = customElements.get('model-viewer'); if (E && E.minimumRenderScale < 0.5) E.minimumRenderScale = 0.5;   // do not let the picture become too coarse
  let on = true, seen = true, last = 0, prev = 0, asked = false, cost = 16; const io = new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; }); io.observe(mv);
  const loop = (t) => { if (!on) return; requestAnimationFrame(loop); if (asked) cost += (Math.min(t - prev, 400) - cost) * 0.2; asked = false; prev = t; if (!seen || document.hidden || t - last < Math.max(31, Math.min(250, cost * 2)) || mv.closest('.man')) return; last = t; asked = true; S.queueRender(); }; requestAnimationFrame(loop);
  return { ...n, liquid, stop() { on = false; io.disconnect(); } };
}
