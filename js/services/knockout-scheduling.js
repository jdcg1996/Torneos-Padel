import {competitionDates,effectiveCourt,effectivePair,matchDuration} from './availability.js';
import {minutes,timeString} from './time-intervals.js';
import {normalizeName} from './pairs.js';

const covers=(ranges,start,duration)=>ranges.some(([a,b])=>start>=a&&start+duration<=b);
const durationOf=(t,m)=>m.configuracionFase?.duracionMinutos??m.duracionMinutos??matchDuration(t,{divisionId:m.divisionId});
const people=(t,ids)=>ids.flatMap(id=>{const p=t.inscripciones.find(x=>x.id===id);return p?[normalizeName(p.player1),normalizeName(p.player2)]:[]});
export function validateKnockoutPlacement(t,m,fields,others=t.partidos){
 const errors=[],date=fields.fecha,court=t.pistas.find(c=>c.id===fields.pistaId&&c.activa!==false);
 let start;try{start=minutes(fields.hora)}catch{return ['Hora inválida']}
 const duration=durationOf(t,m),d=t.divisiones.find(x=>x.id===m.divisionId);
 if(!Number.isInteger(duration)||duration<1)return ['Duración inválida'];
 if(!competitionDates(t).includes(date))errors.push('Fecha no habilitada');
 if(!court||d?.pistasIds&&!d.pistasIds.includes(court.id))errors.push('Pista no permitida');
 if(court&&!covers(effectiveCourt(t,court,date),start,duration))errors.push('Pista no disponible');
 const ids=m.parejaIds.filter(Boolean),names=people(t,ids);
 for(const id of ids)if(!covers(effectivePair(t,id,date),start,duration))errors.push('Pareja sin disponibilidad');
 const counts=new Map();
 for(const other of others){
  if(other.id===m.id||!other.fecha||!other.hora||['cancelado','aplazado'].includes(other.estado))continue;
  const od=durationOf(t,other),os=minutes(other.hora);
  if(other.fecha===date){
   for(const id of other.parejaIds.filter(Boolean))counts.set(id,(counts.get(id)??0)+1);
   if(start<os+od&&os<start+duration){
    if(other.pistaId===fields.pistaId)errors.push('Pista ocupada');
    if(people(t,other.parejaIds).some(n=>names.includes(n)))errors.push('Integrante ocupado');
   }
  }
  if((m.origenes??[]).some(o=>o.partidoId===other.id)&&
    (date<other.fecha||date===other.fecha&&start<os+od))errors.push('El encuentro debe comenzar después de sus partidos de origen');
  if((other.origenes??[]).some(o=>o.partidoId===m.id)&&
    (date>other.fecha||date===other.fecha&&start+duration>os))errors.push('El encuentro termina después de su destino');
 }
 const limit=d?.configuracion?.maxPartidosDiarios??t.configuracion.maxPartidosDiarios;
 if(ids.some(id=>(counts.get(id)??0)>=limit))errors.push('Máximo diario por pareja alcanzado');
 return [...new Set(errors)];
}
export function scheduleKnockout(t,id,fields){
 const m=t.partidos.find(x=>x.id===id&&x.cuadroId);
 if(!m||m.resultado||['enJuego','finalizado'].includes(m.estado))throw Error('Partido no reprogramable');
 const errors=validateKnockoutPlacement(t,m,fields);
 if(errors.length)throw Error(errors.join('. '));
 const next={...m,fecha:fields.fecha,hora:fields.hora,pistaId:fields.pistaId,
  pista:t.pistas.find(c=>c.id===fields.pistaId).nombre,duracionMinutos:durationOf(t,m),
  estado:m.parejaIds.every(Boolean)?'programado':'pendiente',programacionEstado:m.parejaIds.every(Boolean)?'confirmada':'provisional',manual:true};
 return {...t,partidos:t.partidos.map(x=>x.id===id?next:x)};
}
export function revalidateKnockoutSchedules(t){
 return {...t,partidos:t.partidos.map(m=>{
  if(!m.cuadroId||!m.fecha||m.resultado)return m;
  const errors=validateKnockoutPlacement(t,m,m);
  return {...m,programacionEstado:errors.length?'conflicto':m.parejaIds.every(Boolean)?'confirmada':'provisional',
   conflictosProgramacion:errors};
 })};
}
// Planifica únicamente la selección. Los horarios existentes se conservan.
export function scheduleKnockoutBatch(t,ids,date){
 if(!ids.length||new Set(ids).size!==ids.length)throw Error('Selecciona encuentros únicos');
 if(!competitionDates(t).includes(date))throw Error('Fecha no habilitada');
 const selected=ids.map(id=>t.partidos.find(m=>m.id===id&&m.cuadroId));
 if(selected.some(m=>!m||m.fecha||m.resultado||m.estado==='enJuego'))throw Error('Selecciona partidos eliminatorios sin horario');
 const order=m=>t.eliminatorias.find(b=>b.id===m.cuadroId)?.rondas.find(r=>r.id===m.rondaId)?.orden??0;
 let next=t;
 for(const m of [...selected].sort((a,b)=>order(a)-order(b))){
  let chosen=null;
  for(const court of [...t.pistas].sort((a,b)=>(a.orden??0)-(b.orden??0))){
   for(const [a,b] of effectiveCourt(t,court,date)){
    for(let n=a;n+durationOf(t,m)<=b;n+=15){
     const fields={fecha:date,hora:timeString(n),pistaId:court.id};
     if(!validateKnockoutPlacement(next,m,fields).length&&(!chosen||fields.hora<chosen.hora))chosen=fields;
    }
   }
  }
  if(!chosen)throw Error('Sin horario compatible para '+m.fase+'. No se guardaron cambios.');
  next=scheduleKnockout(next,m.id,chosen);
 }
 return next;
}
