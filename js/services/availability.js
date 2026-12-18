import {id,clone} from '../utils.js';
import {normalizeName} from './pairs.js';
import {validDate} from '../validators.js';
import {minutes,interval,normalize,intersect,subtract,duration,fits,dates,weekday,parseRanges,formatRanges} from './time-intervals.js';
const modes=['completa','desde','hasta','entre','multiple','noDisponible','pendiente'];
export const pending=()=>({tipo:'pendiente'});
export const full=()=>({tipo:'completa'});
export function validateAvailability(a){
 if(!a||!modes.includes(a.tipo))throw Error('Disponibilidad inválida');
 if(a.tipo==='desde')minutes(a.inicio);
 if(a.tipo==='hasta')minutes(a.fin);
 if(a.tipo==='entre')interval(a.inicio,a.fin);
 if(a.tipo==='multiple'&&(!Array.isArray(a.franjas)||!parseRanges(a.franjas).length))throw Error('Añade al menos una franja');
 if(a.preferencias)parseRanges(a.preferencias);
 return a;
}
export function competitionDates(t){
 const c=t.configuracion,excluded=new Set(c.fechasExcluidas??[]);
 return dates(t.inicio,t.fin).filter(d=>(c.diasHabilitados??[0,1,2,3,4,5,6]).includes(weekday(d))&&!excluded.has(d));
}
export function validateGeneralRanges(r){if(!Array.isArray(r)||!r.length)throw Error('Añade al menos una franja');parseRanges(r);return r}
export function tournamentHours(t,d){
 if(!validDate(d)||d<t.inicio||d>t.fin||!(t.configuracion.diasHabilitados??[0,1,2,3,4,5,6]).includes(weekday(d))||(t.configuracion.fechasExcluidas??[]).includes(d))return [];
 const special=t.horariosEspeciales?.[d];
 return special!==undefined?parseRanges(special):t.franjasGenerales?parseRanges(t.franjasGenerales):[interval(t.configuracion.horaInicio,t.configuracion.horaFin)];
}
export function availabilityFor(t,pairId,d){
 const entry=t.disponibilidades.find(x=>x.inscripcionId===pairId);
 const old=t.disponibilidades.find(x=>x.parejaId===pairId&&x.fecha===d);
 const legacy=old?(old.indisponible?{tipo:'noDisponible'}:old.franjas?.length?{tipo:'multiple',franjas:old.franjas}:pending()):undefined;
 return entry?.fechas?.[d]??legacy??(entry?.confirmadoEntre&&(d<entry.confirmadoEntre.inicio||d>entry.confirmadoEntre.fin)?pending():entry?.base??pending());
}
export function effectivePair(t,pairId,d){
 if(!t.inscripciones.some(p=>p.id===pairId))throw Error('Inscripción inexistente');
 const hours=tournamentHours(t,d),a=validateAvailability(availabilityFor(t,pairId,d));
 if(a.tipo==='pendiente'||a.tipo==='noDisponible')return [];
 if(a.tipo==='completa')return hours;
 if(a.tipo==='desde')return intersect(hours,[[minutes(a.inicio),1440]].filter(([x,y])=>x<y));
 if(a.tipo==='hasta')return intersect(hours,[[0,minutes(a.fin)]].filter(([x,y])=>x<y));
 return intersect(hours,a.tipo==='entre'?[interval(a.inicio,a.fin)]:parseRanges(a.franjas));
}
export function effectiveCourt(t,c,d){
 const hours=tournamentHours(t,d);if(c.activa===false)return [];
 const exception=c.fechas?.[d];
 const own=exception!==undefined?parseRanges(exception):c.franjas==null?hours:parseRanges(c.franjas);
 const blocks=(c.bloqueos??[]).filter(b=>b.fecha===d).flatMap(b=>b.diaCompleto?[[0,1440]]:[interval(b.inicio,b.fin)]);
 return subtract(intersect(hours,own),blocks);
}
export function commonWindow(t,a,b,c,d){return intersect(intersect(effectivePair(t,a,d),effectivePair(t,b,d)),effectiveCourt(t,c,d))}
export function matchDuration(t,p){
 const division=t.divisiones.find(x=>x.id===p.divisionId);
 return division?.configuracion?.duracionMinutos??division?.duracionMinutos??t.configuracion.duracionMinutos;
}
function requireDate(t,d){if(!validDate(d)||d<t.inicio||d>t.fin)throw Error('Fecha fuera del torneo')}
function requirePair(t,p){if(!t.inscripciones.some(x=>x.id===p))throw Error('Inscripción inexistente')}
function court(t,c){const x=t.pistas.find(p=>p.id===c);if(!x)throw Error('Pista inexistente');return x}
const now=()=>new Date().toISOString();
export function setAvailability(t,pairIds,mode,value,days=[],overwrite=false){
 validateAvailability(value);
 if(!['base','fechas','restablecer'].includes(mode))throw Error('Operación inválida');
 if(!pairIds.length)throw Error('Selecciona parejas');
 pairIds.forEach(p=>requirePair(t,p));
 if(mode!=='base'&&!days.length)throw Error('Selecciona fechas');
 days.forEach(d=>requireDate(t,d));
 const next=clone(t);
 for(const p of new Set(pairIds)){
  let item=next.disponibilidades.find(x=>x.inscripcionId===p);
  if(!item){item={inscripcionId:p,base:pending(),fechas:{}};for(const old of next.disponibilidades.filter(x=>x.parejaId===p&&x.fecha))item.fechas[old.fecha]=availabilityFor(t,p,old.fecha);next.disponibilidades=next.disponibilidades.filter(x=>x.parejaId!==p||!x.fecha);next.disponibilidades.push(item)}
  if(mode==='base'){
   if(!overwrite&&(item.base.tipo!=='pendiente'||Object.keys(item.fechas).length))throw Error('Confirma la sobrescritura de disponibilidades');
   item.base=clone(value);item.confirmadoEntre={inicio:t.inicio,fin:t.fin};
  }else for(const d of new Set(days)){
   if(mode==='restablecer')delete item.fechas[d];
   else {if(!overwrite&&Object.hasOwn(item.fechas,d))throw Error('Confirma la sobrescritura de excepciones');item.fechas[d]=clone(value)}
  }
 }
 return next;
}
export function copyAvailability(t,source,target,overwrite=false){
 requirePair(t,source);requirePair(t,target);if(source===target)throw Error('Selecciona otra pareja');
 const next=clone(t),src=t.disponibilidades.find(x=>x.inscripcionId===source),i=next.disponibilidades.findIndex(x=>x.inscripcionId===target);
 if((i>=0||t.disponibilidades.some(x=>x.parejaId===target))&&!overwrite)throw Error('Confirma la sobrescritura');
 const item={inscripcionId:target,base:clone(src?.base??pending()),fechas:clone(src?.fechas??{}),...(src?.confirmadoEntre?{confirmadoEntre:clone(src.confirmadoEntre)}:{}),...(i>=0&&next.disponibilidades[i].observaciones?{observaciones:next.disponibilidades[i].observaciones}:{})};
 for(const old of t.disponibilidades.filter(x=>x.parejaId===source&&x.fecha))item.fechas[old.fecha]??=availabilityFor(t,source,old.fecha);if(i<0)next.disponibilidades.push(item);else next.disponibilidades[i]=item;next.disponibilidades=next.disponibilidades.filter(x=>x.parejaId!==target||!x.fecha);return next;
}
export function saveCourt(t,fields,cid=null){
 const next=clone(t),old=cid?court(next,cid):null,name=String(fields.nombre??'').trim();
 if(!name||name.length>100||next.pistas.some(c=>c.id!==cid&&normalizeName(c.nombre)===normalizeName(name)))throw Error('Nombre de pista vacío o duplicado');
 if(fields.franjas!=null)parseRanges(fields.franjas);
 const item={id:old?.id??id(),torneoId:t.id,nombre:name,orden:old?.orden??Math.max(-1,...next.pistas.map(c=>c.orden??-1))+1,activa:fields.activa!==false,franjas:fields.franjas??null,fechas:old?.fechas??{},bloqueos:old?.bloqueos??[],createdAt:old?.createdAt??now(),updatedAt:now()};
 if(old)next.pistas[next.pistas.indexOf(old)]=item;else next.pistas.push(item);return next;
}
export function deleteCourt(t,cid){
 court(t,cid);
 if(t.partidos.some(p=>p.pistaId===cid)||t.divisiones.some(d=>d.pistasIds?.includes(cid)))throw Error('La pista tiene referencias deportivas. Desactívala.');
 const n=clone(t);n.pistas=n.pistas.filter(c=>c.id!==cid);return n;
}
export function orderCourt(t,cid,delta){
 const n=clone(t),c=court(n,cid),list=[...n.pistas].sort((a,b)=>(a.orden??0)-(b.orden??0)),i=list.indexOf(c),j=i+delta;
 if(j<0||j>=list.length)return n;[list[i],list[j]]=[list[j],list[i]];list.forEach((p,k)=>{if(p.orden!==k){p.orden=k;p.updatedAt=now()}});return n;
}
export function setSpecialHours(t,d,franjas,cid=null){
 if(franjas!==null){requireDate(t,d);parseRanges(franjas)}else if(!validDate(d))throw Error('Fecha inválida');
 const n=clone(t),obj=cid?court(n,cid):n,key=cid?'fechas':'horariosEspeciales';
 obj[key]??={};if(franjas===null)delete obj[key][d];else obj[key][d]=formatRanges(parseRanges(franjas));if(cid)obj.updatedAt=now();return n;
}
export function addBlocks(t,ids,days,fields){
 if(!ids.length||!days.length)throw Error('Selecciona pistas y fechas');
 ids.forEach(c=>court(t,c));days.forEach(d=>requireDate(t,d));
 if(!fields.diaCompleto)interval(fields.inicio,fields.fin);
 const n=clone(t),serieId=id();
 for(const cid of new Set(ids)){const c=court(n,cid);c.bloqueos??=[];for(const fecha of new Set(days))c.bloqueos.push({id:id(),serieId,fecha,diaCompleto:!!fields.diaCompleto,...(!fields.diaCompleto?{inicio:fields.inicio,fin:fields.fin}:{}),motivo:String(fields.motivo??'').slice(0,200),createdAt:now(),updatedAt:now()});c.updatedAt=now()}return n;
}
export function removeBlock(t,cid,bid,series=false){
 const n=clone(t),c=court(n,cid),b=c.bloqueos.find(x=>x.id===bid);if(!b)throw Error('Bloqueo inexistente');
 c.bloqueos=c.bloqueos.filter(x=>series?x.serieId!==b.serieId:x.id!==bid);c.updatedAt=now();return n;
}
export function updateBlock(t,cid,bid,fields,series=false){
 if(!fields.diaCompleto)interval(fields.inicio,fields.fin);
 const n=clone(t),c=court(n,cid),b=c.bloqueos.find(x=>x.id===bid);if(!b)throw Error('Bloqueo inexistente');
 c.bloqueos=c.bloqueos.map(x=>x.id===bid||series&&x.serieId===b.serieId?{id:x.id,serieId:x.serieId,fecha:x.fecha,createdAt:x.createdAt,updatedAt:now(),diaCompleto:!!fields.diaCompleto,...(!fields.diaCompleto?{inicio:fields.inicio,fin:fields.fin}:{}),motivo:String(fields.motivo??'').slice(0,200)}:x);c.updatedAt=now();return n;
}
export function availabilityState(t,pid,durationMinutes=t.configuracion.duracionMinutos){
 const ds=competitionDates(t);if(!ds.length)return 'Sin ventanas efectivas';
 const types=ds.map(d=>availabilityFor(t,pid,d).tipo);
 if(types.every(x=>x==='pendiente'))return 'Pendiente de configurar';
 if(types.some(x=>x==='pendiente'))return 'Configuración parcial';
 if(!ds.some(d=>fits(effectivePair(t,pid,d),durationMinutes)))return 'Sin ventanas efectivas';
 return types.every(x=>x==='completa')?'Disponibilidad completa confirmada':'Disponibilidad personalizada confirmada';
}
export function capacity(t,matchMinutes=t.configuracion.duracionMinutos){
 if(!Number.isInteger(matchMinutes)||matchMinutes<1)throw Error('Duración inválida');
 const ds=competitionDates(t),active=t.pistas.filter(c=>c.activa!==false);let total=0,effective=0,slots=0,blocked=0;
 for(const d of ds)for(const c of active){const h=effectiveCourt(t,c,d);const availableBeforeBlocks=effectiveCourt(t,{...c,bloqueos:[]},d);total+=duration(tournamentHours(t,d));effective+=duration(h);blocked+=duration(availableBeforeBlocks)-duration(h);slots+=h.reduce((n,[a,b])=>n+Math.floor((b-a)/matchMinutes),0)}
 if(!Number.isInteger(matchMinutes)||matchMinutes<1)throw Error('Duración inválida');
 return {dias:ds.length,pistas:active.length,minutosTotales:total,minutosBloqueados:blocked,minutosFueraHorario:total-effective-blocked,minutosBloqueadosOFuera:total-effective,minutosEfectivos:effective,partidosOrientativos:slots};
}
export function warnings(t){
 const ds=competitionDates(t),out=[];
 if(!ds.length)out.push('No hay días habilitados.');
 if(!t.pistas.some(c=>c.activa!==false))out.push('No hay pistas activas.');
 for(const p of t.inscripciones){const state=availabilityState(t,p.id,matchDuration(t,p));if(['Pendiente de configurar','Configuración parcial','Sin ventanas efectivas'].includes(state))out.push(p.player1+' / '+p.player2+' · '+state)}
 for(const c of t.pistas){if(c.activa!==false&&!ds.some(d=>effectiveCourt(t,c,d).length))out.push(c.nombre+' sin disponibilidad efectiva.');for(const d of [...Object.keys(c.fechas??{}),...(c.bloqueos??[]).map(b=>b.fecha)])if(d<t.inicio||d>t.fin)out.push(c.nombre+' tiene datos fuera del torneo: '+d)}
 for(const a of t.disponibilidades)for(const d of [...Object.keys(a.fechas??{}),...(a.fecha?[a.fecha]:[])])if(d<t.inicio||d>t.fin)out.push('Disponibilidad fuera del torneo: '+d);
 for(const d of Object.keys(t.horariosEspeciales??{}))if(d<t.inicio||d>t.fin)out.push('Horario especial fuera del torneo: '+d);
 const estimated=t.divisiones.reduce((n,d)=>{const count=t.inscripciones.filter(p=>p.divisionId===d.id).length;const groups=d.grupos??[];const format=d.configuracion?.competicion??t.configuracion.competicion;if(format==='liga')return n+count*(count-1)/2;if(format==='eliminatoria')return n+Math.max(0,count-1);if(groups.length&&count%groups.length===0){const size=count/groups.length;return n+groups.length*size*(size-1)/2}return n},0);
 if(estimated>capacity(t).partidosOrientativos)out.push('Capacidad orientativa insuficiente para '+estimated+' partidos estimados de las divisiones.');
 return [...new Set(out)];
}

