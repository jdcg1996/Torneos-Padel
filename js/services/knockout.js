import {groupStandings,qualificationCandidates} from './standings.js';
import {reopenMatch} from './match-results.js';

const uid=()=>crypto.randomUUID();
const fail=message=>{throw Error(message)};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const roundName=n=>({2:'Final',4:'Semifinales',8:'Cuartos de final',16:'Octavos de final',32:'Dieciseisavos de final',64:'Treintaidosavos de final'})[n]??'Ronda de '+n;

// Las plazas conservan su identidad y origen aunque cambie la inscripción resuelta.
export function selectQualifiers(t,divisionId,{directos=0,adicionales=[]}={}){
 const d=t.divisiones.find(x=>x.id===divisionId);if(!d)fail('División inexistente');
 if(!Number.isInteger(directos)||directos<0)fail('Plazas directas inválidas');
 const groups=d.grupos??[], slots=[],warnings=[];let definitive=true;
 if(!groups.length)fail('No hay grupos');
 for(const g of groups){
  const result=groupStandings(t,divisionId,g.id);
  if(directos>result.rows.length)fail('Hay más plazas directas que parejas por grupo');
  if(!result.definitiva)definitive=false;
  for(let pos=1;pos<=directos;pos++){
   const row=result.rows.find(r=>r.pos===pos&&!r.empatada);
   slots.push({tipo:'grupo',divisionId,groupId:g.id,pos,parejaId:result.definitiva?row?.id??null:null,candidatoId:row?.id??null,definitiva:result.definitiva&&!!row});
  }
 }
 const positions=new Set();
 for(const rule of adicionales){
  const {pos,cantidad}=rule;
  if(!Number.isInteger(pos)||pos<=directos||positions.has(pos)||!Number.isInteger(cantidad)||cantidad<1||cantidad>groups.length)fail('Plazas adicionales inválidas');
  positions.add(pos);
  const comparison=qualificationCandidates(t,divisionId,pos,cantidad);
  if(comparison.rows.length<cantidad&&comparison.gruposCompletos)fail('No hay suficientes candidatos');
  if(!comparison.definitiva){definitive=false;warnings.push('Comparación pendiente para la posición '+pos)}
  for(let rank=1;rank<=cantidad;rank++){
   const row=comparison.rows.find(r=>r.pos===rank&&!r.empatada);
   slots.push({tipo:'comparacion',divisionId,pos,rango:rank,parejaId:comparison.definitiva?row?.id??null:null,candidatoId:row?.id??null,definitiva:comparison.definitiva&&!!row});
  }
 }
 const ids=slots.map(s=>s.parejaId).filter(Boolean);
 if(new Set(ids).size!==ids.length)fail('Una pareja ocupa dos plazas');
 return {slots,definitiva:definitive&&slots.every(s=>s.definitiva),advertencias:warnings};
}

