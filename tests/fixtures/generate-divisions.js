import {writeFileSync} from 'node:fs';
import {createTournament,transition} from '../../js/services/tournament-management.js';
import {savePair} from '../../js/services/pairs.js';
import {saveDivision,assignDivisions,distribute} from '../../js/services/divisions.js';
let t=createTournament({nombre:'Copa de prueba de grupos',inicio:'2027-01-15',fin:'2027-01-24',configuracion:{competicion:'gruposEliminatorias'}});
for(const [nombre,color,numeroGrupos] of [['Oro Masculino','#d4a72c',3],['Plata Masculino','#94a3b8',4],['Oro Femenino','#9333ea',2]])t=saveDivision(t,{nombre,color,numeroGrupos});
for(let i=0;i<24;i++)t=savePair(t,{player1:'Jugador '+(i*2+1),player2:'Jugador '+(i*2+2),publicarNombre:i%3!==0});
for(const [i,n] of [12,8].entries()){const ids=t.inscripciones.slice(i===0?0:12,i===0?12:20).map(p=>p.id);t=assignDivisions(t,ids,t.divisiones[i].id);t=distribute(t,t.divisiones[i].id)}
t=transition(t,'inscripciones','publicado');
writeFileSync(new URL('./divisions-demo.json',import.meta.url),JSON.stringify({schemaVersion:1,torneos:[t]},null,2));
