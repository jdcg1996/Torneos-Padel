import {id,clone} from '../utils.js';
import {validDate} from '../validators.js';
import {validateSchedule} from './schedule-validation.js';
import {validatePair} from './pairs.js';
import {validateDivisions} from './divisions.js';
import {validatePublishedCalendar} from './match-scheduling.js';
import {validateResults} from './match-results.js';
import {validateDependencies,tournamentCompletion} from './knockout.js';
export const formats={liga:'Liga',gruposEliminatorias:'Grupos y eliminatorias',eliminatoria:'Eliminatoria directa',gruposConsolacion:'Grupos y consolación'};
export const statuses={borrador:'Borrador',inscripciones:'Inscripciones',programado:'Programado',activo:'En curso',finalizado:'Finalizado',cancelado:'Cancelado'};
export const defaults=()=>({formato:'mejorDeTres',tercerSet:'superTieBreak',puntosSuperTieBreak:10,diferenciaSuperTieBreak:2,duracionMinutos:60,maxPartidosDiarios:2, diasHabilitados:[0,1,2,3,4,5,6],fechasExcluidas:[],horaInicio:'09:00',horaFin:'22:00',zonaHoraria:'Europe/Madrid',competicion:'liga'});
export function validateSettings(t){
 const e={},c=t.configuracion??{};
 if(!t.nombre?.trim()||t.nombre.length>120)e.nombre='Introduce un nombre de hasta 120 caracteres';
 if(!validDate(t.inicio))e.inicio='Fecha inicial inválida';
 if(!validDate(t.fin)||t.fin<t.inicio)e.fin='La fecha final debe ser válida y posterior o igual al inicio';
 if(!Object.hasOwn(formats,c.competicion))e.competicion='Formato desconocido';
 if(!['unSet','mejorDeTres'].includes(c.formato)||c.formato==='mejorDeTres'&&!['completo','superTieBreak'].includes(c.tercerSet)||c.puntosSuperTieBreak!==10||c.diferenciaSuperTieBreak!==2)e.formato='Configuración de sets inválida';
 for(const k of ['duracionMinutos','maxPartidosDiarios'])if(!Number.isInteger(c[k])||c[k]<1)e[k]='Introduce un entero positivo';
 const minutes=s=>/^([01]\d|2[0-3]):[0-5]\d$/.test(s??'')?Number(s.slice(0,2))*60+Number(s.slice(3)):NaN;
 const span=minutes(c.horaFin)-minutes(c.horaInicio);
 if(!(span>0))e.horaFin='La hora final debe ser posterior al inicio';
 else if(span<c.duracionMinutos)e.horaFin='La franja debe permitir un partido completo';
 const days=c.diasHabilitados;
 if(!Array.isArray(days)||!days.length||days.some(d=>!Number.isInteger(d)||d<0||d>6))e.diasHabilitados='Selecciona al menos un día';
 const excluded=c.fechasExcluidas;
 if(!Array.isArray(excluded)||excluded.some(d=>!validDate(d)||d<t.inicio||d>t.fin))e.fechasExcluidas='Las fechas excluidas deben estar dentro del torneo';
 if(!e.inicio&&!e.fin&&!e.diasHabilitados&&!e.fechasExcluidas){
  const excludedSet=new Set(excluded);let day=new Date(t.inicio+'T00:00:00Z'),found=false;
  let remaining=7*(excludedSet.size+1);
  while(remaining-->0&&day.toISOString().slice(0,10)<=t.fin){if(days.includes(day.getUTCDay())&&!excludedSet.has(day.toISOString().slice(0,10))){found=true;break}day.setUTCDate(day.getUTCDate()+1)}
  if(!found)e.diasHabilitados='No hay fechas disponibles dentro del torneo';
 }
 return e;
}
export function createTournament(fields){
 const now=new Date().toISOString();
 return {id:id(),nombre:fields.nombre.trim(),descripcion:fields.descripcion?.trim()??'',inicio:fields.inicio,fin:fields.fin,estado:'borrador',estadoGestion:'borrador',visibilidad:'privado',demostracion:false,configuracion:{...defaults(),...fields.configuracion},divisiones:[],pistas:[],inscripciones:[],disponibilidades:[],partidos:[],eliminatorias:[],avisos:[],auditoria:[],createdAt:now,updatedAt:now};
}
export function checkSettings(t){const errors=validateSettings(t);if(Object.keys(errors).length)throw Error(Object.values(errors).join('. '));return t}
export function duplicateTournament(t,fields){
 const config={...defaults(),...clone(t.configuracion),fechasExcluidas:[],...fields.configuracion};
 return checkSettings(createTournament({...fields,descripcion:t.descripcion??'',configuracion:config}));
}
export function referencedTournament(t){return ['divisiones','pistas','inscripciones','disponibilidades','partidos','eliminatorias','avisos'].some(k=>t[k]?.length)}
export function transition(t,status,visibility=t.visibilidad??'privado'){
 if(!Object.hasOwn(statuses,status)||!['privado','publicado'].includes(visibility))throw Error('Estado o visibilidad inválidos');
 const current=t.estadoGestion??(t.estado==='proximo'?'programado':t.estado);
 if(current!==status&&!({borrador:['inscripciones','cancelado'],inscripciones:['programado','cancelado'],programado:['activo','cancelado'],activo:['finalizado','cancelado'],finalizado:[],cancelado:[]}[current]??[]).includes(status))throw Error('Transición de estado no permitida');
 if(status==='programado'&&(!t.divisiones.length||!t.partidos.length))throw Error('Faltan divisiones y calendario');
 if(status==='activo'&&!t.partidos.length||status==='finalizado'&&(!t.partidos.length||!tournamentCompletion(t).preparado))throw Error('Faltan requisitos deportivos');
 if(status==='borrador'&&visibility==='publicado')throw Error('Un borrador debe ser privado');
 // Valores compatibles con las reglas de Firestore existentes.
 const estado=status==='borrador'?'borrador':status==='activo'?'activo':status==='finalizado'?'finalizado':'proximo';
 return {...t,estado,estadoGestion:status,visibilidad:visibility,updatedAt:new Date().toISOString()};
}
export function upgradeTournament(t){
 if(t.estadoGestion)return t;
 return {...t,descripcion:t.descripcion??'',estadoGestion:t.estado==='proximo'?'programado':t.estado,
  visibilidad:t.visibilidad??'privado',configuracion:{...defaults(),...t.configuracion}};
}
export const isPublished=t=>t.visibilidad?t.visibilidad==='publicado':t.estado!=='borrador';
export function validateManagedTournament(t){
 if(!t.estadoGestion)return;
 validateDivisions(t);
 checkSettings(t);
 validateSchedule(t);
 validatePublishedCalendar(t);
 validateResults(t);
 for(const b of t.eliminatorias??[])validateDependencies(b,t.partidos.filter(m=>m.cuadroId===b.id));
 if(!Object.hasOwn(statuses,t.estadoGestion)||!['privado','publicado'].includes(t.visibilidad)||t.estadoGestion==='borrador'&&t.visibilidad==='publicado')throw Error('Estado o visibilidad inválidos');
 const ids=new Set();
 for(const p of t.inscripciones){
  if(!p.id||ids.has(p.id))throw Error('Identificador de pareja duplicado o ausente');
  ids.add(p.id);const errors=validatePair(p,t);if(errors.length)throw Error(errors.join('. '));
 }
}