function seedOrder(size){
 let order=[1,2];
 for(let n=4;n<=size;n*=2)order=order.flatMap(x=>[x,n+1-x]);
 return order;
}
export function occupiedPositions(count){
 let size=2;while(size<count)size*=2;
 return seedOrder(size).map((seed,i)=>seed<=count?i:null).filter(i=>i!==null);
}
function shuffle(items,random){
 const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a;
}
export function generateBracket({torneoId,divisionId,participantes,tipo='principal',metodo='automatico',restriccion='preferente',fijas={},tercerPuesto=false,configuracion={},rondasConfig={},random=Math.random,id=uid,now=new Date().toISOString()}){
 if(!Array.isArray(participantes)||participantes.length<2)fail('Se necesitan al menos dos plazas');
 if(!['automatico','aleatorio','manual'].includes(metodo)||!['obligatoria','preferente','desactivada'].includes(restriccion))fail('Método o restricción inválidos');
 const keys=participantes.map(p=>p.parejaId??p.clave??JSON.stringify([p.tipo,p.groupId,p.pos,p.rango,p.partidoId]));
 if(new Set(keys).size!==keys.length)fail('Plazas duplicadas');
 let size=2;while(size<participantes.length)size*=2;
 const bye=size-participantes.length;
 const order=seedOrder(size), slots=Array(size).fill(null), fixed=new Set();
 for(const [index,key] of Object.entries(fijas)){
  const i=Number(index),p=participantes.find((x,j)=>keys[j]===key);
  if(!Number.isInteger(i)||i<0||i>=size||!p||fixed.has(key))fail('Fijaciones incompatibles');
  slots[i]=p;fixed.add(key);
 }
 const remaining=participantes.filter((p,i)=>!fixed.has(keys[i]));
 const preferred=metodo==='aleatorio'?shuffle(remaining,random):[...remaining].sort((a,b)=>(a.pos??999)-(b.pos??999));
 if(metodo==='manual'){
  if(!Object.keys(fijas).length)fail('Asigna las posiciones manualmente');
  for(let i=0;i<size;i++)if(!slots[i]&&preferred.length)slots[i]=preferred.shift();
 }else{
  // Los números de cabeza de serie determinan el reparto de pases directos.
  const indexes=order.map((seed,i)=>({seed,i})).sort((a,b)=>a.seed-b.seed);
  for(const {i} of indexes)if(!slots[i]&&preferred.length)slots[i]=preferred.shift();
 }
 const conflict=(a,b)=>a&&b&&a.groupId&&a.groupId===b.groupId;
 if(restriccion!=='desactivada'){
  // Buscar intercambios que reduzcan cruces del mismo grupo, preservando fijaciones.
  const cost=()=>slots.reduce((n,x,i)=>n+(i%2===0&&conflict(x,slots[i+1])?1:0),0);
  const movable=i=>!Object.hasOwn(fijas,String(i));
  for(let pass=0;pass<size;pass++){
   let best=cost(),pair=null;
   for(let i=0;i<size;i++)for(let j=i+1;j<size;j++){
    if(!movable(i)||!movable(j)||!slots[i]||!slots[j])continue;
    [slots[i],slots[j]]=[slots[j],slots[i]];const c=cost();[slots[i],slots[j]]=[slots[j],slots[i]];
    if(c<best){best=c;pair=[i,j]}
   }
   if(!pair)break;const [i,j]=pair;[slots[i],slots[j]]=[slots[j],slots[i]];
  }
  if(cost()&&restriccion==='obligatoria')fail('No se pudo cumplir la restricción obligatoria con las posiciones fijadas');
 }
 // No se permiten dos huecos vacíos enfrentados en la primera ronda.
 if(slots.some((p,i)=>i%2===0&&!p&&!slots[i+1]))fail('Hay dos pases vacíos enfrentados');
 const bracketId=id(),rounds=[],matches=[];
 const add=(name,order,count,kind='principal')=>{
  const cfg=rondasConfig[order]??{};
  const r={id:id(),nombre:name,orden:order,numeroEncuentros:count,tipo:kind,configuracion:{...configuracion,...cfg},};
  rounds.push(r);return r;
 };
 let sources=slots.map(p=>p?{tipo:'plaza',id:id(),origen:{...p}}:null), n=size,ord=0,pases=[];
 while(n>=2){
  const r=add(n===size&&bye?'Ronda preliminar':roundName(n),ord++,n/2);
  const next=[];
  for(let i=0;i<n;i+=2){
   const a=sources[i],b=sources[i+1];
   if(!a||!b){pases.push({rondaId:r.id,posicion:i/2,plazaId:(a??b).id,origen:(a??b).origen});r.numeroEncuentros--;next.push(a??b);continue}
   const m={id:id(),torneoId,divisionId,cuadroId:bracketId,rondaId:r.id,posicion:i/2,fase:r.nombre,
    origenes:[a,b],parejaIds:[null,null],estado:'pendiente',configuracionFase:r.configuracion};
   matches.push(m);next.push({tipo:'ganador',partidoId:m.id});
  }
  sources=next;n/=2;
 }
 if(tercerPuesto){
  const semis=matches.filter(m=>m.rondaId===rounds.at(-2)?.id);
  if(semis.length!==2)fail('El tercer puesto requiere semifinales');
  const r=add('Tercer puesto',ord,1,'tercero');
  matches.push({id:id(),torneoId,divisionId,cuadroId:bracketId,rondaId:r.id,posicion:0,fase:r.nombre,
   origenes:semis.map(m=>({tipo:'perdedor',partidoId:m.id})),parejaIds:[null,null],estado:'pendiente',configuracionFase:r.configuracion});
 }
 const bracket={id:bracketId,torneoId,divisionId,tipo,nombre:tipo==='principal'?'Cuadro principal':'Consolación',metodo,restriccion,
  configuracion,participantes:slots.filter(Boolean),rondas:rounds,partidoIds:matches.map(m=>m.id),pasesDirectos:bye,pases,
  finalId:matches.find(m=>m.rondaId===rounds.find(r=>r.nombre==='Final')?.id)?.id??null,creadoAt:now,modificadoAt:now};
 return {cuadro:bracket,partidos:matches};
}

