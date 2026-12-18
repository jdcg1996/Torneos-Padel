// Las estadísticas se reconstruyen siempre desde los resultados confirmados.
const compareId=(a,b)=>String(a).localeCompare(String(b),'en');
const key=ids=>JSON.stringify([...ids].sort(compareId));
const numeric=(a,b)=>b-a;
export const sportingSignature=rows=>JSON.stringify([...rows].sort((a,b)=>compareId(a.id,b.id)).map(r=>[r.id,r.pg,r.pp,r.sg,r.sp,r.jg,r.jp,r.huella??'']));

function partition(rows,score){
 const buckets=new Map();
 for(const r of rows){const n=score(r);if(!buckets.has(n))buckets.set(n,[]);buckets.get(n).push(r)}
 return [...buckets].sort(([a],[b])=>numeric(a,b)).map(([,v])=>v);
}
function orderTies(rows,matches,resolutions,cross=false,fixtures=[]){
 const pending=[],reasons=new Map();
 const note=(group,label)=>group.forEach(r=>reasons.set(r.id,[...(reasons.get(r.id)??[]),label]));
 function resolve(group,step=0){
  if(group.length<2)return [group];
  if(step===0&&!cross){
   const ids=new Set(group.map(r=>r.id));
   const internal=matches.filter(m=>ids.has(m.a)&&ids.has(m.b));
   const pairs=new Map();
   for(const m of internal){const k=key([m.a,m.b]);pairs.set(k,(pairs.get(k)??0)+1)}
   const counts=[...pairs.values()];
   const scheduled=fixtures.filter(m=>ids.has(m.parejaIds?.[0])&&ids.has(m.parejaIds?.[1]));
   const complete=pairs.size===group.length*(group.length-1)/2&&counts.every(n=>n===counts[0])&&scheduled.length===internal.length;
   if(complete){
    const wins=new Map(group.map(r=>[r.id,0]));
    for(const m of internal)wins.set(m.winner,wins.get(m.winner)+1);
    const parts=partition(group,r=>wins.get(r.id));
    if(parts.length>1){note(group,'Enfrentamiento directo o miniclasificación');return parts.flatMap(p=>resolve(p,0))}
   }
  }
  const criteria=['ds','dj','jg'];
  const start=Math.max(0,step);
  for(let i=start;i<criteria.length;i++){
   const parts=partition(group,r=>r[criteria[i]]);
   if(parts.length>1){note(group,({ds:'Diferencia de sets',dj:'Diferencia de juegos',jg:'Juegos ganados'})[criteria[i]]);return parts.flatMap(p=>resolve(p,0))}
  }
  const ids=group.map(r=>r.id),signature=sportingSignature(group);
  const resolution=resolutions.find(r=>key(r.parejaIds??[])===key(ids)&&r.firma===signature&&
   Array.isArray(r.orden)&&r.orden.length===ids.length&&new Set(r.orden).size===ids.length&&r.orden.every(id=>ids.includes(id)));
  if(resolution){note(group,'Resolución administrativa');return resolution.orden.map(id=>[group.find(r=>r.id===id)])}
  pending.push({parejaIds:[...ids].sort(compareId),firma:signature});
  return [[...group].sort((a,b)=>a.orden-b.orden||compareId(a.id,b.id))];
 }
 const initial=partition(rows,r=>r.pg);
 if(initial.length>1)note(rows,'Número de victorias');
 return {groups:initial.flatMap(g=>resolve(g)),pending,reasons};
}

