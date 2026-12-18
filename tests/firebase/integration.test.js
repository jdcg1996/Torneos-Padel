import test from 'node:test';
import assert from 'node:assert/strict';
import {authorized,emailFor,ROOT_UID} from '../../js/firebase.js';
import {Session} from '../../js/auth.js';
import {FirebaseStore,publicProjection,storageError} from '../../js/services/firebase-storage.js';
import {newTournament} from '../../js/services/tournaments.js';
const tournament=()=>newTournament({nombre:'Copa',inicio:'2027-01-01',fin:'2027-01-02'});
test('solo UID root autorizado y alias interno',()=>{assert.equal(authorized({uid:ROOT_UID}),true);assert.equal(authorized({uid:'otro'}),false);assert.equal(authorized(null),false);assert.equal(emailFor(' SALAS '),'salas@torneos.example');assert.throws(()=>emailFor('otro'))});
test('sesión pública sin escritura',async()=>{const store=new FirebaseStore(new Session(),()=>{throw Error('No debe conectar')});await assert.rejects(()=>store.write('torneos',{schemaVersion:1,torneos:[]},{}),/root/)});
test('proyección pública excluye borradores y datos privados',()=>{const t=tournament();assert.equal(publicProjection(t),null);const p=publicProjection({...t,estado:'activo',visibilidad:'publicado',disponibilidades:[{secreto:true}],auditoria:[{actor:'privado'}]});assert.equal('disponibilidades' in p,false);assert.equal('auditoria' in p,false);assert.equal(p.nombre,t.nombre)});
test('errores de permisos, conexión y conflicto',()=>{assert.match(storageError({code:'permission-denied'}).message,/permisos/);assert.match(storageError({code:'unavailable'}).message,/conexión/);assert.match(storageError({code:'aborted'}).message,/Conflicto/)});
test('transacción guarda privado y proyección y rechaza revisión antigua',async()=>{
 const values=new Map();const F={doc:(_,c,id)=>c+'/'+id,runTransaction:async(_,fn)=>fn({get:async k=>({exists:()=>values.has(k),data:()=>values.get(k)}),set:(k,v)=>values.set(k,v),delete:k=>values.delete(k)})};
 const store=new FirebaseStore({require:()=>{}},async()=>({db:{},F}));const t=tournament(),doc={schemaVersion:1,torneos:[t]},rev={revisions:{},original:{}};
 const result=await store.write('torneos',doc,rev);assert.equal(values.get('tournaments/'+t.id).revision,1);assert.equal(values.has('publicTournaments/'+t.id),false);
 await assert.rejects(()=>store.write('torneos',doc,rev),/Conflicto/);
 const published={...t,estado:'activo'};await store.write('torneos',{...doc,torneos:[published]},result.revision);assert.equal(values.get('publicTournaments/'+t.id).torneo.estado,'activo');
});

test('identidad administrativa única y equivalencia interna',async()=>{
 const {readFile}=await import('node:fs/promises');
 const rules=await readFile(new URL('../../firestore.rules',import.meta.url),'utf8');
 assert.equal(ROOT_UID,'ZYqyoNoQo5R0wKsm7KyDhVlYPPV2');
 assert.match(rules,new RegExp("request\\.auth\\.uid == '"+ROOT_UID+"'"));
 assert.equal(authorized({uid:'usuario-anterior'}),false);
 assert.equal(emailFor('salas'),'salas@torneos.example');
 assert.throws(()=>emailFor('salas@torneos.example'));
});
