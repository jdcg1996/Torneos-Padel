import {isLocal} from './config.js';
export class Session{
 #token=null;#mode=null;
 get isRoot(){return this.#mode!==null}
 get mode(){return this.#mode}
 get token(){return this.#token}
 startLocal(){if(!isLocal())throw new Error('Acceso local disponible solo en localhost');this.#mode='local';this.#token=null}
 startVerified(token){if(!token)throw new Error('Token vacío');this.#token=token;this.#mode='github'}
 require(mode){if(!this.isRoot||this.#mode!==mode)throw new Error('Se requiere una sesión root autorizada')}
 logout(){this.#token=null;this.#mode=null}
}
