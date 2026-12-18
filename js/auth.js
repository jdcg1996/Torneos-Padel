import {firebase,authorized,emailFor} from './firebase.js';
import {isLocal} from './config.js';
export class Session{
 #user=null;#local=false;
 constructor(connect=firebase){this.connect=connect}
 get isRoot(){return this.#local||authorized(this.#user)}
 get mode(){return this.#local?'local':this.isRoot?'firebase':null}
 startLocal(){if(!isLocal())throw Error('Acceso local no disponible');this.#local=true}
 async observe(callback){const {auth,A}=await this.connect();return new Promise((resolve,reject)=>{let first=true;A.onAuthStateChanged(auth,async user=>{this.#user=authorized(user)?user:null;if(user&&!authorized(user)){await A.signOut(auth);if(first){first=false;resolve()}callback(this);return}callback(this);if(first){first=false;resolve()}} ,reject)})}
 async login(username,password){try{const email=emailFor(username);const {auth,A}=await this.connect();const result=await A.signInWithEmailAndPassword(auth,email,password);if(!authorized(result.user)){await A.signOut(auth);throw Object.assign(Error('Acceso denegado'),{code:'admin/unauthorized-uid'})}this.#user=result.user}catch(e){throw authError(e)}}
 require(mode){if(!this.isRoot||this.mode!==mode)throw Error('Se requiere una sesión root autorizada')}
 async logout(){const local=this.#local;this.#local=false;this.#user=null;if(local)return;const {auth,A}=await this.connect();await A.signOut(auth)}
}
export function authError(e){
 const messages={
  'auth/network-request-failed':'Sin conexión con Firebase. Comprueba la conexión y vuelve a intentarlo.',
  'auth/invalid-credential':'Usuario o contraseña incorrectos. Comprueba la contraseña de salas en Firebase.',
  'auth/wrong-password':'Usuario o contraseña incorrectos.',
  'auth/user-not-found':'Usuario o contraseña incorrectos.',
  'auth/user-disabled':'La cuenta está deshabilitada en Firebase.',
  'auth/too-many-requests':'Demasiados intentos. Espera antes de volver a intentarlo.',
  'auth/operation-not-allowed':'El acceso con correo y contraseña está deshabilitado en Firebase.',
  'auth/unauthorized-domain':'Este dominio no está autorizado en Firebase Authentication.',
  'auth/invalid-api-key':'La configuración de Firebase no es válida.',
  'admin/unauthorized-uid':'La cuenta autenticada no tiene el UID administrativo autorizado.'
 };
 return Error(messages[e?.code]??'No se pudo iniciar sesión. Comprueba el usuario y la conexión con Firebase.');
}
