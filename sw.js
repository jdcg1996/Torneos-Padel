const CACHE='salas-shell-v0.6.0-09bb';
const shell=['./','./index.html','./manifest.json','./assets/icons/icon.svg','./assets/icons/icon-192.png','./assets/icons/icon-512.png','./assets/images/court.svg','./css/variables.css','./css/styles.css','./css/components.css','./css/responsive.css','./css/admin.css','./css/visual.css','./js/app.js','./js/config.js','./js/auth.js','./js/firebase.js','./js/storage.js','./js/router.js','./js/utils.js','./js/validators.js','./js/services/tournaments.js','./js/services/firebase-storage.js','./js/ui/icons.js','./js/ui/components.js','./js/ui/pages.js','./js/ui/sports.js'];
shell.push('./js/services/pairs.js','./js/services/tournament-management.js','./js/ui/tournament-admin.js');
shell.push('./js/services/divisions.js','./js/ui/divisions.js','./js/division-controller.js');
shell.push('./js/availability-controller.js','./js/services/availability.js','./js/services/time-intervals.js','./js/services/schedule-validation.js','./js/ui/availability.js','./css/availability.css');
shell.push('./js/scheduling-controller.js','./js/services/match-scheduling.js');
shell.push('./js/results-controller.js','./js/services/match-results.js');
shell.push('./js/services/standings.js','./js/ui/standings.js','./css/standings.css');
shell.push('./js/services/knockout.js','./js/services/knockout-scheduling.js','./js/ui/knockout.js','./css/knockout.css');
const allowed=new Set(shell.map(p=>new URL(p,self.registration.scope).href));
self.addEventListener('install',event=>{
 const install=caches.open(CACHE)
  .then(cache=>cache.addAll(shell.map(path=>new Request(path,{cache:'reload'}))))
  .then(()=>self.skipWaiting());
 event.waitUntil(install);
});
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('salas-shell-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET'||request.headers.has('Authorization')||!allowed.has(request.url))return;
 event.respondWith(fetch(request,{cache:'no-cache'}).then(response=>{
  if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(request,copy))}
  return response;
 }).catch(()=>caches.open(CACHE).then(cache=>cache.match(request)).then(cached=>cached||Response.error())));
});
