import {id,clone} from '../utils.js';
import {defaults} from '../config.js';
import {validateTournament} from '../validators.js';
export function newTournament(fields){return {id:id(),nombre:fields.nombre.trim(),inicio:fields.inicio,fin:fields.fin,estado:fields.estado??'borrador',demostracion:false,configuracion:{...defaults},divisiones:[],pistas:[],inscripciones:[],disponibilidades:[],partidos:[],eliminatorias:[],avisos:[],auditoria:[]}}
export function upsert(doc,t){const errors=validateTournament(t);if(errors.length)throw new Error(errors.join('. '));const next=clone(doc);const i=next.torneos.findIndex(x=>x.id===t.id);if(i<0)next.torneos.push(t);else next.torneos[i]=t;return next}
