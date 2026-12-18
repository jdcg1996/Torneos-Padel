import test from 'node:test';
import assert from 'node:assert/strict';
import {createTournament} from '../js/services/tournament-management.js';
import {savePair} from '../js/services/pairs.js';
import {saveDivision,assignDivisions,distribute} from '../js/services/divisions.js';
import {saveCourt,setAvailability,full,addBlocks} from '../js/services/availability.js';
import {generateFixtures,generatePlan,validatePlacement,validatePlan,editPlacement,publishPlan,publicCalendar} from '../js/services/match-scheduling.js';
import {prepareTournament,publicProjection,FirebaseStore} from '../js/services/firebase-storage.js';
import {route} from '../js/router.js';

import {fixture} from './fixtures/scheduling.js';
test('liga genera todos los cruces únicos y un plan válido',()=>{
 const t=fixture(),f=generateFixtures(t),p=generatePlan(t);
 assert.equal(f.length,6);assert.equal(new Set(f.map(m=>m.id)).size,6);
 assert.ok(p.every(m=>m.fecha));assert.doesNotThrow(()=>validatePlan(t,p));assert.deepEqual(t.partidos,[]);
 assert.throws(()=>validatePlan(t,[...p,p[0]]));
});
test('grupos generan cruces internos sin cruces entre grupos',()=>{
 let t=fixture();const d=t.divisiones[0];d.configuracion={competicion:'gruposEliminatorias'};
 d.numeroGrupos=2;d.grupos.push({...d.grupos[0],id:'grupo-2',nombre:'Grupo B'});
 t.inscripciones.forEach((p,i)=>p.groupId=d.grupos[i<2?0:1].id);
 const f=generateFixtures(t);assert.equal(f.length,2);
 for(const m of f)assert.ok(m.parejaIds.every(id=>t.inscripciones.find(p=>p.id===id).groupId===m.groupId));
});
test('conflictos de pista, pareja y jugador compartido',()=>{
 const t=fixture(),p=generatePlan(t),a=p[0],b=p.find(m=>m.id!==a.id&&m.parejaIds.some(id=>a.parejaIds.includes(id)));
 const c={...b,fecha:a.fecha,hora:a.hora,pistaId:a.pistaId};
 const errors=validatePlacement(t,c,[a]);assert.ok(errors.includes('Pista ocupada'));assert.ok(errors.includes('Pareja o integrante ocupado'));
});
test('disponibilidad incompatible y fechas excluidas producen motivos',()=>{
 let t=fixture();t=setAvailability(t,[t.inscripciones[0].id],'base',{tipo:'noDisponible'},[],true);
 t.configuracion.fechasExcluidas=['2026-12-21'];
 const p=generatePlan(t);assert.equal(p.filter(m=>!m.fecha).length,3);
 assert.ok(p.filter(m=>!m.fecha).every(m=>m.motivo));assert.ok(p.filter(m=>m.fecha).every(m=>m.fecha==='2026-12-22'));
 assert.throws(()=>publishPlan(t,p));
});
test('máximo diario y bloqueo de pista',()=>{
 let t=fixture();t.configuracion.maxPartidosDiarios=1;
 t=addBlocks(t,[t.pistas[0].id],['2026-12-21'],{diaCompleto:true});
 const p=generatePlan(t);assert.doesNotThrow(()=>validatePlan(t,p));
 assert.ok(p.some(m=>!m.fecha));
 assert.ok(!p.some(m=>m.fecha==='2026-12-21'&&m.pistaId===t.pistas[0].id));
 const a=p.find(m=>m.fecha),b=p.find(m=>m.id!==a.id&&m.parejaIds.some(id=>a.parejaIds.includes(id)));
 assert.ok(validatePlacement(t,{...b,fecha:a.fecha,hora:'19:00',pistaId:t.pistas[1].id},[a]).includes('Máximo diario alcanzado'));
});
test('edición manual validada y protegida en regeneración',()=>{
 const t=fixture(),p=generatePlan(t),m=p[0];
 assert.throws(()=>editPlacement(t,p,m.id,{fecha:'2026-12-23',hora:'18:00',pistaId:t.pistas[0].id}));
 const edited=editPlacement(t,p,m.id,{fecha:m.fecha,hora:m.hora,pistaId:m.pistaId});
 const fixed=generatePlan(t,edited).find(x=>x.id===m.id);assert.equal(fixed.manual,true);assert.equal(fixed.hora,m.hora);
});
test('publicación limita datos al consentimiento y conserva borrador privado',()=>{
 const t=fixture();t.estado='proximo';t.estadoGestion='inscripciones';t.visibilidad='publicado';
 t.inscripciones[0].publicarNombre=true;
 const p=generatePlan(t),next=prepareTournament(publishPlan(t,p)),pub=publicProjection(next);
 assert.equal(pub.calendario.length,6);assert.deepEqual(pub.calendario,publicCalendar(next));
 assert.ok(pub.calendario.every(m=>m.parejaIds.every(id=>id===null||id===t.inscripciones[0].id)));
 assert.ok(!JSON.stringify(pub).includes(t.inscripciones[1].id));assert.ok(!('planificacion' in pub));
 next.inscripciones[0].publicarNombre=false;assert.ok(publicCalendar(next).every(m=>m.parejaIds.every(id=>id===null)));
});
test('escritura sin sesión se deniega y ruta administrativa existe',async()=>{
 const store=new FirebaseStore({require(){throw Error('Sin permisos')}},()=>{throw Error('No conectar')});
 await assert.rejects(store.write('torneos',{torneos:[]},{}),/Sin permisos/);
 assert.equal(route('#/admin/torneos/abc/planificacion').tab,'planificacion');
});
test('publicación persistida con revisión y revocación del consentimiento',async()=>{
 let t=fixture();t.estado='proximo';t.estadoGestion='inscripciones';t.visibilidad='publicado';
 t.inscripciones[0].publicarNombre=true;
 const plan=generatePlan(t);
 t=prepareTournament(publishPlan(t,plan));
 const values=new Map();
 const F={doc:(_, ...parts)=>parts.join('/'),runTransaction:async(_,fn)=>fn({
  get:async k=>({exists:()=>values.has(k),data:()=>values.get(k)}),
  set:(k,v)=>values.set(k,structuredClone(v)),delete:k=>values.delete(k)
 })};
 const store=new FirebaseStore({require:mode=>assert.equal(mode,'firebase')},async()=>({db:{},F}));
 const doc={schemaVersion:1,torneos:[t]},initial={revisions:{},original:{}};
 const {revision}=await store.write('torneos',doc,initial);
 assert.equal(values.get('publicTournaments/'+t.id).torneo.calendario.length,6);
 const revoked=prepareTournament({...t,inscripciones:t.inscripciones.map(p=>({...p,publicarNombre:false}))});
 await assert.rejects(store.write('torneos',{...doc,torneos:[revoked]},initial),/Conflicto/);
 await store.write('torneos',{...doc,torneos:[revoked]},revision);
 assert.ok(values.get('publicTournaments/'+t.id).torneo.calendario.every(m=>m.parejaIds.every(id=>id===null)));
});
