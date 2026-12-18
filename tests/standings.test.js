import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateStandings,groupStandings,compareGroups,resolveStandingTie,qualificationCandidates,publicStandings,acceptCancellation} from '../js/services/standings.js';
import {evaluateResult,recordResult,reopenMatch} from '../js/services/match-results.js';
import {standingsScreen} from '../js/ui/standings.js';

const config={formato:'mejorDeTres',tercerSet:'superTieBreak'};
const pair=(id,groupId='g')=>({id,divisionId:'d',groupId,player1:id,player2:'X',publicarNombre:true});
function match(a,b,sets=[[6,4],[6,3]],groupId='g'){
 const m={id:groupId+'-'+a+'-'+b,divisionId:'d',groupId,parejaIds:[a,b],fase:'Grupos',estado:'finalizado'};
 return {...m,resultado:{...evaluateResult(m,config,{sets}),configuracion:config,confirmado:true}};
}
const calc=(ids,partidos,extra={})=>calculateStandings({parejas:ids.map(id=>({id})),partidos,torneoId:'t',divisionId:'d',groupId:'g',configuracion:config,...extra});
const tournament=(groups,partidos)=>({id:'t',nombre:'Prueba',configuracion:{...config,competicion:'gruposEliminatorias'},divisiones:[{id:'d',nombre:'Oro',grupos:groups.map((_,i)=>({id:'g'+i,nombre:'Grupo '+i}))}],inscripciones:groups.flatMap((ids,i)=>ids.map(id=>pair(id,'g'+i))),partidos});

