// Finanças Madu & Vini — funciona offline. Não guarda dados financeiros: só os arquivos do app.
const CACHE = 'fmv-6cbca718c7';
const APP = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png', './config.js', './fb/firebase-app-compat.js', './fb/firebase-auth-compat.js', './fb/firebase-firestore-compat.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(APP)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('fmv-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || /frankfurter/.test(u.hostname)) return; // cotação: sempre da internet
  if (u.origin === location.origin) {
    if (u.pathname.endsWith('/version.json')) return; // sempre da internet
    const nav = e.request.mode === 'navigate' || u.pathname.endsWith('/') || u.pathname.endsWith('/index.html') || u.pathname.endsWith('/config.js');
    if (nav) { // tela do app: busca a versão nova primeiro; sem internet (ou > 4 s), usa a cópia salva
      e.respondWith(caches.open(CACHE).then(async c => {
        const key = u.pathname.endsWith('/config.js') ? './config.js' : './index.html';
        const net = fetch(e.request, { cache: 'no-store' }).then(r => { if (r && r.ok) c.put(key, r.clone()); return r; });
        const lento = new Promise(res => setTimeout(res, 4000, null));
        const r = await Promise.race([net.catch(() => null), lento]);
        return r || (await c.match(key, { ignoreSearch: true })) || (await net.catch(() => null)) || new Response('Sem internet e sem cópia salva.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      }));
      return;
    }
    // demais arquivos (ícones, Firebase): abre com o que está salvo e atualiza em segundo plano
    e.respondWith(caches.open(CACHE).then(async c => {
      const key = e.request;
      const hit = await c.match(key, { ignoreSearch: true });
      const net = fetch(e.request).then(r => { if (r && r.ok) c.put(key, r.clone()); return r; }).catch(() => null);
      return hit || (await net) || new Response('Sem internet e sem cópia salva.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }));
  } else if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.open(CACHE + '-fontes').then(async c => (await c.match(e.request)) || fetch(e.request).then(r => { c.put(e.request, r.clone()); return r; }).catch(() => new Response('', { status: 504 }))));
  }
});
