import test from 'node:test';
import assert from 'node:assert/strict';
import {route} from '../js/router.js';
import {StatusBadge,ProgressBar,TournamentCard,DivisionCard,MatchCard,StandingsTable,BracketMatch,FilterBar} from '../js/ui/components.js';
import {home,tournamentList,detail,navigation} from '../js/ui/pages.js';
import {chronological,courts,bracketView} from '../js/ui/sports.js';
const t={id:'a/b',nombre:'<Copa>',inicio:'2027-01-01',fin:'2027-01-02',estado:'activo',divisiones:[{id:'d',nombre:'Oro',grupos:[],color:'#abcdef'}],inscripciones:[],pistas:[{id:'p',nombre:'Pista 1'}],partidos:[]};
test('rutas contextuales y rechazo de apartados desconocidos',()=>{assert.deepEqual(route('#/torneos/a%2Fb/calendario'),{name:'detalle',id:'a/b',tab:'calendario'});assert.equal(route('#/torneos/a/desconocido').name,'404');assert.equal(route('#/torneos/%').name,'404')});
test('tarjetas y navegación escapan datos y preservan contexto',()=>{assert.match(TournamentCard(t),/&lt;Copa&gt;/);assert.match(TournamentCard(t),/a%2Fb/);assert.match(DivisionCard(t.divisiones[0],t),/#abcdef/);assert.match(detail(t,'divisiones'),/a%2Fb\/calendario/);assert.match(navigation('inicio',true),/aria-current/);assert.match(home([t]),/Copa/);assert.match(tournamentList([t],'finalizado'),/Sin torneos/)});
test('estados y progreso accesibles y acotados',()=>{assert.match(StatusBadge('enJuego'),/En juego/);assert.match(ProgressBar(150),/aria-valuenow="100"/);assert.equal(ProgressBar(null),'');assert.match(FilterBar([['todos','Todos']],'todos'),/aria-pressed="true"/)});
test('partidos y cuadros identifican ganadores y escapan nombres',()=>{assert.match(MatchCard({parejaIds:['a','b'],ganadorId:'a',sets:[[6,2]],estado:'finalizado'},{names:{a:'<Uno>'}}),/&lt;Uno&gt; · Ganadora/);assert.match(BracketMatch({pase:true}),/Pase directo/);assert.match(bracketView([{nombre:'Final',partidos:[{a:'A',b:'B'}]}]),/Final/);assert.match(StandingsTable([{pos:1,pareja:'A'}]),/scope="col"/)});
test('vistas de calendario agrupan y ordenan sin modificar datos',()=>{const ms=[{fecha:'2027-01-02',hora:'18:00',pistaId:'p',divisionId:'d',estado:'programado'},{fecha:'2027-01-01',hora:'17:00',pistaId:'p',divisionId:'d',estado:'programado'}];const html=chronological(ms,t);assert.ok(html.indexOf('01/01/2027')<html.indexOf('02/01/2027'));assert.match(courts(ms,t),/Pista 1/);assert.equal(ms[0].fecha,'2027-01-02')});