test('estadísticas oficiales y super tie-break conservan sumas',()=>{
 const r=calc(['a','b'],[match('a','b',[[6,4],[3,6],[10,8]])]);
 const a=r.rows[0],b=r.rows[1];
 assert.deepEqual([a.pj,a.pg,a.pp,a.sg,a.sp,a.jg,a.jp,a.ds,a.dj],[1,1,0,2,1,10,10,1,0]);
 assert.equal(a.pg,b.pp);assert.equal(a.sg,b.sp);assert.equal(a.jg,b.jp);assert.equal(r.definitiva,true);
});
test('inicio, referencias inválidas, duplicados y estados no computables',()=>{
 const m=match('a','b');
 assert.equal(calc(['a','b'],[]).definitiva,false);
 const r=calc(['a','b'],[m,m,{...m,id:'p',estado:'aplazado'},{...m,id:'bad',parejaIds:['a','x']}]);
 assert.equal(r.rows.reduce((n,x)=>n+x.pj,0),0);assert.ok(r.advertencias.length);assert.equal(r.definitiva,false);
});
test('enfrentamiento directo prevalece sobre sets generales',()=>{
 const r=calc(['a','b','c'],[match('a','b'),match('c','a'),match('b','c',[[6,0],[6,0]])]);
 assert.equal(r.empates.length,0);
 const two=calc(['a','b','c','d'],[match('a','b'),match('c','a'),match('b','d',[[6,0],[6,0]])]);
 assert.ok(two.rows.findIndex(x=>x.id==='a')<two.rows.findIndex(x=>x.id==='b'));
});
test('empate circular y reducción son independientes del orden',()=>{
 const ms=[match('a','b'),match('b','c'),match('c','a')];
 const a=calc(['a','b','c'],ms),b=calc(['c','a','b'],[...ms].reverse());
 assert.equal(a.empates.length,1);assert.deepEqual(a.empates,b.empates);
 assert.ok(a.rows.every(r=>r.pos===1&&r.empatada));assert.equal(a.definitiva,false);
});
test('cuatro empatados y enfrentamientos internos incompletos',()=>{
 const ms=[match('a','b'),match('b','c'),match('c','d'),match('d','a')];
 const r=calc(['a','b','c','d'],ms);
 assert.equal(r.definitiva,false);assert.equal(r.empates.length,1);
 assert.ok(r.rows.every(x=>x.pos===1));
});
test('resolución manual se invalida al cambiar las estadísticas',()=>{
 const t=tournament([['a','b','c']],[match('a','b',undefined,'g0'),match('b','c',undefined,'g0'),match('c','a',undefined,'g0')]);
 const tie=groupStandings(t,'d','g0').empates[0];
 const next=resolveStandingTie(t,{divisionId:'d',groupId:'g0',...tie,orden:['c','b','a']});
 assert.equal(groupStandings(next,'d','g0').definitiva,true);
 const changed={...next,partidos:next.partidos.map((m,i)=>i?m:{...m,estado:'programado',resultado:undefined})};
 assert.equal(groupStandings(changed,'d','g0').definitiva,false);
 assert.throws(()=>resolveStandingTie(t,{divisionId:'d',groupId:'g0',...tie,orden:['a','a','b']}));
});
test('comparación por posición exige grupos completos y comparables',()=>{
 const t=tournament([['a','b'],['c','d'],['e','f']],[match('a','b',undefined,'g0'),match('c','d',undefined,'g1'),match('e','f',undefined,'g2')]);
 assert.equal(compareGroups(t,'d',1).rows.length,3);
 const r=qualificationCandidates(t,'d',1,2);
 assert.equal(r.definitiva,false); // empate en el corte
 const incomplete={...t,partidos:t.partidos.slice(0,2)};
 assert.equal(compareGroups(incomplete,'d',1).definitiva,false);
 const uneven={...t,inscripciones:[...t.inscripciones,pair('z','g2')]};
 assert.ok(compareGroups(uneven,'d',1).advertencias.length);
});
test('corrección, retirada y resolución administrativa recalculan',()=>{
 let t=tournament([['a','b']],[{...match('a','b',undefined,'g0'),estado:'programado',resultado:undefined}]);
 const id=t.partidos[0].id;
 t=recordResult(t,id,{sets:[[6,4],[6,3]]});assert.equal(groupStandings(t,'d','g0').rows[0].id,'a');
 t=recordResult(t,id,{tipo:'incomparecencia',afectadoId:'a'});assert.equal(groupStandings(t,'d','g0').rows[0].id,'b');
 t=reopenMatch(t,id);assert.equal(groupStandings(t,'d','g0').rows[0].pj,0);
});
test('proyección pública omite identidad privada y motivos',()=>{
 const t=tournament([['a','b']],[match('a','b',undefined,'g0')]);t.inscripciones[1].publicarNombre=false;
 const p=publicStandings(t);assert.equal(p[0].rows[1].id,'anon-1');
 const html=standingsScreen({...t,clasificaciones:p});assert.ok(html.includes('Pareja privada'));
 assert.ok(!JSON.stringify(p).includes('player1'));
});
test('desempate entre grupos requiere grupos definitivos y conserva la decisión',()=>{
 const t=tournament([['a','b'],['c','d']],[match('a','b',undefined,'g0'),match('c','d',undefined,'g1')]);
 const tie=compareGroups(t,'d',1).empates[0];
 const next=resolveStandingTie(t,{divisionId:'d',contexto:'comparacion:1',...tie,orden:['c','a']});
 assert.equal(compareGroups(next,'d',1).definitiva,true);
 assert.deepEqual(compareGroups(next,'d',1).rows.map(r=>r.id),['c','a']);
});
test('una cancelación requiere autorización ligada a su revisión',()=>{
 let t=tournament([['a','b']],[{...match('a','b',undefined,'g0'),estado:'programado',resultado:undefined}]);
 t=recordResult(t,t.partidos[0].id,{tipo:'cancelacion' },'2026-12-18T10:00:00Z');
 assert.equal(groupStandings(t,'d','g0').definitiva,false);
 const next=acceptCancellation(t,t.partidos[0].id),r=groupStandings(next,'d','g0');
 assert.equal(r.progreso.resueltos,1);assert.equal(r.rows[0].pj,0);
 const reopened=reopenMatch(next,next.partidos[0].id);
 const changed=recordResult(reopened,reopened.partidos[0].id,{tipo:'cancelacion'},'2026-12-18T11:00:00Z');
 assert.equal(groupStandings(changed,'d','g0').progreso.resueltos,0);
});