export function validateDependencies(cuadro,partidos){
 const byId=new Map(partidos.map(m=>[m.id,m]));
 if(byId.size!==partidos.length)fail('Partidos duplicados');
 const seen=new Set(),visiting=new Set();
 const visit=m=>{
  if(visiting.has(m.id))fail('Dependencia circular');
  if(seen.has(m.id))return;
  visiting.add(m.id);
  for(const o of m.origenes??[]){
   if(!['ganador','perdedor'].includes(o.tipo))continue;
   const parent=byId.get(o.partidoId);
   if(!parent||parent.cuadroId!==cuadro.id)fail('Origen inexistente o ajeno al cuadro');
   visit(parent);
  }
  visiting.delete(m.id);seen.add(m.id);
 };
 for(const id of cuadro.partidoIds){const m=byId.get(id);if(!m||m.cuadroId!==cuadro.id)fail('Partido ajeno al cuadro');visit(m)}
 return true;
}

function resolveOrigin(t,o){
 if(!o)return null;
 if(o.tipo==='plaza'){
  const s=o.origen;
  if(s.tipo==='ganador'||s.tipo==='perdedor')return resolveOrigin(t,s);
  if(s.tipo==='grupo'){
   const r=groupStandings(t,t.inscripciones.find(p=>p.groupId===s.groupId)?.divisionId,s.groupId);
   return r.definitiva?r.rows.find(x=>x.pos===s.pos&&!x.empatada)?.id??null:null;
  }
  if(s.tipo==='comparacion'){
   const r=qualificationCandidates(t,s.divisionId,s.pos,s.rango);
   return r.candidatosDefinitivos[s.rango-1]??null;
  }
  return s.parejaId??null;
 }
 const m=t.partidos.find(x=>x.id===o.partidoId);
 return m?.resultado?.confirmado&&m.estado==='finalizado'?m.resultado[o.tipo==='ganador'?'ganadorId':'perdedorId']??null:null;
}

