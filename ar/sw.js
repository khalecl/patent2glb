// Keeps the AR models on the phone: the first visit downloads a model, later visits open it from the phone (also offline).
const C = 'p2g-ar-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  const model = u.origin === location.origin && u.pathname.endsWith('/model.glb');
  const lib = u.hostname === 'cdn.jsdelivr.net';
  const page = u.origin === location.origin && !u.pathname.endsWith('.usdz') && !model;
  if (model || lib) {          // cache first: the file name carries a version (?v=...), so a rebuilt model is a new entry
    e.respondWith(caches.open(C).then(async (c) => {
      const hit = await c.match(e.request); if (hit) return hit;
      const net = await fetch(e.request);
      if (net.ok) {
        if (model) (await c.keys()).forEach((k) => { const ku = new URL(k.url); if (ku.pathname === u.pathname && ku.search !== u.search) c.delete(k); });
        c.put(e.request, net.clone());
      }
      return net;
    }));
  } else if (page) {           // network first so text updates arrive; the saved copy is used when there is no connection
    e.respondWith(fetch(e.request).then((net) => { if (net.ok) { const cp = net.clone(); caches.open(C).then((c) => c.put(e.request, cp)); } return net; })
      .catch(() => caches.match(e.request, { ignoreSearch: true })));
  }
});
