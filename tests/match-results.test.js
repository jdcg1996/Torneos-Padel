import test from 'node:test';
import assert from 'node:assert/strict';
import {validSet,validSuper,evaluateResult,recordResult,changeMatchState,reopenMatch,flagDoubleAbsence,rescheduleMatch,validateResults,resultSummary,matchConfig} from '../js/services/match-results.js';
import {generatePlan,publishPlan,publicCalendar,validatePublishedCalendar,withdrawPlan} from '../js/services/match-scheduling.js';
import {prepareTournament,publicProjection} from '../js/services/firebase-storage.js';
import {fixture} from './fixtures/scheduling.js';
import {route} from '../js/router.js';
const setup=()=>{const t=fixture();return publishPlan(t,generatePlan(t))};
test('sets convencionales y super tie-break alcanzables',()=>{
 for(const s of [[6,0],[4,6],[7,5],[6,7]])assert.ok(validSet(...s));
 for(const s of [[6,5],[5,5],[7,4],[8,6],[-1,6],[6,1.5]])assert.ok(!validSet(...s));
 for(const s of [[10,4],[10,8],[11,9],[15,13]])assert.ok(validSuper(...s));
 for(const s of [[10,9],[9,7],[12,12],[12,8],[11,10]])assert.ok(!validSuper(...s));
});
test('marcador calcula ganador y juegos sin sumar puntos del super tie-break',()=>{
 const t=setup(),m=t.partidos[0],cfg=matchConfig(t,m);
 const r=evaluateResult(m,cfg,{sets:[[6,4],[3,6],[10,8]]});
 assert.equal(r.ganadorId,m.parejaIds[0]);assert.deepEqual(r.setsGanados,[2,1]);assert.deepEqual(r.juegos,[10,10]);
 assert.throws(()=>evaluateResult(m,cfg,{sets:[[6,4],[6,3],[6,1]]}));
 assert.throws(()=>evaluateResult(m,cfg,{sets:[[6,4],[4,6]]}));
 assert.equal(evaluateResult(m,{...cfg,formato:'unSet'},{sets:[[4,6]]}).ganadorId,m.parejaIds[1]);
 assert.equal(evaluateResult(m,{...cfg,tercerSet:'completo'},{sets:[[6,4],[4,6],[7,5]]}).ganadorId,m.parejaIds[0]);
});
test('resoluciones administrativas, historial y reapertura',()=>{
 const t=setup(),m=t.partidos[0],id=m.id;
 const playing=changeMatchState(t,id,'enJuego');
 const done=recordResult(playing,id,{tipo:'abandono',afectadoId:m.parejaIds[0],disputados:[{a:2,b:1}],observaciones:'Privado'});
 assert.equal(done.partidos[0].resultado.ganadorId,m.parejaIds[1]);
 assert.deepEqual(done.partidos[0].resultado.juegos,[0,12]);
 assert.doesNotThrow(()=>validateResults(done));assert.throws(()=>withdrawPlan(done));
 const reopened=reopenMatch(done,id);assert.equal(reopened.partidos[0].estado,'programado');assert.equal(reopened.historialResultados.at(-1).accion,'reapertura');
 const absent=evaluateResult(m,matchConfig(t,m),{tipo:'incomparecencia',afectadoId:m.parejaIds[1]});
 assert.equal(absent.ganadorId,m.parejaIds[0]);assert.deepEqual(absent.setsGanados,[2,0]);
 assert.throws(()=>changeMatchState(done,id,'aplazado'));
 const double=flagDoubleAbsence(t,id);assert.equal(double.partidos[0].incidencia,'dobleIncomparecencia');assert.ok(!double.partidos[0].resultado);
});
test('proyección de resultados excluye datos privados y respeta revocación',()=>{
 let t=setup();t.visibilidad='publicado';t.estado='proximo';t.estadoGestion='inscripciones';
 const m=t.partidos[0];t.inscripciones.forEach(p=>p.publicarNombre=true);
 t=recordResult(t,m.id,{sets:[[6,2],[6,4]],observaciones:'Secreto'});
 let p=publicProjection(prepareTournament(t));assert.ok(!JSON.stringify(p).includes('Secreto'));
 assert.equal(p.calendario[0].resultado.ganadorIndex,0);
 t.inscripciones.find(p=>p.id===m.parejaIds[0]).publicarNombre=false;
 p=publicProjection(prepareTournament(t));assert.equal(p.calendario[0].parejaIds[0],null);
 assert.ok(!JSON.stringify(p).includes(m.parejaIds[0]));assert.equal(p.calendario[0].resultado.ganadorIndex,0);
});
test('corrección conserva configuración histórica y rechaza marcadores desincronizados',()=>{
 let t=setup(),m=t.partidos[0];t=recordResult(t,m.id,{sets:[[6,1],[6,2]]});
 t.configuracion.formato='unSet';t=recordResult(t,m.id,{sets:[[1,6],[2,6]]});
 assert.equal(t.partidos[0].resultado.configuracion.formato,'mejorDeTres');
 assert.equal(t.historialResultados.at(-1).accion,'correccion');
 t.partidos[0].resultado.ganadorId='otro';assert.throws(()=>validateResults(t));
});
test('aplazamiento, reprogramación y resumen sin contar cancelaciones',()=>{
 let t=setup(),m=t.partidos[0];t=changeMatchState(t,m.id,'aplazado','Lluvia');
 assert.doesNotThrow(()=>validatePublishedCalendar(t));
 t=rescheduleMatch(t,m.id,{fecha:m.fecha,hora:m.hora,pistaId:m.pistaId});
 assert.doesNotThrow(()=>validatePublishedCalendar(t));
 t=recordResult(t,m.id,{tipo:'cancelacion'});
 assert.equal(resultSummary(t.partidos).finalizados,0);assert.equal(resultSummary(t.partidos).cancelados,1);
 assert.equal(route('#/admin/torneos/abc/resultados').tab,'resultados');
});
