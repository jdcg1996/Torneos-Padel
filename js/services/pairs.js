import {id,clone} from '../utils.js';
export const normalizeName = s => String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,' ').toLocaleLowerCase('es');
export const pairName = p => [p.player1,p.player2].filter(Boolean).join(' / ');
export function suggestions(pairs,query){
 const q=normalizeName(query);
 return q ? [...new Map(pairs.flatMap(p=>[p.player1,p.player2]).filter(Boolean).map(n=>[normalizeName(n),n])).entries()].filter(([n])=>n.includes(q)).map(([,n])=>n).slice(0,8) : [];
}
export function validatePair(p,t,divisionId=p.divisionId??null){
 const errors=[];
 if(!t||p.tournamentId!==t.id) errors.push('El torneo no existe');
 if(!p.player1?.trim()||!p.player2?.trim()) errors.push('Introduce ambos nombres');
 if([p.player1,p.player2].some(n=>typeof n==='string'&&n.length>120))errors.push('Los nombres admiten hasta 120 caracteres');
 const a=normalizeName(p.player1),b=normalizeName(p.player2);
 if(a&&a===b) errors.push('Los integrantes deben ser diferentes');
 if(divisionId&&!t?.divisiones.some(d=>d.id===divisionId)) errors.push('La división no pertenece al torneo');
 if(divisionId&&t) for(const other of t.inscripciones){
  if(other.id===p.id||other.divisionId!==divisionId)continue;
  const c=normalizeName(other.player1),d=normalizeName(other.player2);
  if((a===c&&b===d)||(a===d&&b===c)){errors.push('Esta pareja ya está inscrita en la división');break}
  if([a,b].some(n=>n&&[c,d].includes(n))){errors.push('Un integrante ya pertenece a otra pareja de esta división');break}
 }
 return errors;
}
export function pairReferenced(t,p){
 return Boolean(p.groupId||t.divisiones.some(d=>(d.grupos??[]).some(g=>(g.parejaIds??[]).includes(p.id)))||
  [...t.partidos,...t.eliminatorias].some(x=>(x.parejaIds??[]).includes(p.id)||x.ganadorId===p.id||x.parejaId===p.id)||
  t.disponibilidades.some(x=>x.parejaId===p.id||x.inscripcionId===p.id));
}
export function setPairConsent(t,pairId,consent){
 if(typeof consent!=='boolean')throw Error('Consentimiento inválido');
 const next=clone(t),p=next.inscripciones.find(x=>x.id===pairId);
 if(!p)throw Error('Pareja no encontrada');
 p.publicarNombre=consent;p.updatedAt=new Date().toISOString();
 return next;
}
export function savePair(t,fields,pairId=null){
 const existing=pairId?t.inscripciones.find(p=>p.id===pairId):null;
 const consent=fields.publicarNombre==='on'||fields.publicarNombre===true;
 const clean=v=>String(v??'').trim().replace(/\s+/g,' ');
 if(existing&&clean(fields.player1)===existing.player1&&clean(fields.player2)===existing.player2)
  return setPairConsent(t,pairId,consent);
 if(['finalizado','cancelado','activo'].includes(t.estadoGestion??t.estado))throw Error('El estado del torneo impide modificar parejas');
 const next=clone(t), old=next.inscripciones.find(p=>p.id===pairId);
 if(pairId&&!old)throw Error('Pareja no encontrada');
 if(old&&pairReferenced(t,old))throw Error('La pareja tiene referencias deportivas');
 const now=new Date().toISOString();
 const p={...(old??{id:id(),tournamentId:t.id,divisionId:null,groupId:null,availability:{},participationRestrictions:{},createdAt:now}),
  player1:String(fields.player1??'').trim().replace(/\s+/g,' '),player2:String(fields.player2??'').trim().replace(/\s+/g,' '),publicarNombre:fields.publicarNombre==='on'||fields.publicarNombre===true,updatedAt:now};
 const errors=validatePair(p,t);if(errors.length)throw Error(errors.join('. '));
 if(old)next.inscripciones=next.inscripciones.map(x=>x.id===pairId?p:x);else next.inscripciones.push(p);
 return next;
}
export function deletePair(t,pairId){
 const p=t.inscripciones.find(x=>x.id===pairId);
 if(!p)throw Error('Pareja no encontrada');
 if(['finalizado','cancelado','activo'].includes(t.estadoGestion??t.estado)||pairReferenced(t,p))throw Error('No se puede eliminar una pareja con referencias o competición iniciada');
 const next=clone(t);next.inscripciones=next.inscripciones.filter(x=>x.id!==pairId);return next;
}
export function assignPairDivision(t,pairId,divisionId){
 const next=clone(t),p=next.inscripciones.find(x=>x.id===pairId);
 if(!p)throw Error('Pareja no encontrada');
 if(['activo','finalizado','cancelado'].includes(t.estadoGestion??t.estado)||
 [...t.partidos,...t.eliminatorias].some(x=>(x.parejaIds??[]).includes(p.id)||x.parejaId===p.id||x.ganadorId===p.id)||
 t.divisiones.some(d=>(d.grupos??[]).some(g=>(g.parejaIds??[]).includes(p.id))))throw Error('La pareja está bloqueada');
 const errors=validatePair(p,t,divisionId);
 if(errors.length)throw Error(errors.join('. '));
 p.divisionId=divisionId??null;p.updatedAt=new Date().toISOString();return next;
}
