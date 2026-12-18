import {validateDocument} from '../validators.js';
// Invocar únicamente desde una sesión root y con un documento revisado.
export async function importTournaments(store,document,{includeDemo=false}={}){
 validateDocument(document,'torneos');store.session.require('firebase');
 const results=[];
 for(const t of document.torneos){
  if(t.demostracion&&!includeDemo){results.push({id:t.id,estado:'demostración omitida'});continue}
  try{await store.write('torneos',{schemaVersion:1,torneos:[t]},{revisions:{},original:{}});results.push({id:t.id,estado:'importado'})}
  catch(e){results.push({id:t.id,estado:e.message})}
 }
 return results;
}