export function calculateStandings({parejas=[],partidos=[],torneoId,divisionId,groupId=null,resoluciones=[],configuracion={},canceladosAceptados=[]}={}){
 const warnings=[], rows=parejas.map((p,i)=>({id:p.id,orden:p.orden??i,pj:0,pg:0,pp:0,sg:0,sp:0,ds:0,jg:0,jp:0,dj:0,racha:[],partidos:[]}));
 const byId=new Map(rows.map(r=>[r.id,r]));
 if(byId.size!==rows.length)throw Error('Inscripciones duplicadas');
 const relevant=partidos.filter(m=>m.divisionId===divisionId&&(m.groupId??null)===groupId&&['Liga','Grupos'].includes(m.fase));
 const counts=new Map();for(const m of relevant)counts.set(m.id,(counts.get(m.id)??0)+1);
 const matches=[];let closed=0;
 for(const m of [...relevant].sort((a,b)=>(a.fecha??'').localeCompare(b.fecha??'')||(a.hora??'').localeCompare(b.hora??'')||compareId(a.id,b.id))){
  if(!m.id||counts.get(m.id)!==1){warnings.push('Partido duplicado o sin identificador');continue}
  const ids=m.parejaIds??[],r=m.resultado;
  if(ids.length!==2||ids[0]===ids[1]||ids.some(id=>!byId.has(id))||m.torneoId&&m.torneoId!==torneoId){
   warnings.push('Referencias de partido inválidas: '+m.id);continue;
  }
  for(const id of ids)byId.get(id).partidos.push(m.id);
  if(r?.confirmado&&r.tipo==='cancelacion'&&canceladosAceptados.some(c=>c.id===m.id&&c.revision===r.modificadoAt&&!!c.revision)){closed++;continue}
  if(m.estado!=='finalizado'||r?.confirmado!==true||!['normal','incomparecencia','abandono'].includes(r.tipo))continue;
  if(!ids.includes(r.ganadorId)||!ids.includes(r.perdedorId)||r.ganadorId===r.perdedorId||
   ![r.setsGanados,r.juegos].every(a=>Array.isArray(a)&&a.length===2&&a.every(n=>Number.isSafeInteger(n)&&n>=0))||
   r.setsGanados[ids.indexOf(r.ganadorId)]<=r.setsGanados[ids.indexOf(r.perdedorId)]){
   warnings.push('Resultado inválido: '+m.id);continue;
  }
  const formats=JSON.stringify([r.configuracion?.formato??configuracion.formato,r.configuracion?.tercerSet??configuracion.tercerSet]);
  matches.push({a:ids[0],b:ids[1],winner:r.ganadorId,formats});closed++;
  ids.forEach((id,i)=>{const s=byId.get(id),win=id===r.ganadorId;s.pj++;s[win?'pg':'pp']++;s.sg+=r.setsGanados[i];s.sp+=r.setsGanados[1-i];s.jg+=r.juegos[i];s.jp+=r.juegos[1-i];s.racha.push(win?'V':'D')});
 }
 if(new Set(matches.map(m=>m.formats)).size>1)warnings.push('Formatos deportivos diferentes dentro del grupo');
 for(const r of rows){
  r.ds=r.sg-r.sp;r.dj=r.jg-r.jp;r.porcentaje=r.pj?100*r.pg/r.pj:0;r.previstos=r.partidos.length;r.pendientes=r.previstos-r.pj;
  r.huella=JSON.stringify(relevant.filter(m=>m.parejaIds?.includes(r.id)).sort((a,b)=>compareId(a.id,b.id))
   .map(m=>[m.id,m.estado,m.resultado?.tipo??null,m.resultado?.ganadorId??null,m.resultado?.setsGanados??null,m.resultado?.juegos??null]));
 }
 const {groups,pending,reasons}=orderTies(rows,matches,resoluciones.filter(r=>!r.contexto&&r.torneoId===torneoId&&r.divisionId===divisionId&&(r.groupId??null)===groupId),false,relevant);
 let pos=1;const ordered=groups.flatMap(g=>{const p=pos;pos+=g.length;return g.map(r=>({...r,pos:p,empatada:g.length>1,criterios:reasons.get(r.id)??[]}))});
 const fixtures=new Set(relevant.filter(m=>m.parejaIds?.length===2).map(m=>key(m.parejaIds)));
 const missing=rows.length*(rows.length-1)/2-fixtures.size;
 if(missing>0)warnings.push('Faltan enfrentamientos obligatorios');
 const total=relevant.length+Math.max(0,missing),definitiva=rows.length>=2&&total>0&&closed===total&&!pending.length&&!warnings.length;
 const estado=definitiva?'Clasificación definitiva':pending.length&&closed===total&&total?'Pendiente de resolución':closed===0?'Sin iniciar':closed===total?'Completado':'En competición';
 return {rows:ordered,empates:pending,advertencias:[...new Set(warnings)],formatos:[...new Set(matches.map(m=>m.formats))].sort(),
  cancelacionesPendientes:relevant.filter(m=>m.estado==='cancelado'&&m.resultado?.tipo==='cancelacion'&&m.resultado.confirmado&&!canceladosAceptados.some(c=>c.id===m.id&&c.revision===m.resultado.modificadoAt&&!!c.revision)).map(m=>m.id),definitiva,estado,
  progreso:{previstos:total,computables:matches.length,resueltos:closed,pendientes:total-closed,porcentaje:total?Math.round(100*closed/total):0}};
}

