import {validateAvailability} from './availability.js';
import {parseRanges} from './time-intervals.js';
import {validDate} from '../validators.js';
export function validateSchedule(t){
 const pairs=new Set(t.inscripciones.map(p=>p.id)),courts=new Set(),entries=new Set(),names=new Set(),blocks=new Set();
 const date=d=>{if(!validDate(d))throw Error('Fecha inválida')};
 if(t.franjasGenerales){if(!parseRanges(t.franjasGenerales).length)throw Error('Horario general vacío')}
 for(const [d,r] of Object.entries(t.horariosEspeciales??{})){date(d);parseRanges(r)}
 for(const a of t.disponibilidades){
  if(!a.inscripcionId&&a.parejaId&&a.fecha){if(!pairs.has(a.parejaId))throw Error('Inscripción antigua inexistente');date(a.fecha);if(a.franjas)parseRanges(a.franjas);continue}
  if(!pairs.has(a.inscripcionId)||entries.has(a.inscripcionId))throw Error('Disponibilidad con inscripción inválida o duplicada');
  entries.add(a.inscripcionId);validateAvailability(a.base);if(a.confirmadoEntre){date(a.confirmadoEntre.inicio);date(a.confirmadoEntre.fin);if(a.confirmadoEntre.fin<a.confirmadoEntre.inicio)throw Error('Confirmación de fechas inválida')}
  for(const [d,v] of Object.entries(a.fechas??{})){date(d);validateAvailability(v)}
  if(a.observaciones!==undefined&&(typeof a.observaciones!=='string'||a.observaciones.length>500))throw Error('Observaciones inválidas');
 }
 for(const c of t.pistas){
  if(!c.id||courts.has(c.id))throw Error('Identificador de pista inválido');courts.add(c.id);const name=String(c.nombre??'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();if(!name||name.length>100||names.has(name))throw Error('Nombre de pista inválido o duplicado');names.add(name);if(c.torneoId!==undefined&&(c.torneoId!==t.id||!Number.isInteger(c.orden)||c.orden<0||typeof c.activa!=='boolean'))throw Error('Datos de pista inválidos');
  if(c.franjas!=null)parseRanges(c.franjas);
  for(const [d,r] of Object.entries(c.fechas??{})){date(d);parseRanges(r)}
  for(const b of c.bloqueos??[]){if(!b.id||blocks.has(b.id)||typeof b.diaCompleto!=='boolean')throw Error('Bloqueo inválido o duplicado');blocks.add(b.id);date(b.fecha);if(!b.diaCompleto)parseRanges([{inicio:b.inicio,fin:b.fin}])}
 }
 for(const d of t.divisiones)for(const cid of d.pistasIds??[])if(!courts.has(cid))throw Error('Pista de división inexistente');
 return t;
}
