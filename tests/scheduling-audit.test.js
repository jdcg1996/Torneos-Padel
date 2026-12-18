import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './fixtures/scheduling.js';
import {generatePlan,publishPlan,withdrawPlan,validatePlan} from '../js/services/match-scheduling.js';
import {rescheduleMatch} from '../js/services/match-results.js';
import {setAvailability,addBlocks,setSpecialHours,saveCourt} from '../js/services/availability.js';
import {validateManagedTournament} from '../js/services/tournament-management.js';
import {prepareTournament,publicProjection,FirebaseStore} from '../js/services/firebase-storage.js';
import {schedulingController} from '../js/scheduling-controller.js';

function published(){
 const t=fixture();t.estado='proximo';t.estadoGestion='inscripciones';t.visibilidad='publicado';
 t.inscripciones.forEach(p=>p.publicarNombre=true);
 return prepareTournament(publishPlan(t,generatePlan(t)));
}
test('AUD-070-001 impide republicar horarios antiguos y conserva la reprogramación al retirar',()=>{
 const t=published(),original=t.partidos[0],stale=structuredClone(t.planificacion.partidos);
 const candidates=[];
 for(const fecha of ['2026-12-21','2026-12-22'])for(const hora of ['16:00','17:00','18:00','19:00'])for(const pista of t.pistas){
  if(fecha!==original.fecha||hora!==original.hora||pista.id!==original.pistaId)candidates.push({fecha,hora,pistaId:pista.id});
 }
 let moved;
 for(const fields of candidates){try{moved=rescheduleMatch(t,original.id,fields);break}catch{}}
 assert.ok(moved,'Debe existir un horario alternativo válido');
 const live=moved.partidos.find(m=>m.id===original.id);
 assert.notDeepEqual([live.fecha,live.hora,live.pistaId],[original.fecha,original.hora,original.pistaId]);
 assert.throws(()=>publishPlan(moved,stale),/ya está publicado/);
 assert.deepEqual(moved.partidos.find(m=>m.id===original.id),live);
 const withdrawn=withdrawPlan(moved),restored=withdrawn.planificacion.partidos.find(m=>m.id===original.id);
 assert.deepEqual([restored.fecha,restored.hora,restored.pistaId],[live.fecha,live.hora,live.pistaId]);
 const republished=publishPlan(withdrawn,withdrawn.planificacion.partidos),actual=republished.partidos.find(m=>m.id===original.id);
 assert.deepEqual([actual.fecha,actual.hora,actual.pistaId],[live.fecha,live.hora,live.pistaId]);
});
test('AUD-050-001 impide guardar cambios de disponibilidad, pista y horario incompatibles',async()=>{
 const t=published(),p=t.partidos[0],pair=p.parejaIds[0],court=p.pistaId;
 const variants=[
  setAvailability(t,[pair],'base',{tipo:'noDisponible'},[],true),
  addBlocks(t,[court],[p.fecha],{diaCompleto:true}),
  saveCourt(t,{nombre:t.pistas.find(c=>c.id===court).nombre,activa:false},court),
  setSpecialHours(t,p.fecha,[])
 ];
 let connects=0;
 const store=new FirebaseStore({require(){}},async()=>{connects++;throw Error('No conectar')});
 for(const next of variants){
  assert.throws(()=>validateManagedTournament(next),/calendario publicado es incompatible/);
  await assert.rejects(store.write('torneos',{schemaVersion:1,torneos:[next]},{revisions:{},original:{}}),/calendario publicado es incompatible/);
 }
 assert.equal(connects,0);
});
test('AUD-050-001 retirada explícita elimina proyección y permite revisar restricciones',()=>{
 const t=published(),withdrawn=withdrawPlan(t);
 assert.equal(publicProjection(prepareTournament(withdrawn)).calendario.length,0);
 assert.equal(withdrawn.partidos.length,0);assert.equal(withdrawn.planificacion.publicada,false);
 const changed=setAvailability(withdrawn,[t.partidos[0].parejaIds[0]],'base',{tipo:'noDisponible'},[],true);
 assert.doesNotThrow(()=>validateManagedTournament(changed));
 assert.throws(()=>validatePlan(changed,withdrawn.planificacion.partidos));
 const started=structuredClone(t);started.partidos[0].estado='enJuego';assert.throws(()=>withdrawPlan(started));
});
test('AUD-050-002 el controlador conserva formularios al filtrar y protege la salida',()=>{
 const saved={FormData:globalThis.FormData,window:globalThis.window,confirm:globalThis.confirm};
 const handlers={},windowHandlers={};let html='',ctl;
 try{
  globalThis.FormData=class {constructor(f){return Object.entries(f.fields)}};
  globalThis.window={addEventListener:(k,fn)=>windowHandlers[k]=fn};
  globalThis.confirm=()=>false;
  const t=fixture();t.planificacion={partidos:generatePlan(t),publicada:false};
  const main={addEventListener:(k,fn)=>handlers[k]=fn};
  ctl=schedulingController({main,current:()=>t,session:{require(){}},save:async()=>{},render:()=>{html=ctl.screen(t)},notify(){}});
  ctl.screen(t);
  const m=t.planificacion.partidos[0],fields={fecha:m.fecha,hora:'19:45',pistaId:m.pistaId};
  const form={dataset:{scheduleEdit:m.id},fields,querySelector:()=>({textContent:''})};
  handlers.input({target:{closest:()=>form}});
  handlers.change({target:{closest:()=>null,dataset:{scheduleFilter:'division'},value:t.divisiones[0].id}});
  assert.match(html,/value="19:45"/);assert.match(html,/<details open>/);
  assert.equal(ctl.hasDraft(),true);assert.equal(ctl.canLeave(),false);
  let blocked=false;windowHandlers.beforeunload({preventDefault(){blocked=true}});assert.equal(blocked,true);
 }finally{Object.assign(globalThis,saved)}
});
