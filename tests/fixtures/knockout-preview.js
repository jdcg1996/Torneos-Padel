import {installKnockout,publicKnockout} from '../../js/ui/knockout.js';
import {selectQualifiers,generateBracket,addBracket,reconcileBrackets,publicBrackets} from '../../js/services/knockout.js';
import {recordResult} from '../../js/services/match-results.js';
import {resultsController} from '../../js/results-controller.js';
const root=document.querySelector('main');
let t=(await (await fetch('./standings-demo.json')).json()).torneos[0];
t.eliminatorias=[];t.partidos=t.partidos.filter(m=>m.fase==='Grupos').map(m=>{
 const group=t.inscripciones.filter(p=>p.groupId===m.groupId).map(p=>p.id);
 const first=group.indexOf(m.parejaIds[0])<group.indexOf(m.parejaIds[1]);
 return recordResult({...t,partidos:[{...m,estado:'programado',resultado:undefined}]},m.id,{sets:first?[[6,2],[6,2]]:[[2,6],[2,6]]}).partidos[0];
});
const d=t.divisiones[0],rootSession={mode:'local',require:()=>{}};
let ctl;
const render=()=>{root.innerHTML=ctl.screen(t)};
ctl=installKnockout({find:()=>t,save:async v=>{t=reconcileBrackets(v)},render,notify:()=>{},session:rootSession});
const mode=new URLSearchParams(location.search).get('vista');
if(mode==='reglas'){
 root.innerHTML='<label>Reglas locales<textarea rows="35" style="width:100%"></textarea></label>';
 root.querySelector('textarea').value=await (await fetch('../../firestore.rules')).text();
}else if(['configuracion','clasificados','comparacion','automatico','aleatorio','manual'].includes(mode)){
 render();
 const f=root.querySelector('[data-ko-form]');
 if(mode!=='configuracion'){
  f.elements.directos.value=mode==='comparacion'?1:2;
  f.elements.adicionales.value=mode==='comparacion'?'2:1':'';
  f.elements.metodo.value=['aleatorio','manual'].includes(mode)?mode:'automatico';
  f.elements.tercerPuesto.checked=true;f.requestSubmit();
 }
}else if(mode){
 const slots=selectQualifiers(t,d.id,{directos:2}).slots;
 const main=generateBracket({torneoId:t.id,divisionId:d.id,participantes:slots,tercerPuesto:true});
 t=addBracket(t,main);
 const con=d.grupos.flatMap(g=>[{tipo:'grupo',divisionId:d.id,groupId:g.id,pos:3}]);
 t=addBracket(t,generateBracket({torneoId:t.id,divisionId:d.id,participantes:con,tipo:'consolacion'}));
 if(['programacion','resultado','avance','tercero','final','campeones','publica'].includes(mode)){
  // Horarios de muestra para las vistas visuales.
  t={...t,partidos:t.partidos.map((m,i)=>m.cuadroId?{...m,fecha:t.fin,hora:'18:00',pistaId:t.pistas[i%t.pistas.length].id,pista:t.pistas[i%t.pistas.length].nombre,estado:m.parejaIds.every(Boolean)?'programado':'pendiente'}:m)};
 }
 if(['avance','tercero','final','campeones','publica'].includes(mode)){
  const b=t.eliminatorias[0];
  for(const id of b.partidoIds){
   const m=t.partidos.find(x=>x.id===id);
   if(m.parejaIds.every(Boolean)&&(mode!=='avance'||m.rondaId===b.rondas[0].id)&&(mode!=='tercero'||m.fase!=='Tercer puesto')){
    try{t=reconcileBrackets(recordResult(t,id,{sets:[[6,2],[6,3]]}))}catch{}
   }
  }
 }
 root.innerHTML=mode==='publica'?publicKnockout({...t,cuadros:publicBrackets(t)}):ctl.screen(t);
 if(mode==='movil')root.querySelector('[data-ko-batch]')?.closest('section')?.remove();
 if(mode==='consolacion')root.querySelector('.knockout-board')?.closest('section')?.remove();
 if(mode==='programacion')root.querySelector('[data-ko-batch]')?.closest('section')?.scrollIntoView();
 if(mode==='campeones'){
  const name=id=>{const p=t.inscripciones.find(x=>x.id===id);return p?p.player1+' / '+p.player2:'Pendiente'};
  root.innerHTML='<section class="panel"><h2>Resumen de campeones</h2>'+t.eliminatorias.map(x=>'<article class="card"><h3>'+x.nombre+'</h3><p>Campeón: '+name(x.campeonId)+'</p><p>Subcampeón: '+name(x.subcampeonId)+'</p></article>').join('')+'</section>';
 }
 }else render();
const focus={
 configuracion:'[data-ko-form]',clasificados:'.table-wrap',comparacion:'.table-wrap',
 automatico:'[data-ko-confirm]',aleatorio:'[data-ko-confirm]',manual:'[data-ko-manual]',
 pases:'.knockout-board',consolacion:'.knockout-board',programacion:'[data-ko-batch]',
 resultado:'.knockout-match',avance:'.knockout-board',tercero:'.knockout-board',final:'.knockout-board'
}[mode];
if(focus){
 const target=root.querySelector(focus);
 if(target){
  const section=mode==='automatico'||mode==='aleatorio'?target.closest('section'):target;
  root.replaceChildren(section.cloneNode(true));
 }
 if(mode==='resultado'){
  const results=resultsController({main:root,current:()=>t,session:rootSession,save:async v=>{t=v},render:()=>{root.innerHTML=results.screen(t)},notify:()=>{}});
  root.innerHTML=results.screen(t);
  const m=t.partidos.find(x=>x.cuadroId&&x.estado==='programado');
  if(m)root.querySelector('[data-result="edit"][data-id="'+m.id+'"]')?.click();
  const editor=root.querySelector('[data-result-form]')?.closest('section');
  if(editor)root.replaceChildren(editor);
 }
 if(mode==='tercero'){
  const round=[...root.querySelectorAll('.knockout-round')].find(x=>x.querySelector('h4')?.textContent==='Tercer puesto');
  if(round)root.replaceChildren(round);
 }
}
