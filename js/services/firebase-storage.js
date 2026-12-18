import {firebase} from '../firebase.js';
import {validateDocument} from '../validators.js';
import {isPublished,validateManagedTournament} from './tournament-management.js';
const publicSettings=['competicion','formato','tercerSet','puntosSuperTieBreak','diferenciaSuperTieBreak','duracionMinutos','maxPartidosDiarios'];
export function approvedPairs(t){
 return Object.fromEntries((t.inscripciones??[]).filter(p=>p.publicarNombre===true)
  .map(p=>[p.id,{id:p.id,player1:p.player1,player2:p.player2}]));
}
export function prepareTournament(t){
 const indices=Object.fromEntries((t.inscripciones??[]).flatMap((p,i)=>p.publicarNombre===true?[[p.id,i]]:[]));
 return {...t,publicacion:{parejas:approvedPairs(t),indices}};
}
export function publicProjection(t){
 const {id,nombre,inicio,fin,estado}=t;
 if(t.demostracion||estado==='borrador'||!isPublished(t))return null;
 const configuracion=Object.fromEntries(publicSettings.filter(k=>t.configuracion?.[k]!==undefined).map(k=>[k,t.configuracion[k]]));
 return {id,nombre,descripcion:t.descripcion??'',inicio,fin,estado,estadoGestion:t.estadoGestion??estado,
  visibilidad:'publicado',demostracion:false,configuracion,parejaIdsPublicas:Object.keys(approvedPairs(t)).sort()};
}
export function publicView(t,pairs=[]){
 return {...t,divisiones:[],pistas:[],inscripciones:pairs,disponibilidades:[],partidos:[],eliminatorias:[],avisos:[],auditoria:[]};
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
    return publicView(data.torneo,pairs.filter(p=>p.exists()).map(p=>p.data()));
   }));
   const doc={schemaVersion:1,torneos};validateDocument(doc,'torneos');return {doc,revision:{revisions,original},next:snapshot.size===25?snapshot.docs.at(-1).id:null};
  }catch(e){throw storageError(e)}
 }
 async write(kind,doc,revision){
  this.session.require('firebase');if(kind!=='torneos')throw Error('Colección no disponible');validateDocument(doc,kind);doc.torneos.forEach(validateManagedTournament);
  const changes=doc.torneos.filter(t=>revision.original[t.id]!==JSON.stringify(t));
  if(changes.length!==1)throw Error('Guarda un torneo cada vez');
  const t=prepareTournament(changes[0]),expected=revision.revisions[t.id]??0;
  try{const {db,F}=await this.connect();const ref=F.doc(db,'tournaments',t.id),pub=F.doc(db,'publicTournaments',t.id);
   await F.runTransaction(db,async tx=>{const old=await tx.get(ref);if((old.exists()?old.data().revision:0)!==expected){const e=Error('Conflicto de modificación. Recarga antes de guardar.');e.code='aborted';throw e}
    const previous=old.exists()?old.data().torneo:null;
    const oldPairs=previous&&publicProjection(previous)?approvedPairs(previous):{};
    const projection=publicProjection(t),newPairs=projection?approvedPairs(t):{};
    tx.set(ref,{revision:expected+1,torneo:t});
    if(projection)tx.set(pub,{revision:expected+1,torneo:projection});else if(previous&&publicProjection(previous))tx.delete(pub);
    for(const id of Object.keys(oldPairs))if(!newPairs[id])tx.delete(F.doc(db,'publicTournaments',t.id,'pairs',id));
    for(const [id,p] of Object.entries(newPairs))if(JSON.stringify(oldPairs[id])!==JSON.stringify(p))tx.set(F.doc(db,'publicTournaments',t.id,'pairs',id),p);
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
