import test from 'node:test';
import assert from 'node:assert/strict';
import {createTournament,duplicateTournament,validateSettings,transition,referencedTournament,isPublished,defaults} from '../js/services/tournament-management.js';
import {normalizeName,savePair,deletePair,validatePair,assignPairDivision,suggestions} from '../js/services/pairs.js';
import {publicProjection} from '../js/services/firebase-storage.js';
import {tournamentFixtures} from './fixtures/tournaments.js';
const fields={nombre:'Copa',inicio:'2027-01-01',fin:'2027-01-03'};
const create=()=>createTournament(fields);
const pair=(t,a='Carlos García',b='David López')=>savePair(t,{player1:a,player2:b});
test('normaliza tildes, espacios y mayúsculas sin aproximaciones',()=>{
 assert.equal(normalizeName('  CARLOS  GARCÍA '),normalizeName('Carlos García'));
 assert.notEqual(normalizeName('Carlos García'),normalizeName('Carlos Garcés'));
});
test('alta directa conserva nombres y asigna UUID independiente',()=>{
 const a=pair(create()),b=pair(a);assert.notEqual(b.inscripciones[0].id,b.inscripciones[1].id);
 assert.equal(b.inscripciones[0].player1,'Carlos García');assert.equal(b.inscripciones[0].divisionId,null);
});
for(const [a,b] of [['','David'],['Carlos',''],['Carlos García','CARLOS GARCIA']])
 test('rechaza integrantes inválidos '+a+' / '+b,()=>assert.throws(()=>pair(create(),a,b)));
test('sugerencias reutilizan inscripciones y normalización',()=>{
 const t=pair(create());assert.deepEqual(suggestions(t.inscripciones,'garcia'),['Carlos García']);
});
test('divisiones validan duplicados invertidos y miembros compartidos',()=>{
 let t=create();t.divisiones=[{id:'a',grupos:[]},{id:'b',grupos:[]}];
 t=pair(t);const first=t.inscripciones[0].id;t=assignPairDivision(t,first,'a');
 t=pair(t,'David López','Carlos García');const second=t.inscripciones[1].id;
 assert.throws(()=>assignPairDivision(t,second,'a'),/ya está/);
 t=assignPairDivision(t,second,'b');
 t=pair(t,'Carlos Garcia','Javier Martín');
 assert.throws(()=>assignPairDivision(t,t.inscripciones[2].id,'a'),/integrante/);
 assert.throws(()=>assignPairDivision(t,t.inscripciones[2].id,'ajena'),/división/);
});
test('inscripciones independientes entre torneos y disponibilidad propia',()=>{
 const a=pair(create()),b=pair(create());
 assert.notEqual(a.id,b.id);assert.notEqual(a.inscripciones[0].id,b.inscripciones[0].id);
 a.inscripciones[0].availability['2027-01-01']={type:'unavailable'};
 assert.deepEqual(b.inscripciones[0].availability,{});
 assert.ok(validatePair(a.inscripciones[0],b).length);
});
test('edición y eliminación protegen referencias deportivas',()=>{
 let t=pair(create());const key=t.inscripciones[0].id;
 t=savePair(t,{player1:'Carlos',player2:'David'},key);
 assert.equal(t.inscripciones[0].player1,'Carlos');
 const referenced={...t,partidos:[{parejaIds:[key]}]};
 assert.throws(()=>deletePair(referenced,key));assert.throws(()=>savePair(referenced,{player1:'A',player2:'B'},key));
 assert.equal(deletePair(t,key).inscripciones.length,0);
 assert.throws(()=>pair({...t,estadoGestion:'activo'}));
});
test('configuración temporal válida y sin fechas disponibles',()=>{
 const t=create();assert.deepEqual(validateSettings(t),{});
 const c=t.configuracion;
 assert.ok(validateSettings({...t,configuracion:{...c,diasHabilitados:[]}}).diasHabilitados);
 assert.ok(validateSettings({...t,configuracion:{...c,fechasExcluidas:['2027-01-01','2027-01-02','2027-01-03']}}).diasHabilitados);
 assert.ok(validateSettings({...t,configuracion:{...c,fechasExcluidas:['2028-01-01']}}).fechasExcluidas);
 assert.ok(validateSettings({...t,configuracion:{...c,horaFin:'09:30'}}).horaFin);
 assert.ok(validateSettings({...t,configuracion:{...c,horaFin:'08:00'}}).horaFin);
});
test('rechaza fechas, formatos, duración y máximos inválidos',()=>{
 const t=create();assert.ok(validateSettings({...t,fin:'2026-01-01'}).fin);
 const e=validateSettings({...t,configuracion:{...defaults(),competicion:'otro',formato:'otro',duracionMinutos:0,maxPartidosDiarios:1.5}});
 for(const k of ['competicion','formato','duracionMinutos','maxPartidosDiarios'])assert.ok(e[k]);
});
test('duplicación copia configuración sin datos deportivos ni excepciones',()=>{
 const t=pair(create());t.configuracion.fechasExcluidas=['2027-01-02'];
 const copy=duplicateTournament(t,{...fields,nombre:'Copia',inicio:'2027-02-01',fin:'2027-02-03'});
 assert.notEqual(copy.id,t.id);assert.equal(copy.estado,'borrador');assert.equal(copy.visibilidad,'privado');
 assert.deepEqual(copy.inscripciones,[]);assert.deepEqual(copy.configuracion.fechasExcluidas,[]);
 assert.equal(referencedTournament(t),true);
});
test('estado y visibilidad independientes con transiciones protegidas',()=>{
 const t=create();assert.equal(isPublished(t),false);assert.equal(publicProjection(t),null);
 assert.throws(()=>transition(t,'borrador','publicado'));
 const open=transition(t,'inscripciones','publicado');assert.equal(isPublished(open),true);
 assert.ok(publicProjection(open));assert.deepEqual(publicProjection(open).parejaIdsPublicas,[]);
 assert.throws(()=>transition(open,'programado'));assert.throws(()=>transition(open,'finalizado'));
 const cancelled=transition(open,'cancelado','privado');assert.equal(publicProjection(cancelled),null);
});
test('datos locales de dos torneos mantienen inscripciones y visibilidad independientes',()=>{
 const [a,b]=tournamentFixtures();assert.equal(a.inscripciones.length+b.inscripciones.length,25);
 assert.equal(publicProjection(a),null);assert.ok(publicProjection(b));
 assert.notEqual(a.inscripciones[0].id,b.inscripciones[0].id);
 assert.deepEqual(a.inscripciones[0].availability,{});assert.equal('disponibilidades' in publicProjection(b),false);
});
