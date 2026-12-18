import {firebase} from '../firebase.js';
import {validateDocument} from '../validators.js';
import {isPublished,validateManagedTournament} from './tournament-management.js';
export function publicProjection(t){
 const {id,nombre,inicio,fin,estado}=t;
 if(estado==='borrador'||!isPublished(t))return null;
 return {id,nombre,inicio,fin,estado,demostracion:false,configuracion:{maxPartidosDiarios:2,formato:'mejorDeTres',tercerSet:'superTieBreak'},divisiones:[],pistas:[],inscripciones:[],disponibilidades:[],partidos:[],eliminatorias:[],avisos:[],auditoria:[]};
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
   const revisions={},original={};const torneos=snapshot.docs.map(d=>{const data=d.data();revisions[d.id]=data.revision??0;original[d.id]=JSON.stringify(data.torneo);return data.torneo});
   const doc={schemaVersion:1,torneos};validateDocument(doc,'torneos');return {doc,revision:{revisions,original},next:snapshot.size===25?snapshot.docs.at(-1).id:null};
  }catch(e){throw storageError(e)}
 }
 async write(kind,doc,revision){
  this.session.require('firebase');if(kind!=='torneos')throw Error('Colección no disponible');validateDocument(doc,kind);doc.torneos.forEach(validateManagedTournament);
  const changes=doc.torneos.filter(t=>revision.original[t.id]!==JSON.stringify(t));
  if(changes.length!==1)throw Error('Guarda un torneo cada vez');
  const t=changes[0],expected=revision.revisions[t.id]??0;
  try{const {db,F}=await this.connect();const ref=F.doc(db,'tournaments',t.id),pub=F.doc(db,'publicTournaments',t.id);
   await F.runTransaction(db,async tx=>{const old=await tx.get(ref);if((old.exists()?old.data().revision:0)!==expected){const e=Error('Conflicto de modificación. Recarga antes de guardar.');e.code='aborted';throw e}
    tx.set(ref,{revision:expected+1,torneo:t});const projection=publicProjection(t);
    if(projection)tx.set(pub,{revision:expected+1,torneo:projection});else tx.delete(pub);
   });
   return {revision:{revisions:{...revision.revisions,[t.id]:expected+1},original:{...revision.original,[t.id]:JSON.stringify(t)}}};
  }catch(e){throw storageError(e)}
 }
 async deleteTournament(t,revision){
  this.session.require('firebase');
  if(t.estado!=='borrador'||['divisiones','pistas','inscripciones','disponibilidades','partidos','eliminatorias','avisos'].some(k=>t[k]?.length))throw Error('Solo se eliminan borradores sin referencias');
  try{const {db,F}=await this.connect();
   await F.runTransaction(db,async tx=>{const ref=F.doc(db,'tournaments',t.id),old=await tx.get(ref);
    if(!old.exists()||old.data().revision!==revision.revisions[t.id])throw Error('Conflicto de modificación. Recarga antes de guardar.');
    tx.delete(ref);tx.delete(F.doc(db,'publicTournaments',t.id));
   });
   const next=structuredClone(revision);delete next.revisions[t.id];delete next.original[t.id];return {revision:next};
  }catch(e){throw storageError(e)}
 }
}
