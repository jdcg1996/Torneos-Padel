import {escapeHtml as e,formatDate} from '../utils.js';
import {MatchCard,EmptyState,StandingsTable,BracketMatch} from './components.js';
export function matchModel(m,t,names={}){return {...m,fecha:m.fecha??m.inicioPrevisto?.slice(0,10),hora:m.hora??m.inicioPrevisto?.slice(11,16),pista:t.pistas.find(p=>p.id===m.pistaId)?.nombre??m.pista,division:t.divisiones.find(d=>d.id===m.divisionId)?.nombre??m.division,fase:m.fase??m.grupo,sets:m.resultado?.sets??m.sets,ganadorId:m.resultado?.ganadorId??m.ganadorId,ganadorIndex:m.resultado?.ganadorIndex,tipoResultado:m.resultado?.tipo}}
const pairNames=(t,names)=>({...Object.fromEntries(t.inscripciones.map(p=>[p.id,p.player1+' / '+p.player2])),...names});
export function chronological(matches,t,names={}){names=pairNames(t,names);if(!matches.length)return EmptyState('Sin partidos','La programación estará disponible cuando se generen los partidos.');
const ordered=[...matches].sort((a,b)=>(a.inicioPrevisto??a.fecha+'T'+(a.hora??'')).localeCompare(b.inicioPrevisto??b.fecha+'T'+(b.hora??'')));const days=new Map();
for(const m of ordered){const model=matchModel(m,t,names),day=model.fecha??'';if(!days.has(day))days.set(day,[]);days.get(day).push(model)}
return [...days].map(([day,ms])=>'<section class="stack"><h3>'+e(day?formatDate(day):'Sin fecha')+'</h3><div class="grid">'+ms.map(m=>MatchCard(m,{names})).join('')+'</div></section>').join('')}
export function courts(matches,t,names={}){names=pairNames(t,names);if(!matches.length)return EmptyState('Sin pistas programadas','La distribución por pista estará disponible cuando existan horarios.');
const rows=new Map(),columns=new Map(t.pistas.map(p=>[p.id,p.nombre]));
for(const m of matches){const v=matchModel(m,t,names),court=m.pistaId??m.pista??'sin-pista';if(!columns.has(court))columns.set(court,m.pista??'Sin pista');const key=(v.fecha??'')+' '+(v.hora??'');if(!rows.has(key))rows.set(key,new Map());const cells=rows.get(key);if(!cells.has(court))cells.set(court,[]);cells.get(court).push(v)}
return '<div class="table-wrap"><table class="court-table"><caption>Horario por pistas</caption><thead><tr><th scope="col">Fecha y hora</th>'+[...columns.values()].map(n=>'<th scope="col">'+e(n)+'</th>').join('')+'</tr></thead><tbody>'+[...rows].sort(([a],[b])=>a.localeCompare(b)).map(([time,cells])=>'<tr><th scope="row">'+e(time)+'</th>'+[...columns.keys()].map(k=>'<td>'+((cells.get(k)??[]).map(m=>MatchCard(m,{names,compact:true})).join('')||'—')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'}
export function standingsView(rows){return '<details><summary>Mostrar todas las estadísticas</summary><div class="expanded-standings">'+StandingsTable(rows)+'</div></details>'+StandingsTable(rows)}
export function bracketView(rounds){return '<div class="bracket">'+rounds.map(r=>'<section class="round"><h3>'+e(r.nombre)+'</h3>'+r.partidos.map(BracketMatch).join('')+'</section>').join('')+'</div>'}


