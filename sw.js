const CACHE = 'salas-shell-v0.2.0-pages-1';
const shell = ['./','./index.html','./manifest.json','./assets/icons/icon.svg','./css/variables.css','./css/styles.css','./css/components.css','./css/responsive.css','./css/admin.css','./css/visual.css','./js/app.js','./js/config.js','./js/auth.js','./js/github.js','./js/storage.js','./js/router.js','./js/utils.js','./js/validators.js','./js/services/tournaments.js','./js/ui/icons.js','./js/ui/components.js','./js/ui/pages.js','./js/ui/sports.js','./js/ui/demo.js','./assets/images/court.svg'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE)
    .then(cache => cache.addAll(shell.map(path => new Request(path, {cache:'reload'}))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key.startsWith('salas-shell-') && key !== CACHE).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.includes('/data/') || request.headers.has('Authorization')) return;
  event.respondWith(fetch(request, {cache:'no-cache'}).then(response => {
    if (response.ok) {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE).then(cache => cache.put(request, copy)));
    }
    return response;
  }).catch(() => caches.open(CACHE).then(cache => cache.match(request)).then(cached => cached || Response.error())));
});
