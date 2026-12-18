import {firebase,authorized,emailFor} from './firebase.js';
import {isLocal} from './config.js';
export class Session{
 #user=null;#local=false;
 constructor(connect=firebase){this.connect=connect}
 get isRoot(){return this.#local||authorized(this.#user)}
 get mode(){return this.#local?'local':this.isRoot?'firebase':null}
 startLocal(){if(!isLocal())throw Error('Acceso local no disponible');this.#local=true}
 async observe(callback){const {auth,A}=await this.connect();return new Promise((resolve,reject)=>{let first=true;A.onAuthStateChanged(auth,async user=>{this.#user=authorized(user)?user:null;if(user&&!authorized(user)){await A.signOut(auth);if(first){first=false;resolve()}callback(this);return}callback(this);if(first){first=false;resolve()}} ,reject)})}
 async login(username,password){const {auth,A}=await this.connect();try{const result=await A.signInWithEmailAndPassword(auth,emailFor(username),password);if(!authorized(result.user)){await A.signOut(auth);throw Error('Acceso denegado')}this.#user=result.user}catch(e){throw authError(e)}}
 require(mode){if(!this.isRoot||this.mode!==mode)throw Error('Se requiere una sesión root autorizada')}
 async logout(){const local=this.#local;this.#local=false;this.#user=null;if(local)return;const {auth,A}=await this.connect();await A.signOut(auth)}
}
export function authError(e){return Error(e.code==='auth/network-request-failed'?'Sin conexión con Firebase':'Usuario o contraseña incorrectos, o acceso denegado')}
