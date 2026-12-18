import {navigation,home,tournamentList,detail,sectionLanding,sections,tabs} from './ui/pages.js';
import {Modal,ErrorState} from './ui/components.js';
import {Session} from './auth.js';
import {LocalStore} from './storage.js';
import {FirebaseStore} from './services/firebase-storage.js';
import {isLocal} from './config.js';
import {route,navigate} from './router.js';
import {escapeHtml as esc,formatDate,id} from './utils.js';
import {newTournament,upsert} from './services/tournaments.js';
const session=new Session(), main=document.querySelector('main'), dialog=document.querySelector('#dialog'), rootButton=document.querySelector('#root'), status=document.querySelector('#status');
let cursor=null, pairNames={}, store, config, documentData, revision, pending=false, loadNumber=0, lastCommit=null, staged=null;
const notify=(message,error=false)=>{status.textContent=message;status.className=error?'error':''};
const fail=e=>notify(e.message||'Se produjo un error',true);
const configured=()=>Boolean(config?.github?.owner&&config?.github?.repo);
const localMode=isLocal()&&new URLSearchParams(location.search).get('local')==='1';
function selectStore(){store=localMode?new LocalStore(localStorage,fetch,session):new FirebaseStore(session)}
async function load(){if(store){const result=await store.read('torneos');documentData=result.doc;revision=result.revision;cursor=result.next??null}else{const r=await fetch('./data/torneos.json',{cache:'no-store'});if(!r.ok)throw Error('No se pudieron cargar los torneos');const {parseDocument}=await import('./validators.js');documentData=parseDocument(await r.text(),'torneos');revision=null}}
async function loadNames(){if(!documentData.torneos.some(t=>t.partidos.length))return;try{let data;if(store)data=(await store.read('jugadores')).doc;else{const r=await fetch('./data/jugadores.json',{cache:'no-store'});if(!r.ok)return;data=await r.json()}const players=new Map((data.jugadores??[]).map(p=>[p.id,p.nombre]));pairNames=Object.fromEntries((data.parejas??[]).map(p=>[p.id,(p.jugadores??[]).map(id=>players.get(id)??'Jugador pendiente').join(' / ')]))}catch{pairNames={}}}
const labels={borrador:'Borrador',proximo:'Próximo',activo:'En curso',finalizado:'Finalizado'};
const button=(text,action,extra='')=>'<button data-action="'+action+'" '+extra+'>'+text+'</button>';
let filter='todos', selected=null, previousList='';
function visibleTournaments(){return documentData.torneos.filter(t=>session.isRoot||t.estado!=='borrador'||t.demostracion)}
function renderPage(){if(!documentData)return;const r=route(location.hash),ts=visibleTournaments();
if(r.name==='detalle')selected=r.id;
document.querySelector('.nav-more').open=false;
const current=r.name==='detalle'?(r.tab&&r.tab!=='resumen'?r.tab:'torneos'):r.name;
const nav=navigation(current);document.querySelector('#primary').innerHTML=nav;document.querySelector('#mobile-nav').innerHTML=navigation(current,true);
rootButton.textContent=session.isRoot?'● Root activo':'Acceso root';
if(r.name==='inicio'){main.innerHTML=home(ts,pairNames);return}
if(r.name==='torneos'||r.name==='historico'){main.innerHTML=tournamentList(ts,filter,r.name==='historico');return}
if(r.name==='detalle'){const t=ts.find(x=>x.id===r.id);main.innerHTML=t?(session.isRoot?'<div class="admin-bar">'+button('Editar torneo','edit','class="secondary" data-id="'+esc(t.id)+'"')+'<a href="#/admin/torneos">Administrar</a></div>':'')+detail(t,r.tab??'resumen',pairNames):ErrorState('Torneo no encontrado');return}
if(['calendario','resultados','clasificaciones','eliminatorias'].includes(r.name)){const t=ts.find(x=>x.id===selected);main.innerHTML=t?detail(t,r.name,pairNames):sectionLanding(r.name,ts);return}
if(r.name==='admin'||r.name==='adminTorneos'){
if(!session.isRoot){main.innerHTML='<div class="stack"><h1>Acceso root</h1><p class="muted">Inicia sesión para administrar.</p>'+button('Acceder','login')+'</div>';return}
main.innerHTML='<div class="stack"><div><p class="eyebrow admin-mode">Modo administrador</p><h1>Administración</h1></div><p class="notice">'+(session.mode==='local'?'Modo desarrollo · cambios solo en este navegador.':'Sesión Firebase · guardado automático.')+'</p><div class="admin-bar"><a class="button secondary" href="#/admin/torneos">Gestionar torneos</a>'+button('Consultar conexión','connection','class="secondary"')+button('Cerrar sesión','logout','class="secondary"')+'</div>'+
(r.name==='adminTorneos'?'<section class="stack"><div class="section-head"><h2>Torneos</h2>'+button('Crear torneo','create')+'</div><div class="grid">'+documentData.torneos.map(t=>'<article class="card"><h3>'+esc(t.nombre)+'</h3><p class="muted">'+esc(labels[t.estado])+'</p><div class="actions">'+button('Editar','edit','class="secondary" data-id="'+esc(t.id)+'"')+'<a href="#/torneos/'+encodeURIComponent(t.id)+'/resumen">Consultar</a></div></article>').join('')+'</div></section>':'<a class="button" href="#/admin/torneos">Gestionar torneos</a>')+
'<p class="muted">Los cambios se guardan al aplicar el formulario.</p>';return}
main.innerHTML=ErrorState('Página no encontrada')+'<a href="#/inicio">Ir a inicio</a>'}
function render(){renderPage();if(cursor&&['inicio','torneos','historico','adminTorneos'].includes(route(location.hash).name))main.insertAdjacentHTML('beforeend',button('Cargar más torneos','more','class="secondary"'))}
async function more(){const page=await store.read('torneos',cursor);documentData.torneos.push(...page.doc.torneos);Object.assign(revision.revisions,page.revision.revisions);Object.assign(revision.original,page.revision.original);cursor=page.next;render()}
function modal(html){dialog.innerHTML=html.replace(/<h2>/,'<h2 id="dialog-title">');dialog.showModal()}
function close(){dialog.close();dialog.innerHTML=''}
function login(){if(session.isRoot){navigate('admin');return}if(localMode){session.startLocal();notify('Sesión local iniciada');navigate('admin');return}
modal('<h2>Acceso root</h2><form id="login-form"><label>Usuario<input name="username" required autocomplete="username"></label><label>Contraseña<input name="password" type="password" required autocomplete="current-password"></label><label><input id="show-password" type="checkbox" style="width:auto"> Mostrar contraseña</label><p class="error-text" id="modal-error"></p><div class="actions"><button>Iniciar sesión</button>'+button('Cancelar','close','type="button" class="secondary"')+'</div></form>')}
document.addEventListener('change',e=>{if(e.target.id==='show-password'){const p=document.querySelector('[name=password]');p.type=e.target.checked?'text':'password'}});
function edit(t){session.require(session.mode);modal('<h2>'+(t?'Editar torneo':'Crear torneo')+'</h2><form id="tournament-form" class="admin-form" data-id="'+esc(t?.id??'')+'"><label>Nombre<input name="nombre" maxlength="120" required value="'+esc(t?.nombre??'')+'"></label><label>Inicio<input name="inicio" type="date" required value="'+esc(t?.inicio??'')+'"></label><label>Fin<input name="fin" type="date" required value="'+esc(t?.fin??'')+'"></label><label>Estado<select name="estado">'+Object.entries(labels).map(([v,n])=>'<option value="'+v+'" '+((t?.estado??'borrador')===v?'selected':'')+'>'+n+'</option>').join('')+'</select></label><p id="modal-error" class="error-text"></p><div class="actions"><button>Aplicar</button>'+button('Cancelar','close','type="button" class="secondary"')+'</div></form>')}
rootButton.addEventListener('click',()=>{try{login()}catch(e){fail(e)}});
document.addEventListener('click',async e=>{const f=e.target.closest('[data-filter]');if(f){filter=f.dataset.filter;render();return}const v=e.target.closest('[data-view]');if(v){document.querySelectorAll('[data-view]').forEach(x=>x.setAttribute('aria-pressed',String(x===v)));const court=document.querySelector('#court-view'),matches=document.querySelector('#match-list');if(court)court.hidden=v.dataset.view!=='pistas';if(matches)matches.hidden=v.dataset.view==='pistas';return}const b=e.target.closest('[data-action]');if(!b)return;try{switch(b.dataset.action){case 'more':b.disabled=true;await more();break;case 'close':close();break;case 'login':login();break;case 'logout':if((pending||staged)&&!confirm('Hay cambios pendientes de publicar o guardar. ¿Cerrar sesión?'))return;await session.logout();pending=false;lastCommit=null;staged=null;selectStore();await load();notify('Sesión cerrada');navigate('inicio');render();break;case 'create':edit(null);break;case 'edit':edit(documentData.torneos.find(t=>t.id===b.dataset.id));break;case 'connection':notify(localMode?'Almacenamiento local disponible.':'Firebase configurado. Comprueba el estado al guardar.');break;break}}catch(err){fail(err)}});
document.addEventListener('submit',async e=>{const f=e.target;if(!['login-form','tournament-form'].includes(f.id))return;e.preventDefault();const error=f.querySelector('#modal-error');error.textContent='';try{const fields=Object.fromEntries(new FormData(f));if(f.id==='login-form'){const submit=f.querySelector('button');submit.disabled=true;submit.textContent='Iniciando sesión…';try{await session.login(fields.username,fields.password);close();selectStore();await load();await loadNames();notify('Sesión root iniciada');navigate('admin');render()}finally{submit.disabled=false;submit.textContent='Iniciar sesión'}}else{session.require(session.mode);const old=documentData.torneos.find(t=>t.id===f.dataset.id);const t=old?{...old,...fields}:newTournament(fields);t.auditoria=[...(t.auditoria??[]),{id:id(),fecha:new Date().toISOString(),accion:old?'editar':'crear',actor:'root'}];const next=upsert(documentData,t);const submit=f.querySelector('button');submit.disabled=true;notify('Guardando…');const result=await store.write('torneos',next,revision);revision=result.revision;documentData=next;pending=false;close();notify(localMode?'Guardado localmente.':'Guardado correctamente en Firestore.');render()}}catch(err){error.textContent=err.message}finally{const submit=f.querySelector('button');if(submit)submit.disabled=false}});
window.addEventListener('hashchange',render);
window.addEventListener('beforeunload',e=>{if(pending||staged){e.preventDefault();e.returnValue=''}});
async function start(){try{
selectStore();if(!localMode){let ready=false;await session.observe(()=>{if(ready){selectStore();load().then(loadNames).then(render).catch(fail)}});ready=true}
await load();await loadNames();render();if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
}catch(e){fail(e);main.innerHTML='<h1>No se pudo iniciar la aplicación</h1><p>Comprueba la conexión y la configuración de Firebase.</p>'}}
start();





