import {escapeHtml as e,formatDate} from '../utils.js';
import {defaults,formats,statuses} from '../services/tournament-management.js';
import {pairName,suggestions,pairReferenced} from '../services/pairs.js';
const action=(label,name,id='',extra='')=>'<button type="button" class="secondary" data-action="'+name+'" data-id="'+e(id)+'" '+extra+'>'+e(label)+'</button>';
const input=(label,name,value,type='text',extra='')=>'<label class="form-field">'+e(label)+'<input name="'+name+'" type="'+type+'" value="'+e(value)+'" '+extra+'><small class="error-text" data-error="'+name+'"></small></label>';
const select=(label,name,options,value)=>'<label class="form-field">'+e(label)+'<select name="'+name+'">'+Object.entries(options).map(([k,v])=>'<option value="'+e(k)+'" '+(k===value?'selected':'')+'>'+e(v)+'</option>').join('')+'</select><small class="error-text" data-error="'+name+'"></small></label>';
export function tournamentForm(t=null,duplicate=false){
 const c={...defaults(),...t?.configuracion}, today=new Date(),date=[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-');
 return '<h2>'+(duplicate?'Duplicar torneo':t?'Configurar torneo':'Crear torneo')+'</h2><form id="tournament-form" class="admin-form" data-id="'+e(duplicate?'':t?.id??'')+'" data-copy="'+e(duplicate?t.id:'')+'">'+
 '<fieldset><legend>Información general</legend>'+input('Nombre','nombre',duplicate?'':t?.nombre??'','text','required maxlength="120"')+
 input('Descripción opcional','descripcion',t?.descripcion??'')+input('Inicio','inicio',duplicate?date:t?.inicio??date,'date','required')+input('Fin','fin',duplicate?date:t?.fin??date,'date','required')+'</fieldset>'+
 '<fieldset><legend>Competición</legend>'+select('Formato deportivo','competicion',formats,c.competicion)+select('Formato de partido','formato',{unSet:'Un set',mejorDeTres:'Mejor de tres'},c.formato)+select('Tercer set','tercerSet',{completo:'Set completo',superTieBreak:'Super tie-break a 10, diferencia de 2'},c.tercerSet)+
 input('Duración estimada (minutos)','duracionMinutos',c.duracionMinutos,'number','min="1" required')+input('Máximo diario por pareja','maxPartidosDiarios',c.maxPartidosDiarios,'number','min="1" required')+'</fieldset>'+
 '<fieldset><legend>Horarios</legend>'+((t?.franjasGenerales?.length??0)>1?'<p class="notice">Este torneo tiene varias franjas generales. Si cambias la hora de inicio o de fin aquí, estas se sustituirán por una sola franja. Utiliza Horarios para conservar las pausas.</p>':'')+'<div class="weekday-options">'+['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'].map((d,i)=>'<label><input type="checkbox" name="weekday" value="'+i+'" '+(c.diasHabilitados.includes(i)?'checked':'')+'> '+d+'</label>').join('')+'</div><small data-error="diasHabilitados" class="error-text"></small>'+
 input('Hora de inicio','horaInicio',c.horaInicio,'time','required')+input('Hora de fin','horaFin',c.horaFin,'time','required')+
 input('Fechas excluidas (separadas por comas, AAAA-MM-DD)','fechasExcluidas',duplicate?'':c.fechasExcluidas.join(', '))+'</fieldset>'+
 '<details><summary>Revisar configuración</summary><p id="form-review" class="muted">Completa los campos para revisar el resumen.</p></details><p id="modal-error" class="error-text" role="alert"></p><div class="actions"><button>Guardar</button>'+action('Cancelar','close')+'</div></form>';
}
export function formFields(form){
 const f=new FormData(form),v=Object.fromEntries(f);
 return {nombre:v.nombre.trim(),descripcion:v.descripcion.trim(),inicio:v.inicio,fin:v.fin,configuracion:{...defaults(),competicion:v.competicion,formato:v.formato,tercerSet:v.tercerSet,duracionMinutos:Number(v.duracionMinutos),maxPartidosDiarios:Number(v.maxPartidosDiarios),diasHabilitados:f.getAll('weekday').map(Number),fechasExcluidas:v.fechasExcluidas.split(',').map(s=>s.trim()).filter(Boolean),horaInicio:v.horaInicio,horaFin:v.horaFin}};
}
export function pairForm(t,p=null){
 return '<h2>'+(p?'Editar pareja':'Nueva pareja')+'</h2><form id="pair-form" class="admin-form" data-tournament="'+e(t.id)+'" data-id="'+e(p?.id??'')+'">'+
 ['player1','player2'].map((k,i)=>'<label class="form-field">Jugador '+(i+1)+'<input name="'+k+'" required maxlength="120" autocomplete="off" list="suggest-'+i+'" value="'+e(p?.[k]??'')+'"><datalist id="suggest-'+i+'"></datalist></label>').join('')+
 '<label><input type="checkbox" name="publicarNombre" '+(p?.publicarNombre?'checked':'')+'> Autorizar la publicación de los nombres de esta pareja</label><p id="modal-error" class="error-text" role="alert"></p><p id="pair-feedback" role="status"></p><div class="actions"><button>'+(p?'Guardar cambios':'Añadir pareja')+'</button>'+action('Cancelar','close')+'</div></form>';
}
export function consentForm(t,p){
 return '<h2>Consentimiento de publicación</h2><form id="consent-form" class="admin-form" data-id="'+e(p.id)+'">'+
 '<p>'+e(pairName(p))+'</p><label><input type="checkbox" name="consent" '+(p.publicarNombre?'checked':'')+'> Autorizar la publicación de los nombres</label>'+
 '<p class="muted">Al desmarcarlo se retirarán los nombres de la vista pública al guardar. La pareja conservará sus asignaciones.</p>'+
 '<p id="modal-error" class="error-text" role="alert"></p><div class="actions"><button>Guardar consentimiento</button>'+action('Cancelar','close')+'</div></form>';
}
export function updateSuggestions(form,t){
 ['player1','player2'].forEach((k,i)=>{form.querySelector('#suggest-'+i).innerHTML=suggestions(t.inscripciones,form.elements[k].value).map(n=>'<option value="'+e(n)+'"></option>').join('')});
}
export function adminList(ts){
 return '<div class="stack"><div class="section-head"><h1>Administrar torneos</h1>'+action('Crear torneo','create')+'</div>'+
 (ts.map(t=>'<article class="card"><h2>'+e(t.nombre)+'</h2><p>'+e(statuses[t.estadoGestion??t.estado]??t.estado)+' · '+formatDate(t.inicio)+' – '+formatDate(t.fin)+' · '+t.inscripciones.length+' parejas</p><div class="actions"><a class="button" href="#/admin/torneos/'+encodeURIComponent(t.id)+'/parejas">Parejas</a><a class="button secondary" href="#/admin/torneos/'+encodeURIComponent(t.id)+'/divisiones">Divisiones</a><a class="button secondary" href="#/admin/torneos/'+encodeURIComponent(t.id)+'/configuracion">Configuración</a><a class="button secondary" href="#/admin/torneos/'+encodeURIComponent(t.id)+'/disponibilidades">Disponibilidades</a><a class="button secondary" href="#/admin/torneos/'+encodeURIComponent(t.id)+'/pistas">Pistas</a>'+action('Duplicar','duplicate',t.id)+
 (t.estado==='borrador'?action('Eliminar borrador','delete-tournament',t.id):'')+'</div></article>').join('')||'<p class="muted">Todavía no hay torneos.</p>')+'</div>';
}
export function adminDetail(t,tab){
 const base='#/admin/torneos/'+encodeURIComponent(t.id)+'/';
 const head='<div class="stack"><a href="#/admin/torneos">← Torneos</a><h1>'+e(t.nombre)+'</h1><nav class="tabs"><a href="'+base+'parejas">Parejas</a><a href="'+base+'divisiones">Divisiones</a><a href="'+base+'configuracion">Configuración</a><a href="'+base+'disponibilidades">Disponibilidades</a><a href="'+base+'pistas">Pistas</a><a href="'+base+'horarios">Horarios</a><a href="'+base+'planificacion">Planificación</a><a href="'+base+'resultados">Resultados</a><a href="'+base+'clasificaciones">Clasificaciones</a><a href="'+base+'eliminatorias">Eliminatorias</a></nav>';
 if(tab==='parejas')return head+'<div class="section-head"><h2>Parejas ('+t.inscripciones.length+')</h2>'+action('Añadir pareja','add-pair',t.id)+'</div><label>Buscar pareja<input id="pair-search" type="search" placeholder="Nombre de integrante"></label><div id="pair-list" class="stack">'+pairRows(t,'')+'</div></div>';
 return head+'<h2>Configuración</h2><p>'+e(t.descripcion??'')+'</p><p>'+e(formats[t.configuracion.competicion]??'Sin formato')+' · '+e(statuses[t.estadoGestion??t.estado]??t.estado)+' · '+e(t.visibilidad??'privado')+'</p>'+
 action('Editar configuración','edit',t.id)+'<h2>Estado y publicación</h2><form id="state-form" data-id="'+e(t.id)+'">'+select('Estado','estado',statuses,t.estadoGestion??t.estado)+select('Visibilidad','visibilidad',{privado:'Privado',publicado:'Publicado'},t.visibilidad??'privado')+
 '<p class="error-text" id="state-error" role="alert"></p><button>Guardar estado</button></form><h2>Otras secciones</h2><p class="muted">Pistas, disponibilidades, calendario, resultados, clasificaciones y eliminatorias estarán disponibles en próximas versiones.</p></div>';
}
export function pairRows(t,q){
 const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const rows=t.inscripciones.filter(p=>norm(pairName(p)).includes(norm(q).trim()));
 return rows.length?'<div class="table-wrap"><table class="pair-table"><thead><tr><th>Pareja</th><th>División</th><th>Acciones</th></tr></thead><tbody>'+rows.map(p=>'<tr><td>'+e(pairName(p)||'Inscripción anterior')+'</td><td>'+e(t.divisiones.find(d=>d.id===p.divisionId)?.nombre??'Sin asignar')+'</td><td>'+action('Editar','edit-pair',p.id)+action('Consentimiento','pair-consent',p.id)+action('Eliminar','delete-pair',p.id)+'</td></tr>').join('')+'</tbody></table></div>':'<p class="muted">No hay parejas que mostrar.</p>';
}