export function groupStandings(t,divisionId,groupId=null){
 const result=calculateStandings({torneoId:t.id,divisionId,groupId,
  parejas:t.inscripciones.filter(p=>p.divisionId===divisionId&&(groupId===null||p.groupId===groupId)),
  partidos:t.partidos,configuracion:t.configuracion,resoluciones:t.resolucionesEmpate??[],canceladosAceptados:t.canceladosAceptados??[]});
 if(groupId!==null){
  const d=t.divisiones.find(x=>x.id===divisionId);
  const sizes=(d?.grupos??[]).map(g=>t.inscripciones.filter(p=>p.divisionId===divisionId&&p.groupId===g.id).length);
  if(new Set(sizes).size>1||!d?.grupos?.some(g=>g.id===groupId)){
   result.advertencias.push('Composición de grupos inválida');result.definitiva=false;result.estado='Pendiente de resolución';
  }
 }
 return result;
}

export function compareGroups(t,divisionId,position){
 if(!Number.isInteger(position)||position<1)throw Error('Posición inválida');
 const d=t.divisiones.find(x=>x.id===divisionId);if(!d)throw Error('División inexistente');
 const groups=(d.grupos??[]).map(g=>({id:g.id,result:groupStandings(t,divisionId,g.id)}));
 const warnings=[];
 const sizes=groups.map(g=>g.result.rows.length);
 if(new Set(sizes).size>1)warnings.push('Los grupos tienen tamaños diferentes');
 const configs=groups.map(g=>JSON.stringify(g.result.formatos.length?g.result.formatos:
  [JSON.stringify([d.configuracion?.formato??t.configuracion?.formato,d.configuracion?.tercerSet??t.configuracion?.tercerSet])]));
 const schedules=groups.map(g=>JSON.stringify([...new Set(g.result.rows.map(r=>r.previstos))].sort()));
 if(new Set(configs).size>1||new Set(schedules).size>1||schedules.some(s=>JSON.parse(s).length>1)||groups.some(g=>g.result.advertencias.length))warnings.push('Los grupos no son comparables');
 const candidates=groups.flatMap(g=>{
  const row=g.result.rows.find(r=>r.pos===position);
  if(!row)return [];
  if(row.empatada){warnings.push('Hay posiciones pendientes de desempate');return []}
  return [{...row,groupId:g.id}];
 });
 if(candidates.length!==groups.length)warnings.push('Faltan posiciones válidas');
 // Las victorias son el primer criterio también entre grupos.
 const scoped=(t.resolucionesEmpate??[]).filter(r=>r.torneoId===t.id&&r.divisionId===divisionId&&r.contexto==='comparacion:'+position);
 const {groups:ordered, pending}=orderTies(candidates,[],scoped,true);
 let pos=1;const rows=ordered.flatMap(g=>{const p=pos;pos+=g.length;return g.map(r=>({...r,pos:p,empatada:g.length>1}))});
 const gruposCompletos=groups.length>0&&groups.every(g=>g.result.definitiva);
 return {rows,empates:pending,advertencias:[...new Set(warnings)],gruposCompletos,definitiva:gruposCompletos&&!warnings.length&&!pending.length};
}

