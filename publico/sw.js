/* Casa de Nazaré: abre mesmo sem internet. Página sempre tenta a versão nova primeiro. */
const CACHE = 'casa-v5';
const ARQUIVOS = ['/', '/index.html', '/mapa3d.js', '/vendor/three.module.min.js', '/manifest.webmanifest', '/icones/icone-192.png', '/icones/icone-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match('/index.html'))));
});
