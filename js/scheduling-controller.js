import {generatePlan,editPlacement,validatePlacement,validatePlan,publishPlan,withdrawPlan} from './services/match-scheduling.js';
import {escapeHtml as e} from './utils.js';
import {MatchCard} from './ui/components.js';

export function createFormDrafts(){
 const values=new Map();
 return {
  update(id,fields,original){
   if(['fecha','hora','pistaId'].every(k=>(fields[k]??'')===(original[k]??'')))values.delete(id);
   else values.set(id,{fecha:fields.fecha??'',hora:fields.hora??'',pistaId:fields.pistaId??''});
  },
  get:id=>values.get(id),delete:id=>values.delete(id),clear:()=>values.clear(),get size(){return values.size}
 };
}
export function schedulingController({main,current,session,save,render,notify}){
 let draft=null,owner=null,dirty=false,division='',group='';
 const forms=createFormDrafts();
 function reset(){draft=null;owner=null;dirty=false;division='';group='';forms.clear()}
 function sync(t){if(owner!==t.id){reset();owner=t.id;draft=structuredClone(t.planificacion?.partidos??[])}}
 const button=(label,action,id='')=>'<button type="button" data-schedule="'+action+'" data-id="'+e(id)+'">'+label+'</button>';
 function screen(t){
  sync(t);
  const base='#/admin/torneos/'+encodeURIComponent(t.id)+'/';
  const names=Object.fromEntries(t.inscripciones.map(p=>[p.id,p.player1+' / '+p.player2]));
  const ds=t.divisiones.filter(d=>!division||d.id===division);
  const groups=ds.flatMap(d=>d.grupos??[]);
  const options=(items,selected)=>items.map(x=>'<option value="'+e(x.id)+'" '+(x.id===selected?'selected':'')+'>'+e(x.nombre)+'</option>').join('');
  const filtered=draft.filter(m=>(!division||m.divisionId===division)&&(!group||m.groupId===group));
  const rows=[...filtered].sort((a,b)=>(a.fecha??'9999').localeCompare(b.fecha??'9999')||(a.hora??'').localeCompare(b.hora??'')||(a.pistaId??'').localeCompare(b.pistaId??''));
  return '<div class="stack"><a href="#/admin/torneos">← Torneos</a><h1>'+e(t.nombre)+'</h1><nav class="tabs">'+
   [['parejas','Parejas'],['divisiones','Divisiones'],['configuracion','Configuración'],['disponibilidades','Disponibilidades'],['pistas','Pistas'],['horarios','Horarios'],['planificacion','Planificación'],['resultados','Resultados']].map(([k,l])=>'<a href="'+base+k+'">'+l+'</a>').join('')+
   '</nav><h2>Planificación de partidos</h2><p>Vista previa privada'+(dirty?' · Cambios sin guardar':'')+(forms.size?' · Ediciones sin aplicar: '+forms.size:'')+'</p><div class="actions">'+button('Generar / regenerar','generate')+button('Guardar borrador','save')+button('Publicar calendario','publish')+(t.partidos.some(m=>m.planificacionId)?button('Retirar calendario publicado','withdraw'):'')+'</div>'+
   '<div class="filters"><label>División <select data-schedule-filter="division"><option value="">Todas</option>'+options(t.divisiones,division)+'</select></label><label>Grupo <select data-schedule-filter="group"><option value="">Todos</option>'+options(groups,group)+'</select></label></div>'+
   '<p>'+draft.length+' partidos · '+draft.filter(m=>!m.fecha).length+' sin horario</p>'+
   (rows.length?rows.map((m,i)=>{const fields=forms.get(m.id)??m;return (i===0||rows[i-1].fecha!==m.fecha?'<h3>'+e(m.fecha??'Sin horario')+'</h3>':'')+'<section class="stack">'+(m.fecha?MatchCard({...m,estado:'programado',pista:t.pistas.find(c=>c.id===m.pistaId)?.nombre,division:t.divisiones.find(d=>d.id===m.divisionId)?.nombre},{names}):'<article class="card"><strong>'+e(m.parejaIds.map(id=>names[id]).join(' vs '))+'</strong><p>'+e(m.motivo??'Sin horario')+'</p></article>')+
   '<details'+(forms.get(m.id)?' open':'')+'><summary>Editar horario'+(m.manual?' · Manual':'')+'</summary><form data-schedule-edit="'+e(m.id)+'" class="admin-form"><label>Fecha<input type="date" name="fecha" required value="'+e(fields.fecha??'')+'"></label><label>Hora<input type="time" name="hora" required value="'+e(fields.hora??'')+'"></label><label>Pista<select name="pistaId" required><option value="">Selecciona pista</option>'+options(t.pistas.filter(c=>c.activa!==false),fields.pistaId)+'</select></label><button>Aplicar cambio</button><p class="error-text" role="alert"></p></form></details></section>'}).join(''):'<p class="notice">Genera una vista previa para comenzar.</p>')+'</div>';
 }
 function check(){session.require(session.mode);const t=current();if(!t)throw Error('Torneo no encontrado');if(['activo','finalizado','cancelado'].includes(t.estadoGestion??t.estado))throw Error('La planificación está cerrada');sync(t);return t}
 main.addEventListener('change',ev=>{
  const form=ev.target.closest('[data-schedule-edit]');if(form){const old=draft?.find(m=>m.id===form.dataset.scheduleEdit);if(old)forms.update(old.id,Object.fromEntries(new FormData(form)),old);return}
  const f=ev.target.dataset.scheduleFilter;if(!f)return;if(f==='division'){division=ev.target.value;group=''}else group=ev.target.value;render()
 });
 main.addEventListener('input',ev=>{
  const f=ev.target.closest('[data-schedule-edit]');if(!f)return;
  const message=f.querySelector('[role="alert"]'),fields=Object.fromEntries(new FormData(f)),old=draft.find(m=>m.id===f.dataset.scheduleEdit);
  if(old)forms.update(old.id,fields,old);
  if(!old||!fields.fecha||!fields.hora||!fields.pistaId){message.textContent='';return}
  try{message.textContent=validatePlacement(current(),{...old,...fields},draft).join('. ')}catch(err){message.textContent=err.message}
 });
 main.addEventListener('submit',ev=>{
  const f=ev.target;if(!f.hasAttribute('data-schedule-edit'))return;ev.preventDefault();
  try{const t=check();draft=editPlacement(t,draft,f.dataset.scheduleEdit,Object.fromEntries(new FormData(f)));forms.delete(f.dataset.scheduleEdit);dirty=true;render();notify('Horario actualizado')}catch(err){f.querySelector('[role="alert"]').textContent=err.message}
 });
 main.addEventListener('click',async ev=>{
  const b=ev.target.closest('[data-schedule]');if(!b)return;
  try{
   const t=check(),action=b.dataset.schedule;
   if(forms.size){notify('Aplica las ediciones de horario pendientes antes de continuar.',true);return}
   if(action==='withdraw'){
    if(!confirm('¿Retirar el calendario publicado? Dejará de ser visible y se conservará el borrador guardado.'+(t.estadoGestion==='programado'?' El torneo volverá a inscripciones.':'')+(dirty?' Se descartarán los cambios sin guardar.':'')))return;
    b.disabled=true;await save(withdrawPlan(t));dirty=false;draft=structuredClone(current().planificacion?.partidos??[]);render();notify('Calendario retirado');return;
   }
   if(action==='generate'){if(dirty&&!confirm('¿Regenerar conservando los cambios manuales?'))return;draft=generatePlan(t,draft);dirty=true;render();notify('Vista previa generada')}
   if(action==='save'||action==='publish'){
    if(!draft.length)throw Error('Genera primero la planificación');
    validatePlan(t,draft);
    if(action==='publish'&&!confirm('¿Confirmas publicar este calendario?'))return;
    const next=action==='publish'?publishPlan(t,draft):{...t,planificacion:{partidos:structuredClone(draft),publicada:false}};
    b.disabled=true;await save(next);dirty=false;render();notify(action==='publish'?'Calendario publicado':'Borrador guardado');
   }
  }catch(err){notify(err.message,true)}finally{b.disabled=false}
 });
 window.addEventListener('beforeunload',ev=>{if(dirty||forms.size){ev.preventDefault();ev.returnValue=''}});
 return {screen,reset,hasDraft:()=>dirty||forms.size>0,canLeave:()=>!(dirty||forms.size)||confirm('¿Salir y descartar los cambios de planificación sin guardar?')};
}
