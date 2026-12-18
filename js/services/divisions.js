import {id,clone} from '../utils.js';
import {normalizeName,validatePair,assignPairDivision} from './pairs.js';

export const colors=['#d4a72c','#94a3b8','#b87333','#2563eb','#16a34a','#9333ea'];
const now=()=>new Date().toISOString();
const division=(t,key)=>{const d=t.divisiones.find(x=>x.id===key);if(!d)throw Error('División no encontrada');return d};
const editable=t=>{if(['activo','finalizado','cancelado'].includes(t.estadoGestion??t.estado))throw Error('La competición está cerrada para cambios')};
export const divisionLocked=(t,key)=>[...t.partidos,...t.eliminatorias].some(x=>x.divisionId===key||(x.divisionIds??[]).includes(key));
const guard=(t,key)=>{editable(t);if(divisionLocked(t,key))throw Error('La división tiene referencias deportivas')};
const groupName=i=>{let s='';for(let n=i+1;n>0;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return 'Grupo '+s};
export function effectiveConfig(t,d){return {...t.configuracion,...(d.configuracion??{})}};
export function groupCount(t,d){return effectiveConfig(t,d).competicion==='eliminatoria'?0:effectiveConfig(t,d).competicion==='liga'?1:(d.numeroGrupos??d.grupos?.length??0)};
export function possibilities(n){if(!Number.isInteger(n)||n<2)return [];const out=[];for(let k=1;k<=n/2;k++)if(n%k===0)out.push({grupos:k,capacidad:n/k});return out}
export const estimatedMatches=n=>n*(n-1)/2;
export function saveDivision(t,fields,key=null){
 editable(t);if(key)guard(t,key);const next=clone(t),old=key?division(next,key):null;
 const nombre=String(fields.nombre??'').trim(),color=fields.color,numeroGrupos=Number(fields.numeroGrupos);
 if(!nombre||nombre.length>120)throw Error('Introduce un nombre de hasta 120 caracteres');
 if(next.divisiones.some(d=>d.id!==key&&normalizeName(d.nombre)===normalizeName(nombre)))throw Error('Ya existe una división con ese nombre');
 if(!/^#[\da-f]{6}$/i.test(color)||!Number.isSafeInteger(numeroGrupos)||numeroGrupos<0)throw Error('Color o número de grupos inválido');
 const config=fields.configuracion??null;
 if(config&&Object.keys(config).some(k=>!['competicion','formato','tercerSet','duracionMinutos'].includes(k)))throw Error('Configuración deportiva inválida');
 const c={...t.configuracion,...config};
 if(!['liga','gruposEliminatorias','gruposConsolacion','eliminatoria'].includes(c.competicion)||!['unSet','mejorDeTres'].includes(c.formato)||!['completo','superTieBreak'].includes(c.tercerSet)||!Number.isInteger(c.duracionMinutos)||c.duracionMinutos<1)throw Error('Configuración deportiva inválida');
 const count=c.competicion==='eliminatoria'?0:c.competicion==='liga'?1:numeroGrupos;
 if(c.competicion.startsWith('grupos')&&count<1)throw Error('Indica al menos un grupo');
 const stamp=now(),d=old??{id:id(),torneoId:t.id,orden:next.divisiones.length,grupos:[],createdAt:stamp};
 if((d.grupos??[]).slice(count).some(g=>next.inscripciones.some(p=>p.groupId===g.id)))throw Error('Reorganiza las parejas de los grupos que se eliminarían');
 d.grupos=(d.grupos??[]).slice(0,count).map((g,i)=>({...g,orden:i}));
 while(d.grupos.length<count){const i=d.grupos.length;d.grupos.push({id:id(),torneoId:t.id,divisionId:d.id,nombre:groupName(i),orden:i,createdAt:stamp,updatedAt:stamp})}
 if(old&&(d.numeroGrupos!==count||JSON.stringify(d.configuracion)!==JSON.stringify(config)))delete d.confirmedAt;
 Object.assign(d,{nombre,color,numeroGrupos:count,configuracion:config,updatedAt:stamp});
 if(!old)next.divisiones.push(d);return next;
}
export function reorderDivision(t,key,offset){editable(t);const next=clone(t),list=orderedDivisions(next),i=list.findIndex(d=>d.id===key),j=i+offset;if(i<0||j<0||j>=list.length)throw Error('Orden inválido');[list[i],list[j]]=[list[j],list[i]];list.forEach((d,k)=>{d.orden=k;d.updatedAt=now()});next.divisiones=list;return next}
export const orderedDivisions=t=>[...t.divisiones].sort((a,b)=>(a.orden??0)-(b.orden??0));
export function deleteDivision(t,key,unassign=false){guard(t,key);const next=clone(t),d=division(next,key),pairs=next.inscripciones.filter(p=>p.divisionId===key);if(pairs.length&&!unassign)throw Error('Confirma la desasignación de las parejas');for(const p of pairs){p.divisionId=null;p.groupId=null;p.fijada=false;p.updatedAt=now()}next.divisiones=next.divisiones.filter(x=>x.id!==d.id);orderedDivisions(next).forEach((x,i)=>x.orden=i);return next}
export function assignDivisions(t,ids,key){editable(t);if(new Set(ids).size!==ids.length)throw Error('Selección duplicada');let next=clone(t);for(const pId of ids){const p=next.inscripciones.find(x=>x.id===pId);if(!p)throw Error('Pareja no encontrada');if(p.divisionId===key)continue;if(p.divisionId)guard(next,p.divisionId);if(key)guard(next,key);
 // El servicio de parejas protege referencias de grupos. El traslado explícito limpia esa relación.
 const candidate=clone(next),q=candidate.inscripciones.find(x=>x.id===pId);q.groupId=null;q.fijada=false;
 if([...candidate.partidos,...candidate.eliminatorias].some(x=>(x.parejaIds??[]).includes(pId)||x.parejaId===pId||x.ganadorId===pId))throw Error('La pareja tiene referencias deportivas');
 const previous=p.divisionId;next=assignPairDivision(candidate,pId,key??null);
 for(const d of next.divisiones)if(d.id===previous||d.id===key)delete d.confirmedAt;
 }return next}
export function renameGroup(t,key,groupId,nombre){guard(t,key);const next=clone(t),d=division(next,key),g=d.grupos?.find(x=>x.id===groupId);if(!g)throw Error('Grupo no encontrado');nombre=String(nombre).trim();if(!nombre||nombre.length>120||d.grupos.some(x=>x.id!==groupId&&normalizeName(x.nombre)===normalizeName(nombre)))throw Error('Nombre de grupo vacío o duplicado');g.nombre=nombre;g.updatedAt=now();return next}
export function groupValidation(t,key){const d=division(t,key),pairs=t.inscripciones.filter(p=>p.divisionId===key),groups=d.grupos??[],errors=[];const count=groupCount(t,d);
 if(count===0)return {errors:[],estado:'No requiere grupos',capacidad:0};
 if(!pairs.length)errors.push('Sin parejas');
 if(groups.length!==count||new Set(groups.map(g=>g.id)).size!==count||groups.some(g=>g.divisionId!==key||g.torneoId!==t.id))errors.push('Referencias de grupos inválidas');
 if(!count||pairs.length%count||pairs.length/count<2)errors.push('El número de parejas no permite grupos iguales de al menos dos');
 const capacity=count?pairs.length/count:0;
 for(const p of pairs){errors.push(...validatePair(p,t));if(!groups.some(g=>g.id===p.groupId))errors.push('Hay parejas sin grupo')}
 if(groups.some(g=>pairs.filter(p=>p.groupId===g.id).length!==capacity))errors.push('Los grupos deben tener el mismo tamaño');
 return {errors:[...new Set(errors)],capacidad:capacity,estado:!pairs.length?'Sin parejas':!errors.length?'Grupos preparados':pairs.every(p=>!p.groupId)?'Pendiente de organización':'Grupos incompletos'};
}
export function distribute(t,key,{random=Math.random,intelligent=false}={}){
 guard(t,key);const next=clone(t),d=division(next,key),groups=d.grupos??[],pairs=next.inscripciones.filter(p=>p.divisionId===key),n=groups.length;
 if(!n||n!==groupCount(t,d)||pairs.length%n||pairs.length/n<2)throw Error('No es posible repartir todas las parejas en grupos iguales');
 const cap=pairs.length/n,slots=groups.map(g=>({id:g.id,left:cap})),free=[];
 for(const p of pairs){if(p.fijada){const s=slots.find(g=>g.id===p.groupId);if(!s||--s.left<0)throw Error('Las parejas fijadas superan la capacidad o no tienen grupo válido')}else free.push(p)}
 // La estrategia inteligente usa únicamente fijaciones disponibles; faltan preferencias deportivas o de disponibilidad.
 if(!intelligent)for(let i=free.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[free[i],free[j]]=[free[j],free[i]]}
 let index=0;for(const p of free){while(slots[index%n].left===0)index++;const s=slots[index%n];p.groupId=s.id;p.updatedAt=now();s.left--;index++}
 delete d.confirmedAt;const check=groupValidation(next,key);if(check.errors.length)throw Error(check.errors.join('. '));return next;
}
export function moveGroup(t,key,pairId,groupId,fixed=false){guard(t,key);const next=clone(t),d=division(next,key),p=next.inscripciones.find(p=>p.id===pairId&&p.divisionId===key);if(!p||groupId&&!d.grupos.some(g=>g.id===groupId))throw Error('Pareja o grupo inválido');p.groupId=groupId||null;p.fijada=Boolean(groupId&&fixed);p.updatedAt=now();delete d.confirmedAt;return next}
export function swapGroups(t,key,a,b){guard(t,key);const next=clone(t),p=next.inscripciones.find(x=>x.id===a&&x.divisionId===key),q=next.inscripciones.find(x=>x.id===b&&x.divisionId===key);if(!p||!q||!p.groupId||!q.groupId||p.groupId===q.groupId||p.fijada||q.fijada)throw Error('Selecciona dos parejas no fijadas de grupos distintos');[p.groupId,q.groupId]=[q.groupId,p.groupId];p.updatedAt=q.updatedAt=now();delete division(next,key).confirmedAt;return next}
export function confirmGroups(t,key){const check=groupValidation(t,key);if(check.errors.length)throw Error(check.errors.join('. '));return t}
export function validateDivisions(t){
 const ids=new Set(),names=new Set(),groupIds=new Set();
 for(const d of t.divisiones){
  if(d.torneoId!==t.id)continue; // Compatibilidad con datos anteriores de demostración.
  const name=normalizeName(d.nombre);
  if(!d.id||ids.has(d.id)||!name||names.has(name))throw Error('Divisiones duplicadas o inválidas');
  ids.add(d.id);names.add(name);
  if(!/^#[\da-f]{6}$/i.test(d.color)||!Number.isInteger(d.orden)||d.orden<0||!Number.isSafeInteger(d.numeroGrupos)||d.numeroGrupos<0)throw Error('Datos de división inválidos');
  if(!Array.isArray(d.grupos)||d.grupos.length!==groupCount(t,d)||d.numeroGrupos!==d.grupos.length)throw Error('Número de grupos inválido');
  for(const g of d.grupos){
   if(!g.id||groupIds.has(g.id)||g.torneoId!==t.id||g.divisionId!==d.id||!g.nombre?.trim())throw Error('Referencia de grupo inválida');
   groupIds.add(g.id);
  }
  for(const p of t.inscripciones.filter(p=>p.divisionId===d.id)){
   const errors=validatePair(p,t);if(errors.length)throw Error(errors.join('. '));
   if(p.groupId&&!d.grupos.some(g=>g.id===p.groupId))throw Error('La pareja pertenece a otro grupo');
   if(p.fijada&&!p.groupId)throw Error('Una pareja fijada necesita grupo');
  }
  if(d.confirmedAt)confirmGroups(t,d.id);
 }
 for(const p of t.inscripciones)if(p.groupId&&groupIds.has(p.groupId)&&!t.divisiones.some(d=>d.id===p.divisionId&&(d.grupos??[]).some(g=>g.id===p.groupId)))throw Error('Grupo ajeno a la división');
 return t;
}
