import {createTournament} from '../../js/services/tournament-management.js';
import {savePair} from '../../js/services/pairs.js';
import * as A from '../../js/services/availability.js';
export function fixture(){
 let t=createTournament({nombre:'Prueba local',inicio:'2026-12-21',fin:'2026-12-25',configuracion:{diasHabilitados:[1,2,3,4,5],horaInicio:'16:00',horaFin:'22:00'}});
 for(let i=0;i<24;i++)t=savePair(t,{player1:'Jugador '+i,player2:'Compañero '+i});
 for(let i=1;i<=4;i++)t=A.saveCourt(t,{nombre:'Pista '+i,activa:true});
 t.divisiones=[{id:'oro',nombre:'Oro',grupos:[]},{id:'plata',nombre:'Plata',grupos:[]}];
 return t;
}
