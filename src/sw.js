// Fresh pages first; the last copy you opened when there is no connection. Styles and scripts have their version in the address, so a saved
// one is always the right one; without a connection, an older page takes the newest ones that are here.
const V = 'mondovelle-__V__', BASE = '__BASE__', KEEP = 'mondovelle-pages', PICS = 'mondovelle-photos';
const trim = (name, max) => caches.open(name).then(c => c.keys().then(k => Promise.all(k.slice(0, Math.max(0, k.length - max)).map(x => c.delete(x)))));
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(KEEP).then(c => c.addAll([BASE + '/', BASE + '/games/', BASE + '/tools/'])).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => ![V, KEEP, PICS].includes(n)).map(n => caches.delete(n)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('.php')) return;
  const asset = /\/(assets|js)\//.test(u.pathname), pic = /\/photos\//.test(u.pathname), box = asset ? V : pic ? PICS : KEEP;
  const get = () => fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(box).then(b => b.put(e.request, c)).then(() => asset || trim(box, pic ? 90 : 40))); } return r; });
  e.respondWith(asset || pic ? caches.match(e.request).then(h => h || get().catch(() => caches.match(e.request, { ignoreSearch: true }))) : get().catch(() => caches.match(e.request, { ignoreSearch: true }).then(h => h || caches.match(BASE + '/'))));
});
