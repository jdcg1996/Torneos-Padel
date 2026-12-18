import {escapeHtml as e} from '../utils.js';
import {groupStandings,compareGroups,resolveStandingTie,acceptCancellation} from '../services/standings.js';
import {EmptyState} from './components.js';

const option=(id,label,selected)=>'<option value="'+e(id??'')+'" '+(selected?'selected':'')+'>'+e(label)+'</option>';
const select=(label,name,options)=>'<label>'+e(label)+'<select data-standing-select="'+name+'">'+options+'</select></label>';
export function standingsScreen(t,{admin=false,divisionId,groupId,position=2}={}){
 const ds=t.divisiones??[];
 if(!ds.length)return EmptyState('Sin divisiones','Las clasificaciones aparecerán al organizar la competición.');
 const d=ds.find(x=>x.id===divisionId)??ds[0],league=(d.configuracion?.competicion??t.configuracion?.competicion)==='liga';
 const gs=d.grupos??[],g=league?null:gs.find(x=>x.id===groupId)?.id??gs[0]?.id??null;
 const pub=t.clasificaciones;
 const result=pub?pub.find(v=>v.divisionId===d.id&&v.groupId===g):!admin&&t.calendario?null:groupStandings(t,d.id,g);
 const base='#/'+(admin?'admin/':'')+'torneos/'+encodeURIComponent(t.id)+'/resultados';
 const names=new Map((t.inscripciones??[]).map(p=>[p.id,p.player1+' / '+p.player2]));
 const name=id=>names.get(id)??'Pareja privada';
 const selects=select('División','divisionId',ds.map(x=>option(x.id,x.nombre,x.id===d.id)).join(''))+
  (league?'':select('Grupo','groupId',gs.map(x=>option(x.id,x.nombre,x.id===g)).join('')));
 const head='<div class="stack" data-standings data-admin="'+admin+'" data-tournament="'+e(t.id)+'"><h2>Clasificaciones</h2><div class="filters">'+selects+'</div>';
 if(!result)return head+EmptyState('Sin clasificación','Todavía no hay datos deportivos disponibles.')+'</div>';
 const labels=['Pos.','Pareja','PJ','PG','PP','SF','SC','DS','JF','JC','DJ'];
 const titles=['Posición','Pareja','Partidos jugados','Partidos ganados','Partidos perdidos','Sets a favor','Sets en contra','Diferencia de sets','Juegos a favor','Juegos en contra','Diferencia de juegos'];
 const table='<div class="standings-desktop table-wrap"><table class="standings"><thead><tr>'+labels.map((l,i)=>'<th scope="col" title="'+e(titles[i])+'">'+l+'</th>').join('')+'</tr></thead><tbody>'+
  result.rows.map(r=>'<tr>'+[r.pos,name(r.id),r.pj,r.pg,r.pp,r.sg,r.sp,r.ds,r.jg,r.jp,r.dj].map(v=>'<td>'+e(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 const detail=r=>'<p>Posición '+r.pos+(r.empatada?' · Empate pendiente':'')+'</p><p>PJ '+r.pj+' · PG '+r.pg+' · PP '+r.pp+' · Sets '+r.sg+'-'+r.sp+' · Juegos '+r.jg+'-'+r.jp+'</p>'+
  '<p>Criterios aplicados '+e((r.criterios??[]).join(' · ')||'Sin separación deportiva')+'</p>'+
  '<p>Últimos resultados '+e((r.racha??[]).join(' · ')||'Sin resultados')+'</p><ul>'+(r.partidos??[]).map(id=>{
   const m=t.partidos.find(x=>x.id===id);if(!m)return '';
   const opponent=(m.parejaIds??[]).find(x=>x&&x!==r.id);
   return '<li>'+e(opponent?name(opponent):'Rival privado')+' · '+e(m.fecha??'')+' · '+e(m.estado)+'</li>';
  }).join('')+'</ul><a href="'+base+'">Ver resultados</a>';
 const mobile='<div class="standings-mobile">'+result.rows.map(r=>'<details><summary>'+r.pos+'. '+e(name(r.id))+' · PJ '+r.pj+' · PG '+r.pg+' · DS '+r.ds+' · DJ '+r.dj+'</summary>'+detail(r)+'</details>').join('')+'</div>';
 const details='<section><h3>Detalle de parejas</h3>'+result.rows.map(r=>'<details><summary>'+e(name(r.id))+'</summary>'+detail(r)+'</details>').join('')+'</section>';
 const ties=admin&&!result.progreso.pendientes?(result.empates??[]).map((tie,i)=>'<form class="admin-form" data-standing-tie="'+i+'"><h3>Resolver empate</h3><p>Ordena las parejas empatadas tras revisar victorias, enfrentamiento directo, sets y juegos.</p>'+
  tie.parejaIds.map((id,j)=>'<label>Posición '+(j+1)+'<select name="orden" required>'+tie.parejaIds.map(x=>option(x,name(x),x===id)).join('')+'</select></label>').join('')+
  '<label>Motivo opcional<input name="motivo" maxlength="500"></label><button>Confirmar resolución</button></form>').join(''):'';
 const cross=admin&&!league?(()=>{
  const c=compareGroups(t,d.id,position);
  return '<section><h3>Comparación entre grupos</h3>'+select('Posición','position',Array.from({length:Math.max(1,...gs.map(x=>t.inscripciones.filter(p=>p.divisionId===d.id&&p.groupId===x.id).length))},(_,i)=>option(i+1,i+1,i+1===position)).join(''))+
   '<p>'+(c.definitiva?'Definitiva':'Provisional')+'</p><ul>'+c.rows.map(r=>'<li>'+r.pos+' · '+e(name(r.id))+' · '+e(gs.find(x=>x.id===r.groupId)?.nombre??'')+' · PJ '+r.pj+' · PG '+r.pg+' · DS '+r.ds+' · DJ '+r.dj+'</li>').join('')+'</ul>'+
   c.advertencias.map(w=>'<p class="notice">'+e(w)+'</p>').join('')+
   (c.gruposCompletos&&!c.advertencias.length?c.empates:[]).map((tie,i)=>'<form data-standing-cross="'+i+'" class="admin-form"><h4>Resolver empate entre grupos</h4>'+tie.parejaIds.map((id,j)=>'<label>Posición '+(j+1)+'<select name="orden">'+tie.parejaIds.map(x=>option(x,name(x),x===id)).join('')+'</select></label>').join('')+'<button>Confirmar resolución</button></form>').join('')+'</section>';
 })():'';
 return head+'<p class="notice">'+e(result.definitiva?'Clasificación definitiva':'Clasificación provisional')+' · '+e(result.estado)+'</p>'+
  '<p>Progreso '+result.progreso.porcentaje+'% · '+result.progreso.resueltos+'/'+result.progreso.previstos+' partidos resueltos</p>'+
  (result.advertencias??[]).map(w=>'<p class="notice">'+e(w)+'</p>').join('')+table+mobile+
  '<details><summary>Significado de las columnas</summary><p>'+labels.map((l,i)=>e(l+' · '+titles[i])).join(' · ')+'</p></details>'+
  '<details><summary>Criterios de desempate</summary><p>Victorias, enfrentamiento directo o miniclasificación completa, diferencia de sets, diferencia de juegos, juegos ganados y resolución administrativa.</p></details>'+
  details+ties+(admin?(result.cancelacionesPendientes??[]).map(id=>'<button data-standing-cancel="'+e(id)+'">Autorizar cierre sin resultado deportivo</button>').join(''):'')+cross+'</div>';
}

export function installStandings({find,findPublic,save,render,notify}){
 const state={};
 function redraw(root){
  const t=(root.dataset.admin==='true'?find:findPublic)(root.dataset.tournament);if(!t)return;
  root.outerHTML=standingsScreen(t,{...state,admin:root.dataset.admin==='true'});
 }
 document.addEventListener('change',ev=>{
  const s=ev.target.closest('[data-standing-select]');if(!s)return;
  const root=s.closest('[data-standings]');if(!root)return;
  const k=s.dataset.standingSelect;
  if(k==='divisionId')delete state.groupId;
  state[k]=k==='position'?Number(s.value):s.value;redraw(root);
 });
 document.addEventListener('click',async ev=>{
  const b=ev.target.closest('[data-standing-cancel]');if(!b)return;
  const root=b.closest('[data-standings]'),t=find(root.dataset.tournament);
  if(!t||!confirm('¿Confirmar que este partido cancelado permite cerrar el grupo sin sumar estadísticas?'))return;
  try{await save(acceptCancellation(t,b.dataset.standingCancel));render();const next=document.querySelector('[data-standings]');if(next)redraw(next);notify('Decisión guardada')}catch(err){notify(err.message,true)}
 });
 document.addEventListener('submit',async ev=>{
  const f=ev.target;if(!f.matches('[data-standing-tie],[data-standing-cross]'))return;
  ev.preventDefault();const root=f.closest('[data-standings]'),t=find(root.dataset.tournament);if(!t)return;
  try{
   const d=root.querySelector('[data-standing-select="divisionId"]').value;
   const g=root.querySelector('[data-standing-select="groupId"]')?.value??null;
   const pos=Number(root.querySelector('[data-standing-select="position"]')?.value??2);
   const cross=f.hasAttribute('data-standing-cross');
   const r=cross?compareGroups(t,d,pos):groupStandings(t,d,g);
   const tie=r.empates[Number(cross?f.dataset.standingCross:f.dataset.standingTie)];
   const data=new FormData(f),orden=data.getAll('orden');
   if(!tie||!confirm('¿Confirmar este orden de desempate?'))return;
   await save(resolveStandingTie(t,{divisionId:d,groupId:cross?null:g,contexto:cross?'comparacion:'+pos:undefined,...tie,orden,motivo:data.get('motivo')??''}));
   render();const next=document.querySelector('[data-standings]');if(next)redraw(next);notify('Resolución guardada');
  }catch(err){notify(err.message,true)}
 });
}