export function schedulingInput(t){return {torneoId:t.id,zonaHoraria:t.configuracion.zonaHoraria??'Europe/Madrid',dias:competitionDates(t),maxPartidosDiarios:t.configuracion.maxPartidosDiarios,pistas:t.pistas.filter(c=>c.activa!==false).sort((a,b)=>(a.orden??0)-(b.orden??0)).map(c=>({id:c.id,nombre:c.nombre,orden:c.orden})),inscripciones:t.inscripciones.map(p=>({id:p.id,divisionId:p.divisionId??null,groupId:p.groupId??null,integrantes:[normalizeName(p.player1),normalizeName(p.player2)],duracionMinutos:matchDuration(t,p),maxPartidosDiarios:t.divisiones.find(d=>d.id===p.divisionId)?.configuracion?.maxPartidosDiarios??t.configuracion.maxPartidosDiarios,pistasIds:t.divisiones.find(d=>d.id===p.divisionId)?.pistasIds??null}))}}

export function copyDay(t,ids,source,target,overwrite=false){requireDate(t,source);requireDate(t,target);if(source===target)throw Error('Elige fechas diferentes');if(!ids.length)throw Error('Selecciona parejas');let next=t;for(const p of new Set(ids))next=setAvailability(next,[p],'fechas',availabilityFor(t,p,source),[target],overwrite);return next}
