import test from 'node:test';
import assert from 'node:assert/strict';
import {LocalStore} from '../js/storage.js';
import {GitHubStore} from '../js/github.js';
import {Session} from '../js/auth.js';
const doc={schemaVersion:1,torneos:[]};
function setup(){const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};const session={require:m=>{if(m!=='local')throw Error('permiso')}};const fetcher=async()=>({ok:true,text:async()=>JSON.stringify(doc)});return {map,store:new LocalStore(storage,fetcher,session)}}
test('lectura y escritura local con revisión',async()=>{const {store}=setup();const initial=await store.read('torneos');assert.equal(initial.revision,null);const {revision}=await store.write('torneos',doc,null);assert.equal((await store.read('torneos')).revision,revision)});
test('conflicto local y JSON corrupto',async()=>{const {store,map}=setup();await store.write('torneos',doc,null);await assert.rejects(()=>store.write('torneos',doc,null),/Conflicto/);map.set('salas:v1:torneos','{');await assert.rejects(()=>store.read('torneos'),/corrupto/)});
test('fallos de persistencia y permisos',async()=>{const s=new Session();const store=new LocalStore({},null,s);await assert.rejects(()=>store.write('torneos',doc,null),/root/);const bad=new LocalStore({getItem:()=>null},async()=>({ok:false}),{require:()=>{}});await assert.rejects(()=>bad.read('torneos'),/leer/)});
test('lectura y escritura GitHub UTF-8 simulada',async()=>{const s=new Session();s.startVerified('x');let sent;const store=new GitHubStore({owner:'a',repo:'b'},s,async(u,o)=>{if(o.method==='PUT'){sent=JSON.parse(o.body);return {ok:true,json:async()=>({content:{sha:'nuevo'},commit:{sha:'commit'}})}}return {ok:true,json:async()=>({content:btoa(JSON.stringify(doc)),sha:'viejo'})}});const r=await store.read('torneos');assert.equal(r.revision,'viejo');assert.equal((await store.write('torneos',doc,r.revision)).commit,'commit');assert.equal(sent.sha,'viejo')});
