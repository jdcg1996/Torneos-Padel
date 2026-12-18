import {escapeHtml as e} from '../utils.js';
import {selectQualifiers,generateBracket,addBracket,replaceBracket,divisionCompletion,occupiedPositions} from '../services/knockout.js';
import {scheduleKnockout,scheduleKnockoutBatch} from '../services/knockout-scheduling.js';
import {scoreText} from '../services/match-results.js';
import {groupStandings,compareGroups} from '../services/standings.js';

const nameMap=t=>new Map((t.inscripciones??[]).map(p=>[p.id,p.player1+' / '+p.player2]));
const opt=(v,l,sel)=>'<option value="'+e(v)+'" '+(String(v)===String(sel)?'selected':'')+'>'+e(l)+'</option>';
const sourceName=(t,o,n)=>{
 if(o.tipo==='plaza'){
  const s=o.origen??o;
  if(s.tipo==='grupo')return 'Posición '+s.pos+' · '+(t.divisiones.flatMap(d=>d.grupos??[]).find(g=>g.id===s.groupId)?.nombre??'Grupo');
  if(s.tipo==='comparacion')return 'Posición '+s.pos+' entre grupos · '+s.rango;
  if(s.tipo==='ganador'||s.tipo==='perdedor')return sourceName(t,s,n);
  return n.get(s.parejaId)??'Plaza pendiente';
 }
 const m=t.partidos.find(m=>m.id===o.partidoId);
 return (o.tipo==='ganador'?'Ganador':'Perdedor')+' de '+(m?m.fase+' '+(m.posicion+1):'partido');
};
function board(t,b,admin){
 const names=nameMap(t);
 return '<section class="panel"><h3>'+e(b.nombre)+'</h3><p>'+e(b.estado??'Vista previa')+'</p>'+
  '<div class="knockout-board">'+b.rondas.map(r=>{
   const matches=admin?t.partidos.filter(m=>m.cuadroId===b.id&&m.rondaId===r.id):r.partidos;
   return '<section class="knockout-round"><h4>'+e(r.nombre)+'</h4>'+
    (admin?(b.pases??[]).filter(p=>p.rondaId===r.id).map(p=>'<article class="card knockout-match"><p>Pase directo</p><small>'+e(sourceName(t,{tipo:'plaza',origen:p.origen},names))+'</small></article>').join(''):'')+matches.map(m=>{
    const winner=m.resultado?.ganadorId??(m.resultado?.ganadorIndex>=0?m.parejaIds[m.resultado.ganadorIndex]:null);
    return '<article class="card knockout-match">'+m.parejaIds.map((id,i)=>'<p>'+ (winner&&winner===id?'✓ ':'')+e(id?names.get(id)??'Pareja privada':admin?sourceName(t,m.origenes[i],names):'Plaza pendiente')+'</p>').join('')+
     '<small>'+e([m.fecha,m.hora,m.pista,m.estado].filter(Boolean).join(' · '))+'</small>'+
     (m.resultado?'<p>'+e(scoreText(m.resultado.sets))+'</p>':'')+
     (admin?'<div class="actions"><button type="button" data-ko-schedule="'+e(m.id)+'">Programar</button>'+
      (m.parejaIds.every(Boolean)&&m.fecha?'<a class="button" href="#/admin/torneos/'+encodeURIComponent(t.id)+'/resultados">Resultados</a>':'')+'</div>':'')+'</article>';
   }).join('')+'</section>';
  }).join('')+'</div>'+
  (b.campeonId?'<p>Campeón: '+e(names.get(b.campeonId)??'Pareja privada')+'</p>':'')+'</section>';
}
export function publicKnockout(t){
 const bs=t.cuadros??[];
 return '<h2>Eliminatorias</h2>'+(bs.length?bs.map(b=>board(t,b,false)).join(''):'<p class="notice">Sin cuadros publicados.</p>');
}
export function installKnockout({find,save,render,notify,session}){
 let state={},preview=null,owner=null,scheduling=null,replacing=null;
 const reset=()=>{state={};preview=null;owner=null;scheduling=null;replacing=null};
 function slots(t,d,cfg){
  if(cfg.tipo==='consolacion'&&cfg.fuente==='perdedores'){
   const b=t.eliminatorias.find(x=>x.divisionId===d.id&&x.tipo==='principal');
   if(!b)throw Error('Genera primero el cuadro principal');
   const r=b.rondas.find(x=>x.id===cfg.ronda);
   if(!r)throw Error('Selecciona la ronda de origen');
   return t.partidos.filter(m=>m.cuadroId===b.id&&m.rondaId===r.id).map(m=>({tipo:'perdedor',partidoId:m.id,parejaId:null}));
  }
  const format=d.configuracion?.competicion??t.configuracion.competicion;
  if(cfg.tipo==='consolacion'&&cfg.fuente==='manual'&&!cfg.elegidas?.length)throw Error('Selecciona las inscripciones de consolación');
  if(format==='eliminatoria'||cfg.tipo==='consolacion'&&cfg.fuente==='manual'){
   return t.inscripciones.filter(p=>p.divisionId===d.id&&(!cfg.elegidas?.length||cfg.elegidas.includes(p.id))).map(p=>({tipo:'inscripcion',parejaId:p.id}));
  }
  if(cfg.tipo==='consolacion'){
   if(!Number.isInteger(cfg.desde)||!Number.isInteger(cfg.hasta)||cfg.desde<1||cfg.hasta<cfg.desde||
    (d.grupos??[]).some(g=>t.inscripciones.filter(p=>p.groupId===g.id&&p.divisionId===d.id).length<cfg.hasta))throw Error('Posiciones de consolación inválidas');
   return (d.grupos??[]).flatMap(g=>Array.from({length:Math.max(0,cfg.hasta-cfg.desde+1)},(_,i)=>({tipo:'grupo',divisionId:d.id,groupId:g.id,pos:cfg.desde+i,parejaId:null})));
  }
  return selectQualifiers(t,d.id,{directos:cfg.directos,adicionales:cfg.adicionales}).slots;
 }
 function qualificationPreview(t,b){
  return '<table class="standings"><thead><tr><th>Plaza</th><th>Pareja</th><th>PG</th><th>DS</th><th>DJ</th><th>Estado</th></tr></thead><tbody>'+
   b.participantes.map(s=>{
    let row=null;
    if(s.tipo==='grupo')row=groupStandings(t,b.divisionId,s.groupId).rows.find(r=>r.pos===s.pos);
    if(s.tipo==='comparacion')row=compareGroups(t,b.divisionId,s.pos).rows.find(r=>r.pos===s.rango);
    const id=s.parejaId??row?.id;
    return '<tr>'+[sourceName(t,{tipo:'plaza',origen:s},nameMap(t)),nameMap(t).get(id)??'Pendiente',row?.pg??'–',row?.ds??'–',row?.dj??'–',s.definitiva===false?'Provisional':id?'Definitiva':'Pendiente'].map(v=>'<td>'+e(v)+'</td>').join('')+'</tr>';
   }).join('')+'</tbody></table>';
 }
 function screen(t){
  if(owner!==t.id){reset();owner=t.id}
  const d=t.divisiones.find(x=>x.id===state.divisionId)??t.divisiones[0];
  if(!d)return '<h2>Eliminatorias</h2><p>Primero crea una división.</p>';
  const cfg={tipo:'principal',metodo:'automatico',restriccion:'preferente',directos:2,adicionales:[],desde:3,hasta:4,fuente:'grupos',...state};
  const names=nameMap(t),bs=(t.eliminatorias??[]).filter(b=>b.divisionId===d.id);
  const select=(label,key,items)=>'<label>'+e(label)+'<select name="'+key+'">'+items.map(([v,l])=>opt(v,l,cfg[key])).join('')+'</select></label>';
  const main=bs.find(b=>b.tipo==='principal');
  const form='<form data-ko-form class="admin-form">'+
   select('Tipo de cuadro','tipo',[['principal','Principal'],['consolacion','Consolación']])+
   select('Generación','metodo',[['automatico','Automática'],['aleatorio','Aleatoria'],['manual','Manual']])+
   select('Cruces del mismo grupo','restriccion',[['preferente','Preferente'],['obligatoria','Obligatoria'],['desactivada','Desactivada']])+
   '<label>Directos por grupo<input type="number" min="0" name="directos" value="'+cfg.directos+'"></label>'+
   '<label>Plazas adicionales por posición (posición:cantidad)<input name="adicionales" placeholder="2:1, 3:2" value="'+e(cfg.adicionales.map(a=>a.pos+':'+a.cantidad).join(', '))+'"></label>'+
   select('Origen de consolación','fuente',[['grupos','Posiciones de grupo'],['perdedores','Perdedores de ronda'],['manual','Inscripciones']])+
   '<fieldset><legend>Inscripciones para selección manual de consolación</legend>'+t.inscripciones.filter(p=>p.divisionId===d.id).map(p=>'<label><input type="checkbox" name="elegidas" value="'+e(p.id)+'" '+((cfg.elegidas??[]).includes(p.id)?'checked':'')+'> '+e(p.player1+' / '+p.player2)+'</label>').join('')+'</fieldset>'+
   '<label>Desde posición<input name="desde" type="number" min="1" value="'+cfg.desde+'"></label><label>Hasta posición<input name="hasta" type="number" min="1" value="'+cfg.hasta+'"></label>'+
   '<label>Ronda de origen<select name="ronda">'+(main?.rondas??[]).map(r=>opt(r.id,r.nombre,cfg.ronda)).join('')+'</select></label>'+
   '<label><input name="tercerPuesto" type="checkbox" '+(cfg.tercerPuesto?'checked':'')+'> Partido por tercer puesto</label>'+
   '<label>Duración por ronda en minutos (opcional, separada por comas)<input name="duraciones" value="'+e(cfg.duraciones??'')+'"></label>'+
   '<label>Formato por ronda<select name="formato"><option value="">General</option>'+['unSet','mejorDeTres'].map(v=>opt(v,v,cfg.formato)).join('')+'</select></label>'+
   '<label>Tercer set<select name="tercerSet">'+['superTieBreak','completo'].map(v=>opt(v,v,cfg.tercerSet)).join('')+'</select></label>'+
   '<button>Preparar vista previa</button></form>';
  const previewHtml=preview?'<section class="panel"><h3>Vista previa</h3><div class="table-wrap">'+qualificationPreview(t,preview.cuadro)+'</div><p>Pases directos: '+preview.cuadro.pasesDirectos+'</p>'+board({...t,partidos:[...t.partidos,...preview.partidos]},preview.cuadro,true)+
   (cfg.metodo==='manual'?'<form data-ko-manual class="admin-form">'+preview.cuadro.participantes.map((p,i)=>'<label>Posición '+(i+1)+'<select name="slot">'+preview.cuadro.participantes.map((s,j)=>opt(j,sourceName(t,{tipo:'plaza',origen:s},names),i)).join('')+'</select></label>').join('')+'<button>Aplicar orden</button></form>':'')+
   '<button data-ko-confirm>Confirmar cuadro</button><button data-ko-discard>Descartar</button></section>':'';
  const sched=scheduling?'<form class="admin-form" data-ko-schedule-form><h3>Programar encuentro</h3><label>Fecha<input type="date" name="fecha" required></label><label>Hora<input type="time" name="hora" required></label><label>Pista<select name="pistaId" required>'+t.pistas.filter(c=>c.activa!==false).map(c=>opt(c.id,c.nombre)).join('')+'</select></label><button>Guardar horario</button></form>':'';
  const completion=divisionCompletion(t,d.id);
  return '<div class="stack" data-ko-root><a href="#/admin/torneos">Torneos</a><h1>'+e(t.nombre)+'</h1><h2>Eliminatorias</h2>'+
   '<label>División<select data-ko-division>'+t.divisiones.map(x=>opt(x.id,x.nombre,d.id)).join('')+'</select></label>'+
   '<a href="#/admin/torneos/'+encodeURIComponent(t.id)+'/resultados">Gestionar resultados</a> · <a href="#/admin/torneos/'+encodeURIComponent(t.id)+'/clasificaciones">Clasificaciones</a>'+
   (completion.campeonId?'<p>Campeón confirmado: '+e(names.get(completion.campeonId)??'Pareja privada')+'</p>':'')+
   (bs.length?bs.map(b=>board(t,b,true)+'<button data-ko-replace="'+e(b.id)+'">Preparar regeneración</button>').join(''):'<p class="notice">Sin cuadros.</p>')+
   (bs.length<2||replacing?'<section class="panel"><h3>Configurar cuadro</h3>'+form+'</section>':'')+previewHtml+sched+
   '<section class="panel"><h3>Programar encuentros sin horario</h3><form data-ko-batch class="admin-form"><label>Fecha<input type="date" name="fecha" required></label>'+
   t.partidos.filter(m=>m.cuadroId&&!m.fecha).map(m=>'<label><input type="checkbox" name="partido" value="'+e(m.id)+'"> '+e([t.divisiones.find(x=>x.id===m.divisionId)?.nombre,m.fase,m.posicion+1].join(' · '))+'</label>').join('')+
   '<button>Programar selección</button></form></section></div>';
 }
 function generate(t,cfg,fijas={}){
  const d=t.divisiones.find(x=>x.id===cfg.divisionId);if(!d)throw Error('División inválida');
  const participantes=slots(t,d,cfg);
  const durations=String(cfg.duraciones??'').split(',').map(x=>Number(x.trim()));
  const rondasConfig=Object.fromEntries(durations.flatMap((v,i)=>Number.isInteger(v)&&v>0?[[i,{duracionMinutos:v}]]:[]));
  preview=generateBracket({torneoId:t.id,divisionId:d.id,participantes,tipo:cfg.tipo,metodo:cfg.metodo,restriccion:cfg.restriccion,
   fijas,tercerPuesto:cfg.tercerPuesto,configuracion:cfg.formato?{formato:cfg.formato,tercerSet:cfg.tercerSet}:{},rondasConfig});
 }
 const current=()=>find(owner);
 document.addEventListener('change',ev=>{
  if(ev.target.matches('[data-ko-division]')){state={divisionId:ev.target.value};preview=null;scheduling=null;render()}
 });
 document.addEventListener('submit',async ev=>{
  const f=ev.target;if(!f.matches('[data-ko-form],[data-ko-manual],[data-ko-schedule-form],[data-ko-batch]'))return;
  ev.preventDefault();try{
   const t=current();if(!t)return;session.require(session.mode);
   if(f.matches('[data-ko-batch]')){
    const data=new FormData(f);await save(scheduleKnockoutBatch(t,data.getAll('partido'),data.get('fecha')));render();notify('Horarios guardados');return;
   }
   if(f.matches('[data-ko-form]')){
    const v=Object.fromEntries(new FormData(f));
    const adicionales=String(v.adicionales??'').trim()?v.adicionales.split(',').map(s=>{const [pos,cantidad]=s.trim().split(':').map(Number);return {pos,cantidad}}):[];
    state={...v,elegidas:new FormData(f).getAll('elegidas'),divisionId:state.divisionId??t.divisiones[0].id,directos:Number(v.directos),desde:Number(v.desde),hasta:Number(v.hasta),adicionales,tercerPuesto:!!v.tercerPuesto};
    if(state.metodo==='manual'){
     const d=t.divisiones.find(x=>x.id===state.divisionId),p=slots(t,d,state);
     const positions=occupiedPositions(p.length).sort((a,b)=>a-b);
     const fixed=Object.fromEntries(p.map((s,i)=>[positions[i],s.parejaId??s.clave??JSON.stringify([s.tipo,s.groupId,s.pos,s.rango,s.partidoId])]));
     generate(t,state,fixed);
    }else generate(t,state);
    render();return;
   }
   if(f.matches('[data-ko-manual]')){
    const order=new FormData(f).getAll('slot').map(Number),ps=preview.cuadro.participantes;
    if(new Set(order).size!==ps.length)throw Error('Hay posiciones duplicadas');
    const positions=occupiedPositions(ps.length).sort((a,b)=>a-b);
    const fijas=Object.fromEntries(order.map((j,i)=>{const s=ps[j];return [positions[i],s.parejaId??s.clave??JSON.stringify([s.tipo,s.groupId,s.pos,s.rango,s.partidoId])]}));
    generate(t,state,fijas);render();return;
   }
   await save(scheduleKnockout(t,scheduling,Object.fromEntries(new FormData(f))));scheduling=null;render();notify('Horario guardado');
  }catch(err){notify(err.message,true)}
 });
 document.addEventListener('click',async ev=>{
  const b=ev.target.closest('[data-ko-confirm],[data-ko-discard],[data-ko-schedule],[data-ko-replace]');if(!b)return;
  try{
   const t=current();session.require(session.mode);
   if(b.hasAttribute('data-ko-replace')){
    const old=t.eliminatorias.find(x=>x.id===b.dataset.koReplace);
    if(t.partidos.some(m=>m.cuadroId===old.id&&(m.resultado||m.estado==='enJuego')))throw Error('El cuadro ya está iniciado');
    replacing=old.id;preview=null;state={divisionId:old.divisionId,tipo:old.tipo};render();return;
   }
   if(b.hasAttribute('data-ko-schedule')){scheduling=b.dataset.koSchedule;render();return}
   if(b.hasAttribute('data-ko-discard')){preview=null;render();return}
   if(!preview||!confirm('¿Confirmar este cuadro?'))return;
   if(replacing&&!confirm('¿Regenerar y retirar los horarios del cuadro anterior?'))return;
   b.disabled=true;await save(replacing?replaceBracket(t,replacing,preview,true):addBracket(t,preview));preview=null;replacing=null;render();notify('Cuadro guardado');
  }catch(err){notify(err.message,true)}finally{b.disabled=false}
 });
 return {screen,reset};
}
