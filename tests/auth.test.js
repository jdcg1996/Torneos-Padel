import test from 'node:test';
import assert from 'node:assert/strict';
import {Session} from '../js/auth.js';
import {GitHubStore} from '../js/github.js';
test('público sin permisos y cierre de sesión',()=>{const s=new Session();assert.equal(s.isRoot,false);assert.throws(()=>s.require('github'));s.startVerified('temporal');assert.equal(s.isRoot,true);s.require('github');assert.throws(()=>s.require('local'));s.logout();assert.equal(s.token,null);assert.throws(()=>s.require('github'))});
test('acceso local restringido fuera del navegador local',()=>assert.throws(()=>new Session().startLocal()));
test('verificación de permisos reales en GitHub',async()=>{const s=new Session();const store=new GitHubStore({owner:'a',repo:'b'},s,async()=>({ok:true,json:async()=>({permissions:{push:false}})}));await assert.rejects(()=>store.verify('x'),/escritura/)});
test('GitHub rechaza escritura pública y revoca sesión caducada',async()=>{const s=new Session();const store=new GitHubStore({owner:'a',repo:'b'},s,async()=>({ok:false,status:401}));const doc={schemaVersion:1,torneos:[]};await assert.rejects(()=>store.write('torneos',doc,null),/root/);s.startVerified('x');await assert.rejects(()=>store.write('torneos',doc,null),/caducada/);assert.equal(s.isRoot,false)});
test('conflicto remoto conservando SHA',async()=>{const s=new Session();s.startVerified('x');let body;const store=new GitHubStore({owner:'a',repo:'b'},s,async(u,o)=>{body=JSON.parse(o.body);return {ok:false,status:409}});await assert.rejects(()=>store.write('torneos',{schemaVersion:1,torneos:[]},'sha-anterior'),/Conflicto/);assert.equal(body.sha,'sha-anterior')});
