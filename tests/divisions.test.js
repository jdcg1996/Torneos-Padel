import test from 'node:test';
import assert from 'node:assert/strict';
import {createTournament,validateManagedTournament,transition} from '../js/services/tournament-management.js';
import {savePair,setPairConsent,deletePair} from '../js/services/pairs.js';
import {saveDivision,deleteDivision,reorderDivision,assignDivisions,renameGroup,distribute,moveGroup,swapGroups,confirmGroups,groupValidation,possibilities,estimatedMatches,validateDivisions} from '../js/services/divisions.js';
import {prepareTournament,publicProjection,publicDivisions,publicGroups,approvedPairs,FirebaseStore} from '../js/services/firebase-storage.js';
function base(competicion='gruposEliminatorias'){
 return createTournament({nombre:'Prueba',inicio:'2027-01-01',fin:'2027-01-05',configuracion:{competicion}});
}
function division(t,nombre='Oro',numeroGrupos=2){return saveDivision(t,{nombre,color:'#d4a72c',numeroGrupos})}
function fixture(n=8){let t=division(base());for(let i=0;i<n;i++)t=savePair(t,{player1:'Ana '+i,player2:'Luis '+i,publicarNombre:i===0});const d=t.divisiones[0];return assignDivisions(t,t.inscripciones.map(p=>p.id),d.id)}
test('creación, edición, orden e identidad estable',()=>{
 let t=division(division(base()),'Plata',3);const [a,b]=t.divisiones;
 assert.throws(()=>division(t,' ÓRO '),/existe/);
 t=saveDivision(t,{nombre:'Oro nuevo',color:'#abcdef',numeroGrupos:2},a.id);
 assert.equal(t.divisiones[0].id,a.id);assert.equal(t.divisiones[0].grupos[0].id,a.grupos[0].id);
 t=reorderDivision(t,b.id,-1);assert.equal(t.divisiones[0].id,b.id);validateManagedTournament(t);
});
test('eliminación protegida y desasignación conserva parejas',()=>{
 let t=fixture(4),d=t.divisiones[0];assert.throws(()=>deleteDivision(t,d.id),/Confirma/);
 assert.equal(deleteDivision(t,d.id,true).inscripciones.filter(p=>p.divisionId).length,0);
 assert.throws(()=>deleteDivision({...t,partidos:[{divisionId:d.id}]},d.id,true),/referencias/);
});
test('asignación atómica, normalización e integrantes compartidos',()=>{
 let t=division(division(base()),'Plata'),[a,b]=t.divisiones;
 t=savePair(t,{player1:'Carlos García',player2:'David'});
 t=savePair(t,{player1:'David',player2:'CARLOS GARCIA'});
 const ids=t.inscripciones.map(p=>p.id);
 assert.throws(()=>assignDivisions(t,ids,a.id),/pareja/);assert.ok(t.inscripciones.every(p=>!p.divisionId));
 t=assignDivisions(t,[ids[0]],a.id);t=assignDivisions(t,[ids[1]],b.id);
 assert.equal(t.inscripciones[1].divisionId,b.id);
 t=savePair(t,{player1:'carlos garcia',player2:'Miguel'});
 assert.throws(()=>assignDivisions(t,[t.inscripciones[2].id],a.id),/integrante/);
});
test('traslado limpia grupo y conserva disponibilidad',()=>{
 let t=fixture(4);t=division(t,'Plata');const p=t.inscripciones[0],a=t.divisiones[0],b=t.divisiones[1];
 t=moveGroup(t,a.id,p.id,a.grupos[0].id,true);t.inscripciones[0].availability={lunes:true};
 t.disponibilidades=[{parejaId:p.id,fecha:'2027-01-02'}];t=assignDivisions(t,[p.id],b.id);
 assert.equal(t.inscripciones[0].groupId,null);assert.deepEqual(t.inscripciones[0].availability,{lunes:true});assert.equal(t.disponibilidades.length,1);
});
test('calculadora y grupos iguales',()=>{
 assert.deepEqual(possibilities(12),[{grupos:1,capacidad:12},{grupos:2,capacidad:6},{grupos:3,capacidad:4},{grupos:4,capacidad:3},{grupos:6,capacidad:2}]);
 assert.equal(estimatedMatches(6),15);
 let t=fixture(7),d=t.divisiones[0];assert.throws(()=>distribute(t,d.id),/igual/);
 t=fixture(8);d=t.divisiones[0];t=distribute(t,d.id,{random:()=>0.25});
 assert.deepEqual(groupValidation(t,d.id).errors,[]);assert.equal(groupValidation(t,d.id).capacidad,4);
 assert.equal(confirmGroups(t,d.id),t);validateDivisions(t);
});
test('fijaciones, intercambio, reorganización y referencias',()=>{
 let t=fixture(8),d=t.divisiones[0],p=t.inscripciones[0];t=moveGroup(t,d.id,p.id,d.grupos[1].id,true);
 t=distribute(t,d.id,{random:()=>0});assert.equal(t.inscripciones[0].groupId,d.grupos[1].id);
 const q=t.inscripciones.find(x=>x.groupId===d.grupos[0].id),r=t.inscripciones.find(x=>x.groupId===d.grupos[1].id&&!x.fijada);
 const swapped=swapGroups(t,d.id,q.id,r.id);assert.equal(swapped.inscripciones.find(x=>x.id===q.id).groupId,d.grupos[1].id);
 assert.throws(()=>swapGroups(t,d.id,q.id,p.id),/fijadas/);
 const impossible=structuredClone(t);impossible.inscripciones.filter(x=>x.groupId===d.grupos[0].id).forEach(x=>{x.groupId=d.grupos[1].id;x.fijada=true});
 assert.throws(()=>distribute(impossible,d.id),/fijadas/);
 assert.throws(()=>moveGroup({...t,partidos:[{divisionId:d.id}]},d.id,p.id,null),/referencias/);
 assert.equal(renameGroup(t,d.id,d.grupos[0].id,'Primero').divisiones[0].grupos[0].nombre,'Primero');
});
test('eliminación directa sin grupos y estrategia limitada a fijaciones',()=>{
 let t=division(base('eliminatoria'),'Única',0);assert.equal(t.divisiones[0].grupos.length,0);
 assert.equal(groupValidation(t,t.divisiones[0].id).estado,'No requiere grupos');
 t=fixture(4);t=distribute(t,t.divisiones[0].id,{intelligent:true});assert.equal(groupValidation(t,t.divisiones[0].id).errors.length,0);
});
test('proyección pública omite nombres privados, disponibilidad y auditoría',()=>{
 let t=fixture(4);t=distribute(t,t.divisiones[0].id);t=transition(t,'inscripciones','publicado');t.disponibilidades=[{secreto:true}];
 const prepared=prepareTournament(t),p=publicProjection(prepared);
 assert.equal(p.divisionIdsPublicas.length,1);assert.equal(Object.keys(approvedPairs(t)).length,1);
 assert.equal(Object.keys(publicGroups(t)).length,2);assert.equal(Object.values(publicDivisions(t))[0].parejasCount,4);
 assert.ok(!JSON.stringify(p).includes('secreto'));assert.equal('availability' in Object.values(approvedPairs(t))[0],false);
});
test('transacción publica y retira divisiones, grupos y parejas',async()=>{
 const docs=new Map(),F={doc:(_, ...p)=>p.join('/'),runTransaction:async(_,fn)=>fn({get:async k=>({exists:()=>docs.has(k),data:()=>docs.get(k)}),set:(k,v)=>docs.set(k,v),delete:k=>docs.delete(k)})};
 const store=new FirebaseStore({require:()=>{}},async()=>({db:{},F}));
 let t=fixture(4);t=distribute(t,t.divisiones[0].id);t=transition(t,'inscripciones','publicado');
 let rev={revisions:{},original:{}};const write=async()=>{rev=(await store.write('torneos',{schemaVersion:1,torneos:[t]},rev)).revision};
 await write();const prefix='publicTournaments/'+t.id;assert.ok([...docs.keys()].some(k=>k.includes('/groups/')));
 t={...t,visibilidad:'privado'};await write();assert.ok(![...docs.keys()].some(k=>k.startsWith(prefix)));
});
test('escenario de cuatro divisiones con tamaños iguales independientes',()=>{
 let t=base();
 for(const [name,count,n] of [['Oro Masculino',12,3],['Plata Masculino',16,4],['Bronce Masculino',8,2],['Oro Femenino',10,2]]){
  t=division(t,name,n);const d=t.divisiones.at(-1),start=t.inscripciones.length;
  for(let i=0;i<count;i++)t=savePair(t,{player1:name+' A '+i,player2:name+' B '+i});
  t=assignDivisions(t,t.inscripciones.slice(start).map(p=>p.id),d.id);
  t=distribute(t,d.id);confirmGroups(t,d.id);
  assert.equal(groupValidation(t,d.id).capacidad,count/n);
 }
 validateManagedTournament(t);
});
test('revocar consentimiento con grupo y competición activa conserva referencias',()=>{
 let t=fixture(4);const d=t.divisiones[0];t=distribute(t,d.id);t={...t,estado:'activo',estadoGestion:'activo'};
 const p=t.inscripciones[0],next=setPairConsent(t,p.id,false);
 assert.deepEqual(next.inscripciones[0],{...p,publicarNombre:false,updatedAt:next.inscripciones[0].updatedAt});
 assert.equal(t.inscripciones[0].publicarNombre,true);
 assert.throws(()=>savePair(t,{player1:'Otro',player2:p.player2},p.id),/estado/);
 assert.throws(()=>deletePair(t,p.id),/referencias/);
 assert.equal(savePair(t,{player1:p.player1,player2:p.player2,publicarNombre:false},p.id).inscripciones[0].publicarNombre,false);
 assert.throws(()=>setPairConsent(t,p.id,'false'),/Consentimiento/);
});
test('revocar elimina el documento público de pareja sin alterar grupo',async()=>{
 const docs=new Map(),F={doc:(_, ...p)=>p.join('/'),runTransaction:async(_,fn)=>fn({get:async k=>({exists:()=>docs.has(k),data:()=>docs.get(k)}),set:(k,v)=>docs.set(k,v),delete:k=>docs.delete(k)})};
 const store=new FirebaseStore({require:()=>{}},async()=>({db:{},F}));
 let t=fixture(4);t=distribute(t,t.divisiones[0].id);t=transition(t,'inscripciones','publicado');
 let rev={revisions:{},original:{}};
 const write=async()=>{rev=(await store.write('torneos',{schemaVersion:1,torneos:[t]},rev)).revision};
 await write();const p=t.inscripciones[0],path='publicTournaments/'+t.id+'/pairs/'+p.id;assert.ok(docs.has(path));
 t=setPairConsent(t,p.id,false);await write();
 assert.equal(docs.has(path),false);assert.equal(docs.get('tournaments/'+t.id).torneo.inscripciones[0].groupId,p.groupId);
 assert.ok(!docs.get('publicTournaments/'+t.id).torneo.parejaIdsPublicas.includes(p.id));
});
