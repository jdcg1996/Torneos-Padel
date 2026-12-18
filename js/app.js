import {navigation,home,tournamentList,detail,sectionLanding,recentResults} from './ui/pages.js';
import {ErrorState,ConfirmDialog} from './ui/components.js';
import {adminList,adminDetail,tournamentForm,formFields,pairForm,pairRows,updateSuggestions,consentForm} from './ui/tournament-admin.js';
import {isAvailabilityTab,availabilityRender,installAvailability} from './availability-controller.js';
import {Session} from './auth.js';
import {LocalStore} from './storage.js';
import {FirebaseStore,publicProjection,publicView,approvedPairs,prepareTournament} from './services/firebase-storage.js';
import {isLocal} from './config.js';
import {route,navigate} from './router.js';
import {escapeHtml as e,id} from './utils.js';
import {createTournament,duplicateTournament,checkSettings,validateSettings,transition,referencedTournament,isPublished,defaults,upgradeTournament,validateManagedTournament} from './services/tournament-management.js';
import {savePair,deletePair,setPairConsent} from './services/pairs.js';
import {divisionController} from './division-controller.js';
import {resultsController} from './results-controller.js';
import {schedulingController} from './scheduling-controller.js';
import {publicDivisions,publicGroups} from './services/firebase-storage.js';
import {standingsScreen,installStandings} from './ui/standings.js';
import {installKnockout} from './ui/knockout.js';
import {reconcileBrackets} from './services/knockout.js';
import {revalidateKnockoutSchedules} from './services/knockout-scheduling.js';
const session=new Session(),main=document.querySelector('main'),dialog=document.querySelector('#dialog'),root=document.querySelector('#root'),status=document.querySelector('#status');
const local=isLocal()&&new URLSearchParams(location.search).get('local')==='1';
const button=(label,action)=>'<button data-action="'+action+'">'+e(label)+'</button>';
let store,data={torneos:[]},revision,cursor=null,selected=null,filter='todos',confirmation=null,noticeTimer;
function notify(s,error=false){clearTimeout(noticeTimer);status.textContent=s;status.className=error?'error':'';noticeTimer=setTimeout(()=>{status.textContent=''},5000)}
function modal(html){dialog.innerHTML=html;const title=dialog.querySelector('h2');if(title){title.id='dialog-title';dialog.setAttribute('aria-labelledby','dialog-title')}dialog.showModal()}
function close(){dialog.close();dialog.innerHTML='';confirmation=null}
function choose(){const q=new URLSearchParams(location.search),demo=q.get('standings')==='initial'?'standings-initial':q.get('standings')==='1'?'standings':q.get('scheduling')==='1'?'scheduling':q.get('availability')==='1'?'availability':q.get('divisions')==='1'?'divisions':'';store=local?new LocalStore(localStorage,(url,options)=>fetch(url==='./data/torneos.json'?(demo?'./tests/fixtures/'+demo+'-demo.json':'./tests/fixtures/torneos-demo.json'):url,options),session):new FirebaseStore(session);if(local&&demo)store.prefix='salas:'+demo+'-demo:'}
async function load(){const result=await store.read('torneos');data=result.doc;revision=result.revision;cursor=result.next??null}
async function more(){const page=await store.read('torneos',cursor);data.torneos.push(...page.doc.torneos);Object.assign(revision.revisions,page.revision.revisions);Object.assign(revision.original,page.revision.original);cursor=page.next;render()}
const find=id=>data.torneos.find(t=>t.id===id);
const preparedPublic=new WeakMap();
function visible(){return data.torneos.filter(t=>isPublished(t)&&!t.demostracion).map(t=>{
 if(!session.isRoot&&!local)return t;
 if(preparedPublic.has(t))return preparedPublic.get(t);
 const prepared=prepareTournament(t),p=publicProjection(prepared);
 const view=p?publicView(p,Object.values(approvedPairs(t)),Object.values(publicDivisions(t)).map(d=>({...d,grupos:d.grupoIds.map(id=>publicGroups(t)[d.id+'/'+id]).filter(Boolean)}))):null;
 preparedPublic.set(t,view);return view;
}).filter(Boolean)}
function render(){
 const r=route(location.hash),ts=visible();if(r.name==='detalle')selected=r.id;
 document.querySelector('.nav-more').open=false;
 const nav=r.name==='detalle'?'torneos':r.name;
 document.querySelector('#primary').innerHTML=navigation(nav);
 document.querySelector('#mobile-nav').innerHTML=navigation(nav,true);
 root.textContent=session.isRoot?'Administración':'Iniciar sesión';
 if(['admin','adminTorneos','adminDetalle'].includes(r.name)){
  if(!session.isRoot){main.innerHTML='<h1>Administración</h1>'+button('Iniciar sesión','login');return}
  if(r.name==='adminDetalle'&&r.tab==='resultados'){const t=find(r.id);main.innerHTML=t?resultsCtl.screen(t):ErrorState('Torneo no encontrado');return}
  if(r.name==='adminDetalle'&&r.tab==='eliminatorias'){const t=find(r.id);main.innerHTML=t?knockoutCtl.screen(t):ErrorState('Torneo no encontrado');return}
  if(r.name==='adminDetalle'&&r.tab==='clasificaciones'){const t=find(r.id);main.innerHTML=t?'<a href="#/admin/torneos">Torneos</a><h1>'+e(t.nombre)+'</h1><nav class="tabs"><a href="#/admin/torneos/'+encodeURIComponent(t.id)+'/resultados">Resultados</a><a aria-current="page">Clasificaciones</a><a href="#/admin/torneos/'+encodeURIComponent(t.id)+'/eliminatorias">Eliminatorias</a></nav>'+standingsScreen(t,{admin:true}):ErrorState('Torneo no encontrado');return}
  if(r.name==='adminDetalle'&&r.tab==='planificacion'){const t=find(r.id);main.innerHTML=t?schedulingCtl.screen(t):ErrorState('Torneo no encontrado');return}
  if(r.name==='adminTorneos'){main.innerHTML=adminList(data.torneos)+(cursor?button('Cargar más','more'):'');return}
  if(r.name==='adminDetalle'){const t=find(r.id);main.innerHTML=t?(isAvailabilityTab(r.tab)?availabilityRender(t,r.tab):r.tab==='divisiones'?'<div class="stack"><a href="#/admin/torneos">← Torneos</a><h1>'+e(t.nombre)+'</h1><nav class="tabs"><a href="#/admin/torneos/'+encodeURIComponent(t.id)+'/parejas">Parejas</a><a href="#/admin/torneos/'+encodeURIComponent(t.id)+'/divisiones">Divisiones</a><a href="#/admin/torneos/'+encodeURIComponent(t.id)+'/configuracion">Configuración</a><a href="#/admin/torneos/'+encodeURIComponent(t.id)+'/disponibilidades">Disponibilidades</a><a href="#/admin/torneos/'+encodeURIComponent(t.id)+'/pistas">Pistas</a><a href="#/admin/torneos/'+encodeURIComponent(t.id)+'/horarios">Horarios</a><a href="#/admin/torneos/'+encodeURIComponent(t.id)+'/planificacion">Planificación</a><a href="#/admin/torneos/'+encodeURIComponent(t.id)+'/resultados">Resultados</a><a href="#/admin/torneos/'+encodeURIComponent(t.id)+'/eliminatorias">Eliminatorias</a></nav>'+divisionCtl.screen(t)+'</div>':adminDetail(t,r.tab)):ErrorState('Torneo no encontrado');return}
  main.innerHTML='<div class="stack"><h1>Administración</h1><p class="notice">'+(local?'Sesión local de desarrollo':'Sesión de Firebase')+'</p><div class="actions"><a class="button" href="#/admin/torneos">Gestionar torneos</a>'+button('Cerrar sesión','logout')+'</div></div>';return
 }
 if(r.name==='inicio')main.innerHTML=home(ts)+recentResults(ts);
 else if(r.name==='torneos'||r.name==='historico')main.innerHTML=tournamentList(ts,filter,r.name==='historico');
 else if(r.name==='detalle'){const t=ts.find(x=>x.id===r.id);main.innerHTML=t?detail(t,r.tab??'resumen'):ErrorState('Torneo no encontrado')}
 else if(['calendario','resultados','clasificaciones','eliminatorias'].includes(r.name)){const t=ts.find(x=>x.id===selected);main.innerHTML=t?detail(t,r.name):sectionLanding(r.name,ts)}
 else main.innerHTML=ErrorState('Página no encontrada');
 if(cursor&&['inicio','torneos','historico'].includes(r.name))main.insertAdjacentHTML('beforeend',button('Cargar más','more'));
}
async function save(t){
 session.require(session.mode);
  t=prepareTournament({...revalidateKnockoutSchedules(reconcileBrackets(upgradeTournament(t))),updatedAt:new Date().toISOString(),auditoria:[...(t.auditoria??[]),{id:id(),fecha:new Date().toISOString(),accion:find(t.id)?'actualizar':'crear',actor:'administracion'}]});
 validateManagedTournament(t);
 const old=find(t.id),next={...data,torneos:old?data.torneos.map(x=>x.id===t.id?t:x):[...data.torneos,t]};
 const result=await store.write('torneos',next,revision);revision=result.revision;data=next;
}
function login(){
 if(session.isRoot){navigate('admin');return}
 if(local){session.startLocal();if(route(location.hash).name!=='adminDetalle')navigate('admin');render();return}
 modal('<h2>Iniciar sesión</h2><form id="login-form" class="admin-form"><label>Usuario<input name="username" required autocomplete="username"></label><label>Contraseña<input name="password" type="password" required autocomplete="current-password"></label><p id="modal-error" class="error-text" role="alert"></p><div class="actions"><button>Iniciar sesión</button><button type="button" data-action="close">Cancelar</button></div></form>');
}
function currentAdmin(){return find(route(location.hash).id)}
installStandings({find,findPublic:id=>visible().find(t=>t.id===id),save,render,notify});
const knockoutCtl=installKnockout({find,save,render,notify,session});
root.addEventListener('click',()=>{if(session.isRoot)navigate('admin');else login()});
document.addEventListener('input',ev=>{
 if(ev.target.id==='pending-search'){divisionCtl.filter(ev.target.value);return}
 if(ev.target.id==='pair-search'){const t=currentAdmin();if(t)document.querySelector('#pair-list').innerHTML=pairRows(t,ev.target.value);return}
 const f=ev.target.closest('form');if(!f)return;
 if(f.id==='pair-form'){const t=find(f.dataset.tournament);if(t)updateSuggestions(f,t)}
 if(f.id==='tournament-form'){const v=formFields(f),c=v.configuracion;f.querySelector('#form-review').textContent=[v.nombre,v.inicio+' – '+v.fin,c.competicion,c.duracionMinutos+' min',c.maxPartidosDiarios+' partidos por pareja y día',c.horaInicio+' – '+c.horaFin].join(' · ')}
});
document.addEventListener('click',async ev=>{
 const filterButton=ev.target.closest('[data-filter]');if(filterButton){filter=filterButton.dataset.filter;render();return}
 const view=ev.target.closest('[data-view]');if(view){document.querySelectorAll('[data-view]').forEach(x=>x.setAttribute('aria-pressed',String(x===view)));const c=document.querySelector('#court-view'),m=document.querySelector('#match-list');if(c)c.hidden=view.dataset.view!=='pistas';if(m)m.hidden=view.dataset.view==='pistas';return}
 const b=ev.target.closest('[data-action]');if(!b)return;
 const key=b.dataset.id,t=find(key);
 try{
  if(await divisionCtl.action(b))return;
  switch(b.dataset.action){
   case 'close':close();break;
   case 'login':login();break;
   case 'logout':await session.logout();choose();await load();navigate('inicio');render();notify('Sesión cerrada');break;
   case 'more':await more();break;
   case 'create':session.require(session.mode);modal(tournamentForm());break;
   case 'edit':case 'duplicate':session.require(session.mode);if(!t)throw Error('Torneo no encontrado');modal(tournamentForm(t,b.dataset.action==='duplicate'));break;
   case 'add-pair':session.require(session.mode);if(t){modal(pairForm(t));dialog.querySelector('input').focus()}break;
   case 'edit-pair':{session.require(session.mode);const current=currentAdmin(),p=current?.inscripciones.find(x=>x.id===key);if(!p)throw Error('Pareja no encontrada');modal(pairForm(current,p));break}
   case 'pair-consent':{session.require(session.mode);const current=currentAdmin(),p=current?.inscripciones.find(x=>x.id===key);if(!p)throw Error('Pareja no encontrada');modal(consentForm(current,p));break}
   case 'delete-pair':{session.require(session.mode);const current=currentAdmin();confirmation=async()=>{await save(deletePair(current,key));render();notify('Pareja eliminada')};modal(ConfirmDialog('¿Eliminar esta pareja?'));break}
   case 'delete-tournament':{session.require(session.mode);if(!t||t.estado!=='borrador'||referencedTournament(t))throw Error('Solo se eliminan borradores sin referencias');confirmation=async()=>{if(local){const next={...data,torneos:data.torneos.filter(x=>x.id!==t.id)};revision=(await store.write('torneos',next,revision)).revision;data=next}else{revision=(await store.deleteTournament(t,revision)).revision;data.torneos=data.torneos.filter(x=>x.id!==t.id)}render();notify('Borrador eliminado')};modal(ConfirmDialog('¿Eliminar este borrador?'));break}
   case 'confirm':if(confirmation){b.disabled=true;await confirmation();close()}break;
  }
 }catch(err){notify(err.message,true);if(dialog.open){let p=dialog.querySelector('#modal-error');if(!p){p=document.createElement('p');p.id='modal-error';dialog.append(p)}p.textContent=err.message}b.disabled=false}
});
document.addEventListener('submit',async ev=>{
 const f=ev.target;
 if(['login-form','tournament-form','pair-form','consent-form','state-form','division-form','assign-form','transfer-form','swap-form','rename-group-form'].includes(f.id)||f.matches('.move-form'))ev.preventDefault();
 if(await divisionCtl.submit(f).catch(err=>{const p=f.querySelector('#modal-error');if(p)p.textContent=err.message;else notify(err.message,true);return true}))return;
 if(!['login-form','tournament-form','pair-form','consent-form','state-form'].includes(f.id))return;ev.preventDefault();
 const submit=f.querySelector('button'),error=f.querySelector('#modal-error')??f.querySelector('#state-error');if(error)error.textContent='';submit.disabled=true;
 try{
  if(f.id==='login-form'){const v=Object.fromEntries(new FormData(f));await session.login(v.username,v.password);choose();await load();close();navigate('admin');render();notify('Sesión iniciada');return}
  session.require(session.mode);
  if(f.id==='tournament-form'){
   const fields=formFields(f),errors=validateSettings(fields);
   f.querySelectorAll('[data-error]').forEach(n=>n.textContent=errors[n.dataset.error]??'');
   if(Object.keys(errors).length)throw Error('Revisa los campos indicados');
   const old=find(f.dataset.id),copy=find(f.dataset.copy);
   if(old&&['activo','finalizado','cancelado'].includes(old.estadoGestion??old.estado))throw Error('La configuración de este torneo está cerrada');
   const t=old?checkSettings({...old,...fields,...((fields.configuracion.horaInicio!==old.configuracion.horaInicio||fields.configuracion.horaFin!==old.configuracion.horaFin)?{franjasGenerales:[{inicio:fields.configuracion.horaInicio,fin:fields.configuracion.horaFin}]}:{}),updatedAt:new Date().toISOString()}):copy?duplicateTournament(copy,fields):createTournament(fields);
   await save(t);close();navigate('admin/torneos/'+encodeURIComponent(t.id)+'/parejas');notify('Torneo guardado');render();
  }else if(f.id==='consent-form'){
   await save(setPairConsent(currentAdmin(),f.dataset.id,new FormData(f).has('consent')));close();render();notify('Consentimiento guardado');
  }else if(f.id==='pair-form'){
   const t=find(f.dataset.tournament);if(!t)throw Error('Torneo no encontrado');
   await save(savePair(t,Object.fromEntries(new FormData(f)),f.dataset.id||null));
   if(f.dataset.id){close();render()}else{f.reset();updateSuggestions(f,find(t.id));render();f.querySelector('input').focus();f.querySelector('#pair-feedback').textContent='Pareja guardada. Puedes añadir otra.'}
   notify('Pareja guardada');
  }else{
   const t=find(f.dataset.id),v=Object.fromEntries(new FormData(f));await save(transition(t,v.estado,v.visibilidad));render();notify('Estado guardado');
  }
 }catch(err){if(error)error.textContent=err.message;else notify(err.message,true)}
 finally{submit.disabled=false}
});
installAvailability(main,currentAdmin,save,render,notify);
let lastHash=location.hash;
window.addEventListener('hashchange',()=>{const r=route(location.hash),old=route(lastHash);if(resultsCtl.hasDraft()&&(r.name!=='adminDetalle'||r.tab!=='resultados'||r.id!==old.id)&&!resultsCtl.canLeave()){history.replaceState(null,'',lastHash||'#/inicio');render();return}if(r.name!=='adminDetalle'||r.tab!=='resultados'||r.id!==old.id)resultsCtl.reset();if(schedulingCtl.hasDraft()&&(r.name!=='adminDetalle'||r.tab!=='planificacion'||r.id!==old.id)&&!schedulingCtl.canLeave()){history.replaceState(null,'',lastHash||'#/inicio');render();return}if(r.name!=='adminDetalle'||r.tab!=='planificacion'||r.id!==old.id)schedulingCtl.reset();if(divisionCtl.hasDraft()&&(r.name!=='adminDetalle'||r.tab!=='divisiones'||r.id!==old.id)&&!divisionCtl.canLeave()){history.replaceState(null,'',lastHash||'#/inicio');render();return}if(r.name!=='adminDetalle'||r.tab!=='divisiones')divisionCtl.reset();lastHash=location.hash;render()});
window.addEventListener('beforeunload',ev=>{if(divisionCtl.hasDraft()){ev.preventDefault();ev.returnValue=''}});
async function start(){try{
 choose();if(!local){let ready=false;await session.observe(()=>{if(ready){choose();load().then(render).catch(err=>notify(err.message,true))}});ready=true}
 await load();render();if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
 }catch(err){notify(err.message,true);main.innerHTML=ErrorState('No se pudo iniciar la aplicación. Comprueba la conexión con Firebase.')}}
const divisionCtl=divisionController({session,save,modal,close,render,notify,current:currentAdmin,dialog});
const schedulingCtl=schedulingController({main,current:currentAdmin,session,save,render,notify});
const resultsCtl=resultsController({main,current:currentAdmin,session,save,render,notify});
start();
