import {divisionForm,divisionScreen} from './ui/divisions.js';
import {saveDivision,deleteDivision,reorderDivision,assignDivisions,renameGroup,distribute,moveGroup,swapGroups,confirmGroups} from './services/divisions.js';
import {escapeHtml as e,clone} from './utils.js';
import {normalizeName} from './services/pairs.js';
export function divisionController({session,save,modal,close,render,notify,current,dialog}){
 let active='',draft=null,draftId='',preview=null;
 const source=t=>draft&&draftId===t.id?draft:t;
 function stage(t){draft=t;draftId=t.id;render()}
 function invalidate(t,key){const d=t.divisiones.find(x=>x.id===key);if(d)delete d.confirmedAt;return t}
 function clear(){draft=null;draftId='';preview=null}
 function canLeave(){if(draft&&!confirm('Hay cambios provisionales sin guardar. ¿Descartarlos?'))return false;clear();active='';return true}
 const screen=t=>divisionScreen(source(t),active,Boolean(draft&&draftId===t.id));
 const confirmModal=(title,message,action)=>{preview=action;modal('<h2>'+e(title)+'</h2><p>'+e(message)+'</p><div class="actions"><button type="button" data-action="division-confirm">Confirmar</button><button type="button" class="secondary" data-action="close">Cancelar</button></div>')};
 async function commit(t){await save(t);clear();render();notify('Cambios guardados')}
 async function action(b){
  const name=b.dataset.action;if(!['new-division','edit-division','up-division','down-division','delete-division','open-division','back-divisions','color-choice','rename-group','draw-groups','smart-groups','confirm-groups','save-groups','discard-groups','division-confirm'].includes(name))return false;
  session.require(session.mode);const t=current();if(!t)throw Error('Torneo no encontrado');const key=b.dataset.id,base=source(t);
  switch(name){
   case 'color-choice':dialog.querySelector('[name=color]').value=key;break;
   case 'new-division':if(draft)throw Error('Guarda o descarta los cambios primero');modal(divisionForm(t));break;
   case 'edit-division':if(draft)throw Error('Guarda o descarta los cambios primero');modal(divisionForm(t,t.divisiones.find(d=>d.id===key)));break;
   case 'open-division':if(draft&&!canLeave())break;active=key;render();break;
   case 'back-divisions':if(canLeave())render();break;
   case 'up-division':case 'down-division':if(draft)throw Error('Guarda o descarta los cambios primero');await commit(reorderDivision(t,key,name==='up-division'?-1:1));break;
   case 'delete-division':{
    if(draft)throw Error('Guarda o descarta los cambios primero');
    const n=t.inscripciones.filter(p=>p.divisionId===key).length;
    confirmModal('Eliminar división',n?'Se desasignarán '+n+' parejas y sus grupos. Las parejas se conservarán.':'Se eliminará la división y sus grupos.',()=>commit(deleteDivision(t,key,n>0)));break}
   case 'rename-group':{const d=base.divisiones.find(d=>d.id===active),g=d?.grupos.find(g=>g.id===key);if(!g)throw Error('Grupo no encontrado');
    modal('<h2>Renombrar grupo</h2><form id="rename-group-form"><label>Nombre<input name="nombre" required maxlength="120" value="'+e(g.nombre)+'"></label><input type="hidden" name="groupId" value="'+e(key)+'"><p id="modal-error" class="error-text"></p><button>Aplicar</button><button type="button" data-action="close">Cancelar</button></form>');break}
   case 'draw-groups':case 'smart-groups':{
    const next=invalidate(distribute(base,active,{intelligent:name==='smart-groups'}),active),d=next.divisiones.find(d=>d.id===active);
    const summary=d.grupos.map(g=>g.nombre+' · '+next.inscripciones.filter(p=>p.groupId===g.id&&p.divisionId===active).map(p=>p.player1+' / '+p.player2).join(', ')).join('\n');
    preview=()=>{stage(next)};
    modal('<h2>Vista previa</h2><p>'+e(name==='smart-groups'?'Se respetan las fijaciones. No hay datos de preferencias disponibles.':'Sorteo provisional. Puedes repetirlo antes de guardar.')+'</p><pre class="preview-text">'+e(summary)+'</pre><div class="actions"><button data-action="division-confirm">Aplicar vista previa</button><button class="secondary" data-action="'+name+'">Repetir</button><button class="secondary" data-action="close">Cancelar</button></div>');break}
   case 'confirm-groups':{const next=clone(base);confirmGroups(next,active);next.divisiones.find(d=>d.id===active).confirmedAt=new Date().toISOString();confirmModal('Confirmar distribución','La distribución es válida. Guarda los cambios para persistirla.',()=>stage(next));break}
   case 'save-groups':if(draft)await commit(base);else notify('No hay cambios pendientes');break;
   case 'discard-groups':if(canLeave()){render()}break;
   case 'division-confirm':{const fn=preview;preview=null;close();if(fn)await fn();break}
  }return true
 }
 async function submit(f){
  if(!['division-form','assign-form','transfer-form','swap-form','rename-group-form'].includes(f.id)&&!f.matches('.move-form'))return false;
  session.require(session.mode);const t=current(),base=source(t),v=Object.fromEntries(new FormData(f));
  if(f.id==='division-form'){const config=v.custom==='personalizar'?{competicion:v.competicion,formato:v.formato,tercerSet:v.tercerSet,duracionMinutos:Number(v.duracionMinutos)}:null;await commit(saveDivision(t,{...v,configuracion:config},f.dataset.id||null));close()}
  else if(f.id==='assign-form'){const ids=new FormData(f).getAll('pairs');if(!ids.length||!v.division)throw Error('Selecciona parejas y división');await commit(assignDivisions(t,ids,v.division))}
  else if(f.id==='transfer-form'){const next=assignDivisions(base,[v.pair],v.division||null);confirmModal('Trasladar pareja','Se perderá su grupo actual. La disponibilidad se conservará.',()=>stage(invalidate(next,active)))}
  else if(f.id==='swap-form')stage(invalidate(swapGroups(base,active,v.a,v.b),active));
  else if(f.id==='rename-group-form'){stage(renameGroup(base,active,v.groupId,v.nombre));close()}
  else if(f.matches('.move-form'))stage(invalidate(moveGroup(base,active,f.dataset.id,v.group,v.fixed==='on'),active));
  return true
 }
 return {screen,action,submit,canLeave,hasDraft:()=>Boolean(draft),reset:()=>{clear();active=''},filter:q=>{document.querySelectorAll('#pending-list .pending-pair').forEach(n=>n.hidden=!normalizeName(n.textContent).includes(normalizeName(q)))}};
}
