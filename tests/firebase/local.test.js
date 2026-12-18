import test from 'node:test';
import assert from 'node:assert/strict';
import {LocalStore} from '../../js/storage.js';
test('almacenamiento local valida revisiones y rechaza corrupción',async()=>{
 const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
 const doc={schemaVersion:1,torneos:[]},store=new LocalStore(storage,async()=>({ok:true,text:async()=>JSON.stringify(doc)}),{require:()=>{}});
 const result=await store.write('torneos',doc,null);assert.ok(result.revision);
 await assert.rejects(()=>store.write('torneos',doc,null),/Conflicto/);
 map.set('salas:v1:torneos','{');await assert.rejects(()=>store.read('torneos'),/corrupto/);
});
