import {createTournament} from '../../js/services/tournament-management.js';
import {savePair} from '../../js/services/pairs.js';
import {saveDivision,assignDivisions,distribute} from '../../js/services/divisions.js';
import {saveCourt,setAvailability,full} from '../../js/services/availability.js';
export function fixture(n=4){
 let t=createTournament({nombre:'Prueba',inicio:'2026-12-21',fin:'2026-12-22',configuracion:{horaInicio:'16:00',horaFin:'20:00'}});
 t=saveDivision(t,{nombre:'Oro',color:'#123456',numeroGrupos:1});
 const d=t.divisiones[0].id;
 for(let i=0;i<n;i++)t=savePair(t,{player1:'Ana '+i,player2:'Luis '+i});
 t=assignDivisions(t,t.inscripciones.map(p=>p.id),d);
 t=distribute(t,d,{random:()=>0.5});
 t=saveCourt(t,{nombre:'Pista 1'});t=saveCourt(t,{nombre:'Pista 2'});
 return setAvailability(t,t.inscripciones.map(p=>p.id),'base',full());
}
