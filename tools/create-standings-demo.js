// Datos ficticios exclusivos de la demostración local.
import {writeFile} from 'node:fs/promises';
import {fixture} from '../tests/fixtures/scheduling.js';
import {saveDivision,distribute} from '../js/services/divisions.js';
import {generatePlan,publishPlan} from '../js/services/match-scheduling.js';
import {recordResult} from '../js/services/match-results.js';
import {prepareTournament} from '../js/services/firebase-storage.js';

let t=fixture(9);
const d=t.divisiones[0];
t=saveDivision(t,{nombre:'Oro',color:'#d4a72c',numeroGrupos:3,configuracion:{competicion:'gruposEliminatorias'}},d.id);
t=distribute(t,d.id,{random:()=>0.5});
t=publishPlan(t,generatePlan(t));
if(t.partidos.some(m=>!m.fecha))throw Error('Calendario incompleto');
const groups=t.divisiones[0].grupos;
for(const m of [...t.partidos]){
 const group=groups.findIndex(g=>g.id===m.groupId);
 const ids=t.inscripciones.filter(p=>p.groupId===m.groupId).map(p=>p.id);
 if(group===2&&m.parejaIds[0]!==ids[0])continue;
 const [a,b]=m.parejaIds.map(id=>ids.indexOf(id));
 const circular=group===1&&((a+1)%3===b||(b+1)%3===a);
 const first=circular?(a+1)%3===b:a<b;
 t=recordResult(t,m.id,{sets:first?[[6,4],[6,3]]:[[4,6],[3,6]]});
}
t={...t,nombre:'Copa de clasificaciones de prueba',estado:'proximo',estadoGestion:'programado',visibilidad:'publicado',
 inscripciones:t.inscripciones.map(p=>({...p,publicarNombre:true}))};
await writeFile(new URL('../tests/fixtures/standings-demo.json',import.meta.url),JSON.stringify({schemaVersion:1,torneos:[prepareTournament(t)]},null,2));
const initial={...t,partidos:t.partidos.map(m=>{const n={...m,estado:'programado'};delete n.resultado;delete n.configuracionAplicada;return n}),historialResultados:[]};
await writeFile(new URL('../tests/fixtures/standings-initial-demo.json',import.meta.url),JSON.stringify({schemaVersion:1,torneos:[prepareTournament(initial)]},null,2));
