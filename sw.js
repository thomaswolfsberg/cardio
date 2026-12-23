// Offline-cache for cardio-appen. Sletter kun sine egne lagre (navne, der begynder med "cardio-"),
// aldrig Gym-appens eller de andre apps' på thomaswolfsberg.github.io.
const CACHE = 'cardio-v0.2.0';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'fit.js', 'zoner.js', 'profil.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('cardio-') && x !== CACHE).map(x => caches.delete(x)))));
  self.clients.claim();
});
// Som Gym-appen: hent fra nettet først, brug lageret uden net. Kald til Garmin-funktionen (POST) gemmes ikke.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
