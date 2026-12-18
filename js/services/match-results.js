export const resolutionLabels={normal:'Resultado normal',incomparecencia:'Incomparecencia',abandono:'Abandono',cancelacion:'Cancelación'};
export const matchStates=['pendiente','programado','enJuego','finalizado','aplazado','cancelado'];
export const officialLoss=cfg=>cfg.formato==='unSet'?[[0,6]]:[[0,6],[0,6]];
export const scoreText=sets=>(sets??[]).map(s=>Array.isArray(s)?s.join('-'):s.a+'-'+s.b).join(' | ');
export function matchConfig(t,m){
 const d=t.divisiones.find(x=>x.id===m.divisionId);
 return {...t.configuracion,...d?.configuracion,...d?.grupos?.find(g=>g.id===m.groupId)?.configuracion,...m.configuracionFase};
}
export function validSet(a,b){
 if(!Number.isSafeInteger(a)||!Number.isSafeInteger(b)||a<0||b<0)return false;
 const hi=Math.max(a,b),lo=Math.min(a,b);
 return hi===6&&lo<=4||hi===7&&(lo===5||lo===6);
}
export function validSuper(a,b){
 if(!Number.isSafeInteger(a)||!Number.isSafeInteger(b)||a<0||b<0)return false;
 const hi=Math.max(a,b),lo=Math.min(a,b);
 return hi===10&&lo<=8||hi>10&&hi-lo===2;
}
export function evaluateResult(m,cfg,input){
 const ids=m.parejaIds;
 if(!Array.isArray(ids)||ids.length!==2||!ids[0]||ids[0]===ids[1])throw Error('Parejas inválidas');
 const tipo=input.tipo??'normal';
 if(!Object.hasOwn(resolutionLabels,tipo))throw Error('Resolución inválida');
 if(tipo==='cancelacion')return {tipo,sets:[],ganadorId:null,perdedorId:null,setsGanados:[0,0],juegos:[0,0]};
 let sets=(input.sets??[]).map(s=>Array.isArray(s)?s:[s?.a,s?.b]);
 if(tipo!=='normal'){
  if(!ids.includes(input.afectadoId))throw Error('Selecciona la pareja afectada');
  const winner=1-ids.indexOf(input.afectadoId);
  sets=officialLoss(cfg).map(([a,b])=>winner===1?[a,b]:[b,a]);
 }else if(!Array.isArray(sets)||sets.length<1||sets.length>(cfg.formato==='unSet'?1:3))throw Error('Número de sets inválido');
 const target=cfg.formato==='unSet'?1:2,won=[0,0],games=[0,0];
 sets.forEach((s,i)=>{
  if(won.includes(target))throw Error('Hay sets después de finalizar el partido');
  if(!Array.isArray(s)||s.length!==2)throw Error('Marcador inválido');
  const [a,b]=s,superSet=i===2&&cfg.tercerSet==='superTieBreak'&&tipo==='normal';
  if(!(superSet?validSuper(a,b):validSet(a,b)))throw Error('Marcador inválido en el set '+(i+1));
  const w=a>b?0:1;won[w]++;
  if(superSet)games[w]++;else{games[0]+=a;games[1]+=b}
 });
 if(!won.includes(target))throw Error('El partido necesita un marcador completo');
 const winner=won[0]===target?0:1;
 return {tipo,sets:sets.map(([a,b])=>({a,b})),ganadorId:ids[winner],perdedorId:ids[1-winner],setsGanados:won,juegos:games,
  ...(tipo==='normal'?{}:{afectadoId:input.afectadoId,...(input.disputados?.length?{disputados:input.disputados}: {})})};
}
export function recordResult(t,id,input,now=new Date().toISOString()){
 const m=t.partidos.find(x=>x.id===id);if(!m)throw Error('Partido inexistente');
 if(m.cuadroId&&(!m.parejaIds.every(Boolean)||m.programacionEstado==='conflicto'))throw Error('Resuelve las plazas y los conflictos de programación antes de registrar el resultado');
 if(!['programado','enJuego','finalizado','aplazado'].includes(m.estado))throw Error('Estado incompatible');
 if(input.usarConfiguracionActual&&!m.resultado)throw Error('Solo se puede cambiar el formato de un resultado confirmado');
 const config=input.usarConfiguracionActual?matchConfig(t,m):(m.resultado?.configuracion??m.configuracionAplicada??matchConfig(t,m));
 const result=evaluateResult(m,config,input);
 const observaciones=String(input.observaciones??'').trim();if(observaciones.length>1000)throw Error('Observaciones demasiado largas');
 const resultado={...result,configuracion:structuredClone(config),confirmado:true,registradoAt:m.resultado?.registradoAt??now,modificadoAt:now,...(observaciones?{observaciones}:{})};
 const next={...m,estado:result.tipo==='cancelacion'?'cancelado':'finalizado',resultado,configuracionAplicada:structuredClone(config)};
 delete next.incidencia;delete next.motivoEstado;
 return replace(t,m,next,input.usarConfiguracionActual?'cambioFormato':m.resultado?'correccion':'registro',now);
}
function replace(t,old,next,accion,fecha){
 return {...t,partidos:t.partidos.map(m=>m.id===old.id?next:m),historialResultados:[...(t.historialResultados??[]),{partidoId:old.id,accion,fecha,anterior:old.resultado??null,nuevo:next.resultado??null}]};
}
export function changeMatchState(t,id,state,motivo='',now=new Date().toISOString()){
 const m=t.partidos.find(x=>x.id===id);if(!m)throw Error('Partido inexistente');
 const allowed={programado:['enJuego','aplazado','cancelado'],enJuego:['aplazado'],aplazado:['programado','cancelado'],pendiente:['programado','cancelado'],finalizado:[],cancelado:[]};
 if(m.resultado||!allowed[m.estado]?.includes(state))throw Error('Transición no permitida');
 if(state==='programado'&&(!m.fecha||!m.hora||!m.pistaId))throw Error('Reprograma el partido con un horario válido');
 if(String(motivo).length>500)throw Error('Motivo demasiado largo');
 return replace(t,m,{...m,estado:state,...(motivo?{motivoEstado:String(motivo)}:{})},state,now);
}
export function reopenMatch(t,id,now=new Date().toISOString()){
 const m=t.partidos.find(x=>x.id===id);if(!m?.resultado)throw Error('No hay resultado para retirar');
 const next={...m,estado:'programado'};delete next.resultado;delete next.configuracionAplicada;
 return replace(t,m,next,'reapertura',now);
}
export function validateResults(t){
 for(const m of t.partidos??[]){
  if(!m.planificacionId&&!m.cuadroId)continue;
  if(!matchStates.includes(m.estado))throw Error('Estado de partido inválido');
  if(m.estado==='finalizado'&&!m.resultado)throw Error('Falta el resultado confirmado');
  if(m.resultado){
   if(m.resultado.confirmado!==true||!m.resultado.configuracion||!['finalizado','cancelado'].includes(m.estado))throw Error('Resultado inválido');
   const r=evaluateResult(m,m.resultado.configuracion,m.resultado);
   for(const k of ['ganadorId','perdedorId','sets','setsGanados','juegos'])if(JSON.stringify(r[k])!==JSON.stringify(m.resultado[k]))throw Error('Resultado desincronizado');
   if((r.tipo==='cancelacion')!==(m.estado==='cancelado'))throw Error('Estado de resolución inválido');
  }
 }
 return t;
}
export function resultSummary(matches){
 const count=s=>matches.filter(m=>m.estado===s).length;
 const finalizados=count('finalizado'),cancelados=count('cancelado');
 return {total:matches.length,finalizados,cancelados,enJuego:count('enJuego'),aplazados:count('aplazado'),pendientes:count('programado')+count('pendiente'),porcentaje:matches.length>cancelados?Math.round(finalizados/(matches.length-cancelados)*100):0};
}

