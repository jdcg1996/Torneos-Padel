import test from 'node:test';
import assert from 'node:assert/strict';
import {Session,authError} from '../../js/auth.js';
import {ROOT_UID} from '../../js/firebase.js';
test('sesión restaurada, acceso y cierre simulados',async()=>{
 let signedOut=0;
 const A={onAuthStateChanged:(_,cb)=>cb({uid:ROOT_UID}),signOut:async()=>{signedOut++},signInWithEmailAndPassword:async(_,email,password)=>{assert.equal(email,'salas@torneos.example');if(password!=='prueba')throw Object.assign(Error('incorrecta'),{code:'auth/invalid-credential'});return {user:{uid:ROOT_UID}}}};
 const session=new Session(async()=>({auth:{},A}));await session.observe(()=>{});assert.equal(session.isRoot,true);
 await session.logout();assert.equal(session.isRoot,false);assert.equal(signedOut,1);
 await assert.rejects(()=>session.login('salas','incorrecta'),/incorrectos/);
 await session.login('salas','prueba');assert.equal(session.mode,'firebase');
});
test('diagnóstico distingue credenciales, conexión y UID sin revelar secretos',()=>{
 assert.match(authError({code:'auth/invalid-credential'}).message,/incorrectos/);
 assert.match(authError({code:'auth/network-request-failed'}).message,/conexión/);
 assert.match(authError({code:'admin/unauthorized-uid'}).message,/UID/);
 assert.match(authError({code:'auth/too-many-requests'}).message,/intentos/);
});
test('otro UID se rechaza y se cierra',async()=>{
 let out=0;const A={signOut:async()=>{out++},signInWithEmailAndPassword:async()=>({user:{uid:'otro'}})};
 const session=new Session(async()=>({auth:{},A}));await assert.rejects(()=>session.login('salas','prueba'));assert.equal(session.isRoot,false);assert.equal(out,1);
});
