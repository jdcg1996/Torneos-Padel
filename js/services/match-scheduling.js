import {competitionDates,commonWindow,matchDuration} from './availability.js';
import {minutes,timeString} from './time-intervals.js';
import {normalizeName} from './pairs.js';
import {groupValidation,effectiveConfig} from './divisions.js';
import {publicResult} from './match-results.js';

// UUID de versión 8 determinista para conservar referencias al regenerar.
function key(d,g,a,b){
 const s=JSON.stringify([d,g??null,...[a,b].sort()]);
 const words=[0x811c9dc5,0x9e3779b9,0x85ebca6b,0xc2b2ae35];
 for(let i=0;i<s.length;i++)for(let j=0;j<4;j++)words[j]=Math.imul(words[j]^s.charCodeAt(i),[0x01000193,0x27d4eb2d,0x165667b1,0x9e3779b1][j])>>>0;
 const h=words.map(n=>n.toString(16).padStart(8,'0')).join('').split('');
 h[12]='8';h[16]=((parseInt(h[16],16)&3)|8).toString(16);
 const x=h.join('');return [x.slice(0,8),x.slice(8,12),x.slice(12,16),x.slice(16,20),x.slice(20)].join('-');
}
const players=p=>[normalizeName(p.player1),normalizeName(p.player2)];
const overlap=(a,b)=>a.fecha===b.fecha&&minutes(a.hora)<minutes(b.hora)+b.duracionMinutos&&minutes(b.hora)<minutes(a.hora)+a.duracionMinutos;
const pairOverlap=(a,b)=>a.some(x=>b.includes(x));
export function generateFixtures(t){
 const out=[];
 for(const d of t.divisiones){
  const format=effectiveConfig(t,d).competicion;
  if(format==='eliminatoria')continue;
  if(!['liga','gruposEliminatorias','gruposConsolacion'].includes(format))throw Error('Formato desconocido');
  const check=groupValidation(t,d.id);if(check.errors.length)throw Error(d.nombre+': '+check.errors.join('. '));
  const groups=format==='liga'?[null]:(d.grupos??[]).map(g=>g.id);
  for(const g of groups){
   const ps=t.inscripciones.filter(p=>p.divisionId===d.id&&(format==='liga'||p.groupId===g)).sort((a,b)=>a.id.localeCompare(b.id));
   for(let i=0;i<ps.length;i++)for(let j=i+1;j<ps.length;j++){
    const a=ps[i],b=ps[j];out.push({id:key(d.id,g,a.id,b.id),divisionId:d.id,groupId:g,parejaIds:[a.id,b.id],duracionMinutos:matchDuration(t,a),fase:format==='liga'?'Liga':'Grupos'});
   }
  }
 }
 if(new Set(out.map(m=>m.id)).size!==out.length)throw Error('Colisión de identificadores de partidos');
 return out;
}
function context(t,m){
 const ps=m.parejaIds.map(id=>t.inscripciones.find(p=>p.id===id));
 if(ps.some(p=>!p)||ps[0].id===ps[1].id)throw Error('Pareja inválida');
 const d=t.divisiones.find(x=>x.id===m.divisionId);
 if(!d||ps.some(p=>p.divisionId!==d.id)||m.groupId&&ps.some(p=>p.groupId!==m.groupId))throw Error('División o grupo inválido');
 return {ps,d,duration:matchDuration(t,ps[0]),limit:d.configuracion?.maxPartidosDiarios??t.configuracion.maxPartidosDiarios};
}
function allowedCourt(d,id){return d.pistasIds==null||d.pistasIds.includes(id)}
export function validatePlacement(t,m,others=[]){
 const {ps,d,duration,limit}=context(t,m),errors=[];
 if(!m.fecha||!m.hora||!m.pistaId)return ['Falta fecha, hora o pista'];
 const court=t.pistas.find(c=>c.id===m.pistaId&&c.activa!==false);
 if(!court||!allowedCourt(d,m.pistaId))errors.push('Pista no permitida');
 let start;try{start=minutes(m.hora)}catch{return ['Hora inválida']}
 if(!competitionDates(t).includes(m.fecha))errors.push('Fecha excluida o fuera del torneo');
 if(court&&!commonWindow(t,ps[0].id,ps[1].id,court,m.fecha).some(([a,b])=>start>=a&&start+duration<=b))errors.push('Horario fuera de la disponibilidad de parejas o pista');
 const candidate={...m,duracionMinutos:duration},people=ps.flatMap(players);
 const daily=new Map();
 for(const other of others){
  if(other.id===m.id||!other.fecha)continue;
  const op=other.parejaIds.map(id=>t.inscripciones.find(p=>p.id===id)).filter(Boolean);
  const shared=pairOverlap(people,op.flatMap(players));
  if(other.fecha===m.fecha)for(const id of new Set(other.parejaIds.filter(Boolean)))daily.set(id,(daily.get(id)??0)+1);
  if(overlap(candidate,other)){
   if(other.pistaId===m.pistaId)errors.push('Pista ocupada');
   if(shared)errors.push('Pareja o integrante ocupado');
  }
 }
 if(ps.some(p=>(daily.get(p.id)??0)>=limit))errors.push('Máximo diario alcanzado');
 return [...new Set(errors)];
}
function candidates(t,m){
 const {ps,d,duration}=context(t,m),out=[];
 for(const fecha of competitionDates(t))for(const c of [...t.pistas].sort((a,b)=>(a.orden??0)-(b.orden??0))){
  if(c.activa===false||!allowedCourt(d,c.id))continue;
  for(const [a,b] of commonWindow(t,ps[0].id,ps[1].id,c,fecha)){
   // Pasos de 15 minutos desde el inicio de cada ventana.
   for(let n=a;n+duration<=b;n+=15)out.push({...m,fecha,hora:timeString(n),pistaId:c.id,duracionMinutos:duration});
  }
 }
 return out;
}
export function generatePlan(t,previous=[]){
 const fixtures=generateFixtures(t),byId=new Map(previous.map(m=>[m.id,m])),placed=[],pending=[];
 const ids=new Set(fixtures.map(m=>m.id));
 if(previous.some(m=>m.manual&&m.fecha&&!ids.has(m.id)))throw Error('Una modificación manual ya no corresponde a un cruce. Revísala antes de regenerar.');
 for(const m of fixtures){const old=byId.get(m.id);if(old?.manual&&old.fecha){
  const fixed={...m,fecha:old.fecha,hora:old.hora,pistaId:old.pistaId,manual:true};
  const errors=validatePlacement(t,fixed,placed);if(errors.length)throw Error('Modificación manual incompatible: '+errors.join('. '));placed.push(fixed);
 }else pending.push({m,options:candidates(t,m)})}
 pending.sort((a,b)=>a.options.length-b.options.length||a.m.id.localeCompare(b.m.id));
 for(const {m,options} of pending){
  const load=new Map();
  for(const x of placed)if(x.fecha)for(const id of x.parejaIds){const k=x.fecha+'/'+id;load.set(k,(load.get(k)??0)+1)}
  const score=c=>c.parejaIds.reduce((n,id)=>n+(load.get(c.fecha+'/'+id)??0),0);
  const ordered=[...options].sort((a,b)=>score(a)-score(b)||a.fecha.localeCompare(b.fecha)||a.hora.localeCompare(b.hora));
  const found=ordered.find(c=>!validatePlacement(t,c,placed).length);
  placed.push(found??{...m,fecha:null,hora:null,pistaId:null,manual:false,motivo:options.length?'Sin hueco por conflictos o máximo diario':'Sin disponibilidad común de parejas y pista'});
 }
 return placed.sort((a,b)=>a.id.localeCompare(b.id));
}
export function editPlacement(t,plan,id,fields){
 const old=plan.find(m=>m.id===id);if(!old)throw Error('Partido inexistente');
 const m={...old,fecha:fields.fecha,hora:fields.hora,pistaId:fields.pistaId,manual:true,duracionMinutos:context(t,old).duration};
 const errors=validatePlacement(t,m,plan);if(errors.length)throw Error(errors.join('. '));
 delete m.motivo;return plan.map(x=>x.id===id?m:x);
}
export function validatePlan(t,plan){
 if(!Array.isArray(plan))throw Error('Plan inválido');
 const expected=new Map(generateFixtures(t).map(m=>[m.id,m])),seen=new Set(),placed=[];
 for(const m of plan){
  const f=expected.get(m.id);
  if(!f||seen.has(m.id)||m.divisionId!==f.divisionId||m.groupId!==f.groupId||JSON.stringify(m.parejaIds)!==JSON.stringify(f.parejaIds)||m.duracionMinutos!==f.duracionMinutos||m.fase!==f.fase)throw Error('Cruce inválido o duplicado');
  seen.add(m.id);
  if(m.fecha){const errors=validatePlacement(t,m,placed);if(errors.length)throw Error(errors.join('. '));placed.push(m)}
 }
 if(seen.size!==expected.size)throw Error('Faltan cruces');
 return plan;
}
export function publishPlan(t,plan){
 // Un calendario publicado es la fuente de los horarios vigentes. Una vista
 // previa anterior puede contener horarios que ya se han reprogramado.
 if(t.partidos.some(m=>m.planificacionId))throw Error('El calendario ya está publicado. Retíralo explícitamente para revisar la planificación.');
 validatePlan(t,plan);
 if(plan.some(m=>!m.fecha))throw Error('Resuelve los partidos sin horario antes de publicar');
 if(t.partidos.some(m=>m.estado&&m.estado!=='programado'||!m.planificacionId||m.resultado||m.sets?.length))throw Error('Hay partidos existentes que no se pueden reemplazar');
 const partidos=plan.map(m=>({...m,planificacionId:m.id,estado:'programado',pista:t.pistas.find(c=>c.id===m.pistaId).nombre,division:t.divisiones.find(d=>d.id===m.divisionId).nombre}));
 return {...t,planificacion:{partidos:plan,publicada:true},partidos};
}
export function validatePublishedCalendar(t){
 const published=t.partidos.filter(m=>m.planificacionId);
 if(!published.length)return;
 try{
  const expected=new Map(generateFixtures(t).map(m=>[m.id,m])),seen=new Set(),placed=[];
  for(const m of published){
   const f=expected.get(m.id);
   if(!f||seen.has(m.id)||m.divisionId!==f.divisionId||m.groupId!==f.groupId||JSON.stringify(m.parejaIds)!==JSON.stringify(f.parejaIds)||m.fase!==f.fase)throw Error('Cruce inválido o duplicado');
   seen.add(m.id);
   if(!['aplazado','cancelado'].includes(m.estado)&&m.fecha){
    const errors=validatePlacement(t,m,placed);if(errors.length)throw Error(errors.join('. '));placed.push(m);
   }
  }
  if(seen.size!==expected.size)throw Error('Faltan cruces');
 }catch(err){throw Error('El calendario publicado es incompatible. Retíralo para revisarlo antes de guardar. '+err.message)}
}
export function withdrawPlan(t){
 const published=t.partidos.filter(m=>m.planificacionId);
 if(published.some(m=>m.estado!=='programado'||m.resultado||m.sets?.length))throw Error('No se puede retirar un calendario con resultados o partidos iniciados');
 // Recuperar los horarios vigentes, incluidas las reprogramaciones, al
 // retirar el calendario. La vista previa guardada puede estar desactualizada.
 const partidos=published.map(m=>{
  const {id,divisionId,groupId,parejaIds,duracionMinutos,fase,fecha,hora,pistaId}=m;
  return {id,divisionId,groupId,parejaIds,duracionMinutos,fase,fecha,hora,pistaId,manual:m.manual??false};
 });
 return {...t,...(t.estadoGestion==='programado'?{estadoGestion:'inscripciones',estado:'proximo'}:{}),
  partidos:t.partidos.filter(m=>!m.planificacionId),planificacion:{partidos:structuredClone(partidos),publicada:false}};
}
// Solo información deportiva necesaria para el calendario público.
export function publicCalendar(t){
 return (t.partidos??[]).filter(m=>m.planificacionId||m.cuadroId).map(m=>({
  id:m.id,divisionId:m.divisionId,groupId:m.groupId??null,parejaIds:m.parejaIds.map(id=>t.inscripciones.some(p=>p.id===id&&p.publicarNombre===true)?id:null),
  fecha:m.fecha??null,hora:m.hora??null,pista:m.pista??null,division:m.division??t.divisiones.find(d=>d.id===m.divisionId)?.nombre??'',fase:m.fase,estado:m.estado,
  ...(publicResult(m)?{resultado:publicResult(m)}:{})
 }));
}
