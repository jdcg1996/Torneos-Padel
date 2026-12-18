const CACHE='salas-shell-v2';
const shell=['./','./index.html','./manifest.json','./assets/icons/icon.svg','./css/variables.css','./css/styles.css','./css/components.css','./css/responsive.css','./css/admin.css','./css/visual.css','./js/app.js','./js/config.js','./js/auth.js','./js/github.js','./js/storage.js','./js/router.js','./js/utils.js','./js/validators.js','./js/services/tournaments.js','./js/ui/icons.js','./js/ui/components.js','./js/ui/pages.js','./js/ui/sports.js','./js/ui/demo.js','./assets/images/court.svg'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(shell))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('salas-shell-')&&k!==CACHE).map(k=>caches.delete(k))))));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==self.location.origin||u.pathname.includes('/data/')||r.headers.has('Authorization'))return;e.respondWith(fetch(r).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(r,copy))}return res}).catch(()=>caches.match(r).then(v=>v||Response.error()))) });



