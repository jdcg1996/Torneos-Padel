const CACHE='salas-shell-v0.1.1-firebase';
const shell=['./','./index.html','./manifest.json','./assets/icons/icon.svg','./assets/icons/icon-192.png','./assets/icons/icon-512.png','./assets/images/court.svg','./css/variables.css','./css/styles.css','./css/components.css','./css/responsive.css','./css/admin.css','./css/visual.css','./js/app.js','./js/config.js','./js/auth.js','./js/firebase.js','./js/storage.js','./js/router.js','./js/utils.js','./js/validators.js','./js/services/tournaments.js','./js/services/firebase-storage.js','./js/ui/icons.js','./js/ui/components.js','./js/ui/pages.js','./js/ui/sports.js','./js/ui/demo.js'];
const allowed=new Set(shell.map(p=>new URL(p,self.registration.scope).href));
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(shell.map(path=>new Request(path,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('salas-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const r=e.request;
 if(r.method!=='GET'||r.headers.has('Authorization')||!allowed.has(r.url))return;
 e.respondWith(fetch(r).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(r,copy))}return res}).catch(()=>caches.match(r).then(v=>v||Response.error())));
});