export function qualificationCandidates(t,divisionId,position,limit=Infinity){
 const result=compareGroups(t,divisionId,position);
 if(!(limit===Infinity||Number.isInteger(limit)&&limit>0))throw Error('Número de plazas inválido');
 const rows=result.rows.filter(r=>r.pos<=limit);
 const definitive=result.definitiva&&rows.length<=limit&&!rows.some(r=>r.empatada);
 return {...result,rows,definitiva:definitive,candidatosDefinitivos:definitive?rows.map(r=>r.id):[]};
}

export function resolveStandingTie(t,{divisionId,groupId=null,contexto,parejaIds,orden,firma,motivo=''},fecha=new Date().toISOString()){
 const result=contexto?.startsWith('comparacion:')?compareGroups(t,divisionId,Number(contexto.split(':')[1])):groupStandings(t,divisionId,groupId);
 if((contexto?!result.gruposCompletos:result.progreso.pendientes>0)||!result.empates.some(e=>e.firma===firma&&key(e.parejaIds)===key(parejaIds))||
  !Array.isArray(orden)||orden.length!==parejaIds.length||key(orden)!==key(parejaIds)||new Set(orden).size!==orden.length)throw Error('El empate ya no es válido');
 if(String(motivo).length>500)throw Error('Motivo demasiado largo');
 const item={torneoId:t.id,divisionId,groupId,...(contexto?{contexto}:{}),parejaIds,orden,firma,motivo:String(motivo),fecha};
 return {...t,resolucionesEmpate:[...(t.resolucionesEmpate??[]).filter(r=>!(r.divisionId===divisionId&&r.groupId===groupId&&r.contexto===contexto&&key(r.parejaIds)===key(parejaIds))),item]};
}

export function acceptCancellation(t,id){
 const m=t.partidos.find(x=>x.id===id);
 if(!m||m.estado!=='cancelado'||!m.resultado?.confirmado||m.resultado.tipo!=='cancelacion'||!m.resultado.modificadoAt)throw Error('Cancelación inválida');
 return {...t,canceladosAceptados:[...(t.canceladosAceptados??[]).filter(c=>c.id!==id),{id,revision:m.resultado.modificadoAt}]};
}

// Proyección regenerable. Los identificadores privados se sustituyen por
// posiciones de inscripción, sin nombres ni datos administrativos.
export function publicStandings(t){
 const publicId=id=>{
  const i=t.inscripciones.findIndex(p=>p.id===id);
  return i<0?null:t.inscripciones[i].publicarNombre===true?id:'anon-'+i;
 };
 return (t.divisiones??[]).flatMap(d=>{
  const groups=(d.configuracion?.competicion??t.configuracion?.competicion)==='liga'?[null]:(d.grupos??[]).map(g=>g.id);
  return groups.map(groupId=>{
   const v=groupStandings(t,d.id,groupId);
   return {divisionId:d.id,groupId,definitiva:v.definitiva,estado:v.estado,progreso:v.progreso,
    rows:v.rows.map(r=>({id:publicId(r.id),pos:r.pos,empatada:r.empatada,pj:r.pj,pg:r.pg,pp:r.pp,sg:r.sg,sp:r.sp,ds:r.ds,jg:r.jg,jp:r.jp,dj:r.dj,racha:r.racha,partidos:r.partidos,criterios:r.criterios})),
    advertencias:v.advertencias.length?['Revisa la integridad o comparabilidad deportiva del grupo.']:[]};
  });
 });
}