// Recalcula en orden de dependencias y protege cualquier encuentro ya iniciado.
export function reconcileBrackets(t){
 let next={...t,partidos:t.partidos.map(m=>({...m}))};
 const brackets=next.eliminatorias??[];
 for(const b of brackets){
  const ms=next.partidos.filter(m=>m.cuadroId===b.id);
  validateDependencies(b,ms);
  const rounds=new Map(b.rondas.map(r=>[r.id,r.orden]));
  for(const m of [...ms].sort((a,c)=>(rounds.get(a.rondaId)??0)-(rounds.get(c.rondaId)??0))){
   const ids=m.origenes.map(o=>resolveOrigin(next,o));
   if(ids[0]&&ids[0]===ids[1])fail('Una pareja ocupa ambas plazas');
   if(!same(ids,m.parejaIds)){
    if(m.resultado||['enJuego','finalizado'].includes(m.estado))fail('Corrección bloqueada: el partido dependiente '+m.id+' ya se inició o finalizó');
    m.parejaIds=ids;
    if(['pendiente','programado'].includes(m.estado))m.estado=ids.every(Boolean)&&m.fecha?'programado':'pendiente';
    if(m.fecha){m.programacionEstado='pendienteValidacion'}
   }
  }
 }
 const eliminatorias=brackets.map(b=>{
  const ms=next.partidos.filter(m=>m.cuadroId===b.id),final=next.partidos.find(m=>m.id===b.finalId);
  const complete=ms.filter(m=>m.estado==='finalizado'&&m.resultado?.confirmado).length;
  const champion=final?.resultado?.confirmado&&final.estado==='finalizado'?final.resultado:null;
  const pending=ms.some(m=>(m.origenes??[]).some(o=>o.tipo==='plaza'&&!resolveOrigin(next,o)));
  const estado=complete===ms.length&&champion?'Finalizado':ms.some(m=>m.estado==='enJuego'||m.resultado)?'En competición':pending?'Pendiente de clasificados':'Preparado';
  return {...b,estado,campeonId:champion?.ganadorId??null,subcampeonId:champion?.perdedorId??null,
   progreso:{total:ms.length,finalizados:complete,porcentaje:ms.length?Math.round(100*complete/ms.length):0}};
 });
 return {...next,eliminatorias};
}
export function addBracket(t,generated){
 const b=generated.cuadro;
 if(b.torneoId!==t.id||!t.divisiones.some(d=>d.id===b.divisionId))fail('División inválida');
 const division=t.divisiones.find(d=>d.id===b.divisionId);
 if((division.configuracion?.competicion??t.configuracion?.competicion)==='liga')fail('Una liga no requiere eliminatorias');
 if((t.eliminatorias??[]).some(x=>x.divisionId===b.divisionId&&x.tipo===b.tipo))fail('Ya existe un cuadro de este tipo');
 const ids=new Set(t.inscripciones.filter(p=>p.divisionId===b.divisionId).map(p=>p.id));
 for(const p of b.participantes)if(p.parejaId&&!ids.has(p.parejaId))fail('Inscripción ajena a la división');
 const other=(t.eliminatorias??[]).filter(x=>x.divisionId===b.divisionId&&x.tipo!==b.tipo).flatMap(x=>x.participantes);
 const key=p=>p.tipo==='grupo'?JSON.stringify(['grupo',p.groupId,p.pos]):p.tipo==='comparacion'?JSON.stringify(['comparacion',p.pos,p.rango]):null;
 for(const p of b.participantes){
  if(p.tipo==='perdedor')continue;
  if(other.some(q=>p.parejaId&&p.parejaId===q.parejaId||key(p)&&key(p)===key(q)))fail('Una pareja o plaza está asignada a ambos cuadros');
 }
 return reconcileBrackets({...t,eliminatorias:[...(t.eliminatorias??[]),b],partidos:[...t.partidos,...generated.partidos]});
}
export function replaceBracket(t,id,generated,confirmed=false){
 if(!confirmed)fail('Confirma la regeneración y retirada de horarios');
 const old=t.eliminatorias.find(b=>b.id===id);
 if(!old||old.divisionId!==generated.cuadro.divisionId||old.tipo!==generated.cuadro.tipo)fail('Cuadro inválido');
 const ids=new Set(old.partidoIds),matches=t.partidos.filter(m=>ids.has(m.id));
 if(matches.some(m=>m.resultado||['enJuego','finalizado'].includes(m.estado)))fail('No se puede regenerar un cuadro iniciado');
 if(t.partidos.some(m=>!ids.has(m.id)&&(m.origenes??[]).some(o=>ids.has(o.partidoId)||ids.has(o.origen?.partidoId))))fail('Otro cuadro depende de este cuadro');
 return addBracket({...t,eliminatorias:t.eliminatorias.filter(b=>b.id!==id),partidos:t.partidos.filter(m=>!ids.has(m.id))},generated);
}
export function dependentMatches(t,id){
 const found=new Set([id]),out=[];
 for(let changed=true;changed;){
  changed=false;
  for(const m of t.partidos){
   if(found.has(m.id))continue;
   if((m.origenes??[]).some(o=>found.has(o.partidoId)||found.has(o.origen?.partidoId))){
    found.add(m.id);out.push(m.id);changed=true;
   }
  }
 }
 return out;
}
// La confirmación explícita de la interfaz debe preceder a esta operación.
export function reopenAffected(t,id,confirmed=false){
 if(!confirmed)fail('Confirma la retirada de los resultados afectados');
 const source=t.partidos.find(m=>m.id===id);
 const affected=source&&!source.cuadroId
  ?t.partidos.filter(m=>m.divisionId===source.divisionId&&m.cuadroId).map(m=>m.id)
  :dependentMatches(t,id);
 let next=t;
 for(const key of [...affected].reverse().concat(id)){
  const m=next.partidos.find(x=>x.id===key);
  if(m?.estado==='enJuego')fail('Detén administrativamente los partidos iniciados antes de reabrir');
  if(m?.resultado)next=reopenMatch(next,key);
 }
 return reconcileBrackets(next);
}
export function divisionCompletion(t,divisionId){
 const d=t.divisiones.find(x=>x.id===divisionId);if(!d)fail('División inexistente');
 const format=d.configuracion?.competicion??t.configuracion?.competicion;
 if(format==='liga'){
  const s=groupStandings(t,divisionId,null);
  return {divisionId,completa:s.definitiva,campeonId:s.definitiva?s.rows[0]?.id??null:null,subcampeonId:s.definitiva?s.rows[1]?.id??null:null};
 }
 const bs=(t.eliminatorias??[]).filter(b=>b.divisionId===divisionId),main=bs.find(b=>b.tipo==='principal'),con=bs.find(b=>b.tipo==='consolacion');
 const third=t.partidos.find(m=>m.cuadroId===main?.id&&m.fase==='Tercer puesto');
 const complete=b=>b?.estado==='Finalizado';
 return {divisionId,completa:!!main&&complete(main)&&(format==='gruposConsolacion'?!!con&&complete(con):!con||complete(con))&&(!third||third.estado==='finalizado'&&!!third.resultado?.ganadorId),
  campeonId:main?.campeonId??null,subcampeonId:main?.subcampeonId??null,terceroId:third?.resultado?.ganadorId??null,
  campeonConsolacionId:con?.campeonId??null,subcampeonConsolacionId:con?.subcampeonId??null,
  final:t.partidos.find(m=>m.id===main?.finalId)?.resultado?.sets??null};
}
export function tournamentCompletion(t){
 const divisiones=t.divisiones.map(d=>divisionCompletion(t,d.id));
 return {divisiones,preparado:divisiones.length>0&&divisiones.every(d=>d.completa)};
}
export function publicBrackets(t){
 const publicId=id=>t.inscripciones.some(p=>p.id===id&&p.publicarNombre===true)?id:null;
 return (t.eliminatorias??[]).map(b=>({
  divisionId:b.divisionId,tipo:b.tipo,nombre:b.nombre,estado:b.estado,
  campeonId:publicId(b.campeonId),subcampeonId:publicId(b.subcampeonId),
  rondas:b.rondas.map(r=>({orden:r.orden,nombre:r.nombre,partidos:(t.partidos??[]).filter(m=>m.cuadroId===b.id&&m.rondaId===r.id).map(m=>({
   id:m.id,parejaIds:m.parejaIds.map(publicId),estado:m.estado,fecha:m.fecha??null,hora:m.hora??null,pista:m.pista??null,
   origenes:(m.origenes??[]).map(o=>o.tipo==='plaza'?{tipo:'plaza',pos:o.origen?.pos??null,groupId:o.origen?.groupId??null}:{tipo:o.tipo,partidoId:o.partidoId}),
   resultado:m.resultado?.confirmado?{tipo:m.resultado.tipo,sets:m.resultado.sets,setsGanados:m.resultado.setsGanados,ganadorIndex:m.parejaIds.indexOf(m.resultado.ganadorId)}:null
  }))}))
 }));
}