import {validatePlacement} from './match-scheduling.js';
export function rescheduleMatch(t,id,fields,now=new Date().toISOString()){
 const m=t.partidos.find(x=>x.id===id);if(!m||m.resultado||!['aplazado','programado','pendiente'].includes(m.estado))throw Error('Partido no reprogramable');
 const next={...m,fecha:fields.fecha,hora:fields.hora,pistaId:fields.pistaId,manual:true,estado:'programado'};
 const errors=validatePlacement(t,next,t.partidos.filter(x=>!['aplazado','cancelado'].includes(x.estado)));if(errors.length)throw Error(errors.join('. '));
 next.pista=t.pistas.find(c=>c.id===next.pistaId).nombre;
 delete next.incidencia;delete next.motivoEstado;
 return replace(t,m,next,'reprogramacion',now);
}
export function flagDoubleAbsence(t,id,now=new Date().toISOString()){
 const m=t.partidos.find(x=>x.id===id);if(!m||m.resultado||!['programado','enJuego','aplazado'].includes(m.estado))throw Error('Estado incompatible');
 return replace(t,m,{...m,estado:'aplazado',incidencia:'dobleIncomparecencia',motivoEstado:'Ambas parejas ausentes. Pendiente de resolución administrativa.'},'incidencia',now);
}
export function publicResult(m){
 const r=m.resultado;if(!r?.confirmado)return null;
 return {tipo:r.tipo,sets:r.sets,setsGanados:r.setsGanados,juegos:r.juegos,ganadorIndex:m.parejaIds.indexOf(r.ganadorId)};
}

