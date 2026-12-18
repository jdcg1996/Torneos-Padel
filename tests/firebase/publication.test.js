import test from 'node:test';
import assert from 'node:assert/strict';
import {createTournament,transition} from '../../js/services/tournament-management.js';
import {savePair} from '../../js/services/pairs.js';
import {approvedPairs,prepareTournament,publicProjection,publicView,FirebaseStore} from '../../js/services/firebase-storage.js';
const create=()=>createTournament({nombre:'Copa',descripcion:'Descripción',inicio:'2027-01-01',fin:'2027-01-05',configuracion:{competicion:'eliminatoria',formato:'unSet',tercerSet:'completo',maxPartidosDiarios:4}});
function fixture(){
 let t=savePair(create(),{player1:'Ana',player2:'Eva',publicarNombre:'on'});
 t=savePair(t,{player1:'Luis',player2:'Raúl'});
 return transition(t,'inscripciones','publicado');
}
test('proyección publica solo configuración y nombres consentidos',()=>{
 const t=prepareTournament({...fixture(),disponibilidades:[{secreto:true}],auditoria:[{privado:true}]});
 const p=publicProjection(t);
 assert.equal(p.descripcion,'Descripción');assert.equal(p.configuracion.maxPartidosDiarios,4);
 assert.equal(p.configuracion.formato,'unSet');assert.equal(p.configuracion.competicion,'eliminatoria');
 assert.deepEqual(p.parejaIdsPublicas,[t.inscripciones[0].id]);
 assert.equal('diasHabilitados' in p.configuracion,false);
 for(const k of ['inscripciones','disponibilidades','auditoria','publicacion','createdAt'])assert.equal(k in p,false);
 assert.equal(publicView(p,Object.values(approvedPairs(t))).inscripciones.length,1);
 assert.equal(publicProjection({...t,demostracion:true}),null);
 assert.equal(publicProjection({...t,visibilidad:'privado'}),null);
});
test('revocar consentimiento y retirar publicación elimina documentos públicos',async()=>{
 const values=new Map();
 const F={doc:(_, ...parts)=>parts.join('/'),runTransaction:async(_,fn)=>fn({
 get:async k=>({exists:()=>values.has(k),data:()=>values.get(k)}),
 set:(k,v)=>values.set(k,v),delete:k=>values.delete(k)})};
 const store=new FirebaseStore({require:()=>{}},async()=>({db:{},F}));
 let t=fixture(),rev={revisions:{},original:{}};
 const write=async()=>{rev=(await store.write('torneos',{schemaVersion:1,torneos:[t]},rev)).revision};
 await write();
 const pairPath='publicTournaments/'+t.id+'/pairs/'+t.inscripciones[0].id;
 assert.ok(values.has(pairPath));
 t=structuredClone(t);t.inscripciones[0].publicarNombre=false;await write();
 assert.equal(values.has(pairPath),false);
 assert.deepEqual(values.get('publicTournaments/'+t.id).torneo.parejaIdsPublicas,[]);
 t={...t,visibilidad:'privado'};await write();
 assert.equal(values.has('publicTournaments/'+t.id),false);
});
test('nombres privados y demostraciones nunca aparecen en proyección',()=>{
 const t=fixture();assert.equal(Object.keys(approvedPairs(t)).length,1);
 assert.equal(publicProjection({...t,estado:'borrador'}),null);
 assert.equal(publicProjection({...t,demostracion:true}),null);
});

