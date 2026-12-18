import {firebase} from '../firebase.js';
import {validateDocument} from '../validators.js';
import {isPublished,validateManagedTournament} from './tournament-management.js';
import {publicCalendar} from './match-scheduling.js';
import {publicStandings} from './standings.js';
import {publicBrackets} from './knockout.js';
const publicSettings=['competicion','formato','tercerSet','puntosSuperTieBreak','diferenciaSuperTieBreak','duracionMinutos','maxPartidosDiarios'];
export function approvedPairs(t){
 return Object.fromEntries((t.inscripciones??[]).filter(p=>p.publicarNombre===true)
  .map(p=>[p.id,{id:p.id,player1:p.player1,player2:p.player2,divisionId:p.divisionId??null,groupId:p.groupId??null}]));
}
export function publicDivisions(t){
 return Object.fromEntries((t.divisiones??[]).filter(d=>d.torneoId===t.id).map(d=>[d.id,{
  id:d.id,nombre:d.nombre,color:d.color,orden:d.orden,numeroGrupos:d.numeroGrupos,
  configuracion:Object.fromEntries(Object.entries(d.configuracion??{}).filter(([k])=>['competicion','formato','tercerSet','duracionMinutos'].includes(k))),
  parejasCount:t.inscripciones.filter(p=>p.divisionId===d.id).length,
  grupoIds:(d.grupos??[]).map(g=>g.id)
 }]));
}
export function publicGroups(t){
 return Object.fromEntries((t.divisiones??[]).filter(d=>d.torneoId===t.id).flatMap(d=>(d.grupos??[]).map(g=>[d.id+'/'+g.id,{id:g.id,nombre:g.nombre,orden:g.orden,parejasCount:t.inscripciones.filter(p=>p.divisionId===d.id&&p.groupId===g.id).length}])));
}
export function prepareTournament(t){
 const indices=Object.fromEntries((t.inscripciones??[]).flatMap((p,i)=>p.publicarNombre===true?[[p.id,i]]:[]));
 const divisiones=Object.fromEntries((t.divisiones??[]).flatMap((d,i)=>d.torneoId===t.id?[[d.id,{indice:i,parejasCount:t.inscripciones.filter(p=>p.divisionId===d.id).length,grupos:Object.fromEntries((d.grupos??[]).map((g,j)=>[g.id,j])),cuentas:Object.fromEntries((d.grupos??[]).map(g=>[g.id,t.inscripciones.filter(p=>p.divisionId===d.id&&p.groupId===g.id).length]))}]]:[]));
 return {...t,calendarioPublico:publicCalendar(t),clasificacionesPublicas:publicStandings(t),cuadrosPublicos:publicBrackets(t),publicacion:{parejas:approvedPairs(t),indices,divisiones}};
}
export function publicProjection(t){
 const {id,nombre,inicio,fin,estado}=t;
 if(t.demostracion||estado==='borrador'||!isPublished(t))return null;
 const configuracion=Object.fromEntries(publicSettings.filter(k=>t.configuracion?.[k]!==undefined).map(k=>[k,t.configuracion[k]]));
 return {id,nombre,descripcion:t.descripcion??'',inicio,fin,estado,estadoGestion:t.estadoGestion??estado,
  visibilidad:'publicado',demostracion:false,configuracion,parejaIdsPublicas:Object.keys(approvedPairs(t)).sort(),
  divisionIdsPublicas:Object.keys(publicDivisions(t)).sort(),...(t.calendarioPublico?{calendario:publicCalendar(t)}:{}),
  ...(t.clasificacionesPublicas?{clasificaciones:t.clasificacionesPublicas}:{}),
  ...(t.cuadrosPublicos?{cuadros:t.cuadrosPublicos}:{})};
}
export function publicView(t,pairs=[],divisions=[]){
 return {...t,divisiones:divisions,pistas:[],inscripciones:pairs,disponibilidades:[],partidos:t.calendario??[],eliminatorias:[],avisos:[],auditoria:[]};
}
export function storageError(e){
 if(e.code==='permission-denied')return Error('Error de permisos de Firestore');
 if(e.code==='unavailable')return Error('Sin conexión con Firestore');
 if(e.code==='aborted')return Error('Conflicto de modificación. Recarga antes de guardar.');
 return e;
}
export class FirebaseStore{
 constructor(session,connect=firebase){this.session=session;this.connect=connect}
 async read(kind,after=null){
  if(kind!=='torneos')throw Error('Colección no disponible');
  try{const {db,F}=await this.connect();const collection=this.session.isRoot?'tournaments':'publicTournaments';
   const constraints=[F.orderBy(F.documentId()),F.limit(25)];if(after)constraints.push(F.startAfter(after));
   const snapshot=await F.getDocsFromServer(F.query(F.collection(db,collection),...constraints));
   const revisions={},original={};const torneos=await Promise.all(snapshot.docs.map(async d=>{
    const data=d.data();revisions[d.id]=data.revision??0;original[d.id]=JSON.stringify(data.torneo);
    if(this.session.isRoot)return data.torneo;
    const pairs=await Promise.all((data.torneo.parejaIdsPublicas??[]).map(id=>F.getDocFromServer(F.doc(db,'publicTournaments',d.id,'pairs',id))));
    const divisions=await Promise.all((data.torneo.divisionIdsPublicas??[]).map(async id=>{
     const snap=await F.getDocFromServer(F.doc(db,'publicTournaments',d.id,'divisions',id));if(!snap.exists())return null;
     const v=snap.data(),groups=await Promise.all(v.grupoIds.map(g=>F.getDocFromServer(F.doc(db,'publicTournaments',d.id,'divisions',id,'groups',g))));
     return {...v,grupos:groups.filter(g=>g.exists()).map(g=>g.data())};
    }));
    return publicView(data.torneo,pairs.filter(p=>p.exists()).map(p=>p.data()),divisions.filter(Boolean));
   }));
   const doc={schemaVersion:1,torneos};validateDocument(doc,'torneos');return {doc,revision:{revisions,original},next:snapshot.size===25?snapshot.docs.at(-1).id:null};
  }catch(e){throw storageError(e)}
 }
 async write(kind,doc,revision){
  this.session.require('firebase');if(kind!=='torneos')throw Error('Colección no disponible');validateDocument(doc,kind);doc.torneos.forEach(validateManagedTournament);
  const changes=doc.torneos.filter(t=>revision.original[t.id]!==JSON.stringify(t));
  if(changes.length!==1)throw Error('Guarda un torneo cada vez');
  const t=prepareTournament(changes[0]),expected=revision.revisions[t.id]??0;
  if(new TextEncoder().encode(JSON.stringify(t)).length>900000)throw Error('El documento del torneo se acerca al límite de tamaño de Firestore. Reduce datos o consulta al administrador técnico.');
  try{const {db,F}=await this.connect();const ref=F.doc(db,'tournaments',t.id),pub=F.doc(db,'publicTournaments',t.id);
   await F.runTransaction(db,async tx=>{const old=await tx.get(ref);if((old.exists()?old.data().revision:0)!==expected){const e=Error('Conflicto de modificación. Recarga antes de guardar.');e.code='aborted';throw e}
    const previous=old.exists()?old.data().torneo:null;
    const oldPairs=previous&&publicProjection(previous)?(previous.publicacion?.parejas??approvedPairs(previous)):{};
    const projection=publicProjection(t),newPairs=projection?approvedPairs(t):{};
    const oldDivisions=previous&&publicProjection(previous)?publicDivisions(previous):{},newDivisions=projection?publicDivisions(t):{};
    const oldGroups=previous&&publicProjection(previous)?publicGroups(previous):{},newGroups=projection?publicGroups(t):{};
    const operations=2+Object.keys(oldPairs).filter(k=>!newPairs[k]).length+Object.entries(newPairs).filter(([k,v])=>JSON.stringify(oldPairs[k])!==JSON.stringify(v)).length+
     Object.keys(oldDivisions).filter(k=>!newDivisions[k]).length+Object.entries(newDivisions).filter(([k,v])=>JSON.stringify(oldDivisions[k])!==JSON.stringify(v)).length+
     Object.keys(oldGroups).filter(k=>!newGroups[k]).length+Object.entries(newGroups).filter(([k,v])=>JSON.stringify(oldGroups[k])!==JSON.stringify(v)).length;
    if(operations>450)throw Error('La reorganización supera el tamaño seguro de una transacción. Divide el torneo antes de publicar.');
    tx.set(ref,{revision:expected+1,torneo:t});
    if(projection)tx.set(pub,{revision:expected+1,torneo:projection});else if(previous&&publicProjection(previous))tx.delete(pub);
    for(const id of Object.keys(oldPairs))if(!newPairs[id])tx.delete(F.doc(db,'publicTournaments',t.id,'pairs',id));
    for(const [id,p] of Object.entries(newPairs))if(JSON.stringify(oldPairs[id])!==JSON.stringify(p))tx.set(F.doc(db,'publicTournaments',t.id,'pairs',id),p);
    for(const id of Object.keys(oldDivisions))if(!newDivisions[id])tx.delete(F.doc(db,'publicTournaments',t.id,'divisions',id));
    for(const [id,d] of Object.entries(newDivisions))if(JSON.stringify(oldDivisions[id])!==JSON.stringify(d))tx.set(F.doc(db,'publicTournaments',t.id,'divisions',id),d);
    for(const key of Object.keys(oldGroups))if(!newGroups[key]){const [d,g]=key.split('/');tx.delete(F.doc(db,'publicTournaments',t.id,'divisions',d,'groups',g))}
    for(const [key,g] of Object.entries(newGroups))if(JSON.stringify(oldGroups[key])!==JSON.stringify(g)){const [d,k]=key.split('/');tx.set(F.doc(db,'publicTournaments',t.id,'divisions',d,'groups',k),g)}
   });
   return {revision:{revisions:{...revision.revisions,[t.id]:expected+1},original:{...revision.original,[t.id]:JSON.stringify(changes[0])}}};
  }catch(e){throw storageError(e)}
 }
 async deleteTournament(t,revision){
  this.session.require('firebase');
  if(t.estado!=='borrador'||['divisiones','pistas','inscripciones','disponibilidades','partidos','eliminatorias','avisos'].some(k=>t[k]?.length))throw Error('Solo se eliminan borradores sin referencias');
  try{const {db,F}=await this.connect();
   await F.runTransaction(db,async tx=>{const ref=F.doc(db,'tournaments',t.id),old=await tx.get(ref);
    if(!old.exists()||old.data().revision!==revision.revisions[t.id])throw Error('Conflicto de modificación. Recarga antes de guardar.');
    tx.delete(ref);
   });
   const next=structuredClone(revision);delete next.revisions[t.id];delete next.original[t.id];return {revision:next};
  }catch(e){throw storageError(e)}
 }
}
