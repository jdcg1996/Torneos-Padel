import {installKnockout,publicKnockout} from '../../js/ui/knockout.js';
import {selectQualifiers,generateBracket,addBracket,reconcileBrackets,publicBrackets} from '../../js/services/knockout.js';
import {recordResult} from '../../js/services/match-results.js';
import {scheduleKnockoutBatch} from '../../js/services/knockout-scheduling.js';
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
 root.innerHTML='<label>Reglas locales<textarea id="rules" rows="35" style="width:100%"></textarea></label>';
 root.querySelector('textarea').value=await (await fetch('../../firestore.rules')).text();
}else if(mode){
 const slots=selectQualifiers(t,d.id,{directos:2}).slots;
 const main=generateBracket({torneoId:t.id,divisionId:d.id,participantes:slots,tercerPuesto:true});
 t=addBracket(t,main);
 const con=d.grupos.flatMap(g=>[{tipo:'grupo',divisionId:d.id,groupId:g.id,pos:3}]);
 t=addBracket(t,generateBracket({torneoId:t.id,divisionId:d.id,participantes:con,tipo:'consolacion'}));
 const day=t.inicio;
 try{t=scheduleKnockoutBatch(t,t.partidos.filter(m=>m.cuadroId&&!m.fecha).map(m=>m.id),day)}catch{}
 if(mode==='final'||mode==='avance'||mode==='publica'){
  const b=t.eliminatorias[0];
  for(const id of b.partidoIds){
   const m=t.partidos.find(x=>x.id===id);
   if(m.parejaIds.every(Boolean)){
    try{t=reconcileBrackets(recordResult(t,id,{sets:[[6,2],[6,3]]}))}catch{}
   }
  }
 }
 root.innerHTML=mode==='publica'?publicKnockout({...t,cuadros:publicBrackets(t)}):ctl.screen(t);
}else render();
