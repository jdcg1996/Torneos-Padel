import * as A from './services/availability.js';
import {dates,weekday,parseRanges,formatRanges} from './services/time-intervals.js';
import {availabilityPage,courtView,rangeRow} from './ui/availability.js';
import {checkSettings} from './services/tournament-management.js';
import {route} from './router.js';
const tabs=['disponibilidades','pistas','horarios'];
let draft=null,original=null,lastHash='',state={},saving=false,formDirty=false;
export function isAvailabilityTab(tab){return tabs.includes(tab)}
export function mayDiscardForm(dirty,ask){return !dirty||ask('Hay datos del formulario sin aplicar. ¿Descartarlos?')}
export function availabilityDirty(){return !!draft||formDirty}
export function availabilityRender(t,tab){
 if(draft&&draft.id!==t.id){draft=null;original=null;state={}}
 lastHash=location.hash;
 return availabilityPage(draft??t,tab,state);
}
export function installAvailability(main,getTournament,save,render,notify){
 const refresh=()=>render();
 const canDiscardForm=()=>mayDiscardForm(formDirty,confirm);
 const stage=(t,next)=>{if(!draft)original=t;draft=next;formDirty=false;state.message='Cambios sin guardar.';refresh()};
 const readRanges=f=>[...f.querySelectorAll('.av-range')].map(row=>({inicio:row.querySelector('[name=rangeStart]').value,fin:row.querySelector('[name=rangeEnd]').value}));
 const value=f=>{const v=Object.fromEntries(new FormData(f));return v.tipo==='desde'?{tipo:v.tipo,inicio:v.inicio}:v.tipo==='hasta'?{tipo:v.tipo,fin:v.fin}:v.tipo==='entre'?{tipo:v.tipo,inicio:v.inicio,fin:v.fin}:v.tipo==='multiple'?{tipo:v.tipo,franjas:readRanges(f)}:{tipo:v.tipo}};
 function fail(err){notify(err.message,true);const p=main.querySelector('#av-message');if(p)p.textContent=err.message}
 main.addEventListener('click',async ev=>{
  const b=ev.target.closest('[data-av]');if(!b)return;
  ev.preventDefault();const t=draft??getTournament();if(!t)return;
  const action=b.dataset.av,key=b.dataset.id,f=b.closest('form');
  try{
   if(action==='add-range'){formDirty=true;b.previousElementSibling.append(document.createRange().createContextualFragment(rangeRow()));return}
   if(action==='remove-range'){formDirty=true;const rows=b.closest('.av-ranges');if(rows.children.length>1)b.closest('.av-range').remove();return}
   if(action==='all-pairs'||action==='no-pairs'){formDirty=true;f.querySelectorAll('[name=pairs]').forEach(x=>x.checked=action==='all-pairs');if(action==='no-pairs')f.elements.single.value='';return}
   if(action==='next-pair'){if(!canDiscardForm())return;formDirty=false;const opts=[...f.elements.single.options].filter(o=>o.value).map(o=>o.value);state.pair=opts[(opts.indexOf(state.pair)+1)%opts.length]??'';state.day=null;refresh();return}
   if(action==='all-days'||action==='no-days'){formDirty=true;f.querySelectorAll('[name=dias]').forEach(x=>x.checked=action==='all-days');return}
   if(action==='save'){if(formDirty){notify('Aplica primero el formulario pendiente.',true);return}if(!draft||saving)return;if(getTournament()!==original)throw Error('El torneo ha cambiado. Descarta el borrador y vuelve a cargar.');saving=true;b.disabled=true;await save(draft);draft=null;original=null;state={message:'Cambios guardados.'};refresh();notify('Disponibilidades guardadas');return}
   if(action==='discard'){if((draft||formDirty)&&!confirm('¿Descartar los cambios sin guardar?'))return;draft=null;original=null;formDirty=false;state={};refresh();return}
   if(action==='cell'){if(!canDiscardForm())return;formDirty=false;const [p,d]=key.split('|');state.pair=p;state.day=d;refresh();const form=main.querySelector('[data-av-form=availability]');form.querySelector('[name=scope]').value='dates';const day=[...form.querySelectorAll('[name=dias]')].find(x=>x.value===d);if(day)day.checked=true;form.scrollIntoView({block:'start'});return}
   if(action==='up'||action==='down'){if(!canDiscardForm())return;stage(t,A.orderCourt(t,key,action==='up'?-1:1));return}
   if(action==='delete-court'){if(!canDiscardForm())return;if(confirm('¿Eliminar esta pista?'))stage(t,A.deleteCourt(t,key));return}
   if(action==='delete-block'||action==='delete-series'){if(!canDiscardForm())return;const [c,bid]=key.split('|');if(confirm('¿Eliminar este bloqueo?'))stage(t,A.removeBlock(t,c,bid,action==='delete-series'));return}
   if(action==='edit-special'){if(!canDiscardForm())return;formDirty=false;state.specialDate=key;refresh();return}
   if(action==='reset-special'){if(!canDiscardForm())return;stage(t,A.setSpecialHours(t,key,null));return}
   if(action==='reset-court'){if(!canDiscardForm())return;const [c,d]=key.split('|');stage(t,A.setSpecialHours(t,d,null,c));return}
  }catch(err){fail(err)}finally{saving=false;b.disabled=false}
 });
 main.addEventListener('submit',ev=>{
  const f=ev.target.closest('[data-av-form]');if(!f)return;ev.preventDefault();
  const t=draft??getTournament();if(!t)return;
  const v=Object.fromEntries(new FormData(f)),all=new FormData(f),kind=f.dataset.avForm,key=f.dataset.id;
  try{
   let next;
   if(kind==='availability'){
    const ps=all.getAll('pairs'),ds=all.getAll('dias');if(v.single&&!ps.length)ps.push(v.single);
    if(!ps.length)throw Error('Selecciona al menos una pareja');
    if((ps.length>1||v.scope!=='base')&&!confirm('Aplicar a '+ps.length+' pareja(s)'+(v.scope==='base'?' en todo el torneo':': '+ds.join(', '))+'?'))return;
    next=A.setAvailability(t,ps,v.scope==='base'?'base':v.scope==='reset'?'restablecer':'fechas',value(f),ds,!!v.overwrite);
    if(v.editNotes)for(const p of ps){const row=next.disponibilidades.find(x=>x.inscripcionId===p);row.observaciones=String(v.notes).trim().slice(0,500)}
   }else if(kind==='copy')next=A.copyAvailability(t,v.source,v.target,!!v.overwrite);
   else if(kind==='copy-day')next=A.copyDay(t,[v.pair],v.sourceDay,v.targetDay,!!v.overwrite);
   else if(kind==='court')next=A.saveCourt(t,{nombre:v.nombre,activa:!!v.activa,franjas:v.custom?readRanges(f):null},key||null);
   else if(kind==='court-special')next=A.setSpecialHours(t,v.fecha,v.closed?[]:readRanges(f),key);
   else if(kind==='special')next=A.setSpecialHours(t,v.fecha,readRanges(f));
   else if(kind==='general'){
    const r=formatRanges(parseRanges(A.validateGeneralRanges(readRanges(f))));
    next=structuredClone(t);next.franjasGenerales=r;
    next.configuracion.horaInicio=r[0].inicio;next.configuracion.horaFin=r.at(-1).fin;next.configuracion.diasHabilitados=all.getAll('weekday').map(Number);next.configuracion.fechasExcluidas=String(v.excluded??'').split(',').map(d=>d.trim()).filter(Boolean);checkSettings(next);
   }else if(kind==='block'||kind==='multi-block'){
    let ds=[v.fecha];
    if(kind==='block'&&v.repeat!=='una')ds=dates(v.fecha,v.hasta).filter(d=>v.repeat==='todos'||weekday(d)===weekday(v.fecha));
    if(!confirm('Crear bloqueo en '+ds.length+' fecha(s): '+ds.join(', ')+'?'))return;
    next=A.addBlocks(t,kind==='block'?[key]:all.getAll('courts'),ds,{...v,diaCompleto:!!v.diaCompleto});
   }else if(kind==='edit-block'){const [c,b]=key.split('|');next=A.updateBlock(t,c,b,{...v,diaCompleto:!!v.diaCompleto},!!v.series)}
   if(next)stage(t,next);
  }catch(err){fail(err)}
 });
 main.addEventListener('change',ev=>{
  const r=route(location.hash);if(r.name!=='adminDetalle'||!isAvailabilityTab(r.tab))return;
  const x=ev.target;
  if(x.name==='tipo'){const f=x.closest('form'),times=f.querySelector('.av-mode-times'),ranges=f.querySelector('.av-mode-ranges');if(times)times.hidden=!['desde','hasta','entre'].includes(x.value);if(ranges){ranges.hidden=x.value!=='multiple';ranges.open=x.value==='multiple'}return}
  if(x.name==='single'){if(!canDiscardForm()){x.value=state.pair??'';return}formDirty=false;state.pair=x.value;state.day=null;refresh();return}
  if(x.name==='weekday-select'&&x.value!==''){formDirty=true;x.closest('form').querySelectorAll('[name=dias]').forEach(c=>c.checked=weekday(c.value)===Number(x.value));return}
  if(x.name==='capacity'&&Number.isInteger(Number(x.value))&&Number(x.value)>0){state.duration=Number(x.value);refresh();return}
  if(x.name==='view-date'){const target=main.querySelector('#av-court-view');if(target)target.innerHTML=courtView(draft??getTournament(),x.value);state.date=x.value}
  if(['division','group'].includes(x.name)){if(!canDiscardForm()){x.value=state[x.name]??'';return}formDirty=false;state[x.name]=x.value;refresh()}
 });
 main.addEventListener('input',ev=>{
  const r=route(location.hash);if(r.name!=='adminDetalle'||!isAvailabilityTab(r.tab))return;
  if(ev.target.closest('[data-av-form]')&&!['single','weekday-select'].includes(ev.target.name)){formDirty=true;const m=main.querySelector('#av-message');if(m)m.textContent='Formulario sin aplicar.'}
  if(ev.target.name==='search'){if(!canDiscardForm()){ev.target.value=state.query??'';return}formDirty=false;
   state.query=ev.target.value;const pos=ev.target.selectionStart;refresh();const x=main.querySelector('[name=search]');if(x){x.focus();if(pos!==null)x.setSelectionRange(pos,pos)}
  }
 });
 window.addEventListener('beforeunload',ev=>{if(draft||saving||formDirty){ev.preventDefault();ev.returnValue=''}});
 window.addEventListener('hashchange',ev=>{
  if(!draft&&!formDirty)return;
  const r=route(location.hash);
  if(r.name==='adminDetalle'&&r.id===(draft?.id??route(lastHash).id)&&isAvailabilityTab(r.tab)&&!formDirty){lastHash=location.hash;return}
  if(!confirm('Hay cambios sin guardar. ¿Descartarlos y salir?')){ev.stopImmediatePropagation();history.replaceState(null,'',lastHash);return}
  draft=null;original=null;formDirty=false;state={};
 },true);
}
