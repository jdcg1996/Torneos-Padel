import test from 'node:test';
import assert from 'node:assert/strict';
import {generateBracket,addBracket,reconcileBrackets,validateDependencies,selectQualifiers,divisionCompletion,tournamentCompletion,publicBrackets,reopenAffected,dependentMatches} from '../js/services/knockout.js';
import {recordResult,reopenMatch} from '../js/services/match-results.js';
import {scheduleKnockout,validateKnockoutPlacement,revalidateKnockoutSchedules} from '../js/services/knockout-scheduling.js';
import {defaults} from '../js/services/tournament-management.js';

const pair=(id,groupId=null)=>({id,divisionId:'d',groupId,player1:'Jugador '+id,player2:'Compañero '+id,publicarNombre:true});
function tournament(n=8){
 const inscripciones=Array.from({length:n},(_,i)=>pair('p'+i));
 return {id:'t',inicio:'2026-12-18',fin:'2026-12-20',configuracion:{...defaults(),competicion:'eliminatoria'},
  divisiones:[{id:'d',nombre:'Oro',grupos:[]}],inscripciones,partidos:[],eliminatorias:[],
  pistas:[{id:'c',nombre:'Pista 1',activa:true},{id:'c2',nombre:'Pista 2',activa:true}],
  disponibilidades:inscripciones.map(p=>({inscripcionId:p.id,base:{tipo:'completa'}}))};
}
const bracket=(t,extra={})=>generateBracket({torneoId:t.id,divisionId:'d',participantes:t.inscripciones.map(p=>({tipo:'inscripcion',parejaId:p.id})),...extra});
function play(t,id,winner=0){
 let m=t.partidos.find(x=>x.id===id);
 if(!m.fecha){m={...m,fecha:'2026-12-18',hora:'10:00',pistaId:'c',estado:'programado'};t={...t,partidos:t.partidos.map(x=>x.id===id?m:x)}}
 return reconcileBrackets(recordResult(t,id,{sets:winner===0?[[6,0],[6,0]]:[[0,6],[0,6]]}));
}
for(const n of [2,3,4,5,6,8,10,12,16,32]){
 test('cuadro de '+n+' parejas conserva N-1 partidos y plazas únicas',()=>{
  const t=tournament(n),g=bracket(t);
  assert.equal(g.partidos.length,n-1);
  assert.equal(g.cuadro.pasesDirectos,2**Math.ceil(Math.log2(n))-n);
  assert.equal(new Set(g.cuadro.participantes.map(p=>p.parejaId)).size,n);
  assert.equal(validateDependencies(g.cuadro,g.partidos),true);
  const next=addBracket(t,g);
  assert.ok(next.partidos.every(m=>m.parejaIds.length===2));
  assert.equal(next.partidos.filter(m=>m.rondaId===g.cuadro.rondas[0].id&&m.parejaIds.every(Boolean)).length,
   2**Math.floor(Math.log2(n))===n?n/2:n-2**Math.floor(Math.log2(n)));
 });
}
test('avance, final y reapertura de campeón',()=>{
 let t=tournament(4);t=addBracket(t,bracket(t,{tercerPuesto:true}));
 const b=t.eliminatorias[0],first=t.partidos.filter(m=>m.rondaId===b.rondas[0].id);
 for(const m of first)t=play(t,m.id);
 const final=t.partidos.find(m=>m.id===b.finalId);
 assert.ok(final.parejaIds.every(Boolean));
 t=play(t,final.id);
 assert.ok(t.eliminatorias[0].campeonId);
 assert.equal(divisionCompletion(t,'d').completa,false);
 const third=t.partidos.find(m=>m.fase==='Tercer puesto');t=play(t,third.id);
 assert.equal(tournamentCompletion(t).preparado,true);
 t=reconcileBrackets(reopenMatch(t,final.id));
 assert.equal(t.eliminatorias[0].campeonId,null);
});
test('cambio de ganador protege resultados posteriores y reapertura explícita',()=>{
 let t=tournament(4);t=addBracket(t,bracket(t));const [a,b]=t.partidos;
 t=play(t,a.id);t=play(t,b.id);
 const final=t.eliminatorias[0].finalId;t=play(t,final);
 assert.throws(()=>play(t,a.id,1),/Corrección bloqueada/);
 assert.deepEqual(dependentMatches(t,a.id),[final]);
 assert.throws(()=>reopenAffected(t,a.id),/Confirma/);
 const next=reopenAffected(t,a.id,true);
 assert.equal(next.partidos.find(m=>m.id===final).resultado,undefined);
 assert.equal(next.eliminatorias[0].campeonId,null);
});
test('corrección antes de la final conserva identificador y reevalúa plaza',()=>{
 let t=tournament(4);t=addBracket(t,bracket(t));const [a,b]=t.partidos;
 t=play(t,a.id);t=play(t,b.id);const id=t.eliminatorias[0].finalId;
 t=play(t,a.id,1);
 assert.equal(t.partidos.find(m=>m.id===id).parejaIds[0],t.partidos.find(m=>m.id===a.id).resultado.ganadorId);
});
test('detecta ciclos y referencias inexistentes',()=>{
 const t=tournament(4),g=bracket(t);
 const bad=structuredClone(g.partidos);bad[0].origenes=[{tipo:'ganador',partidoId:bad[0].id}];
 assert.throws(()=>validateDependencies(g.cuadro,bad),/circular/);
 bad[0].origenes=[{tipo:'ganador',partidoId:'missing'}];
 assert.throws(()=>validateDependencies(g.cuadro,bad),/inexistente/);
});
test('rechaza duplicados, fijaciones incompatibles y restricciones imposibles',()=>{
 const t=tournament(4);
 assert.throws(()=>generateBracket({participantes:[{parejaId:'a'},{parejaId:'a'}]}),/duplicadas/);
 assert.throws(()=>bracket(t,{fijas:{0:'p0',1:'p0'}}),/Fijaciones/);
 assert.throws(()=>generateBracket({participantes:[{parejaId:'a',groupId:'g'},{parejaId:'b',groupId:'g'}],restriccion:'obligatoria'}),/obligatoria/);
});
test('sorteo y manual conservan participantes y fijaciones',()=>{
 const t=tournament(8);
 for(const metodo of ['automatico','aleatorio','manual']){
  const g=bracket(t,{metodo,fijas:{0:'p0'},random:()=>0.5});
  assert.equal(g.cuadro.participantes[0].parejaId,'p0');
  assert.equal(new Set(g.cuadro.participantes.map(p=>p.parejaId)).size,8);
 }
});
test('programación simbólica comprueba pista y no inventa participantes',()=>{
 let t=tournament(4);t=addBracket(t,bracket(t));
 const final=t.eliminatorias[0].finalId;
 t=scheduleKnockout(t,final,{fecha:'2026-12-19',hora:'12:00',pistaId:'c'});
 assert.equal(t.partidos.find(m=>m.id===final).programacionEstado,'provisional');
 assert.throws(()=>scheduleKnockout(t,t.partidos[0].id,{fecha:'2026-12-19',hora:'12:00',pistaId:'c'}),/Pista ocupada/);
 assert.equal(revalidateKnockoutSchedules(t).partidos.find(m=>m.id===final).programacionEstado,'provisional');
});
test('dependencias temporales y conflictos individuales entre divisiones',()=>{
 let t=tournament(4);t=addBracket(t,bracket(t));
 const first=t.partidos[0],final=t.eliminatorias[0].finalId;
 t=scheduleKnockout(t,first.id,{fecha:'2026-12-19',hora:'12:00',pistaId:'c'});
 assert.ok(validateKnockoutPlacement(t,t.partidos.find(m=>m.id===final),{fecha:'2026-12-19',hora:'11:00',pistaId:'c2'}).some(e=>e.includes('después')));
 t.inscripciones.push({...pair('other'),divisionId:'x',player1:t.inscripciones[0].player1});
 t.divisiones.push({id:'x',nombre:'Plata'});
 const other={id:'otherMatch',divisionId:'x',parejaIds:['other','p3'],fecha:'2026-12-19',hora:'12:00',pistaId:'c2'};
 assert.ok(validateKnockoutPlacement(t,first,{fecha:'2026-12-19',hora:'12:00',pistaId:'c'},[other]).includes('Integrante ocupado'));
});
test('proyección pública respeta retirada de consentimiento',()=>{
 let t=tournament(2);t=addBracket(t,bracket(t));t=play(t,t.partidos[0].id);
 const privateId=t.eliminatorias[0].campeonId;
 t.inscripciones.find(p=>p.id===privateId).publicarNombre=false;
 const p=publicBrackets(t);
 assert.equal(p[0].campeonId,null);assert.ok(!JSON.stringify(p).includes('"'+privateId+'"'));
});
test('selección simbólica no confirma grupos incompletos',()=>{
 const t=tournament(4);t.configuracion.competicion='gruposEliminatorias';
 t.divisiones[0].grupos=[{id:'g1'},{id:'g2'}];
 t.inscripciones.forEach((p,i)=>p.groupId=i<2?'g1':'g2');
 const r=selectQualifiers(t,'d',{directos:1,adicionales:[{pos:2,cantidad:1}]});
 assert.equal(r.definitiva,false);assert.equal(r.slots.length,3);assert.ok(r.slots.every(s=>s.parejaId===null));
 assert.throws(()=>selectQualifiers(t,'d',{directos:3}),/más plazas/);
});
