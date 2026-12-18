import {escapeHtml as e,formatDate} from './utils.js';
import {StatusBadge,StatCard} from './ui/components.js';
import {matchConfig,evaluateResult,recordResult,changeMatchState,reopenMatch,flagDoubleAbsence,rescheduleMatch,resolutionLabels,resultSummary,validSet,scoreText} from './services/match-results.js';
import {scheduleKnockout} from './services/knockout-scheduling.js';
import {dependentMatches,reopenAffected} from './services/knockout.js';
export function resultsController({main,current,session,save,render,notify}){
 let owner=null,filter={},selected=null,dirty=false,scheduling=false;
 const reset=()=>{owner=null;filter={};selected=null;dirty=false;scheduling=false};
 const names=t=>Object.fromEntries(t.inscripciones.map(p=>[p.id,p.player1+' / '+p.player2]));
 const sorted=t=>[...t.partidos].sort((a,b)=>(a.fecha??'9999').localeCompare(b.fecha??'9999')||(a.hora??'').localeCompare(b.hora??'')||a.id.localeCompare(b.id));
 function filtered(t){const n=names(t);return sorted(t).filter(m=>['fecha','divisionId','groupId','pistaId','estado'].every(k=>!filter[k]||m[k]===filter[k])&&(!filter.parejaId||m.parejaIds.includes(filter.parejaId))&&(!filter.q||m.parejaIds.map(id=>n[id]??'').join(' ').toLowerCase().includes(filter.q.toLowerCase())))}
 const btn=(label,action,id='')=>'<button type="button" data-result="'+action+'" data-id="'+e(id)+'">'+e(label)+'</button>';
 function screen(t){
  if(owner!==t.id){reset();owner=t.id}
  const n=names(t),base='#/admin/torneos/'+encodeURIComponent(t.id)+'/',ms=filtered(t),s=resultSummary(ms);
  const select=(key,label,items)=>'<label>'+e(label)+'<select data-result-filter="'+key+'"><option value="">Todos</option>'+items.map(([id,label])=>'<option value="'+e(id)+'" '+(filter[key]===id?'selected':'')+'>'+e(label)+'</option>').join('')+'</select></label>';
  const uniq=arr=>[...new Set(arr.filter(Boolean))].sort().map(x=>[x,x]);
  return '<div class="stack"><a href="#/admin/torneos">← Torneos</a><h1>'+e(t.nombre)+'</h1><nav class="tabs">'+[['parejas','Parejas'],['divisiones','Divisiones'],['planificacion','Planificación'],['resultados','Resultados'],['clasificaciones','Clasificaciones'],['eliminatorias','Eliminatorias']].map(([k,l])=>'<a href="'+base+k+'">'+l+'</a>').join('')+'</nav><h2>Gestión de resultados</h2>'+
  '<div class="metrics">'+[['Total',s.total],['Finalizados',s.finalizados],['Pendientes',s.pendientes],['En juego',s.enJuego],['Aplazados',s.aplazados],['Cancelados',s.cancelados],['Disputado',s.porcentaje+'%']].map(([l,v])=>StatCard(l,v)).join('')+'</div>'+
  '<div class="filters result-filters">'+select('fecha','Fecha',uniq(t.partidos.map(m=>m.fecha)))+select('divisionId','División',t.divisiones.map(d=>[d.id,d.nombre]))+select('groupId','Grupo',t.divisiones.flatMap(d=>(d.grupos??[]).map(g=>[g.id,g.nombre])))+select('pistaId','Pista',t.pistas.map(p=>[p.id,p.nombre]))+select('estado','Estado',['pendiente','programado','enJuego','finalizado','aplazado','cancelado'].map(x=>[x,({pendiente:'Pendiente',programado:'Programado',enJuego:'En juego',finalizado:'Finalizado',aplazado:'Aplazado',cancelado:'Cancelado'})[x]]))+select('parejaId','Pareja',Object.entries(n))+'<label>Buscar integrante<input data-result-search value="'+e(filter.q??'')+'"></label></div>'+
  '<div id="result-days">'+rows(t,ms,n)+'</div><div id="result-editor">'+(selected?(scheduling?scheduleEditor(t,selected):editor(t,selected)):'')+'</div></div>';
 }
 function scheduleEditor(t,id){
  const m=t.partidos.find(x=>x.id===id);if(!m)return '';
  return '<section class="panel result-editor"><h3>Reprogramar partido</h3><form data-result-schedule class="admin-form"><label>Fecha<input type="date" name="fecha" required value="'+e(m.fecha??'')+'"></label><label>Hora<input type="time" name="hora" required value="'+e(m.hora??'')+'"></label><label>Pista<select name="pistaId" required><option value="">Selecciona pista</option>'+t.pistas.filter(p=>p.activa!==false).map(p=>'<option value="'+e(p.id)+'" '+(p.id===m.pistaId?'selected':'')+'>'+e(p.nombre)+'</option>').join('')+'</select></label><div class="actions"><button>Guardar horario</button>'+btn('Cerrar','close')+'</div></form></section>';
 }
 function rows(t,ms,n){
  if(!ms.length)return '<p class="notice">Sin partidos para estos filtros.</p>';
  let day=null;return ms.map(m=>{
   const d=t.divisiones.find(x=>x.id===m.divisionId),g=d?.grupos?.find(x=>x.id===m.groupId);
   const head=day!==m.fecha?'<h3>'+e(m.fecha?formatDate(m.fecha):'Sin fecha')+'</h3>':'';day=m.fecha;
   return head+'<article class="card"><div class="match-row"><strong>'+e([m.hora,m.pista,d?.nombre,g?.nombre??m.fase].filter(Boolean).join(' · '))+'</strong>'+StatusBadge(m.estado)+'</div><p>'+m.parejaIds.map(id=>e(n[id]??'Pareja')).join(' — ')+'</p>'+
   (m.resultado?'<p>'+e(resolutionLabels[m.resultado.tipo])+' · '+e(scoreText(m.resultado.sets))+' · Ganadora: '+e(n[m.resultado.ganadorId]??'—')+'</p>':'')+
   '<div class="actions">'+(!['cancelado','pendiente'].includes(m.estado)?btn(m.resultado?'Corregir':'Registrar resultado','edit',m.id):'')+
   (m.estado==='programado'?btn('En juego','start',m.id):'')+
   (!m.resultado&&['programado','enJuego','aplazado'].includes(m.estado)?btn('Aplazar','postpone',m.id)+btn('Doble ausencia','double',m.id):'')+
   (!m.resultado&&['programado','aplazado','pendiente'].includes(m.estado)?btn('Reprogramar','schedule',m.id)+btn('Cancelar partido','cancel',m.id):'')+
   (m.resultado?btn('Reabrir','reopen',m.id):'')+
   (m.resultado&&(dependentMatches(t,m.id).length||!m.cuadroId&&t.partidos.some(x=>x.divisionId===m.divisionId&&x.cuadroId))?btn('Reapertura controlada','reopenAffected',m.id):'')+'</div></article>';
  }).join('');
 }
 function editor(t,id){
  const m=t.partidos.find(x=>x.id===id);if(!m)return '';
  const n=names(t),cfg=m.resultado?.configuracion??matchConfig(t,m),r=m.resultado,sets=r?.tipo==='normal'?r.sets:[];
  return '<section class="panel result-editor"><h3>'+(r?'Corregir resultado':'Registrar resultado')+'</h3><p>'+e([m.division,m.fase,m.fecha,m.hora,m.pista].filter(Boolean).join(' · '))+'</p><p>'+e(cfg.formato==='unSet'?'Un set':'Mejor de tres · '+(cfg.tercerSet==='superTieBreak'?'Super tie-break':'Tercer set completo'))+'</p>'+
  (r?'<p>Anterior: '+e(scoreText(r.sets))+'</p>':'')+
  '<form data-result-form class="admin-form"><label>Resolución<select name="tipo">'+Object.entries(resolutionLabels).map(([v,l])=>'<option value="'+v+'" '+(r?.tipo===v?'selected':'')+'>'+e(l)+'</option>').join('')+'</select></label>'+
  '<div data-normal><div class="score-grid"><span>Pareja</span><span>Set 1</span><span data-extra>Set 2</span><span data-extra data-third>Set 3'+(cfg.tercerSet==='superTieBreak'?' · STB':'')+'</span>'+
  m.parejaIds.map((id,i)=>'<strong>'+e(n[id])+'</strong>'+Array.from({length:3},(_,j)=>'<label '+(j===2?'data-third data-extra':j===1?'data-extra':'')+'><span class="sr-only">'+e(n[id])+' set '+(j+1)+'</span><input inputmode="numeric" type="number" min="0" step="1" name="s'+j+'p'+i+'" value="'+e(sets[j]?.[i===0?'a':'b']??'')+'"></label>').join('')).join('')+'</div></div>'+
  '<label data-affected hidden>Pareja afectada<select name="afectadoId"><option value="">Selecciona</option>'+m.parejaIds.map(id=>'<option value="'+e(id)+'">'+e(n[id])+'</option>').join('')+'</select></label>'+
  '<label data-played hidden>Marcador realmente disputado (opcional)<input name="disputados" placeholder="Ej. 3-2 | 1-0" value="'+e(scoreText(r?.disputados))+'"></label>'+
  (r?'<label><input type="checkbox" name="usarConfiguracionActual"> Aplicar formato actual del torneo y revalidar</label>':'')+
  '<label>Observaciones privadas<textarea name="observaciones" maxlength="1000">'+e(r?.observaciones??'')+'</textarea></label><p data-preview role="status"></p><div class="actions"><button>Guardar</button><button name="next" value="1">Guardar y siguiente</button>'+btn('Guardar borrador local','draft',id)+btn('Cerrar','close')+'</div></form></section>';
 }
 function inputFor(f,t){
  const data=new FormData(f),m=t.partidos.find(x=>x.id===selected),cfg=data.has('usarConfiguracionActual')?matchConfig(t,m):m.resultado?.configuracion??matchConfig(t,m),tipo=data.get('tipo');
  const sets=[];for(let j=0;j<(cfg.formato==='unSet'?1:3);j++){const a=data.get('s'+j+'p0'),b=data.get('s'+j+'p1');if(a===''&&b==='')break;sets.push([a===''?NaN:Number(a),b===''?NaN:Number(b)])}
  const raw=String(data.get('disputados')??'').trim();
  const disputados=tipo==='abandono'&&raw?raw.split('|').map(s=>{const m=s.trim().match(/^(\d+)-(\d+)$/);if(!m)throw Error('Marcador disputado inválido');return {a:Number(m[1]),b:Number(m[2])}}):[];
  return {tipo,sets,afectadoId:data.get('afectadoId'),observaciones:data.get('observaciones'),disputados,usarConfiguracionActual:data.has('usarConfiguracionActual')};
 }
 function preview(f){
  const t=current(),m=t?.partidos.find(x=>x.id===selected);if(!m)return;
  const cfg=f.elements.usarConfiguracionActual?.checked?matchConfig(t,m):m.resultado?.configuracion??matchConfig(t,m),normal=f.elements.tipo.value==='normal',first=[0,1].map(i=>Number(f.elements['s0p'+i]?.value));
  f.querySelector('[data-normal]').hidden=!normal;f.querySelector('[data-affected]').hidden=normal||f.elements.tipo.value==='cancelacion';
  f.querySelector('[data-played]').hidden=f.elements.tipo.value!=='abandono';
  f.querySelectorAll('[data-extra]').forEach(x=>x.hidden=cfg.formato==='unSet');
  if(cfg.formato!=='unSet'){
   const a=[0,1].map(i=>Number(f.elements['s1p'+i].value));
   const decided=validSet(...first)&&validSet(...a)&&Math.sign(first[0]-first[1])===Math.sign(a[0]-a[1]);
   const third=[...f.querySelectorAll('[data-third]')];third.forEach(x=>x.hidden=decided);
   if(decided&&third.some(x=>x.querySelector?.('input')?.value)){if(confirm('Se eliminará el tercer set provisional. ¿Continuar?'))third.forEach(x=>{const el=x.querySelector('input');if(el)el.value=''});else{third.forEach(x=>x.hidden=false)}}
  }
  const p=f.querySelector('[data-preview]');try{const r=evaluateResult(m,cfg,inputFor(f,t));p.textContent=r.ganadorId?'Ganadora: '+names(t)[r.ganadorId]+' · Sets '+r.setsGanados.join('-')+' · '+scoreText(r.sets):'Sin ganador';}catch(err){p.textContent=err.message}
 }
 const canLeave=()=>!dirty||confirm('¿Descartar cambios del resultado sin guardar?');
 main.addEventListener('input',ev=>{
  if(ev.target.matches('[data-result-search]')){filter.q=ev.target.value;const t=current();if(t)main.querySelector('#result-days').innerHTML=rows(t,filtered(t),names(t));return}
  const f=ev.target.closest('[data-result-form]');if(f){dirty=true;preview(f)}else if(ev.target.closest('[data-result-schedule]'))dirty=true;
 });
 main.addEventListener('change',ev=>{
  if(ev.target.dataset.resultFilter){if(!canLeave()){render();return}dirty=false;selected=null;filter[ev.target.dataset.resultFilter]=ev.target.value;render()}
 });
 main.addEventListener('click',async ev=>{
  const b=ev.target.closest('[data-result]');if(!b)return;
  try{
   session.require(session.mode);const t=current(),id=b.dataset.id,action=b.dataset.result;
   if(action==='draft'){const f=main.querySelector('[data-result-form]');sessionStorage.setItem('salas:result-draft:'+t.id+':'+id,JSON.stringify(Object.fromEntries(new FormData(f))));dirty=false;notify('Borrador local guardado en esta sesión');return}
   if(action==='edit'||action==='close'||action==='schedule'){if(!canLeave())return;dirty=false;scheduling=action==='schedule';selected=action==='close'?null:id;render();main.querySelector('#result-editor')?.scrollIntoView({block:'start'});const f=main.querySelector('[data-result-form]');if(f){const saved=sessionStorage.getItem('salas:result-draft:'+t.id+':'+id);if(saved){for(const [k,v] of Object.entries(JSON.parse(saved)))if(f.elements[k])f.elements[k].value=v;dirty=true}preview(f)}return}
   if(!canLeave())return;
   let next;
   if(action==='start')next=changeMatchState(t,id,'enJuego');
   if(action==='postpone'){const reason=prompt('Motivo del aplazamiento (opcional)');if(reason===null||!confirm('¿Aplazar el partido?'))return;next=changeMatchState(t,id,'aplazado',reason);next={...next,avisos:[...next.avisos,{id:crypto.randomUUID(),partidoId:id,fecha:new Date().toISOString(),tipo:'aplazamiento',mensaje:'Partido aplazado. Consulta la nueva programación.'}]}}
   if(action==='double'){if(!confirm('¿Dejar la doble incomparecencia pendiente de resolución?'))return;next=flagDoubleAbsence(t,id)}
   if(action==='reopen'){if(!confirm('¿Retirar el resultado y reabrir el partido?'))return;next=reopenMatch(t,id)}
   if(action==='reopenAffected'){if(!confirm('Se retirarán también los resultados dependientes del cuadro o división. ¿Confirmar reapertura controlada?'))return;next=reopenAffected(t,id,true)}
   if(action==='cancel'){if(!confirm('¿Cancelar el partido sin ganador?'))return;next=recordResult(t,id,{tipo:'cancelacion'})}
   if(next){b.disabled=true;await save(next);dirty=false;selected=null;render();notify('Cambio guardado')}
  }catch(err){notify(err.message,true)}finally{b.disabled=false}
 });
 main.addEventListener('submit',async ev=>{
  const schedule=ev.target;if(schedule.matches('[data-result-schedule]')){ev.preventDefault();try{session.require(session.mode);const t=current(),fields=Object.fromEntries(new FormData(schedule)),m=t.partidos.find(x=>x.id===selected);await save(m.cuadroId?scheduleKnockout(t,selected,fields):rescheduleMatch(t,selected,fields));dirty=false;selected=null;scheduling=false;render();notify('Horario guardado')}catch(err){notify(err.message,true)}return}
  const f=ev.target;if(!f.matches('[data-result-form]'))return;ev.preventDefault();
  try{
   session.require(session.mode);const t=current(),input=inputFor(f,t),m=t.partidos.find(x=>x.id===selected),r=evaluateResult(m,input.usarConfiguracionActual?matchConfig(t,m):m.resultado?.configuracion??matchConfig(t,m),input);
   if(input.usarConfiguracionActual&&!confirm('¿Aplicar el formato deportivo actual y revalidar el resultado?'))return;
   if((m.resultado||input.tipo!=='normal')&&!confirm('¿Confirmar '+resolutionLabels[input.tipo]+(r.ganadorId?' a favor de '+names(t)[r.ganadorId]:'')+'?'))return;
   const nextId=ev.submitter?.name==='next'?filtered(t).find(x=>x.id!==selected&&['programado','enJuego','aplazado'].includes(x.estado))?.id:null;
   f.querySelectorAll('button').forEach(b=>b.disabled=true);f.querySelector('[data-preview]').textContent='Guardando…';
   await save(recordResult(t,selected,input));sessionStorage.removeItem('salas:result-draft:'+t.id+':'+selected);dirty=false;selected=nextId??null;render();notify('Resultado guardado correctamente');if(selected){main.querySelector('#result-editor')?.scrollIntoView();preview(main.querySelector('[data-result-form]'))}
  }catch(err){notify(err.message,true);f.querySelectorAll('button').forEach(b=>b.disabled=false)}
 });
 window.addEventListener('beforeunload',ev=>{if(dirty){ev.preventDefault();ev.returnValue=''}});
 return {screen,reset,canLeave,hasDraft:()=>dirty};
}
