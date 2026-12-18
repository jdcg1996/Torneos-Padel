export const firebaseConfig={apiKey:"AIzaSyCoWp4co7yDW0yyKL1QSC_5LupTbksDlFA",authDomain:"torneos-padel-e06c7.firebaseapp.com",projectId:"torneos-padel-e06c7",storageBucket:"torneos-padel-e06c7.firebasestorage.app",messagingSenderId:"847011054068",appId:"1:847011054068:web:97550753670970a882b9a1"};
export const ROOT_UID='ZYqyoNoQo5R0wKsm7KyDhVlYPPV2';
let initialization;
export function firebase(){
 if(!initialization) initialization=initialize().catch(e=>{initialization=null;throw e});
 return initialization;
}
async function initialize(){
 const base='https://www.gstatic.com/firebasejs/12.11.0/';
 const [app,auth,db]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-firestore.js')]);
 const instance=app.initializeApp(firebaseConfig);
 const authentication=auth.getAuth(instance);
 await auth.setPersistence(authentication,auth.browserLocalPersistence);
 return {auth:authentication,db:db.getFirestore(instance),A:auth,F:db};
}
export function authorized(user){return user?.uid===ROOT_UID}
export function emailFor(username){if(username.trim().toLowerCase()!=='salas')throw Error('Usuario o contraseña incorrectos');return 'salas@torneos.example'}
