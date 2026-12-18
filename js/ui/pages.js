import {chronological,courts,standingsView,bracketView} from './sports.js';
import {publicDivisionView} from './divisions.js';
const demo=typeof location!=='undefined'&&['localhost','127.0.0.1','[::1]'].includes(location.hostname)&&new URLSearchParams(location.search).get('local')==='1'
 ? await import('./demo.js') : {};
const {demoNames,demoMatches,demoContext,demoStandings,demoRounds,demoNotice}=demo;
import {escapeHtml as e,formatDate} from '../utils.js';
import {icon} from './icons.js';
import {formats} from '../services/tournament-management.js';
import {StatusBadge,ProgressBar,StatCard,TournamentCard,DivisionCard,MatchCard,StandingsTable,BracketMatch,EmptyState,FilterBar,progress} from './components.js';
export const sections=[['inicio','Inicio'],['torneos','Torneos'],['calendario','Calendario'],['resultados','Resultados'],['clasificaciones','Clasificaciones'],['eliminatorias','Eliminatorias'],['historico','Histórico']];
export function recentResults(ts){
 const recent=ts.filter(t=>!t.demostracion).flatMap(t=>t.partidos.filter(m=>m.estado==='finalizado'&&(m.resultado?.confirmado||m.resultado?.ganadorIndex>=0)).map(m=>({t,m})))
  .sort((a,b)=>(b.m.fecha??'').localeCompare(a.m.fecha??'')||(b.m.hora??'').localeCompare(a.m.hora??'')||b.m.id.localeCompare(a.m.id)).slice(0,4);
 return '<section class="stack"><h2>Resultados recientes</h2>'+(recent.length?recent.map(({t,m})=>'<div class="stack">'+chronological([m],t,{})+'<a href="#/torneos/'+encodeURIComponent(t.id)+'/resultados">'+e(t.nombre)+'</a></div>').join(''):EmptyState('Sin resultados','Los resultados confirmados aparecerán aquí.'))+'</section>';
}
export const tabs=[['resumen','Resumen'],['divisiones','Divisiones'],...sections.slice(2,6)];
export function navigation(current,mobile=false){return sections.filter(([k])=>!mobile||['inicio','torneos','calendario','resultados','historico'].includes(k)).map(([k,l])=>'<a class="nav-link" href="#/'+k+'" '+(k===current?'aria-current="page"':'')+'>'+icon(k)+l+'</a>').join('')}
export function list(ts){return ts.length?'<div class="grid">'+ts.map(TournamentCard).join('')+'</div>':EmptyState('Sin torneos','No hay competiciones para mostrar.')}
export function home(ts,names={}){const next=ts.flatMap(t=>t.partidos.filter(p=>p.estado==='programado'||p.estado==='enJuego').map(p=>({p,t}))).sort((a,b)=>(a.p.inicioPrevisto??'').localeCompare(b.p.inicioPrevisto??'')).slice(0,4);const featured=ts.find(t=>t.estado==='activo')??ts.find(t=>t.estado==='proximo')??ts.find(t=>t.demostracion);const metrics=[['En curso',ts.filter(t=>t.estado==='activo').length],['Próximos',ts.filter(t=>t.estado==='proximo').length],['Finalizados',ts.filter(t=>t.estado==='finalizado').length],['Registrados',ts.length]];
return '<div class="stack"><section class="hero"><p class="eyebrow">Circuito Salas · Pádel</p><h1>Tu competición, punto a punto.</h1><p class="muted">Consulta torneos, divisiones y la actividad de cada jornada.</p><div class="actions"><a class="button" href="#/torneos">Explorar torneos</a></div></section><section><div class="section-head"><h2>Resumen general</h2></div><div class="metrics">'+metrics.map(([l,n])=>StatCard(l,n)).join('')+'</div></section><section><div class="section-head"><h2>'+(featured?.demostracion?'Torneo de demostración':'Torneo destacado')+'</h2><a href="#/torneos">Ver todos</a></div>'+(featured?'<div class="featured">'+TournamentCard(featured)+'</div>':EmptyState('Sin torneo destacado','Los torneos disponibles aparecerán aquí.'))+'</section><section><div class="section-head"><h2>Próximos partidos</h2></div>'+(next.length?next.map(({p,t})=>chronological([p],t,names)).join(''):EmptyState('Sin partidos programados','El calendario se habilitará cuando se generen los partidos.'))+'</section></div>'}
export function tournamentList(ts,filter='todos',history=false){const items=[['todos','Todos'],['proximo','Próximos'],['activo','En curso'],['finalizado','Finalizados']];const visible=history?ts.filter(t=>t.estado==='finalizado'):filter==='todos'?ts.filter(t=>t.estado!=='borrador'||t.demostracion):ts.filter(t=>t.estado===filter);return '<div class="page-head"><div><p class="eyebrow">Competición</p><h1>'+(history?'Histórico':'Torneos')+'</h1></div></div>'+(history?'':FilterBar(items,filter))+list(visible)}
export function detail(t,tab,names={}){const base='#/torneos/'+encodeURIComponent(t.id)+'/';let content='';names={...Object.fromEntries(t.inscripciones.map(p=>[p.id,p.player1+' / '+p.player2])),...names};
if(tab==='resumen')content='<section><h2>Información general</h2><div class="metrics">'+[['Divisiones',t.divisiones.length],['Parejas',t.inscripciones.length],['Pistas',t.pistas.length],['Partidos',t.partidos.length]].map(([l,n])=>StatCard(l,n)).join('')+'</div></section><section><div class="section-head"><h2>Divisiones</h2><a href="'+base+'divisiones">Ver divisiones</a></div>'+divisions(t)+'</section>';
else if(tab==='divisiones')content='<h2>Divisiones</h2>'+divisions(t);
else if(tab==='calendario'||tab==='resultados'){const ms=t.partidos.filter(p=>tab==='calendario'||p.estado==='finalizado');content='<div class="section-head"><h2>'+(tab==='calendario'?'Calendario':'Resultados')+'</h2>'+(tab==='calendario'?'<div class="filters"><button data-view="cronologica" aria-pressed="true">Cronológica</button><button data-view="pistas" aria-pressed="false">Pistas</button></div>':'')+'</div><div id="match-list" class="stack">'+chronological(ms,t,names)+'</div>'+(tab==='calendario'?'<div id="court-view" class="stack" hidden>'+courts(ms,t,names)+'</div>':'')}
else if(tab==='clasificaciones')content='<h2>Clasificaciones</h2>'+EmptyState('Sin clasificación calculada','La clasificación se derivará de los resultados cuando se incorpore el motor deportivo.');
else content='<h2>Eliminatorias</h2>'+EmptyState('Sin cuadro generado','Los cuadros y pases directos estarán disponibles cuando se incorpore el motor de eliminatorias.');
if(tab==='resumen'){
 const c=t.configuracion??{};
 content='<section><h2>Datos del torneo</h2><p>'+e(t.descripcion??'')+'</p><p>'+e(formats[c.competicion]??'')+' · '+e(c.formato==='unSet'?'Un set':'Mejor de tres')+' · '+e(c.maxPartidosDiarios??'')+' partidos diarios por pareja</p></section>'+
 '<section><h2>Parejas publicadas</h2>'+(t.inscripciones.length?'<ul>'+t.inscripciones.map(p=>'<li>'+e(p.player1)+' / '+e(p.player2)+'</li>').join('')+'</ul>':'<p class="muted">No hay parejas publicadas.</p>')+'</section>'+content;
}
if(t.demostracion&&!t.partidos.length){
if(tab==='calendario')content='<h2>Calendario</h2>'+demoNotice+'<div class="filters"><button data-view="cronologica" aria-pressed="true">Cronológica</button><button data-view="pistas" aria-pressed="false">Pistas</button></div><div id="match-list" class="stack">'+chronological(demoMatches,demoContext,demoNames)+'</div><div id="court-view" class="stack" hidden>'+courts(demoMatches,demoContext,demoNames)+'</div>';
if(tab==='resultados')content='<h2>Resultados</h2>'+demoNotice+chronological(demoMatches.filter(m=>m.estado==='finalizado'),demoContext,demoNames);
if(tab==='clasificaciones')content='<h2>Clasificaciones</h2>'+demoNotice+standingsView(demoStandings);
if(tab==='eliminatorias')content='<h2>Eliminatorias</h2>'+demoNotice+bracketView(demoRounds);
}
return '<div class="stack"><section><a href="#/torneos">← Todos los torneos</a><div class="page-head"><div><p class="eyebrow">Torneo</p><h1>'+e(t.nombre)+'</h1><p class="muted">'+formatDate(t.inicio)+' – '+formatDate(t.fin)+'</p></div>'+StatusBadge(t.estado)+'</div>'+ (t.demostracion?'<p class="notice">Datos ficticios de demostración.</p>':'')+ProgressBar(progress(t))+'</section><nav class="tabs" aria-label="Apartados del torneo">'+tabs.map(([k,l])=>'<a href="'+base+k+'" '+(k===tab?'aria-current="page"':'')+'>'+l+'</a>').join('')+'</nav><section class="stack">'+content+'</section></div>'}
function divisions(t){if(t.divisiones.some(d=>d.grupoIds))return '<div class="grid">'+publicDivisionView(t)+'</div>';return t.divisiones.length?'<div class="grid">'+t.divisiones.map(d=>'<div class="stack">'+DivisionCard(d,t)+'<details class="panel"><summary>Grupos de '+e(d.nombre)+'</summary>'+((d.grupos??[]).map(g=>'<p>'+e(g.nombre)+' · '+(g.parejaIds??[]).length+' parejas</p>').join('')||'<p>Sin grupos</p>')+'</details></div>').join('')+'</div>':EmptyState('Sin divisiones','Todavía no hay divisiones registradas.')}
export function sectionLanding(name,ts){return '<div class="stack"><div><p class="eyebrow">Competición</p><h1>'+e(sections.find(([k])=>k===name)?.[1]??name)+'</h1><p class="muted">Selecciona un torneo para consultar este apartado.</p></div>'+(ts.length?'<div class="grid">'+ts.map(t=>'<article class="card"><h3>'+e(t.nombre)+'</h3><a class="button secondary" href="#/torneos/'+encodeURIComponent(t.id)+'/'+name+'">Consultar apartado</a></article>').join('')+'</div>':EmptyState('Sin torneos','No hay competiciones disponibles.'))+'</div>'}





