import {parseDocument,validateDocument} from './validators.js';
import {clone} from './utils.js';
import {validateManagedTournament} from './services/tournament-management.js';
export class LocalStore{
 constructor(storage,fetcher=globalThis.fetch,session){this.storage=storage;this.fetcher=(...args)=>fetcher(...args);this.session=session;this.prefix='salas:v1:'}
 async read(kind){const raw=this.storage.getItem(this.prefix+kind);if(raw!==null){let entry;try{entry=JSON.parse(raw)}catch{throw new Error('Almacenamiento local corrupto')}return {doc:parseDocument(JSON.stringify(entry.doc),kind),revision:entry.revision}}
 const r=await this.fetcher('./data/'+kind+'.json',{cache:'no-store'});if(!r.ok)throw new Error('No se pudo leer '+kind);return {doc:parseDocument(await r.text(),kind),revision:null}}
 async write(kind,doc,revision){this.session.require('local');validateDocument(doc,kind);if(kind==='torneos')doc.torneos.forEach(validateManagedTournament);const current=await this.read(kind);if(current.revision!==revision)throw new Error('Conflicto de actualización. Recarga antes de guardar.');const next=globalThis.crypto.randomUUID();this.storage.setItem(this.prefix+kind,JSON.stringify({doc:clone(doc),revision:next}));return {revision:next}}
}
