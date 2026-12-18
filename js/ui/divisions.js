import {escapeHtml as e} from '../utils.js';
import {formats} from '../services/tournament-management.js';
import {pairName} from '../services/pairs.js';
import {colors,orderedDivisions,effectiveConfig,groupValidation,possibilities,estimatedMatches} from '../services/divisions.js';
const action=(label,name,id='',extra='')=>'<button type="button" class="secondary" data-action="'+name+'" data-id="'+e(id)+'" '+extra+'>'+e(label)+'</button>';
const option=(id,label,selected=false)=>'<option value="'+e(id)+'" '+(selected?'selected':'')+'>'+e(label)+'</option>';
const field=(label,control)=>'<label class="form-field">'+e(label)+control+'</label>';
const select=(name,opts)=>'<select name="'+name+'">'+opts+'</select>';
const input=(name,value,type='text',extra='')=>'<input name="'+name+'" type="'+type+'" value="'+e(value)+'" '+extra+'>';
export function divisionForm(t,d=null){
 const c=d?.configuracion??{};
 return '<h2>'+(d?'Editar división':'Crear división')+'</h2><form id="division-form" class="admin-form" data-id="'+e(d?.id??'')+'">'+
 field('Nombre',input('nombre',d?.nombre??'','text','required maxlength="120"'))+
 field('Color',input('color',d?.color??colors[t.divisiones.length%colors.length],'color'))+
 '<div class="actions">'+colors.map(c=>action(c,'color-choice',c)).join('')+'</div>'+
 field('Número de grupos',input('numeroGrupos',d?.numeroGrupos??1,'number','min="0" required'))+'<small class="muted">Liga utiliza un grupo. Eliminación directa no utiliza grupos.</small>'+
 field('Configuración deportiva',select('custom',option('heredar','Heredar del torneo',!d?.configuracion)+option('personalizar','Personalizar',!!d?.configuracion)))+
 '<fieldset><legend>Personalización</legend>'+
 field('Formato deportivo',select('competicion',Object.entries(formats).map(([k,v])=>option(k,v,k===(c.competicion??t.configuracion.competicion))).join('')))+
 field('Formato de partido',select('formato',option('unSet','Un set',(c.formato??t.configuracion.formato)==='unSet')+option('mejorDeTres','Mejor de tres',(c.formato??t.configuracion.formato)==='mejorDeTres')))+
 field('Tercer set',select('tercerSet',option('completo','Completo',(c.tercerSet??t.configuracion.tercerSet)==='completo')+option('superTieBreak','Super tie-break',(c.tercerSet??t.configuracion.tercerSet)==='superTieBreak')))+
 field('Duración prevista (minutos)',input('duracionMinutos',c.duracionMinutos??t.configuracion.duracionMinutos,'number','min="1" required'))+
 '</fieldset><p id="modal-error" class="error-text" role="alert"></p><div class="actions"><button>Guardar</button>'+action('Cancelar','close')+'</div></form>';
}
export function divisionScreen(t,active='',draft=false){
 const ds=orderedDivisions(t),d=ds.find(x=>x.id===active),pending=t.inscripciones.filter(p=>!p.divisionId);
 const cards=ds.map((x,i)=>{const v=groupValidation(t,x.id),c=effectiveConfig(t,x),n=t.inscripciones.filter(p=>p.divisionId===x.id).length;
 return '<article class="card division-card" style="--division-color:'+( /^#[\da-f]{6}$/i.test(x.color)?x.color:'#22c55e')+'"><h3>'+e(x.nombre)+'</h3><p>'+n+' parejas · '+(x.grupos??[]).length+' grupos</p><p class="badge">'+e(v.estado)+(x.confirmedAt?' · Confirmada':'')+'</p><p class="muted">'+e(formats[c.competicion]??'Formato heredado')+' · '+e(c.formato==='unSet'?'Un set':'Mejor de tres')+'</p><div class="actions">'+action('Organizar','open-division',x.id)+action('Editar','edit-division',x.id)+action('↑','up-division',x.id,i===0?'disabled':'')+action('↓','down-division',x.id,i===ds.length-1?'disabled':'')+action('Eliminar','delete-division',x.id)+'</div></article>'}).join('');
 const assignment='<section class="stack"><h2>Parejas pendientes ('+pending.length+')</h2><label>Buscar<input id="pending-search" type="search" placeholder="Nombre de integrante"></label>'+
 '<form id="assign-form" class="admin-form"><div id="pending-list">'+pending.map(p=>'<label class="pending-pair"><input type="checkbox" name="pairs" value="'+e(p.id)+'"> '+e(pairName(p)||p.id)+'</label>').join('')+'</div>'+
 field('División de destino',select('division',option('','Selecciona una división')+ds.map(x=>option(x.id,x.nombre)).join('')))+'<button '+(!pending.length?'disabled':'')+'>Asignar seleccionadas</button></form></section>';
 if(!d)return '<div class="stack"><div class="section-head"><h2>Divisiones</h2>'+action('Crear división','new-division')+'</div><div class="grid">'+(cards||'<p class="muted">Sin divisiones.</p>')+'</div>'+assignment+'</div>';
 const pairs=t.inscripciones.filter(p=>p.divisionId===d.id),v=groupValidation(t,d.id),groups=d.grupos??[],cap=v.capacidad||0;
 const pairControl=p=>'<div class="group-pair"><strong>'+e(pairName(p)||p.id)+'</strong><form class="move-form" data-id="'+e(p.id)+'">'+
 select('group',option('','Sin grupo',!p.groupId)+groups.map(g=>option(g.id,g.nombre,g.id===p.groupId)).join(''))+
 '<label><input type="checkbox" name="fixed" '+(p.fijada?'checked':'')+'> Fijar</label><button class="secondary">Mover</button></form></div>';
 return '<div class="stack">'+action('Volver a divisiones','back-divisions')+'<h2>'+e(d.nombre)+'</h2>'+
 (draft?'<p class="notice">Cambios provisionales sin guardar.</p>':'')+
 '<div class="actions">'+action('Sortear grupos','draw-groups')+action('Estrategia por fijaciones','smart-groups')+action('Confirmar distribución','confirm-groups')+action('Guardar cambios','save-groups')+action('Descartar cambios','discard-groups')+'</div>'+
 '<details class="panel"><summary>Configuraciones posibles</summary>'+possibilities(pairs.length).map(x=>'<p>'+x.grupos+' grupos de '+x.capacidad+'</p>').join('')+'</details>'+
 '<p class="notice">'+e(v.estado)+(v.errors.length?' · '+e(v.errors.join('. ')):'')+'</p>'+
 (groups.length?'<div class="grid">'+[...groups].sort((a,b)=>a.orden-b.orden).map(g=>'<article class="card"><div class="section-head"><h3>'+e(g.nombre)+'</h3>'+action('Renombrar','rename-group',g.id)+'</div><p>'+pairs.filter(p=>p.groupId===g.id).length+' / '+(Number.isInteger(cap)?cap:'—')+' parejas</p><p class="muted">Estimación de liguilla: '+estimatedMatches(pairs.filter(p=>p.groupId===g.id).length)+' partidos</p>'+pairs.filter(p=>p.groupId===g.id).map(pairControl).join('')+'</article>').join('')+'</div><article class="card"><h3>Sin grupo</h3>'+pairs.filter(p=>!p.groupId).map(pairControl).join('')+'</article>':'<p>No requiere grupos.</p>')+
 '<h3>Trasladar pareja</h3><form id="transfer-form" class="admin-form">'+field('Pareja',select('pair',pairs.map(p=>option(p.id,pairName(p))).join('')))+field('Destino',select('division',option('','Sin división')+ds.filter(x=>x.id!==d.id).map(x=>option(x.id,x.nombre)).join('')))+'<button>Revisar traslado</button></form>'+
 (groups.length?'<h3>Intercambiar parejas</h3><form id="swap-form" class="admin-form">'+field('Primera pareja',select('a',pairs.map(p=>option(p.id,pairName(p))).join('')))+field('Segunda pareja',select('b',pairs.map(p=>option(p.id,pairName(p))).join('')))+'<button>Intercambiar</button></form>':'')+'</div>';
}
export function publicDivisionView(t){
 return orderedDivisions(t).map(d=>'<article class="card division-card" style="--division-color:'+( /^#[\da-f]{6}$/i.test(d.color)?d.color:'#22c55e')+'"><h3>'+e(d.nombre)+'</h3><p>'+e(d.parejasCount??0)+' parejas</p>'+((d.grupos??[]).slice().sort((a,b)=>a.orden-b.orden).map(g=>'<h4>'+e(g.nombre)+' · '+e(g.parejasCount??0)+' parejas</h4>'+t.inscripciones.filter(p=>p.groupId===g.id&&p.divisionId===d.id).map(p=>'<p>'+e(pairName(p))+'</p>').join('')).join('')||'<p>Sin grupos</p>')+'</article>').join('');
}
