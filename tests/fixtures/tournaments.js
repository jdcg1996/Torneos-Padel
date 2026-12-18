import {createTournament,transition} from '../../js/services/tournament-management.js';
import {savePair,assignPairDivision} from '../../js/services/pairs.js';
// Datos sintéticos usados exclusivamente por las pruebas.
export function tournamentFixtures(){
 const names=['Carlos García','David López','Javier Martín','Laura Pérez','Ana Gómez','Miguel Ruiz','Carla Pérez','Carlos Garcés'];
 let a=createTournament({nombre:'Copa local A',inicio:'2027-01-01',fin:'2027-01-08'});
 let b=createTournament({nombre:'Copa local B',inicio:'2027-02-01',fin:'2027-02-08'});
 a.divisiones=[{id:'a',nombre:'Oro',grupos:[]},{id:'b',nombre:'Plata',grupos:[]}];
 for(let i=0;i<24;i++){
  a=savePair(a,{player1:i<8?names[i]:'Participante '+i,player2:'Compañero '+i});
  if(i<16)a=assignPairDivision(a,a.inscripciones.at(-1).id,i<8?'a':'b');
 }
 b=savePair(b,{player1:'  CARLOS GARCIA ',player2:'David López'});
 b.inscripciones[0].availability['2027-02-02']={type:'unavailable'};
 b=transition(b,'inscripciones','publicado');
 return [a,b];
}
